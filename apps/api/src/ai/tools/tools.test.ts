import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ToolContext } from '@imobia/ai';

const m = vi.hoisted(() => ({
  propFindMany: vi.fn(),
  propFindFirst: vi.fn(),
  convUpdate: vi.fn(),
}));

// Mock do @imobia/database: prisma + enums (o barrel do @imobia/shared avalia
// z.nativeEnum(...) no import, então precisamos expor os enums usados lá).
vi.mock('@imobia/database', () => ({
  prisma: {
    property: { findMany: m.propFindMany, findFirst: m.propFindFirst },
    conversation: { update: m.convUpdate },
  },
  Prisma: {},
  PropertyPurpose: { SALE: 'SALE', RENT: 'RENT', SEASONAL: 'SEASONAL' },
  PropertyType: { APARTMENT: 'APARTMENT', HOUSE: 'HOUSE', LAND: 'LAND', COMMERCIAL: 'COMMERCIAL' },
  PropertyStatus: { AVAILABLE: 'AVAILABLE', RESERVED: 'RESERVED', SOLD: 'SOLD', RENTED: 'RENTED' },
  PropertyCategory: { RESIDENTIAL: 'RESIDENTIAL', COMMERCIAL: 'COMMERCIAL' },
  PropertyCondition: { NEW: 'NEW', USED: 'USED' },
  StandardLevel: { STANDARD: 'STANDARD', HIGH: 'HIGH' },
  LeadStage: { NEW: 'NEW', CONTACTED: 'CONTACTED', QUALIFIED: 'QUALIFIED', PROPOSAL: 'PROPOSAL', VISIT_SCHEDULED: 'VISIT_SCHEDULED', VISIT_DONE: 'VISIT_DONE', NEGOTIATING: 'NEGOTIATING', WON: 'WON', LOST: 'LOST', COLD: 'COLD' },
  LeadTemperature: { COLD: 'COLD', WARM: 'WARM', HOT: 'HOT' },
  DocumentCategory: { CONTRACT: 'CONTRACT', DEED: 'DEED', IDENTITY: 'IDENTITY', PROOF: 'PROOF', PROPERTY_DOC: 'PROPERTY_DOC', MARKETING: 'MARKETING', OTHER: 'OTHER' },
  UserRole: { OWNER: 'OWNER', ADMIN: 'ADMIN', BROKER: 'BROKER' },
  Plan: { TRIAL: 'TRIAL', STARTER: 'STARTER', PRO: 'PRO', SCALE: 'SCALE' },
}));

import { handoverTool } from './handover.tool';
import { propertyDetailTool } from './property-detail.tool';
import { propertySearchTool } from './property-search.tool';
import { scheduleVisitTool } from './schedule-visit.tool';

const ctx: ToolContext = { organizationId: 'org-1', leadId: 'lead-1', conversationId: 'conv-1' };

describe('tools do agente', () => {
  beforeEach(() => {
    m.propFindMany.mockReset();
    m.propFindFirst.mockReset();
    m.convUpdate.mockReset();
  });

  describe('propertySearchTool', () => {
    it('escopa SEMPRE por ctx.organizationId e ignora organizationId nos args', async () => {
      m.propFindMany.mockResolvedValue([]);
      await propertySearchTool.execute(
        { organizationId: 'org-VITIMA', neighborhood: 'Itaim', minBedrooms: 3 },
        ctx,
      );
      const where = m.propFindMany.mock.calls[0]![0].where as Record<string, unknown>;
      expect(where.organizationId).toBe('org-1'); // não 'org-VITIMA'
      expect(where.status).toBe('AVAILABLE');
      expect(where.deletedAt).toBeNull();
      expect(where.neighborhood).toEqual({ contains: 'Itaim', mode: 'insensitive' });
      expect(where.bedrooms).toEqual({ gte: 3 });
    });

    it('formata os resultados e limita a 5', async () => {
      m.propFindMany.mockResolvedValue([
        { internalCode: 'AP1', title: 'Apto Itaim', neighborhood: 'Itaim', city: 'SP', bedrooms: 3, salePriceCents: 90000000n, rentPriceCents: null },
      ]);
      const out = await propertySearchTool.execute({}, ctx);
      expect(m.propFindMany.mock.calls[0]![0].take).toBe(5);
      expect(out).toContain('Apto Itaim');
      expect(out).toContain('cód. AP1');
      expect(out).toContain('R$');
    });

    it('sem resultados retorna mensagem clara', async () => {
      m.propFindMany.mockResolvedValue([]);
      expect(await propertySearchTool.execute({}, ctx)).toMatch(/nenhum imóvel/i);
    });

    it('maxPriceBRL vira teto em centavos (venda OU locação)', async () => {
      m.propFindMany.mockResolvedValue([]);
      await propertySearchTool.execute({ maxPriceBRL: 5000 }, ctx);
      const where = m.propFindMany.mock.calls[0]![0].where as { OR?: unknown[] };
      expect(where.OR).toEqual([
        { salePriceCents: { lte: 500000n } },
        { rentPriceCents: { lte: 500000n } },
      ]);
    });
  });

  describe('propertyDetailTool', () => {
    it('busca por internalCode escopado na org; imóvel inexistente', async () => {
      m.propFindFirst.mockResolvedValue(null);
      const out = await propertyDetailTool.execute({ internalCode: 'X' }, ctx);
      const where = m.propFindFirst.mock.calls[0]![0].where as Record<string, unknown>;
      expect(where.organizationId).toBe('org-1');
      expect(where.internalCode).toBe('X');
      expect(out).toMatch(/não encontrado/i);
    });

    it('imóvel não disponível é sinalizado', async () => {
      m.propFindFirst.mockResolvedValue({ title: 'Casa', status: 'SOLD', neighborhood: 'X', city: 'Y', state: 'SP' });
      expect(await propertyDetailTool.execute({ internalCode: 'X' }, ctx)).toMatch(/não está mais disponível/i);
    });
  });

  describe('scheduleVisitTool', () => {
    it('valida o imóvel na org e registra handover com a preferência', async () => {
      m.propFindFirst.mockResolvedValue({ title: 'Apto Itaim', internalCode: 'AP1', status: 'AVAILABLE' });
      m.convUpdate.mockResolvedValue({});
      const out = await scheduleVisitTool.execute(
        { internalCode: 'AP1', preferredTime: 'sábado de manhã' },
        ctx,
      );
      const pwhere = m.propFindFirst.mock.calls[0]![0].where as Record<string, unknown>;
      expect(pwhere.organizationId).toBe('org-1'); // escopo do ctx
      const arg = m.convUpdate.mock.calls[0]![0] as { where: { id: string }; data: Record<string, unknown> };
      expect(arg.where).toEqual({ id: 'conv-1' });
      expect(arg.data.handoverToHuman).toBe(true);
      expect(String(arg.data.handoverReason)).toContain('sábado de manhã');
      expect(out).toMatch(/corretor vai confirmar/i);
    });

    it('imóvel inexistente não agenda nem faz handover', async () => {
      m.propFindFirst.mockResolvedValue(null);
      const out = await scheduleVisitTool.execute({ internalCode: 'X' }, ctx);
      expect(m.convUpdate).not.toHaveBeenCalled();
      expect(out).toMatch(/não encontrei/i);
    });
  });

  describe('handoverTool', () => {
    it('marca handoverToHuman na conversa do contexto', async () => {
      m.convUpdate.mockResolvedValue({});
      await handoverTool.execute({ reason: 'cliente pediu humano' }, ctx);
      const arg = m.convUpdate.mock.calls[0]![0] as { where: { id: string }; data: Record<string, unknown> };
      expect(arg.where).toEqual({ id: 'conv-1' }); // ctx.conversationId, não os args
      expect(arg.data.handoverToHuman).toBe(true);
      expect(arg.data.handoverReason).toBe('cliente pediu humano');
      expect(arg.data.handoverAt).toBeInstanceOf(Date);
    });
  });
});
