import { Injectable } from '@nestjs/common';
import { Prisma, prisma } from '@imobia/database';
import type { CreatePropertyData, PropertyQuery } from '@imobia/shared';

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

    const created = await prisma.property.create({
      data: {
        ...rest,
        organizationId,
        source: 'manual',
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
    return created;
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
