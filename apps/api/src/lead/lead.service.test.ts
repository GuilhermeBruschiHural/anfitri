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
    brokerFindUnique: vi.fn(),
    FakeKnownRequestError,
  };
});

vi.mock('@imobia/database', () => ({
  prisma: {
    lead: { findFirst: m.findFirst, findMany: m.findMany, create: m.create, update: m.update },
    broker: { findFirst: m.brokerFindFirst, findUnique: m.brokerFindUnique },
  },
  Prisma: { PrismaClientKnownRequestError: m.FakeKnownRequestError },
  // o validador compartilhado (createLeadSchema) usa esses enums via z.nativeEnum
  LeadStage: {
    NEW: 'NEW',
    CONTACTED: 'CONTACTED',
    QUALIFIED: 'QUALIFIED',
    PROPOSAL: 'PROPOSAL',
    VISIT_SCHEDULED: 'VISIT_SCHEDULED',
    VISIT_DONE: 'VISIT_DONE',
    NEGOTIATING: 'NEGOTIATING',
    WON: 'WON',
    LOST: 'LOST',
    COLD: 'COLD',
  },
  LeadTemperature: { COLD: 'COLD', WARM: 'WARM', HOT: 'HOT' },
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
    m.brokerFindUnique.mockReset();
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
      { id: 'l1', broker: { user: { name: 'Ana' } }, conversations: [], name: 'João', stage: 'NEW' },
    ]);
    const res = await service.list('org-1', { stage: 'NEW' as never, q: 'joão' });
    const where = m.findMany.mock.calls[0]![0].where as Record<string, unknown>;
    expect(where.organizationId).toBe('org-1');
    expect(where.stage).toBe('NEW');
    expect(where.OR).toBeTruthy();
    expect(res[0]).toMatchObject({ id: 'l1', brokerName: 'Ana', handoverToHuman: false });
    expect(res[0]).not.toHaveProperty('broker');
    expect(res[0]).not.toHaveProperty('conversations');
  });

  it('list expõe handoverToHuman da conversa de WhatsApp e filtra por attention', async () => {
    m.findMany.mockResolvedValue([
      { id: 'l1', broker: null, conversations: [{ handoverToHuman: true }], stage: 'NEW' },
    ]);
    const res = await service.list('org-1', { attention: 'handover' as never });
    expect(res[0]!.handoverToHuman).toBe(true);
    const where = m.findMany.mock.calls[0]![0].where as Record<string, unknown>;
    expect(where.conversations).toEqual({
      some: { whatsappAccountId: { not: null }, handoverToHuman: true },
    });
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

  describe('escopo por corretor', () => {
    it('list restrito injeta brokerId no where', async () => {
      m.findMany.mockResolvedValue([]);
      await service.list('org-1', {}, 'brk-1');
      const where = m.findMany.mock.calls[0]![0].where as Record<string, unknown>;
      expect(where.brokerId).toBe('brk-1');
    });

    it('list restrito ignora o filtro brokerId da query (não dá para ver outro corretor)', async () => {
      m.findMany.mockResolvedValue([]);
      await service.list('org-1', { brokerId: 'outro' as never }, 'brk-1');
      const where = m.findMany.mock.calls[0]![0].where as Record<string, unknown>;
      expect(where.brokerId).toBe('brk-1');
    });

    it('findOne restrito a corretor não acha lead de outro → null', async () => {
      m.findFirst.mockResolvedValue(null);
      const res = await service.findOne('org-1', 'lead-x', 'brk-1');
      const where = m.findFirst.mock.calls[0]![0].where as Record<string, unknown>;
      expect(where.brokerId).toBe('brk-1');
      expect(res).toBeNull();
    });

    it('brokerIdForUser resolve o Broker.id do usuário', async () => {
      m.brokerFindUnique.mockResolvedValue({ id: 'brk-9' });
      expect(await service.brokerIdForUser('user-1')).toBe('brk-9');
      m.brokerFindUnique.mockResolvedValue(null);
      expect(await service.brokerIdForUser('user-2')).toBeNull();
    });
  });

  describe('importCsv', () => {
    it('importa válidos, pula duplicado no arquivo e reporta inválidos', async () => {
      m.create.mockResolvedValue({ id: 'x' });
      const csv =
        'nome,telefone,email\nJoao,11999990000,joao@x.com\nMaria,123,maria@x.com\nJoao2,11999990000,j2@x.com\n';
      const res = await service.importCsv('org-1', csv);
      expect(res.imported).toBe(1);
      expect(res.skipped).toBe(1); // 2ª ocorrência do mesmo telefone no arquivo
      expect(res.errors).toHaveLength(1); // telefone "123" inválido
      expect(res.errors[0]!.line).toBe(3);
    });

    it('pula telefone já existente no banco (P2002)', async () => {
      m.create.mockRejectedValue(new m.FakeKnownRequestError('P2002'));
      const res = await service.importCsv('org-1', 'telefone\n11999990000\n');
      expect(res.imported).toBe(0);
      expect(res.skipped).toBe(1);
    });

    it('rejeita CSV sem coluna de telefone', async () => {
      await expect(service.importCsv('org-1', 'nome,email\nJoao,j@x.com\n')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
