import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { type LeadStage, Prisma, prisma } from '@imobia/database';
import {
  type CreateLeadData,
  type LeadImportSummary,
  type LeadQuery,
  type UpdateLeadData,
  createLeadSchema,
} from '@imobia/shared';
import Papa from 'papaparse';

/** Mapeia cabeçalhos amigáveis (pt-BR) do CSV para os campos do lead. */
const CSV_HEADER_MAP: Record<string, keyof CreateLeadData> = {
  nome: 'name',
  name: 'name',
  telefone: 'phone',
  celular: 'phone',
  whatsapp: 'phone',
  phone: 'phone',
  email: 'email',
  'e-mail': 'email',
  origem: 'source',
  fonte: 'source',
  source: 'source',
};

const normalizeHeader = (h: string): string =>
  h
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

const SUMMARY_SELECT = {
  id: true,
  name: true,
  email: true,
  phoneE164: true,
  stage: true,
  temperature: true,
  source: true,
  brokerId: true,
  qualificationScore: true,
  createdAt: true,
  lastContactAt: true,
  // O nome do corretor vive no User relacionado (Broker não tem `name`).
  broker: { select: { user: { select: { name: true } } } },
  // Conversa de WhatsApp (uma por lead) para expor o estado de handover no pipeline.
  conversations: {
    where: { whatsappAccountId: { not: null } },
    select: { handoverToHuman: true },
    take: 1,
  },
} satisfies Prisma.LeadSelect;

type LeadRow = Prisma.LeadGetPayload<{ select: typeof SUMMARY_SELECT }>;

/** Lead com o nome do corretor achatado e o estado de atendimento (handover). */
export type LeadSummary = Omit<LeadRow, 'broker' | 'conversations'> & {
  brokerName: string | null;
  handoverToHuman: boolean;
};

const flatten = (row: LeadRow): LeadSummary => {
  const { broker, conversations, ...rest } = row;
  return {
    ...rest,
    brokerName: broker?.user?.name ?? null,
    handoverToHuman: conversations[0]?.handoverToHuman ?? false,
  };
};

/**
 * Filtro de visibilidade por corretor. `undefined` = sem restrição (OWNER/ADMIN).
 * Qualquer outro valor restringe ao corretor (BROKER vê só os próprios leads);
 * um valor que não casa com nenhum lead (ex.: corretor sem perfil) zera a visão.
 */
const scopeWhere = (restrictBrokerId?: string): Prisma.LeadWhereInput =>
  restrictBrokerId == null ? {} : { brokerId: restrictBrokerId };

@Injectable()
export class LeadService {
  async create(organizationId: string, data: CreateLeadData): Promise<{ id: string }> {
    await this.assertBrokerInOrg(organizationId, data.brokerId);
    try {
      return await prisma.lead.create({
        data: { ...data, organizationId },
        select: { id: true },
      });
    } catch (err) {
      throw this.translatePrismaError(err);
    }
  }

  async update(
    organizationId: string,
    id: string,
    data: UpdateLeadData,
    restrictBrokerId?: string,
  ): Promise<{ id: string } | null> {
    const owned = await prisma.lead.findFirst({
      where: { id, organizationId, deletedAt: null, ...scopeWhere(restrictBrokerId) },
      select: { id: true },
    });
    if (!owned) return null;
    await this.assertBrokerInOrg(organizationId, data.brokerId);
    try {
      await prisma.lead.update({ where: { id }, data });
      return { id };
    } catch (err) {
      throw this.translatePrismaError(err);
    }
  }

  /** Move o lead para outro estágio do funil; marca o último contato. */
  async moveStage(
    organizationId: string,
    id: string,
    stage: LeadStage,
    restrictBrokerId?: string,
  ): Promise<{ id: string; stage: LeadStage } | null> {
    const owned = await prisma.lead.findFirst({
      where: { id, organizationId, deletedAt: null, ...scopeWhere(restrictBrokerId) },
      select: { id: true },
    });
    if (!owned) return null;
    await prisma.lead.update({ where: { id }, data: { stage, lastContactAt: new Date() } });
    return { id, stage };
  }

  async list(
    organizationId: string,
    query: LeadQuery = {},
    restrictBrokerId?: string,
  ): Promise<LeadSummary[]> {
    const where: Prisma.LeadWhereInput = {
      organizationId,
      deletedAt: null,
      ...scopeWhere(restrictBrokerId),
    };
    if (query.stage) where.stage = query.stage;
    if (query.temperature) where.temperature = query.temperature;
    // O filtro por corretor da query só vale para quem não está restrito (OWNER/ADMIN).
    if (query.brokerId && restrictBrokerId == null) where.brokerId = query.brokerId;
    // Apenas leads com atendimento de WhatsApp escalado para humano.
    if (query.attention === 'handover') {
      where.conversations = { some: { whatsappAccountId: { not: null }, handoverToHuman: true } };
    }
    if (query.q) {
      where.OR = [
        { name: { contains: query.q, mode: 'insensitive' } },
        { email: { contains: query.q, mode: 'insensitive' } },
        { phoneE164: { contains: query.q } },
      ];
    }

    const rows = await prisma.lead.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: SUMMARY_SELECT,
    });
    return rows.map(flatten);
  }

  async findOne(
    organizationId: string,
    id: string,
    restrictBrokerId?: string,
  ): Promise<LeadSummary | null> {
    const row = await prisma.lead.findFirst({
      where: { id, organizationId, deletedAt: null, ...scopeWhere(restrictBrokerId) },
      select: SUMMARY_SELECT,
    });
    return row ? flatten(row) : null;
  }

  /** Resolve o Broker.id do usuário (para escopar a visibilidade de leads). */
  async brokerIdForUser(userId: string): Promise<string | null> {
    const broker = await prisma.broker.findUnique({ where: { userId }, select: { id: true } });
    return broker?.id ?? null;
  }

  /** Soft delete (mantém histórico — LGPD/auditoria). `false` se não encontrado. */
  async remove(organizationId: string, id: string, restrictBrokerId?: string): Promise<boolean> {
    const owned = await prisma.lead.findFirst({
      where: { id, organizationId, deletedAt: null, ...scopeWhere(restrictBrokerId) },
      select: { id: true },
    });
    if (!owned) return false;
    await prisma.lead.update({ where: { id }, data: { deletedAt: new Date() } });
    return true;
  }

  /**
   * Importa leads de um CSV (cabeçalhos pt-BR aceitos). Valida cada linha, pula
   * telefones duplicados (na org ou repetidos no arquivo) e reporta os erros por
   * linha. Síncrono — adequado a arquivos de até alguns milhares de contatos.
   */
  async importCsv(organizationId: string, csv: string): Promise<LeadImportSummary> {
    const parsed = Papa.parse<Record<string, string>>(csv, {
      header: true,
      skipEmptyLines: 'greedy',
      transformHeader: (h) => CSV_HEADER_MAP[normalizeHeader(h)] ?? `__ignore_${h}`,
    });

    const rows = parsed.data;
    const fields = parsed.meta.fields ?? [];
    if (!fields.includes('phone')) {
      throw new BadRequestException('O CSV precisa de uma coluna de telefone (ex.: "telefone").');
    }
    if (rows.length === 0) throw new BadRequestException('CSV sem linhas de dados.');
    if (rows.length > 5000) throw new BadRequestException('Limite de 5000 linhas por importação.');

    const summary: LeadImportSummary = { imported: 0, skipped: 0, errors: [] };
    const seen = new Set<string>();

    for (let i = 0; i < rows.length; i += 1) {
      const line = i + 2; // +1 cabeçalho, +1 base-1
      const raw = rows[i]!;
      const result = createLeadSchema.safeParse({
        name: raw.name,
        email: raw.email,
        phone: raw.phone,
        source: raw.source,
      });
      if (!result.success) {
        summary.errors.push({ line, reason: result.error.issues[0]?.message ?? 'linha inválida' });
        continue;
      }
      if (seen.has(result.data.phoneE164)) {
        summary.skipped += 1;
        continue;
      }
      seen.add(result.data.phoneE164);
      try {
        await prisma.lead.create({
          data: { ...result.data, organizationId },
          select: { id: true },
        });
        summary.imported += 1;
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          summary.skipped += 1;
        } else {
          summary.errors.push({ line, reason: 'falha ao salvar' });
        }
      }
    }
    return summary;
  }

  /** Garante que o corretor atribuído pertence à mesma organização (anti cross-tenant). */
  private async assertBrokerInOrg(organizationId: string, brokerId?: string): Promise<void> {
    if (!brokerId) return;
    const broker = await prisma.broker.findFirst({
      where: { id: brokerId, organizationId },
      select: { id: true },
    });
    if (!broker) throw new BadRequestException('Corretor inválido para esta organização');
  }

  private translatePrismaError(err: unknown): unknown {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return new ConflictException('Já existe um lead com este telefone nesta imobiliária.');
    }
    return err;
  }
}
