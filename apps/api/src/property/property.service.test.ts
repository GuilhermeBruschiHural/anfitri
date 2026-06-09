import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreatePropertyData } from '@imobia/shared';

const { createMock, findManyMock } = vi.hoisted(() => ({
  createMock: vi.fn(),
  findManyMock: vi.fn(),
}));

vi.mock('@imobia/database', () => ({
  prisma: { property: { create: createMock, findMany: findManyMock } },
  Prisma: { JsonNull: 'JsonNull' },
}));

import { PropertyService } from './property.service';

const baseData = {
  title: 'Apartamento teste',
  type: 'APARTMENT',
  purpose: 'SALE',
  status: 'PROVISIONAL',
  address: 'Rua X',
  neighborhood: 'Centro',
  city: 'Londrina',
  state: 'PR',
  zipCode: '86000-000',
  infrastructure: [],
  services: [],
  leisure: [],
  closets: [],
  flooring: [],
  tags: [],
  portals: [],
  salePriceCents: 18500000,
} as unknown as CreatePropertyData;

describe('PropertyService', () => {
  let service: PropertyService;

  beforeEach(() => {
    createMock.mockReset();
    findManyMock.mockReset();
    service = new PropertyService();
  });

  it('converte centavos para BigInt e injeta a organização no create', async () => {
    createMock.mockResolvedValue({ id: 'prop-1' });

    const result = await service.create('org-1', baseData);

    expect(result).toEqual({ id: 'prop-1' });
    const arg = createMock.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(arg.data.organizationId).toBe('org-1');
    expect(arg.data.source).toBe('manual');
    expect(arg.data.salePriceCents).toBe(BigInt(18500000));
    expect(arg.data.rentPriceCents).toBeNull();
    // não vaza centavos como número para o Prisma
    expect(typeof arg.data.salePriceCents).toBe('bigint');
  });

  it('mapeia BigInt para number na listagem', async () => {
    findManyMock.mockResolvedValue([
      {
        id: 'p1',
        internalCode: null,
        title: 'A',
        type: 'APARTMENT',
        purpose: 'SALE',
        status: 'AVAILABLE',
        neighborhood: 'Centro',
        city: 'Londrina',
        salePriceCents: BigInt(18500000),
        rentPriceCents: null,
        createdAt: new Date('2026-06-09T00:00:00Z'),
      },
    ]);

    const rows = await service.list('org-1');

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { organizationId: 'org-1', deletedAt: null } }),
    );
    expect(rows[0]!.salePriceCents).toBe(18500000);
    expect(typeof rows[0]!.salePriceCents).toBe('number');
    expect(rows[0]!.rentPriceCents).toBeNull();
  });
});
