import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { type LeadStage, Prisma, type VisitOutcome, prisma } from '@imobia/database';
import type { CreateVisitData, UpdateVisitData, VisitQuery } from '@imobia/shared';

const SUMMARY_SELECT = {
  id: true,
  scheduledAt: true,
  durationMinutes: true,
  status: true,
  outcome: true,
  outcomeNotes: true,
  feedbackFromBroker: true,
  createdAt: true,
  lead: { select: { id: true, name: true, phoneE164: true } },
  property: { select: { id: true, title: true, internalCode: true } },
  broker: { select: { id: true, user: { select: { name: true } } } },
} satisfies Prisma.VisitSelect;

type VisitRow = Prisma.VisitGetPayload<{ select: typeof SUMMARY_SELECT }>;

/** Visita com lead/imóvel/corretor achatados para a agenda. */
export type VisitSummary = {
  id: string;
  scheduledAt: string;
  durationMinutes: number;
  status: string;
  outcome: string | null;
  outcomeNotes: string | null;
  feedbackFromBroker: string | null;
  leadId: string;
  leadName: string | null;
  leadPhone: string;
  propertyId: string;
  propertyTitle: string;
  propertyCode: string | null;
  brokerId: string;
  brokerName: string | null;
};

const flatten = (v: VisitRow): VisitSummary => ({
  id: v.id,
  scheduledAt: v.scheduledAt.toISOString(),
  durationMinutes: v.durationMinutes,
  status: v.status,
  outcome: v.outcome,
  outcomeNotes: v.outcomeNotes,
  feedbackFromBroker: v.feedbackFromBroker,
  leadId: v.lead.id,
  leadName: v.lead.name,
  leadPhone: v.lead.phoneE164,
  propertyId: v.property.id,
  propertyTitle: v.property.title,
  propertyCode: v.property.internalCode,
  brokerId: v.broker.id,
  brokerName: v.broker.user?.name ?? null,
});

/** Move o lead no funil conforme o resultado da visita (docs/escopo §4.4.3). */
const STAGE_BY_OUTCOME: Partial<Record<VisitOutcome, LeadStage>> = {
  CLOSED_DEAL: 'WON',
  WANTS_NEGOTIATE: 'NEGOTIATING',
  NOT_INTERESTED: 'COLD',
  WANTS_OTHER_PROPERTIES: 'VISIT_DONE',
  INTERESTED: 'VISIT_DONE',
};

@Injectable()
export class VisitService {
  async list(
    organizationId: string,
    query: VisitQuery = {},
    restrictBrokerId?: string,
  ): Promise<VisitSummary[]> {
    const where: Prisma.VisitWhereInput = { organizationId };
    if (restrictBrokerId != null) where.brokerId = restrictBrokerId;
    else if (query.brokerId) where.brokerId = query.brokerId;
    if (query.status) where.status = query.status;
    if (query.from || query.to) {
      where.scheduledAt = {};
      if (query.from) where.scheduledAt.gte = query.from;
      if (query.to) where.scheduledAt.lte = query.to;
    }

    const rows = await prisma.visit.findMany({
      where,
      orderBy: { scheduledAt: 'asc' },
      select: SUMMARY_SELECT,
    });
    return rows.map(flatten);
  }

  async findOne(
    organizationId: string,
    id: string,
    restrictBrokerId?: string,
  ): Promise<VisitSummary | null> {
    const row = await prisma.visit.findFirst({
      where: { id, organizationId, ...(restrictBrokerId == null ? {} : { brokerId: restrictBrokerId }) },
      select: SUMMARY_SELECT,
    });
    return row ? flatten(row) : null;
  }

  /**
   * Cria uma visita validando que lead/imóvel/corretor pertencem à organização
   * (anti cross-tenant). Se `brokerId` não vier e o usuário for corretor, usa o
   * próprio (`fallbackBrokerId`).
   */
  async create(
    organizationId: string,
    data: CreateVisitData,
    fallbackBrokerId?: string,
  ): Promise<{ id: string }> {
    const brokerId = data.brokerId ?? fallbackBrokerId;
    if (!brokerId) throw new BadRequestException('Selecione o corretor responsável pela visita.');

    const [lead, property, broker] = await Promise.all([
      prisma.lead.findFirst({
        where: { id: data.leadId, organizationId, deletedAt: null },
        select: { id: true },
      }),
      prisma.property.findFirst({
        where: { id: data.propertyId, organizationId, deletedAt: null },
        select: { id: true },
      }),
      prisma.broker.findFirst({ where: { id: brokerId, organizationId }, select: { id: true } }),
    ]);
    if (!lead) throw new BadRequestException('Lead inválido para esta organização.');
    if (!property) throw new BadRequestException('Imóvel inválido para esta organização.');
    if (!broker) throw new BadRequestException('Corretor inválido para esta organização.');

    const created = await prisma.visit.create({
      data: {
        organizationId,
        leadId: data.leadId,
        propertyId: data.propertyId,
        brokerId,
        scheduledAt: data.scheduledAt,
        durationMinutes: data.durationMinutes,
      },
      select: { id: true },
    });
    // Agendar visita avança o lead no funil (se ainda não passou desse ponto).
    await this.advanceLeadStage(organizationId, data.leadId, 'VISIT_SCHEDULED');
    return created;
  }

  /**
   * Atualiza status/resultado/anotações da visita. Ao registrar `outcome`, move o
   * lead no funil; ao cancelar, marca `cancelledAt`/`cancelReason`.
   */
  async update(
    organizationId: string,
    id: string,
    data: UpdateVisitData,
    restrictBrokerId?: string,
  ): Promise<VisitSummary> {
    const owned = await prisma.visit.findFirst({
      where: { id, organizationId, ...(restrictBrokerId == null ? {} : { brokerId: restrictBrokerId }) },
      select: { id: true, leadId: true },
    });
    if (!owned) throw new NotFoundException('Visita não encontrada');

    const patch: Prisma.VisitUpdateInput = {};
    if (data.status !== undefined) patch.status = data.status;
    if (data.outcome !== undefined) patch.outcome = data.outcome;
    if (data.outcomeNotes !== undefined) patch.outcomeNotes = data.outcomeNotes;
    if (data.feedbackFromBroker !== undefined) patch.feedbackFromBroker = data.feedbackFromBroker;
    if (data.scheduledAt !== undefined) patch.scheduledAt = data.scheduledAt;
    if (data.durationMinutes !== undefined) patch.durationMinutes = data.durationMinutes;
    if (data.status === 'CANCELLED') {
      patch.cancelledAt = new Date();
      patch.cancelReason = data.cancelReason ?? null;
    }

    const row = await prisma.visit.update({ where: { id }, data: patch, select: SUMMARY_SELECT });

    // Efeitos no funil: resultado registrado tem prioridade; senão, "realizada".
    if (data.outcome && STAGE_BY_OUTCOME[data.outcome]) {
      await this.advanceLeadStage(organizationId, owned.leadId, STAGE_BY_OUTCOME[data.outcome]!, true);
    } else if (data.status === 'COMPLETED') {
      await this.advanceLeadStage(organizationId, owned.leadId, 'VISIT_DONE');
    }
    return flatten(row);
  }

  /**
   * Avança o lead para `stage` marcando o último contato. Por padrão só avança
   * (não retrocede) na ordem do funil; `force` permite mudar para qualquer estágio
   * (usado por resultados como "não interessado" → COLD).
   */
  private async advanceLeadStage(
    organizationId: string,
    leadId: string,
    stage: LeadStage,
    force = false,
  ): Promise<void> {
    const lead = await prisma.lead.findFirst({
      where: { id: leadId, organizationId, deletedAt: null },
      select: { stage: true },
    });
    if (!lead) return;
    if (!force && FUNNEL_ORDER[lead.stage] >= FUNNEL_ORDER[stage]) return;
    await prisma.lead.update({
      where: { id: leadId },
      data: { stage, lastContactAt: new Date() },
    });
  }
}

/** Ordem linear do funil para decidir avanço (WON/LOST/COLD ficam altos p/ não regredir). */
const FUNNEL_ORDER: Record<LeadStage, number> = {
  NEW: 0,
  CONTACTED: 1,
  QUALIFIED: 2,
  PROPOSAL: 3,
  VISIT_SCHEDULED: 4,
  VISIT_DONE: 5,
  NEGOTIATING: 6,
  WON: 7,
  LOST: 7,
  COLD: 7,
};
