import { BadRequestException, ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CreateInvitationData } from '@imobia/shared';

const m = vi.hoisted(() => ({
  userFindUnique: vi.fn(),
  userFindMany: vi.fn(),
  invFindFirst: vi.fn(),
  invFindUnique: vi.fn(),
  invFindMany: vi.fn(),
  invCreate: vi.fn(),
  invDeleteMany: vi.fn(),
  brokerFindMany: vi.fn(),
}));

vi.mock('@imobia/database', () => ({
  prisma: {
    user: { findUnique: m.userFindUnique, findMany: m.userFindMany },
    broker: { findMany: m.brokerFindMany },
    orgInvitation: {
      findFirst: m.invFindFirst,
      findUnique: m.invFindUnique,
      findMany: m.invFindMany,
      create: m.invCreate,
      deleteMany: m.invDeleteMany,
    },
  },
  UserRole: { OWNER: 'OWNER', ADMIN: 'ADMIN', BROKER: 'BROKER' },
}));

import { InvitationService } from './invitation.service';

const data = (over: Partial<CreateInvitationData> = {}): CreateInvitationData =>
  ({ email: 'novo@x.com', role: 'BROKER', ...over }) as CreateInvitationData;

describe('InvitationService', () => {
  let service: InvitationService;
  beforeEach(() => {
    Object.values(m).forEach((fn) => fn.mockReset());
    service = new InvitationService();
  });

  it('cria convite com token e expiração, escopado na org', async () => {
    m.userFindUnique.mockResolvedValue(null);
    m.invDeleteMany.mockResolvedValue({ count: 0 });
    m.invCreate.mockImplementation(async ({ data: d }: { data: Record<string, unknown> }) => ({
      id: 'inv-1',
      email: d.email,
      role: d.role,
      token: d.token,
      expiresAt: d.expiresAt,
      createdAt: new Date(),
    }));
    const res = await service.create('org-1', 'user-1', data());
    const arg = m.invCreate.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(arg.data.organizationId).toBe('org-1');
    expect(arg.data.invitedByUserId).toBe('user-1');
    expect(String(arg.data.token).length).toBeGreaterThan(20);
    expect(arg.data.expiresAt).toBeInstanceOf(Date);
    expect(res.email).toBe('novo@x.com');
  });

  it('substitui convite pendente anterior do mesmo e-mail', async () => {
    m.userFindUnique.mockResolvedValue(null);
    m.invDeleteMany.mockResolvedValue({ count: 1 });
    m.invCreate.mockResolvedValue({ id: 'inv', email: 'novo@x.com', role: 'BROKER', token: 't', expiresAt: new Date(), createdAt: new Date() });
    await service.create('org-1', 'user-1', data());
    expect(m.invDeleteMany).toHaveBeenCalledWith({
      where: { organizationId: 'org-1', email: 'novo@x.com', acceptedAt: null },
    });
  });

  it('rejeita convite para e-mail que já tem conta (ConflictException)', async () => {
    m.userFindUnique.mockResolvedValue({ id: 'u-existing' });
    await expect(service.create('org-1', 'user-1', data())).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(m.invCreate).not.toHaveBeenCalled();
  });

  it('revoke só apaga convite pendente da própria org', async () => {
    m.invDeleteMany.mockResolvedValue({ count: 1 });
    const ok = await service.revoke('org-1', 'inv-1');
    expect(ok).toBe(true);
    expect(m.invDeleteMany).toHaveBeenCalledWith({
      where: { id: 'inv-1', organizationId: 'org-1', acceptedAt: null },
    });
  });

  it('revoke retorna false quando nada é apagado (org alheia ou já aceito)', async () => {
    m.invDeleteMany.mockResolvedValue({ count: 0 });
    expect(await service.revoke('org-1', 'inv-x')).toBe(false);
  });

  it('getByToken: válido quando não aceito e não expirado', async () => {
    m.invFindUnique.mockResolvedValue({
      email: 'novo@x.com',
      role: 'BROKER',
      acceptedAt: null,
      expiresAt: new Date(Date.now() + 1000 * 60),
      organization: { name: 'Imob A' },
    });
    const res = await service.getByToken('tok');
    expect(res).toMatchObject({ email: 'novo@x.com', organizationName: 'Imob A', valid: true });
  });

  it('getByToken: inválido quando já aceito', async () => {
    m.invFindUnique.mockResolvedValue({
      email: 'novo@x.com',
      role: 'BROKER',
      acceptedAt: new Date(),
      expiresAt: new Date(Date.now() + 1000 * 60),
      organization: { name: 'Imob A' },
    });
    const res = await service.getByToken('tok');
    expect(res.valid).toBe(false);
  });

  it('getByToken: token inexistente → BadRequest', async () => {
    m.invFindUnique.mockResolvedValue(null);
    await expect(service.getByToken('nope')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('listBrokers achata user.name e filtra pela org', async () => {
    m.brokerFindMany.mockResolvedValue([{ id: 'brk-1', user: { name: 'Ana' } }]);
    const res = await service.listBrokers('org-1');
    expect(m.brokerFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { organizationId: 'org-1' } }),
    );
    expect(res).toEqual([{ id: 'brk-1', name: 'Ana' }]);
  });
});
