import { Injectable } from '@nestjs/common';
import { LeadStage, prisma } from '@imobia/database';
import type { DashboardOverview } from '@imobia/shared';

const countByToRecord = <R extends { _count: { _all: number } }>(
  rows: R[],
  key: (row: R) => string | null,
): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const row of rows) {
    const k = key(row);
    if (k != null) out[k] = row._count._all;
  }
  return out;
};

@Injectable()
export class DashboardService {
  /** Agregações da organização para o painel (multi-tenant, read-only). */
  async overview(organizationId: string): Promise<DashboardOverview> {
    const propWhere = { organizationId, deletedAt: null };
    const leadWhere = { organizationId, deletedAt: null };

    const [
      propTotal,
      propByStatus,
      propByPurpose,
      leadTotal,
      leadByStage,
      leadBySource,
      docTotal,
      conversations,
      activeConversations,
      handovers,
      aiReplies,
    ] = await Promise.all([
      prisma.property.count({ where: propWhere }),
      prisma.property.groupBy({ by: ['status'], where: propWhere, _count: { _all: true } }),
      prisma.property.groupBy({ by: ['purpose'], where: propWhere, _count: { _all: true } }),
      prisma.lead.count({ where: leadWhere }),
      prisma.lead.groupBy({ by: ['stage'], where: leadWhere, _count: { _all: true } }),
      prisma.lead.groupBy({ by: ['source'], where: leadWhere, _count: { _all: true } }),
      prisma.document.count({ where: { organizationId, deletedAt: null } }),
      prisma.conversation.count({ where: { organizationId } }),
      prisma.conversation.count({ where: { organizationId, status: 'ACTIVE' } }),
      prisma.conversation.count({ where: { organizationId, handoverToHuman: true } }),
      prisma.message.count({
        where: { conversation: { organizationId }, direction: 'OUTBOUND', sentBy: 'AI' },
      }),
    ]);

    const byStage = countByToRecord(leadByStage, (r) => r.stage);
    const won = byStage[LeadStage.WON] ?? 0;
    const archived = (byStage[LeadStage.LOST] ?? 0) + (byStage[LeadStage.COLD] ?? 0);

    const topSources = leadBySource
      .filter((r) => r.source)
      .map((r) => ({ source: r.source as string, count: r._count._all }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      properties: {
        total: propTotal,
        byStatus: countByToRecord(propByStatus, (r) => r.status),
        byPurpose: countByToRecord(propByPurpose, (r) => r.purpose),
      },
      leads: {
        total: leadTotal,
        byStage,
        won,
        archived,
        conversionRate: leadTotal > 0 ? won / leadTotal : 0,
        topSources,
      },
      documents: { total: docTotal },
      attendance: { conversations, activeConversations, handovers, aiReplies },
    };
  }
}
