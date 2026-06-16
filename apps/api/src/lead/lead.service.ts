import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { type LeadStage, Prisma, prisma } from '@imobia/database';
import type { CreateLeadData, LeadQuery, UpdateLeadData } from '@imobia/shared';

const SUMMARY_SELECT = {
  id: true,
  name: true,
  email: true,
  phoneE164: true,
  stage: true,
  temperature: true,
  source: true,
  brokerId: true,
  qualificationScore: true,
  createdAt: true,
  lastContactAt: true,
  // O nome do corretor vive no User relacionado (Broker não tem `name`).
  broker: { select: { user: { select: { name: true } } } },
} satisfies Prisma.LeadSelect;

type LeadRow = Prisma.LeadGetPayload<{ select: typeof SUMMARY_SELECT }>;

/** Lead com o nome do corretor achatado (sem o objeto `broker` aninhado). */
export type LeadSummary = Omit<LeadRow, 'broker'> & { brokerName: string | null };

const flatten = (row: LeadRow): LeadSummary => {
  const { broker, ...rest } = row;
  return { ...rest, brokerName: broker?.user?.name ?? null };
};

@Injectable()
export class LeadService {
  async create(organizationId: string, data: CreateLeadData): Promise<{ id: string }> {
    await this.assertBrokerInOrg(organizationId, data.brokerId);
    try {
      return await prisma.lead.create({
        data: { ...data, organizationId },
        select: { id: true },
      });
    } catch (err) {
      throw this.translatePrismaError(err);
    }
  }

  async update(
    organizationId: string,
    id: string,
    data: UpdateLeadData,
  ): Promise<{ id: string } | null> {
    const owned = await prisma.lead.findFirst({
      where: { id, organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!owned) return null;
    await this.assertBrokerInOrg(organizationId, data.brokerId);
    try {
      await prisma.lead.update({ where: { id }, data });
      return { id };
    } catch (err) {
      throw this.translatePrismaError(err);
    }
  }

  /** Move o lead para outro estágio do funil; marca o último contato. */
  async moveStage(
    organizationId: string,
    id: string,
    stage: LeadStage,
  ): Promise<{ id: string; stage: LeadStage } | null> {
    const owned = await prisma.lead.findFirst({
      where: { id, organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!owned) return null;
    await prisma.lead.update({ where: { id }, data: { stage, lastContactAt: new Date() } });
    return { id, stage };
  }

  async list(organizationId: string, query: LeadQuery = {}): Promise<LeadSummary[]> {
    const where: Prisma.LeadWhereInput = { organizationId, deletedAt: null };
    if (query.stage) where.stage = query.stage;
    if (query.temperature) where.temperature = query.temperature;
    if (query.brokerId) where.brokerId = query.brokerId;
    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { email: { contains: query.q, mode: 'insensitive' } },
        { phoneE164: { contains: query.q } },
      ];
    }

    const rows = await prisma.lead.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: SUMMARY_SELECT,
    });
    return rows.map(flatten);
  }

  async findOne(organizationId: string, id: string): Promise<LeadSummary | null> {
    const row = await prisma.lead.findFirst({
      where: { id, organizationId, deletedAt: null },
      select: SUMMARY_SELECT,
    });
    return row ? flatten(row) : null;
  }

  /** Soft delete (mantém histórico — LGPD/auditoria). `false` se não encontrado. */
  async remove(organizationId: string, id: string): Promise<boolean> {
    const owned = await prisma.lead.findFirst({
      where: { id, organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!owned) return false;
    await prisma.lead.update({ where: { id }, data: { deletedAt: new Date() } });
    return true;
  }

  /** Garante que o corretor atribuído pertence à mesma organização (anti cross-tenant). */
  private async assertBrokerInOrg(organizationId: string, brokerId?: string): Promise<void> {
    if (!brokerId) return;
    const broker = await prisma.broker.findFirst({
      where: { id: brokerId, organizationId },
      select: { id: true },
    });
    if (!broker) throw new BadRequestException('Corretor inválido para esta organização');
  }

  private translatePrismaError(err: unknown): unknown {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return new ConflictException('Já existe um lead com este telefone nesta imobiliária.');
    }
    return err;
  }
}
