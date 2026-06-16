import { randomBytes } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { type UserRole, prisma } from '@imobia/database';
import type { CreateInvitationData } from '@imobia/shared';

const INVITE_TTL_DAYS = 7;

export type InvitationView = {
  id: string;
  email: string;
  role: UserRole;
  token: string;
  expiresAt: Date;
  createdAt: Date;
};

export type MemberView = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

/** Corretor para seleção/atribuição de leads (id = Broker.id, não User.id). */
export type BrokerOption = { id: string; name: string };

/** Dados públicos de um convite (consultado pela tela de signup, sem sessão). */
export type PublicInvitation = {
  email: string;
  role: UserRole;
  organizationName: string;
  valid: boolean;
};

@Injectable()
export class InvitationService {
  async create(
    organizationId: string,
    invitedByUserId: string,
    data: CreateInvitationData,
  ): Promise<InvitationView> {
    const email = data.email; // já normalizado (lowercase) pelo schema

    // E-mails são únicos globalmente: se já existe conta, não dá para convidar
    // (o fluxo de convite cria a conta no signup). Limitação conhecida do MVP.
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      throw new ConflictException('Já existe um usuário com este e-mail.');
    }

    // Substitui qualquer convite pendente anterior para o mesmo e-mail nesta org.
    await prisma.orgInvitation.deleteMany({ where: { organizationId, email, acceptedAt: null } });

    const token = randomBytes(24).toString('base64url');
    const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000);
    const invite = await prisma.orgInvitation.create({
      data: { organizationId, invitedByUserId, email, role: data.role, token, expiresAt },
      select: { id: true, email: true, role: true, token: true, expiresAt: true, createdAt: true },
    });
    return invite;
  }

  /** Convites pendentes (não aceitos e não expirados) da organização. */
  async listPending(organizationId: string): Promise<InvitationView[]> {
    return prisma.orgInvitation.findMany({
      where: { organizationId, acceptedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      select: { id: true, email: true, role: true, token: true, expiresAt: true, createdAt: true },
    });
  }

  /** Revoga (apaga) um convite pendente da organização. `false` se não existir. */
  async revoke(organizationId: string, id: string): Promise<boolean> {
    const { count } = await prisma.orgInvitation.deleteMany({
      where: { id, organizationId, acceptedAt: null },
    });
    return count > 0;
  }

  async listMembers(organizationId: string): Promise<MemberView[]> {
    return prisma.user.findMany({
      where: { organizationId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true, name: true, email: true, role: true },
    });
  }

  /** Corretores (perfis Broker) da organização, para atribuição de leads. */
  async listBrokers(organizationId: string): Promise<BrokerOption[]> {
    const rows = await prisma.broker.findMany({
      where: { organizationId },
      select: { id: true, user: { select: { name: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((b) => ({ id: b.id, name: b.user.name }));
  }

  /** Consulta pública por token (tela de signup). Nunca vaza a organização inteira. */
  async getByToken(token: string): Promise<PublicInvitation> {
    const invite = await prisma.orgInvitation.findUnique({
      where: { token },
      select: {
        email: true,
        role: true,
        acceptedAt: true,
        expiresAt: true,
        organization: { select: { name: true } },
      },
    });
    if (!invite) throw new BadRequestException('Convite inválido.');
    return {
      email: invite.email,
      role: invite.role,
      organizationName: invite.organization.name,
      valid: invite.acceptedAt == null && invite.expiresAt > new Date(),
    };
  }
}
