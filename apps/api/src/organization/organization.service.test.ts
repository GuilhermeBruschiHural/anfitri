import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UpdateOrganizationData } from '@imobia/shared';

const m = vi.hoisted(() => ({ findUnique: vi.fn(), update: vi.fn() }));
vi.mock('@imobia/database', () => ({
  prisma: { organization: { findUnique: m.findUnique, update: m.update } },
}));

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
});
