import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreateVisitData, UpdateVisitData } from '@imobia/shared';

const m = vi.hoisted(() => ({
  visitFindMany: vi.fn(),
  visitFindFirst: vi.fn(),
  visitCreate: vi.fn(),
  visitUpdate: vi.fn(),
  leadFindFirst: vi.fn(),
  leadUpdate: vi.fn(),
  propFindFirst: vi.fn(),
  brokerFindFirst: vi.fn(),
}));

vi.mock('@imobia/database', () => ({
  prisma: {
    visit: {
      findMany: m.visitFindMany,
      findFirst: m.visitFindFirst,
      create: m.visitCreate,
      update: m.visitUpdate,
    },
    lead: { findFirst: m.leadFindFirst, update: m.leadUpdate },
    property: { findFirst: m.propFindFirst },
    broker: { findFirst: m.brokerFindFirst },
  },
  Prisma: {},
}));

import { VisitService } from './visit.service';

const visitRow = (over: Record<string, unknown> = {}) => ({
  id: 'visit-1',
  scheduledAt: new Date('2026-07-15T14:00:00Z'),
  durationMinutes: 60,
  status: 'SCHEDULED',
  outcome: null,
  outcomeNotes: null,
  feedbackFromBroker: null,
  createdAt: new Date('2026-07-10T00:00:00Z'),
  lead: { id: 'lead-1', name: 'João', phoneE164: '+5543999990000' },
  property: { id: 'prop-1', title: 'Apê Centro', internalCode: 'AP-1' },
  broker: { id: 'brk-1', user: { name: 'Ana' } },
  ...over,
});

describe('VisitService', () => {
  let service: VisitService;
  beforeEach(() => {
    Object.values(m).forEach((fn) => fn.mockReset());
    service = new VisitService();
  });

  it('list: escopa por org + corretor e achata lead/imóvel/corretor', async () => {
    m.visitFindMany.mockResolvedValue([visitRow()]);
    const res = await service.list('org-1', { status: 'SCHEDULED' as never }, 'brk-1');
    const where = m.visitFindMany.mock.calls[0]![0].where as Record<string, unknown>;
    expect(where.organizationId).toBe('org-1');
    expect(where.brokerId).toBe('brk-1');
    expect(where.status).toBe('SCHEDULED');
    expect(res[0]).toMatchObject({
      id: 'visit-1',
      leadName: 'João',
      propertyTitle: 'Apê Centro',
      brokerName: 'Ana',
    });
    expect(typeof res[0]!.scheduledAt).toBe('string');
    expect(res[0]).not.toHaveProperty('lead');
  });

  it('list: OWNER (sem restrição) aplica filtro de corretor e intervalo de datas', async () => {
    m.visitFindMany.mockResolvedValue([]);
    const from = new Date('2026-07-01');
    const to = new Date('2026-07-31');
    await service.list('org-1', { brokerId: 'brk-9', from, to } as never);
    const where = m.visitFindMany.mock.calls[0]![0].where as Record<string, unknown>;
    expect(where.brokerId).toBe('brk-9');
    expect(where.scheduledAt).toEqual({ gte: from, lte: to });
  });

  const createData: CreateVisitData = {
    leadId: 'lead-1',
    propertyId: 'prop-1',
    brokerId: undefined,
    scheduledAt: new Date('2026-07-15T14:00:00Z'),
    durationMinutes: 60,
  };

  it('create: valida vínculos, usa o corretor fallback e avança o lead p/ VISIT_SCHEDULED', async () => {
    m.leadFindFirst.mockResolvedValue({ id: 'lead-1', stage: 'NEW' });
    m.propFindFirst.mockResolvedValue({ id: 'prop-1' });
    m.brokerFindFirst.mockResolvedValue({ id: 'brk-1' });
    m.visitCreate.mockResolvedValue({ id: 'visit-1' });
    m.leadUpdate.mockResolvedValue({});

    const res = await service.create('org-1', createData, 'brk-1');
    expect(res).toEqual({ id: 'visit-1' });
    expect(m.visitCreate.mock.calls[0]![0].data.brokerId).toBe('brk-1');
    // NEW < VISIT_SCHEDULED → avança
    expect(m.leadUpdate.mock.calls[0]![0].data.stage).toBe('VISIT_SCHEDULED');
  });

  it('create: 400 quando não há corretor (nem no corpo nem fallback)', async () => {
    await expect(service.create('org-1', createData)).rejects.toBeInstanceOf(BadRequestException);
    expect(m.visitCreate).not.toHaveBeenCalled();
  });

  it('create: 400 quando o lead não é da organização', async () => {
    m.leadFindFirst.mockResolvedValue(null);
    m.propFindFirst.mockResolvedValue({ id: 'prop-1' });
    m.brokerFindFirst.mockResolvedValue({ id: 'brk-1' });
    await expect(service.create('org-1', createData, 'brk-1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(m.visitCreate).not.toHaveBeenCalled();
  });

  it('update: 404 quando a visita não é visível', async () => {
    m.visitFindFirst.mockResolvedValue(null);
    await expect(
      service.update('org-1', 'x', { status: 'CONFIRMED' } as UpdateVisitData),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('update: resultado CLOSED_DEAL move o lead para WON (force)', async () => {
    m.visitFindFirst.mockResolvedValue({ id: 'visit-1', leadId: 'lead-1' });
    m.visitUpdate.mockResolvedValue(visitRow({ status: 'COMPLETED', outcome: 'CLOSED_DEAL' }));
    m.leadFindFirst.mockResolvedValue({ stage: 'VISIT_DONE' });
    m.leadUpdate.mockResolvedValue({});

    await service.update('org-1', 'visit-1', {
      status: 'COMPLETED',
      outcome: 'CLOSED_DEAL',
    } as UpdateVisitData);
    expect(m.leadUpdate.mock.calls[0]![0].data.stage).toBe('WON');
  });

  it('update: status COMPLETED sem outcome move o lead p/ VISIT_DONE', async () => {
    m.visitFindFirst.mockResolvedValue({ id: 'visit-1', leadId: 'lead-1' });
    m.visitUpdate.mockResolvedValue(visitRow({ status: 'COMPLETED' }));
    m.leadFindFirst.mockResolvedValue({ stage: 'QUALIFIED' });
    m.leadUpdate.mockResolvedValue({});
    await service.update('org-1', 'visit-1', { status: 'COMPLETED' } as UpdateVisitData);
    expect(m.leadUpdate.mock.calls[0]![0].data.stage).toBe('VISIT_DONE');
  });

  it('update: CANCELLED marca cancelledAt e não regride o funil', async () => {
    m.visitFindFirst.mockResolvedValue({ id: 'visit-1', leadId: 'lead-1' });
    m.visitUpdate.mockResolvedValue(visitRow({ status: 'CANCELLED' }));
    await service.update('org-1', 'visit-1', {
      status: 'CANCELLED',
      cancelReason: 'cliente desmarcou',
    } as UpdateVisitData);
    const data = m.visitUpdate.mock.calls[0]![0].data as Record<string, unknown>;
    expect(data.cancelledAt).toBeInstanceOf(Date);
    expect(data.cancelReason).toBe('cliente desmarcou');
    expect(m.leadUpdate).not.toHaveBeenCalled();
  });

  it('advanceLeadStage não retrocede: lead já WON não volta p/ VISIT_DONE', async () => {
    m.visitFindFirst.mockResolvedValue({ id: 'visit-1', leadId: 'lead-1' });
    m.visitUpdate.mockResolvedValue(visitRow({ status: 'COMPLETED' }));
    m.leadFindFirst.mockResolvedValue({ stage: 'WON' });
    await service.update('org-1', 'visit-1', { status: 'COMPLETED' } as UpdateVisitData);
    expect(m.leadUpdate).not.toHaveBeenCalled();
  });
});
