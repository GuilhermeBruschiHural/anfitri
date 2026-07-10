import { ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UpdateOrganizationData } from '@imobia/shared';

const m = vi.hoisted(() => ({ findUnique: vi.fn(), update: vi.fn() }));
vi.mock('@imobia/database', () => {
  // Espelha a assinatura real do Prisma: (message, { code, clientVersion }).
  class PrismaClientKnownRequestError extends Error {
    code: string;
    constructor(message: string, opts: { code: string; clientVersion?: string }) {
      super(message);
      this.code = opts.code;
    }
  }
  return {
    prisma: { organization: { findUnique: m.findUnique, update: m.update } },
    Prisma: { PrismaClientKnownRequestError },
  };
});

import { Prisma } from '@imobia/database';
import { OrganizationService } from './organization.service';

describe('OrganizationService', () => {
  let service: OrganizationService;
  beforeEach(() => {
    m.findUnique.mockReset();
    m.update.mockReset();
    service = new OrganizationService();
  });

  it('busca a org por id', async () => {
    m.findUnique.mockResolvedValue({ id: 'org-1', name: 'Imob' });
    await service.get('org-1');
    expect(m.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'org-1' } }),
    );
  });

  it('atualiza nome e normaliza CNPJ ausente para null', async () => {
    m.update.mockResolvedValue({ id: 'org-1', name: 'Nova Imob' });
    const data = { name: 'Nova Imob', cnpj: undefined, primaryColor: undefined } as UpdateOrganizationData;
    await service.update('org-1', data);
    const arg = m.update.mock.calls[0]![0] as { where: { id: string }; data: Record<string, unknown> };
    expect(arg.where).toEqual({ id: 'org-1' });
    expect(arg.data.name).toBe('Nova Imob');
    expect(arg.data.cnpj).toBeNull();
  });

  it('traduz CNPJ duplicado (P2002) para 409 ConflictException', async () => {
    m.update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: '6' }),
    );
    const data = { name: 'X', cnpj: '11222333000181', primaryColor: undefined } as UpdateOrganizationData;
    await expect(service.update('org-1', data)).rejects.toBeInstanceOf(ConflictException);
  });
});
