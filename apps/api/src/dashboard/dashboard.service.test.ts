import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  propCount: vi.fn(),
  propGroupBy: vi.fn(),
  leadCount: vi.fn(),
  leadGroupBy: vi.fn(),
  docCount: vi.fn(),
  convCount: vi.fn(),
  msgCount: vi.fn(),
}));

vi.mock('@imobia/database', () => ({
  prisma: {
    property: { count: m.propCount, groupBy: m.propGroupBy },
    lead: { count: m.leadCount, groupBy: m.leadGroupBy },
    document: { count: m.docCount },
    conversation: { count: m.convCount },
    message: { count: m.msgCount },
  },
  LeadStage: { WON: 'WON', LOST: 'LOST', COLD: 'COLD' },
}));

import { DashboardService } from './dashboard.service';

const c = (n: number) => ({ _count: { _all: n } });

describe('DashboardService.overview', () => {
  let service: DashboardService;
  beforeEach(() => {
    Object.values(m).forEach((fn) => fn.mockReset());
    service = new DashboardService();
  });

  it('agrega imóveis, funil de leads e acervo escopados na organização', async () => {
    m.propCount.mockResolvedValue(10);
    m.docCount.mockResolvedValue(3);
    m.leadCount.mockResolvedValue(8);
    // conversation.count é chamado 3x na ordem: total, ativas, handovers
    m.convCount.mockResolvedValueOnce(5).mockResolvedValueOnce(3).mockResolvedValueOnce(1);
    m.msgCount.mockResolvedValue(8); // respostas da IA
    // groupBy é chamado 3x (status, purpose, stage) e source — controlamos por ordem via mockImplementation
    m.propGroupBy
      .mockResolvedValueOnce([
        { status: 'AVAILABLE', ...c(7) },
        { status: 'SOLD', ...c(3) },
      ])
      .mockResolvedValueOnce([{ purpose: 'SALE', ...c(6) }, { purpose: 'RENT', ...c(4) }]);
    m.leadGroupBy
      .mockResolvedValueOnce([
        { stage: 'NEW', ...c(4) },
        { stage: 'WON', ...c(2) },
        { stage: 'LOST', ...c(1) },
        { stage: 'COLD', ...c(1) },
      ])
      .mockResolvedValueOnce([
        { source: 'site', ...c(5) },
        { source: 'whatsapp', ...c(2) },
        { source: null, ...c(1) },
      ]);

    const res = await service.overview('org-1');

    // todas as queries filtram por organizationId
    expect(m.propCount).toHaveBeenCalledWith({ where: { organizationId: 'org-1', deletedAt: null } });
    expect(m.docCount).toHaveBeenCalledWith({ where: { organizationId: 'org-1', deletedAt: null } });

    expect(res.properties.total).toBe(10);
    expect(res.properties.byStatus).toEqual({ AVAILABLE: 7, SOLD: 3 });
    expect(res.properties.byPurpose).toEqual({ SALE: 6, RENT: 4 });

    expect(res.leads.total).toBe(8);
    expect(res.leads.byStage).toMatchObject({ NEW: 4, WON: 2, LOST: 1, COLD: 1 });
    expect(res.leads.won).toBe(2);
    expect(res.leads.archived).toBe(2); // LOST + COLD
    expect(res.leads.conversionRate).toBeCloseTo(2 / 8);
    expect(res.leads.topSources[0]).toEqual({ source: 'site', count: 5 });
    expect(res.leads.topSources.find((s) => s.source === null)).toBeUndefined();

    expect(res.documents.total).toBe(3);
    expect(res.attendance).toEqual({
      conversations: 5,
      activeConversations: 3,
      handovers: 1,
      aiReplies: 8,
    });
  });

  it('conversionRate = 0 quando não há leads', async () => {
    m.propCount.mockResolvedValue(0);
    m.docCount.mockResolvedValue(0);
    m.leadCount.mockResolvedValue(0);
    m.convCount.mockResolvedValue(0);
    m.msgCount.mockResolvedValue(0);
    m.propGroupBy.mockResolvedValue([]);
    m.leadGroupBy.mockResolvedValue([]);

    const res = await service.overview('org-1');
    expect(res.leads.conversionRate).toBe(0);
    expect(res.leads.topSources).toEqual([]);
  });
});
