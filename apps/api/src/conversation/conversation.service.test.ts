import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  leadFindFirst: vi.fn(),
  msgFindMany: vi.fn(),
  msgCreate: vi.fn(),
  convFindFirst: vi.fn(),
  convCreate: vi.fn(),
  convUpdate: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock('@imobia/database', () => ({
  prisma: {
    lead: { findFirst: m.leadFindFirst },
    message: { findMany: m.msgFindMany, create: m.msgCreate },
    conversation: { findFirst: m.convFindFirst, create: m.convCreate, update: m.convUpdate },
    $transaction: m.transaction,
  },
  Prisma: {},
}));

import { ConversationService } from './conversation.service';

const msgRow = (over: Record<string, unknown> = {}) => ({
  id: 'msg-1',
  direction: 'OUTBOUND',
  channel: 'INTERNAL',
  type: 'TEXT',
  content: 'oi',
  sentBy: 'HUMAN',
  sentAt: new Date('2026-07-01T10:00:00Z'),
  user: { name: 'Ana' },
  ...over,
});

describe('ConversationService', () => {
  let service: ConversationService;
  beforeEach(() => {
    Object.values(m).forEach((fn) => fn.mockReset());
    service = new ConversationService();
  });

  it('timeline: 404 quando o lead não é visível', async () => {
    m.leadFindFirst.mockResolvedValue(null);
    await expect(service.timelineForLead('org-1', 'lead-x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(m.msgFindMany).not.toHaveBeenCalled();
  });

  it('timeline: aplica escopo do corretor no where do lead', async () => {
    m.leadFindFirst.mockResolvedValue({ id: 'lead-1' });
    m.msgFindMany.mockResolvedValue([msgRow()]);
    const res = await service.timelineForLead('org-1', 'lead-1', 'brk-1');
    const where = m.leadFindFirst.mock.calls[0]![0].where as Record<string, unknown>;
    expect(where.brokerId).toBe('brk-1');
    expect(res[0]).toMatchObject({ id: 'msg-1', authorName: 'Ana', sentBy: 'HUMAN' });
    expect(res[0]).not.toHaveProperty('user');
    expect(typeof res[0]!.sentAt).toBe('string');
  });

  it('addNote: cria conversa interna se não existir e anexa a mensagem', async () => {
    m.leadFindFirst.mockResolvedValue({ id: 'lead-1' });
    m.convFindFirst.mockResolvedValue(null); // sem conversa interna ainda
    m.convCreate.mockResolvedValue({ id: 'conv-1' });
    m.transaction.mockResolvedValue([msgRow({ content: 'ligou pedindo 3 quartos' }), {}]);

    const res = await service.addNote('org-1', 'lead-1', 'user-1', {
      content: 'ligou pedindo 3 quartos',
      direction: 'INBOUND',
    });
    expect(m.convCreate).toHaveBeenCalledWith(
      expect.objectContaining({ data: { organizationId: 'org-1', leadId: 'lead-1' } }),
    );
    expect(res.content).toBe('ligou pedindo 3 quartos');
  });

  it('addNote: reutiliza conversa interna existente', async () => {
    m.leadFindFirst.mockResolvedValue({ id: 'lead-1' });
    m.convFindFirst.mockResolvedValue({ id: 'conv-existente' });
    m.transaction.mockResolvedValue([msgRow(), {}]);
    await service.addNote('org-1', 'lead-1', 'user-1', { content: 'x', direction: 'OUTBOUND' });
    expect(m.convCreate).not.toHaveBeenCalled();
  });

  it('attendance: reporta handover e presença de conversa de WhatsApp', async () => {
    m.leadFindFirst.mockResolvedValue({ id: 'lead-1' });
    m.convFindFirst.mockResolvedValue({ handoverToHuman: true, handoverReason: 'visita' });
    const res = await service.attendance('org-1', 'lead-1');
    expect(res).toEqual({ handoverToHuman: true, handoverReason: 'visita', hasWhatsapp: true });
    // só busca conversa de WhatsApp (whatsappAccountId não nulo)
    const where = m.convFindFirst.mock.calls[0]![0].where as Record<string, unknown>;
    expect(where).toMatchObject({ organizationId: 'org-1', leadId: 'lead-1' });
    expect(where.whatsappAccountId).toEqual({ not: null });
  });

  it('attendance: sem conversa de WhatsApp → hasWhatsapp=false, IA padrão', async () => {
    m.leadFindFirst.mockResolvedValue({ id: 'lead-1' });
    m.convFindFirst.mockResolvedValue(null);
    const res = await service.attendance('org-1', 'lead-1');
    expect(res).toEqual({ handoverToHuman: false, handoverReason: null, hasWhatsapp: false });
  });

  it('setHandover(true): pausa a IA marcando handover na conversa de WhatsApp', async () => {
    m.leadFindFirst.mockResolvedValue({ id: 'lead-1' });
    m.convFindFirst.mockResolvedValue({ id: 'conv-wa' });
    m.convUpdate.mockResolvedValue({});
    const ok = await service.setHandover('org-1', 'lead-1', true);
    expect(ok).toBe(true);
    const arg = m.convUpdate.mock.calls[0]![0] as { where: unknown; data: Record<string, unknown> };
    expect(arg.where).toEqual({ id: 'conv-wa' });
    expect(arg.data.handoverToHuman).toBe(true);
    expect(arg.data.handoverAt).toBeInstanceOf(Date);
  });

  it('setHandover(false): devolve para a IA, limpando handover', async () => {
    m.leadFindFirst.mockResolvedValue({ id: 'lead-1' });
    m.convFindFirst.mockResolvedValue({ id: 'conv-wa' });
    m.convUpdate.mockResolvedValue({});
    await service.setHandover('org-1', 'lead-1', false);
    const data = (m.convUpdate.mock.calls[0]![0] as { data: Record<string, unknown> }).data;
    expect(data).toMatchObject({ handoverToHuman: false, handoverAt: null, handoverReason: null });
  });

  it('setHandover: retorna false quando o lead não tem conversa de WhatsApp', async () => {
    m.leadFindFirst.mockResolvedValue({ id: 'lead-1' });
    m.convFindFirst.mockResolvedValue(null);
    const ok = await service.setHandover('org-1', 'lead-1', true);
    expect(ok).toBe(false);
    expect(m.convUpdate).not.toHaveBeenCalled();
  });

  it('setHandover: 404 quando o lead não é visível (respeita escopo)', async () => {
    m.leadFindFirst.mockResolvedValue(null);
    await expect(service.setHandover('org-1', 'lead-x', true, 'brk-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(m.convUpdate).not.toHaveBeenCalled();
  });

  it('appendMessage: usa transação (mensagem + contadores)', async () => {
    m.transaction.mockResolvedValue([msgRow(), {}]);
    await service.appendMessage('conv-1', {
      direction: 'INBOUND',
      channel: 'WHATSAPP',
      type: 'TEXT',
      content: 'oi',
      sentBy: 'AI',
    });
    expect(m.transaction).toHaveBeenCalledTimes(1);
  });
});
