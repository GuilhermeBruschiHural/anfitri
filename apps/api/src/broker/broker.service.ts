import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@imobia/database';
import type { UpdateBrokerData } from '@imobia/shared';

export type BrokerProfile = {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: string;
  creci: string | null;
  bio: string | null;
  specialties: string[];
  acceptsNewLeads: boolean;
  leadCapacity: number;
  visitDurationMinutes: number;
  bufferMinutes: number;
  stats: {
    totalLeads: number;
    activeLeads: number;
    visitsCompleted: number;
    dealsWon: number;
  };
};

const ARCHIVED_STAGES = ['WON', 'LOST', 'COLD'] as const;

@Injectable()
export class BrokerService {
  /** Perfil do corretor + estatísticas calculadas ao vivo (sem job de agregação). */
  async profile(organizationId: string, brokerId: string): Promise<BrokerProfile> {
    const broker = await prisma.broker.findFirst({
      where: { id: brokerId, organizationId },
      select: {
        id: true,
        userId: true,
        creci: true,
        bio: true,
        specialties: true,
        acceptsNewLeads: true,
        leadCapacity: true,
        visitDurationMinutes: true,
        bufferMinutes: true,
        user: { select: { name: true, email: true, role: true } },
      },
    });
    if (!broker) throw new NotFoundException('Corretor não encontrado');

    const [totalLeads, activeLeads, visitsCompleted, dealsWon] = await Promise.all([
      prisma.lead.count({ where: { organizationId, brokerId, deletedAt: null } }),
      prisma.lead.count({
        where: { organizationId, brokerId, deletedAt: null, stage: { notIn: [...ARCHIVED_STAGES] } },
      }),
      prisma.visit.count({ where: { organizationId, brokerId, status: 'COMPLETED' } }),
      prisma.lead.count({ where: { organizationId, brokerId, deletedAt: null, stage: 'WON' } }),
    ]);

    return {
      id: broker.id,
      userId: broker.userId,
      name: broker.user.name,
      email: broker.user.email,
      role: broker.user.role,
      creci: broker.creci,
      bio: broker.bio,
      specialties: broker.specialties,
      acceptsNewLeads: broker.acceptsNewLeads,
      leadCapacity: broker.leadCapacity,
      visitDurationMinutes: broker.visitDurationMinutes,
      bufferMinutes: broker.bufferMinutes,
      stats: { totalLeads, activeLeads, visitsCompleted, dealsWon },
    };
  }

  /** Lista os corretores da org com perfil + estatísticas (equipe/gestão §4.4.4). */
  async list(organizationId: string): Promise<BrokerProfile[]> {
    const brokers = await prisma.broker.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    return Promise.all(brokers.map((b) => this.profile(organizationId, b.id)));
  }

  /** Resolve o Broker.id a partir do User.id (perfil "meu"). */
  async brokerIdForUser(organizationId: string, userId: string): Promise<string | null> {
    const broker = await prisma.broker.findFirst({
      where: { userId, organizationId },
      select: { id: true },
    });
    return broker?.id ?? null;
  }

  async update(
    organizationId: string,
    brokerId: string,
    data: UpdateBrokerData,
  ): Promise<BrokerProfile> {
    const owned = await prisma.broker.findFirst({
      where: { id: brokerId, organizationId },
      select: { id: true },
    });
    if (!owned) throw new NotFoundException('Corretor não encontrado');

    await prisma.broker.update({
      where: { id: brokerId },
      data: {
        creci: data.creci,
        bio: data.bio,
        ...(data.specialties !== undefined ? { specialties: data.specialties } : {}),
        ...(data.acceptsNewLeads !== undefined ? { acceptsNewLeads: data.acceptsNewLeads } : {}),
        ...(data.leadCapacity !== undefined ? { leadCapacity: data.leadCapacity } : {}),
        ...(data.visitDurationMinutes !== undefined
          ? { visitDurationMinutes: data.visitDurationMinutes }
          : {}),
        ...(data.bufferMinutes !== undefined ? { bufferMinutes: data.bufferMinutes } : {}),
      },
    });
    return this.profile(organizationId, brokerId);
  }
}
