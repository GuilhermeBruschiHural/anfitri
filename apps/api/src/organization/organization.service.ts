import { Injectable } from '@nestjs/common';
import { prisma } from '@imobia/database';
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

  update(organizationId: string, data: UpdateOrganizationData): Promise<OrganizationView> {
    return prisma.organization.update({
      where: { id: organizationId },
      data: {
        name: data.name,
        cnpj: data.cnpj ?? null,
        primaryColor: data.primaryColor ?? undefined,
      },
      select: VIEW_SELECT,
    });
  }
}
