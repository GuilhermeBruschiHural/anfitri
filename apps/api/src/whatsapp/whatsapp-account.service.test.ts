import { ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConnectWhatsappData } from '@imobia/shared';

const m = vi.hoisted(() => {
  class FakeKnownRequestError extends Error {
    code: string;
    constructor(code: string) {
      super(code);
      this.code = code;
    }
  }
  return {
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    FakeKnownRequestError,
  };
});

vi.mock('@imobia/database', () => ({
  prisma: {
    whatsappAccount: { findFirst: m.findFirst, create: m.create, update: m.update },
  },
  Prisma: { PrismaClientKnownRequestError: m.FakeKnownRequestError },
}));

import { WhatsappAccountService } from './whatsapp-account.service';

const config = { env: { META_WEBHOOK_VERIFY_TOKEN: 'vtok' } };
// Cifra opaca (sem o plaintext) para provar que o token em claro não vai ao banco.
const OPAQUE = 'v1:aXY=:dGFn:Y2lwaGVydGV4dA==';
const encryptFn = vi.fn(() => OPAQUE);
const encryption = { encrypt: encryptFn, decrypt: vi.fn() };

const data: ConnectWhatsappData = {
  phoneNumberId: 'PN1',
  wabaId: 'W1',
  phoneNumber: '+5511999990000',
  displayName: 'Imob A',
  accessToken: 'EAAG-super-secret-token',
};

describe('WhatsappAccountService', () => {
  let service: WhatsappAccountService;
  beforeEach(() => {
    m.findFirst.mockReset();
    m.create.mockReset();
    m.update.mockReset();
    encryptFn.mockClear();
    service = new WhatsappAccountService(config as never, encryption as never);
  });

  it('connect cria a conta com o token CRIPTOGRAFADO (nunca em claro)', async () => {
    m.findFirst.mockResolvedValue(null);
    m.create.mockResolvedValue({ id: 'wa1', phoneNumberId: 'PN1', wabaId: 'W1', phoneNumber: '+5511999990000', displayName: 'Imob A', status: 'CONNECTED' });
    const res = await service.connect('org-1', data);
    const createArg = m.create.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(encryptFn).toHaveBeenCalledWith('EAAG-super-secret-token'); // recebeu o token em claro
    expect(createArg.data.accessTokenEncrypted).toBe(OPAQUE); // grava a cifra opaca
    expect(JSON.stringify(createArg.data)).not.toContain('EAAG-super-secret-token'); // nunca o plaintext
    expect(createArg.data.organizationId).toBe('org-1');
    expect(res.connected).toBe(true);
    // a view não expõe o token
    expect(res).not.toHaveProperty('accessTokenEncrypted');
  });

  it('connect atualiza a conta existente (uma por org)', async () => {
    m.findFirst.mockResolvedValue({ id: 'wa1' });
    m.update.mockResolvedValue({ id: 'wa1', phoneNumberId: 'PN2', wabaId: 'W1', phoneNumber: 'x', displayName: 'Imob A', status: 'CONNECTED' });
    await service.connect('org-1', { ...data, phoneNumberId: 'PN2' });
    expect(m.create).not.toHaveBeenCalled();
    expect(m.update).toHaveBeenCalled();
  });

  it('connect com número já usado por outra org → Conflict', async () => {
    m.findFirst.mockResolvedValue(null);
    m.create.mockRejectedValue(new m.FakeKnownRequestError('P2002'));
    await expect(service.connect('org-1', data)).rejects.toBeInstanceOf(ConflictException);
  });

  it('get não expõe o token e marca connected', async () => {
    m.findFirst.mockResolvedValue({ id: 'wa1', phoneNumberId: 'PN1', wabaId: 'W1', phoneNumber: 'x', displayName: 'Imob A', status: 'CONNECTED' });
    const res = await service.get('org-1');
    expect(res).toMatchObject({ id: 'wa1', connected: true });
    expect(res).not.toHaveProperty('accessTokenEncrypted');
  });

  it('disconnect marca DISCONNECTED; false se não há conta', async () => {
    m.findFirst.mockResolvedValueOnce({ id: 'wa1' });
    m.update.mockResolvedValue({});
    expect(await service.disconnect('org-1')).toBe(true);
    const arg = m.update.mock.calls[0]![0] as { data: Record<string, unknown> };
    expect(arg.data.status).toBe('DISCONNECTED');
    m.findFirst.mockResolvedValueOnce(null);
    expect(await service.disconnect('org-1')).toBe(false);
  });
});
