import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, prisma } from '@imobia/database';
import {
  type CreatePropertyData,
  type PropertyImportSummary,
  type PropertyQuery,
  createPropertySchema,
} from '@imobia/shared';
import Papa from 'papaparse';
import {
  PROPERTY_CSV_FIELDS,
  PROPERTY_CSV_HEADER_MAP,
  normalizeHeader,
  rawRowToInput,
} from './property-csv';

function toBigInt(value: number | undefined): bigint | null {
  return value != null ? BigInt(value) : null;
}

function centsToNumber(value: bigint | null): number | null {
  return value != null ? Number(value) : null;
}

export type PropertySummary = {
  id: string;
  internalCode: string | null;
  title: string;
  type: string;
  purpose: string;
  status: string;
  neighborhood: string;
  city: string;
  salePriceCents: number | null;
  rentPriceCents: number | null;
  createdAt: Date;
};

type PropertyRow = Prisma.PropertyGetPayload<{
  include: { photos: { select: { id: true; order: true; caption: true } } };
}>;
type MoneyField =
  | 'salePriceCents'
  | 'rentPriceCents'
  | 'condoFeeCents'
  | 'iptuYearCents'
  | 'insuranceFireCents'
  | 'insuranceTenancyCents'
  | 'appraisedSaleCents'
  | 'appraisedRentCents';

/** Detalhe do imóvel com os campos monetários convertidos de BigInt para number. */
export type PropertyDetail = Omit<PropertyRow, MoneyField> & Record<MoneyField, number | null>;

@Injectable()
export class PropertyService {
  async create(organizationId: string, data: CreatePropertyData): Promise<{ id: string }> {
    // Código interno auto-gerado quando o usuário não informa (sequencial por
    // org + tipo, ex.: AP-0001). Se vier preenchido, respeita o do usuário.
    const withCode = data.internalCode?.trim()
      ? data
      : { ...data, internalCode: await this.nextInternalCode(organizationId, data.type) };
    return this.insert(organizationId, withCode, 'manual');
  }

  /**
   * Próximo código interno sequencial para (org, tipo): `<PREFIXO>-<NNNN>`, onde
   * o prefixo são as 2 primeiras letras do tipo. Lê o maior sufixo existente e
   * incrementa. Sem constraint de unicidade no schema; corrida é improvável no
   * uso manual (um usuário criando por vez).
   */
  private async nextInternalCode(organizationId: string, type: string): Promise<string> {
    const prefix = (type.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'IM');
    const rows = await prisma.property.findMany({
      where: { organizationId, internalCode: { startsWith: `${prefix}-` } },
      select: { internalCode: true },
    });
    const re = new RegExp(`^${prefix}-(\\d+)$`);
    let max = 0;
    for (const r of rows) {
      const m = r.internalCode?.match(re);
      if (m) max = Math.max(max, Number.parseInt(m[1]!, 10));
    }
    return `${prefix}-${String(max + 1).padStart(4, '0')}`;
  }

  /** Grava um imóvel convertendo os campos monetários para BigInt. `source` distingue origem. */
  private async insert(
    organizationId: string,
    data: CreatePropertyData,
    source: string,
  ): Promise<{ id: string }> {
    const {
      commissions,
      salePriceCents,
      rentPriceCents,
      condoFeeCents,
      iptuYearCents,
      insuranceFireCents,
      insuranceTenancyCents,
      appraisedSaleCents,
      appraisedRentCents,
      ...rest
    } = data;

    return prisma.property.create({
      data: {
        ...rest,
        organizationId,
        source,
        salePriceCents: toBigInt(salePriceCents),
        rentPriceCents: toBigInt(rentPriceCents),
        condoFeeCents: toBigInt(condoFeeCents),
        iptuYearCents: toBigInt(iptuYearCents),
        insuranceFireCents: toBigInt(insuranceFireCents),
        insuranceTenancyCents: toBigInt(insuranceTenancyCents),
        appraisedSaleCents: toBigInt(appraisedSaleCents),
        appraisedRentCents: toBigInt(appraisedRentCents),
        commissions: commissions ? (commissions as Prisma.InputJsonValue) : undefined,
      },
      select: { id: true },
    });
  }

  /**
   * Importa imóveis de um CSV (cabeçalhos pt-BR, dinheiro em real, enums em
   * português). Valida cada linha, pula códigos internos duplicados (na org ou
   * repetidos no arquivo) e reporta os erros por linha. Síncrono — adequado a
   * catálogos de até alguns milhares de imóveis.
   */
  async importCsv(organizationId: string, csv: string): Promise<PropertyImportSummary> {
    const parsed = Papa.parse<Record<string, string>>(csv, {
      header: true,
      skipEmptyLines: 'greedy',
      // Papa aplica transformHeader duas vezes; na 2ª o nome já vem transformado.
      transformHeader: (h) =>
        PROPERTY_CSV_FIELDS.has(h) ? h : (PROPERTY_CSV_HEADER_MAP[normalizeHeader(h)] ?? `__ignore_${h}`),
    });

    const rows = parsed.data;
    const fields = parsed.meta.fields ?? [];
    if (!fields.includes('title')) {
      throw new BadRequestException('O CSV precisa de uma coluna de título (ex.: "titulo").');
    }
    if (rows.length === 0) throw new BadRequestException('CSV sem linhas de dados.');
    if (rows.length > 5000) throw new BadRequestException('Limite de 5000 linhas por importação.');

    // Dedup por código interno: carrega os já existentes na org (case-insensitive).
    const existing = await prisma.property.findMany({
      where: { organizationId, deletedAt: null, internalCode: { not: null } },
      select: { internalCode: true },
    });
    const seenCodes = new Set(
      existing.map((p) => p.internalCode!.toLowerCase()).filter((c) => c !== ''),
    );

    const summary: PropertyImportSummary = { imported: 0, skipped: 0, errors: [] };

    for (let i = 0; i < rows.length; i += 1) {
      const line = i + 2; // +1 cabeçalho, +1 base-1
      const { input, error } = rawRowToInput(rows[i]!);
      if (error) {
        summary.errors.push({ line, reason: error });
        continue;
      }
      const result = createPropertySchema.safeParse(input);
      if (!result.success) {
        summary.errors.push({ line, reason: result.error.issues[0]?.message ?? 'linha inválida' });
        continue;
      }
      const code = result.data.internalCode?.toLowerCase();
      if (code) {
        if (seenCodes.has(code)) {
          summary.skipped += 1;
          continue;
        }
        seenCodes.add(code);
      }
      try {
        await this.insert(organizationId, result.data, 'csv-import');
        summary.imported += 1;
      } catch {
        summary.errors.push({ line, reason: 'falha ao salvar' });
      }
    }
    return summary;
  }

  /**
   * Atualiza um imóvel (escopado na organização). O formulário de edição envia o
   * objeto completo, então reusamos o mesmo contrato do create. `null` se o imóvel
   * não existir/não pertencer à organização.
   */
  async update(
    organizationId: string,
    id: string,
    data: CreatePropertyData,
  ): Promise<{ id: string } | null> {
    const owned = await prisma.property.findFirst({
      where: { id, organizationId, deletedAt: null },
      select: { id: true },
    });
    if (!owned) return null;

    const {
      commissions,
      salePriceCents,
      rentPriceCents,
      condoFeeCents,
      iptuYearCents,
      insuranceFireCents,
      insuranceTenancyCents,
      appraisedSaleCents,
      appraisedRentCents,
      ...rest
    } = data;

    await prisma.property.update({
      where: { id },
      data: {
        ...rest,
        salePriceCents: toBigInt(salePriceCents),
        rentPriceCents: toBigInt(rentPriceCents),
        condoFeeCents: toBigInt(condoFeeCents),
        iptuYearCents: toBigInt(iptuYearCents),
        insuranceFireCents: toBigInt(insuranceFireCents),
        insuranceTenancyCents: toBigInt(insuranceTenancyCents),
        appraisedSaleCents: toBigInt(appraisedSaleCents),
        appraisedRentCents: toBigInt(appraisedRentCents),
        commissions: commissions ? (commissions as Prisma.InputJsonValue) : undefined,
      },
    });
    return { id };
  }

  async list(organizationId: string, query: PropertyQuery = {}): Promise<PropertySummary[]> {
    const where: Prisma.PropertyWhereInput = { organizationId, deletedAt: null };
    if (query.status) where.status = query.status;
    if (query.type) where.type = query.type;
    if (query.purpose) where.purpose = query.purpose;
    if (query.q) {
      where.OR = [
        { title: { contains: query.q, mode: 'insensitive' } },
        { internalCode: { contains: query.q, mode: 'insensitive' } },
        { neighborhood: { contains: query.q, mode: 'insensitive' } },
        { city: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    const rows = await prisma.property.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        internalCode: true,
        title: true,
        type: true,
        purpose: true,
        status: true,
        neighborhood: true,
        city: true,
        salePriceCents: true,
        rentPriceCents: true,
        createdAt: true,
      },
    });

    return rows.map((row) => ({
      ...row,
      salePriceCents: centsToNumber(row.salePriceCents),
      rentPriceCents: centsToNumber(row.rentPriceCents),
    }));
  }

  /** Detalhe completo de um imóvel (escopado na organização). `null` se não existir. */
  async findOne(organizationId: string, id: string): Promise<PropertyDetail | null> {
    const row = await prisma.property.findFirst({
      where: { id, organizationId, deletedAt: null },
      include: {
        photos: { select: { id: true, order: true, caption: true }, orderBy: { order: 'asc' } },
      },
    });
    if (!row) return null;

    const {
      salePriceCents,
      rentPriceCents,
      condoFeeCents,
      iptuYearCents,
      insuranceFireCents,
      insuranceTenancyCents,
      appraisedSaleCents,
      appraisedRentCents,
      ...rest
    } = row;

    return {
      ...rest,
      salePriceCents: centsToNumber(salePriceCents),
      rentPriceCents: centsToNumber(rentPriceCents),
      condoFeeCents: centsToNumber(condoFeeCents),
      iptuYearCents: centsToNumber(iptuYearCents),
      insuranceFireCents: centsToNumber(insuranceFireCents),
      insuranceTenancyCents: centsToNumber(insuranceTenancyCents),
      appraisedSaleCents: centsToNumber(appraisedSaleCents),
      appraisedRentCents: centsToNumber(appraisedRentCents),
    };
  }
}
