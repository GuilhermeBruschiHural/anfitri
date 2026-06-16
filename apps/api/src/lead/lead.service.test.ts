import { BadRequestException, ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreateLeadData, UpdateLeadData } from '@imobia/shared';

const m = vi.hoisted(() => {
  // Prisma.PrismaClientKnownRequestError precisa ser uma classe real p/ o `instanceof`.
  class FakeKnownRequestError extends Error {
    code: string;
    constructor(code: string) {
      super(code);
      this.code = code;
    }
  }
  return {
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    brokerFindFirst: vi.fn(),
    FakeKnownRequestError,
  };
});

vi.mock('@imobia/database', () => ({
  prisma: {
    lead: { findFirst: m.findFirst, findMany: m.findMany, create: m.create, update: m.update },
    broker: { findFirst: m.brokerFindFirst },
  },
  Prisma: { PrismaClientKnownRequestError: m.FakeKnownRequestError },
}));

import { LeadService } from './lead.service';

const baseCreate = {
  phone: '+5511999990000',
  phoneE164: '+5511999990000',
  name: 'João',
  stage: 'NEW',
  temperature: 'COLD',
} as unknown as CreateLeadData;

describe('LeadService', () => {
  let service: LeadService;
  beforeEach(() => {
    m.findFirst.mockReset();
    m.findMany.mockReset();
    m.create.mockReset();
    m.update.mockReset();
    m.brokerFindFirst.mockReset();
    service = new LeadService();
  });

  it('cria lead escopado na organização', async () => {
    m.create.mockResolvedValue({ id: 'lead-1' });
    const res = await service.create('org-1', baseCreate);
    expect(res).toEqual({ id: 'lead-1' });
    expect(m.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ organizationId: 'org-1' }) }),
    );
  });

  it('telefone duplicado vira ConflictException (P2002)', async () => {
    m.create.mockRejectedValue(new m.FakeKnownRequestError('P2002'));
    await expect(service.create('org-1', baseCreate)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejeita corretor de outra organização ao criar', async () => {
    m.brokerFindFirst.mockResolvedValue(null);
    const data = { ...baseCreate, brokerId: 'broker-x' } as CreateLeadData;
    await expect(service.create('org-1', data)).rejects.toBeInstanceOf(BadRequestException);
    expect(m.create).not.toHaveBeenCalled();
  });

  it('moveStage retorna null quando o lead não é da organização', async () => {
    m.findFirst.mockResolvedValue(null);
    const res = await service.moveStage('org-1', 'lead-x', 'PROPOSAL' as never);
    expect(res).toBeNull();
    expect(m.update).not.toHaveBeenCalled();
  });

  it('moveStage atualiza estágio e marca lastContactAt', async () => {
    m.findFirst.mockResolvedValue({ id: 'lead-1' });
    m.update.mockResolvedValue({});
    const res = await service.moveStage('org-1', 'lead-1', 'PROPOSAL' as never);
    expect(res).toEqual({ id: 'lead-1', stage: 'PROPOSAL' });
    const arg = m.update.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(arg.data.stage).toBe('PROPOSAL');
    expect(arg.data.lastContactAt).toBeInstanceOf(Date);
  });

  it('list aplica filtro de estágio e busca por texto', async () => {
    m.findMany.mockResolvedValue([
      { id: 'l1', broker: { user: { name: 'Ana' } }, name: 'João', stage: 'NEW' },
    ]);
    const res = await service.list('org-1', { stage: 'NEW' as never, q: 'joão' });
    const where = m.findMany.mock.calls[0]![0].where as Record<string, unknown>;
    expect(where.organizationId).toBe('org-1');
    expect(where.stage).toBe('NEW');
    expect(where.OR).toBeTruthy();
    expect(res[0]).toMatchObject({ id: 'l1', brokerName: 'Ana' });
    expect(res[0]).not.toHaveProperty('broker');
  });

  it('remove faz soft delete (deletedAt)', async () => {
    m.findFirst.mockResolvedValue({ id: 'lead-1' });
    m.update.mockResolvedValue({});
    const ok = await service.remove('org-1', 'lead-1');
    expect(ok).toBe(true);
    const arg = m.update.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(arg.data.deletedAt).toBeInstanceOf(Date);
  });

  it('update retorna null quando o lead não existe na organização', async () => {
    m.findFirst.mockResolvedValue(null);
    const res = await service.update('org-1', 'lead-x', {} as UpdateLeadData);
    expect(res).toBeNull();
  });
});
