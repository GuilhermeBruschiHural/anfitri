import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UpdateBrokerData } from '@imobia/shared';

const m = vi.hoisted(() => ({
  brokerFindFirst: vi.fn(),
  brokerUpdate: vi.fn(),
  leadCount: vi.fn(),
  visitCount: vi.fn(),
}));

vi.mock('@imobia/database', () => ({
  prisma: {
    broker: { findFirst: m.brokerFindFirst, update: m.brokerUpdate },
    lead: { count: m.leadCount },
    visit: { count: m.visitCount },
  },
}));

import { BrokerService } from './broker.service';

const brokerRow = {
  id: 'brk-1',
  userId: 'user-1',
  creci: 'CRECI-PR 1',
  bio: 'Corretor',
  specialties: ['alto-padrão'],
  acceptsNewLeads: true,
  leadCapacity: 50,
  visitDurationMinutes: 60,
  bufferMinutes: 30,
  user: { name: 'Ana', email: 'ana@x.com', role: 'BROKER' },
};

describe('BrokerService', () => {
  let service: BrokerService;
  beforeEach(() => {
    Object.values(m).forEach((fn) => fn.mockReset());
    service = new BrokerService();
  });

  it('profile: 404 quando o corretor não é da org', async () => {
    m.brokerFindFirst.mockResolvedValue(null);
    await expect(service.profile('org-1', 'x')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('profile: monta perfil + estatísticas ao vivo escopadas na org', async () => {
    m.brokerFindFirst.mockResolvedValue(brokerRow);
    // ordem: totalLeads, activeLeads, visitsCompleted, dealsWon
    m.leadCount.mockResolvedValueOnce(12).mockResolvedValueOnce(7).mockResolvedValueOnce(3);
    m.visitCount.mockResolvedValue(5);

    const res = await service.profile('org-1', 'brk-1');
    expect(res).toMatchObject({
      id: 'brk-1',
      name: 'Ana',
      role: 'BROKER',
      creci: 'CRECI-PR 1',
      specialties: ['alto-padrão'],
    });
    expect(res.stats).toEqual({ totalLeads: 12, activeLeads: 7, visitsCompleted: 5, dealsWon: 3 });
    // todas as contagens escopam por org + broker
    expect(m.leadCount.mock.calls[0]![0].where).toMatchObject({
      organizationId: 'org-1',
      brokerId: 'brk-1',
    });
    expect(m.visitCount.mock.calls[0]![0].where).toMatchObject({
      organizationId: 'org-1',
      brokerId: 'brk-1',
      status: 'COMPLETED',
    });
  });

  it('update: 404 quando o corretor não é da org (não atualiza)', async () => {
    m.brokerFindFirst.mockResolvedValue(null);
    await expect(
      service.update('org-1', 'x', { bio: 'nova' } as UpdateBrokerData),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(m.brokerUpdate).not.toHaveBeenCalled();
  });

  it('update: aplica só os campos informados e retorna o perfil atualizado', async () => {
    m.brokerFindFirst
      .mockResolvedValueOnce({ id: 'brk-1' }) // owned check
      .mockResolvedValueOnce(brokerRow); // profile() após update
    m.brokerUpdate.mockResolvedValue({});
    m.leadCount.mockResolvedValue(0);
    m.visitCount.mockResolvedValue(0);

    await service.update('org-1', 'brk-1', {
      specialties: ['comercial'],
      acceptsNewLeads: false,
    } as UpdateBrokerData);
    const data = m.brokerUpdate.mock.calls[0]![0].data as Record<string, unknown>;
    expect(data.specialties).toEqual(['comercial']);
    expect(data.acceptsNewLeads).toBe(false);
    // campos não enviados não entram como chave definida
    expect(data.leadCapacity).toBeUndefined();
  });

  it('brokerIdForUser: resolve o Broker.id pelo User.id', async () => {
    m.brokerFindFirst.mockResolvedValue({ id: 'brk-9' });
    expect(await service.brokerIdForUser('org-1', 'user-9')).toBe('brk-9');
    m.brokerFindFirst.mockResolvedValue(null);
    expect(await service.brokerIdForUser('org-1', 'ghost')).toBeNull();
  });
});
