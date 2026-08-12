import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ToolContext } from '@imobia/ai';

const m = vi.hoisted(() => ({
  propFindMany: vi.fn(),
  propFindFirst: vi.fn(),
  convUpdate: vi.fn(),
  leadFindFirst: vi.fn(),
  leadUpdate: vi.fn(),
  interestUpsert: vi.fn(),
}));

// Mock do @imobia/database: prisma + enums (o barrel do @imobia/shared avalia
// z.nativeEnum(...) no import, então precisamos expor os enums usados lá).
vi.mock('@imobia/database', () => ({
  prisma: {
    property: { findMany: m.propFindMany, findFirst: m.propFindFirst },
    conversation: { update: m.convUpdate },
    lead: { findFirst: m.leadFindFirst, update: m.leadUpdate },
    leadInterest: { upsert: m.interestUpsert },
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
import { recordInterestTool } from './record-interest.tool';
import { scheduleVisitTool } from './schedule-visit.tool';
import { updateProfileTool } from './update-profile.tool';

const ctx: ToolContext = { organizationId: 'org-1', leadId: 'lead-1', conversationId: 'conv-1' };

describe('tools do agente', () => {
  beforeEach(() => {
    Object.values(m).forEach((fn) => fn.mockReset());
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

    it('maxPriceBRL vira teto em centavos (venda OU locação) dentro do AND', async () => {
      m.propFindMany.mockResolvedValue([]);
      await propertySearchTool.execute({ maxPriceBRL: 5000 }, ctx);
      const where = m.propFindMany.mock.calls[0]![0].where as { AND?: Array<{ OR?: unknown[] }> };
      expect(where.AND?.[0]?.OR).toEqual([
        { salePriceCents: { lte: 500000n } },
        { rentPriceCents: { lte: 500000n } },
      ]);
    });

    it('query faz busca livre (OR em título/descrição/bairro/cidade/código)', async () => {
      m.propFindMany.mockResolvedValue([]);
      await propertySearchTool.execute({ query: 'Aurora' }, ctx);
      const where = m.propFindMany.mock.calls[0]![0].where as {
        AND?: Array<{ OR?: Array<Record<string, unknown>> }>;
      };
      const or = where.AND?.[0]?.OR ?? [];
      expect(or).toContainEqual({ title: { contains: 'Aurora', mode: 'insensitive' } });
      expect(or.some((c) => 'internalCode' in c)).toBe(true);
    });
  });

  describe('propertyDetailTool', () => {
    it('acha por código exato, escopado na org', async () => {
      m.propFindFirst.mockResolvedValue({
        internalCode: 'AP-0001', title: 'Apto Centro', status: 'AVAILABLE',
        neighborhood: 'Centro', city: 'Londrina', state: 'PR', bedrooms: 2, salePriceCents: 32000000n,
      });
      const out = await propertyDetailTool.execute({ query: 'AP-0001' }, ctx);
      const where = m.propFindFirst.mock.calls[0]![0].where as Record<string, unknown>;
      expect(where.organizationId).toBe('org-1'); // escopo do ctx
      expect(where.internalCode).toEqual({ equals: 'AP-0001', mode: 'insensitive' });
      expect(out).toContain('Apto Centro');
    });

    it('acha por NOME quando não é código (1 resultado)', async () => {
      m.propFindFirst.mockResolvedValue(null); // não casa como código
      m.propFindMany.mockResolvedValue([
        { internalCode: 'AP-0002', title: 'Residencial Aurora', status: 'AVAILABLE', neighborhood: 'Gleba', city: 'Londrina', state: 'PR', bedrooms: 3 },
      ]);
      const out = await propertyDetailTool.execute({ query: 'Aurora' }, ctx);
      expect(out).toContain('Residencial Aurora');
    });

    it('desambigua quando o nome casa com vários (mesmo prédio)', async () => {
      m.propFindFirst.mockResolvedValue(null);
      m.propFindMany.mockResolvedValue([
        { internalCode: 'AP-01', title: 'Ed. Aurora ap 101', status: 'AVAILABLE', neighborhood: 'Gleba', city: 'Londrina', state: 'PR', bedrooms: 2, salePriceCents: 30000000n },
        { internalCode: 'AP-02', title: 'Ed. Aurora ap 202', status: 'AVAILABLE', neighborhood: 'Gleba', city: 'Londrina', state: 'PR', bedrooms: 3, salePriceCents: 40000000n },
      ]);
      const out = await propertyDetailTool.execute({ query: 'Aurora' }, ctx);
      expect(out).toMatch(/escolher/i);
      expect(out).toContain('AP-01');
      expect(out).toContain('AP-02');
    });

    it('nada encontrado por código nem nome', async () => {
      m.propFindFirst.mockResolvedValue(null);
      m.propFindMany.mockResolvedValue([]);
      expect(await propertyDetailTool.execute({ query: 'zzz' }, ctx)).toMatch(/não encontrado/i);
    });

    it('imóvel por código não disponível é sinalizado', async () => {
      m.propFindFirst.mockResolvedValue({ title: 'Casa', status: 'SOLD', neighborhood: 'X', city: 'Y', state: 'SP' });
      expect(await propertyDetailTool.execute({ query: 'CA-1' }, ctx)).toMatch(/não está mais disponível/i);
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

  describe('updateProfileTool (memória do lead §4.3.4)', () => {
    it('mescla no profile do lead do ctx e recalcula o score; ignora lead dos args', async () => {
      m.leadFindFirst.mockResolvedValue({ profile: { purpose: 'buy' } });
      m.leadUpdate.mockResolvedValue({});
      const out = await updateProfileTool.execute(
        { leadId: 'lead-VITIMA', budgetMaxBRL: 500000, minBedrooms: 3, regionsOfInterest: ['Centro'], urgency: 'high' },
        ctx,
      );
      // escopo do ctx, nunca dos args
      expect(m.leadFindFirst.mock.calls[0]![0].where).toMatchObject({ id: 'lead-1', organizationId: 'org-1' });
      const data = m.leadUpdate.mock.calls[0]![0].data as { profile: Record<string, unknown>; qualificationScore: number };
      expect(data.profile).toMatchObject({
        purpose: 'buy',
        budgetMaxCents: 50000000,
        minBedrooms: 3,
        regionsOfInterest: ['Centro'],
        urgency: 'high',
      });
      // 15(purpose)+25(budget)+10(bedrooms)+20(regions)+30(urgency high) = 100
      expect(data.qualificationScore).toBe(100);
      expect(out).toMatch(/perfil atualizado/i);
    });

    it('lead inexistente na org não atualiza', async () => {
      m.leadFindFirst.mockResolvedValue(null);
      await updateProfileTool.execute({ urgency: 'low' }, ctx);
      expect(m.leadUpdate).not.toHaveBeenCalled();
    });
  });

  describe('recordInterestTool (§4.3.3)', () => {
    it('valida o imóvel na org e faz upsert do interesse pelo ctx.leadId', async () => {
      m.propFindFirst.mockResolvedValue({ id: 'prop-9', title: 'Apto Itaim' });
      m.interestUpsert.mockResolvedValue({});
      const out = await recordInterestTool.execute({ internalCode: 'AP1', level: 'REQUESTED_VISIT' }, ctx);
      expect(m.propFindFirst.mock.calls[0]![0].where).toMatchObject({ organizationId: 'org-1', internalCode: 'AP1' });
      const arg = m.interestUpsert.mock.calls[0]![0] as { where: unknown; create: Record<string, unknown> };
      expect(arg.where).toEqual({ leadId_propertyId: { leadId: 'lead-1', propertyId: 'prop-9' } });
      expect(arg.create).toMatchObject({ leadId: 'lead-1', propertyId: 'prop-9', interest: 'REQUESTED_VISIT' });
      expect(out).toContain('Apto Itaim');
    });

    it('imóvel inexistente não registra interesse', async () => {
      m.propFindFirst.mockResolvedValue(null);
      await recordInterestTool.execute({ internalCode: 'X' }, ctx);
      expect(m.interestUpsert).not.toHaveBeenCalled();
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
