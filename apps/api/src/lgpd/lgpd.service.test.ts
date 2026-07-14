import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditService } from '../audit/audit.service';

const m = vi.hoisted(() => ({
  leadFindFirst: vi.fn(),
  leadUpdate: vi.fn(),
  convFindMany: vi.fn(),
  visitFindMany: vi.fn(),
  docFindMany: vi.fn(),
  docUpdateMany: vi.fn(),
  interestFindMany: vi.fn(),
  msgUpdateMany: vi.fn(),
  auditFindMany: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock('@imobia/database', () => ({
  prisma: {
    lead: { findFirst: m.leadFindFirst, update: m.leadUpdate },
    conversation: { findMany: m.convFindMany },
    visit: { findMany: m.visitFindMany },
    document: { findMany: m.docFindMany, updateMany: m.docUpdateMany },
    leadInterest: { findMany: m.interestFindMany },
    message: { updateMany: m.msgUpdateMany },
    auditLog: { findMany: m.auditFindMany },
    $transaction: m.transaction,
  },
}));

import { LgpdService } from './lgpd.service';

const audit = { log: vi.fn() } as unknown as AuditService;

describe('LgpdService', () => {
  let service: LgpdService;
  beforeEach(() => {
    Object.values(m).forEach((fn) => fn.mockReset());
    (audit.log as ReturnType<typeof vi.fn>).mockReset();
    service = new LgpdService(audit);
  });

  const lead = {
    id: 'lead-1',
    name: 'João',
    email: 'j@x.com',
    phoneE164: '+5543999998888',
    stage: 'NEW',
    temperature: 'WARM',
    source: 'site',
    profile: { purpose: 'buy' },
    qualificationScore: 50,
    consentGivenAt: null,
    createdAt: new Date('2026-07-01T00:00:00Z'),
  };

  it('export: 404 quando o lead não é da organização', async () => {
    m.leadFindFirst.mockResolvedValue(null);
    await expect(service.exportLead('org-1', 'x')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('export: monta o pacote com conversas/visitas/docs e audita (telefone mascarado)', async () => {
    m.leadFindFirst.mockResolvedValue(lead);
    m.convFindMany.mockResolvedValue([
      {
        whatsappAccountId: 'wa-1',
        messages: [
          {
            direction: 'INBOUND',
            sentBy: 'SYSTEM',
            content: 'oi',
            sentAt: new Date('2026-07-02T10:00:00Z'),
            channel: 'WHATSAPP',
          },
        ],
      },
    ]);
    m.visitFindMany.mockResolvedValue([
      { scheduledAt: new Date('2026-07-05T14:00:00Z'), status: 'SCHEDULED', outcome: null, outcomeNotes: null },
    ]);
    m.docFindMany.mockResolvedValue([
      { title: 'RG', category: 'IDENTITY', fileName: 'rg.pdf', mimeType: 'application/pdf', createdAt: new Date() },
    ]);
    m.interestFindMany.mockResolvedValue([
      { interest: 'SHOWN', createdAt: new Date(), property: { title: 'Apê Centro' } },
    ]);

    const res = await service.exportLead('org-1', 'lead-1', 'user-9');
    expect(res.lead.name).toBe('João');
    expect(res.conversations[0]!.messages[0]!.content).toBe('oi');
    expect(res.visits).toHaveLength(1);
    expect(res.documents[0]!.title).toBe('RG');
    expect(res.interests[0]!.property).toBe('Apê Centro');

    expect(audit.log).toHaveBeenCalledTimes(1);
    const entry = (audit.log as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(entry.action).toBe('data.exported');
    expect(entry.entityId).toBe('lead-1');
    // não vaza telefone em claro no log
    expect(String(entry.metadata.leadPhone)).not.toContain('999998888');
  });

  it('erase: anonimiza PII, apaga conteúdo das mensagens, soft-deleta docs e audita', async () => {
    m.leadFindFirst.mockResolvedValue(lead);
    m.msgUpdateMany.mockResolvedValue({ count: 3 });
    m.docUpdateMany.mockResolvedValue({ count: 1 });
    m.leadUpdate.mockResolvedValue({});
    m.transaction.mockResolvedValue([{ count: 3 }, { count: 1 }, {}]);

    const res = await service.eraseLead('org-1', 'lead-1', 'user-9');
    expect(res).toEqual({ erased: true });

    // mensagens receberam o tombstone
    const msgArg = m.msgUpdateMany.mock.calls[0]![0];
    expect(msgArg.where).toMatchObject({ conversation: { leadId: 'lead-1', organizationId: 'org-1' } });
    expect(String(msgArg.data.content)).toMatch(/removido/i);

    // lead anonimizado (nome/email nulos, telefone tokenizado único, soft delete)
    const leadArg = m.leadUpdate.mock.calls[0]![0];
    expect(leadArg.data.name).toBeNull();
    expect(leadArg.data.email).toBeNull();
    expect(leadArg.data.phoneE164).toBe('anon:lead-1');
    expect(leadArg.data.deletedAt).toBeInstanceOf(Date);
    expect(leadArg.data.optOutAt).toBeInstanceOf(Date);

    expect(m.docUpdateMany).toHaveBeenCalled();
    const entry = (audit.log as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(entry.action).toBe('data.erased');
  });

  it('auditTrail: escopa por org e achata o autor', async () => {
    m.auditFindMany.mockResolvedValue([
      {
        id: 'a1',
        action: 'data.exported',
        entityType: 'lead',
        entityId: 'lead-1',
        metadata: {},
        createdAt: new Date('2026-07-10T00:00:00Z'),
        user: { name: 'Ana' },
      },
    ]);
    const res = await service.auditTrail('org-1');
    expect(m.auditFindMany.mock.calls[0]![0].where).toEqual({ organizationId: 'org-1' });
    expect(res[0]).toMatchObject({ action: 'data.exported', actor: 'Ana' });
    expect(typeof res[0]!.createdAt).toBe('string');
  });
});
