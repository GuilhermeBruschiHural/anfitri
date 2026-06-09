import { Injectable } from '@nestjs/common';
import { Prisma, prisma } from '@imobia/database';
import type { CreatePropertyData } from '@imobia/shared';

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

  async list(organizationId: string): Promise<PropertySummary[]> {
    const rows = await prisma.property.findMany({
      where: { organizationId, deletedAt: null },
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
}
