import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma, prisma } from '@imobia/database';
import type { UpdateOrganizationData } from '@imobia/shared';

export type OrganizationView = {
  id: string;
  name: string;
  slug: string;
  cnpj: string | null;
  plan: string;
  primaryColor: string | null;
  trialEndsAt: Date | null;
  maxBrokers: number;
  maxProperties: number;
};

const VIEW_SELECT = {
  id: true,
  name: true,
  slug: true,
  cnpj: true,
  plan: true,
  primaryColor: true,
  trialEndsAt: true,
  maxBrokers: true,
  maxProperties: true,
} as const;

@Injectable()
export class OrganizationService {
  get(organizationId: string): Promise<OrganizationView | null> {
    return prisma.organization.findUnique({
      where: { id: organizationId },
      select: VIEW_SELECT,
    });
  }

  async update(
    organizationId: string,
    data: UpdateOrganizationData,
  ): Promise<OrganizationView> {
    try {
      return await prisma.organization.update({
        where: { id: organizationId },
        data: {
          name: data.name,
          cnpj: data.cnpj ?? null,
          primaryColor: data.primaryColor ?? undefined,
        },
        select: VIEW_SELECT,
      });
    } catch (err) {
      // CNPJ é único globalmente: outro tenant já o cadastrou → 409 (não 500).
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('Este CNPJ já está cadastrado em outra organização.');
      }
      throw err;
    }
  }
}
