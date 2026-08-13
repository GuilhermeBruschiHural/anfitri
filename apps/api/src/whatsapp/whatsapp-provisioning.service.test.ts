import { ServiceUnavailableException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  acctFindFirst: vi.fn(),
  acctCreate: vi.fn(),
  acctUpdate: vi.fn(),
  createInstance: vi.fn(),
  setWebhook: vi.fn(),
  fetchInfo: vi.fn(),
  deleteInstance: vi.fn(),
}));

vi.mock('@imobia/database', () => ({
  prisma: {
    whatsappAccount: { findFirst: m.acctFindFirst, create: m.acctCreate, update: m.acctUpdate },
  },
}));

vi.mock('@imobia/whatsapp', () => ({
  EvolutionAdminClient: vi.fn().mockImplementation(() => ({
    createInstance: m.createInstance,
    setWebhook: m.setWebhook,
    fetchInfo: m.fetchInfo,
    deleteInstance: m.deleteInstance,
  })),
}));

import { WhatsappProvisioningService } from './whatsapp-provisioning.service';

const config = (over: Record<string, unknown> = {}) =>
  ({
    env: {
      EVOLUTION_API_URL: 'http://evo',
      EVOLUTION_API_KEY: 'global-key',
      API_URL: 'http://localhost:3001',
      EVOLUTION_WEBHOOK_TOKEN: undefined,
      ...over,
    },
  }) as never;
const encryption = { encrypt: (s: string) => `enc(${s})`, decrypt: (s: string) => s } as never;

beforeEach(() => Object.values(m).forEach((f) => f.mockReset()));

describe('WhatsappProvisioningService', () => {
  it('lança quando Evolution não está configurado', async () => {
    const svc = new WhatsappProvisioningService(config({ EVOLUTION_API_URL: undefined }), encryption);
    await expect(svc.startQrConnect('org-1')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('cria instância nova e devolve o QR (org sem conta); apikey criptografada', async () => {
    m.acctFindFirst.mockResolvedValue(null);
    m.createInstance.mockResolvedValue({
      instanceName: 'imobia-x',
      apikey: 'inst-key',
      qrcodeBase64: 'data:image/png;base64,AAA',
      pairingCode: 'PC',
    });
    m.acctCreate.mockResolvedValue({});

    const svc = new WhatsappProvisioningService(config(), encryption);
    const out = await svc.startQrConnect('org-12345678');

    expect(out.qrcode).toContain('data:image');
    expect(m.deleteInstance).not.toHaveBeenCalled();
    const data = m.acctCreate.mock.calls[0]![0].data as Record<string, unknown>;
    expect(data.organizationId).toBe('org-12345678');
    expect(data.phoneNumberId).toBe('imobia-x');
    expect(data.accessTokenEncrypted).toBe('enc(inst-key)'); // nunca em claro
    expect(data.status).toBe('PENDING');
  });

  it('recria: apaga a instância anterior e faz update (org com conta)', async () => {
    m.acctFindFirst.mockResolvedValue({ id: 'a1', phoneNumberId: 'old-inst' });
    m.createInstance.mockResolvedValue({
      instanceName: 'new-inst',
      apikey: 'k2',
      qrcodeBase64: 'data:image/png;base64,B',
      pairingCode: null,
    });

    const svc = new WhatsappProvisioningService(config(), encryption);
    await svc.startQrConnect('org-1');

    expect(m.deleteInstance).toHaveBeenCalledWith('old-inst');
    expect(m.acctUpdate).toHaveBeenCalled();
    expect(m.acctCreate).not.toHaveBeenCalled();
  });

  it('não configura webhook para localhost (Evolution não alcançaria)', async () => {
    m.acctFindFirst.mockResolvedValue(null);
    m.createInstance.mockResolvedValue({ instanceName: 'i', apikey: 'k', qrcodeBase64: 'x', pairingCode: null });
    const svc = new WhatsappProvisioningService(config({ EVOLUTION_WEBHOOK_TOKEN: 'tok' }), encryption);
    await svc.startQrConnect('org-1');
    expect(m.createInstance).toHaveBeenCalledWith(expect.any(String), undefined);
  });

  it('configura webhook quando há token + URL público', async () => {
    m.acctFindFirst.mockResolvedValue(null);
    m.createInstance.mockResolvedValue({ instanceName: 'i', apikey: 'k', qrcodeBase64: 'x', pairingCode: null });
    const svc = new WhatsappProvisioningService(
      config({ EVOLUTION_WEBHOOK_TOKEN: 'tok', API_URL: 'https://api.imobia.com.br' }),
      encryption,
    );
    await svc.startQrConnect('org-1');
    const webhook = m.createInstance.mock.calls[0]![1] as { url: string; token: string };
    expect(webhook.url).toBe('https://api.imobia.com.br/api/webhooks/whatsapp/evolution');
    expect(webhook.token).toBe('tok');
  });

  it('checkConnection finaliza a conta quando open (número real)', async () => {
    m.acctFindFirst.mockResolvedValue({
      id: 'a1', phoneNumberId: 'inst', phoneNumber: 'pendente', displayName: 'Conectando…', status: 'PENDING',
    });
    m.fetchInfo.mockResolvedValue({ state: 'open', number: '5543999998888', profileName: 'Imob Demo' });

    const svc = new WhatsappProvisioningService(config(), encryption);
    const out = await svc.checkConnection('org-1');

    expect(out).toEqual({ connected: true, phoneNumber: '+5543999998888', displayName: 'Imob Demo' });
    const upd = m.acctUpdate.mock.calls[0]![0].data as Record<string, unknown>;
    expect(upd.status).toBe('CONNECTED');
    expect(upd.phoneNumber).toBe('+5543999998888');
  });

  it('checkConnection segue não-conectado enquanto connecting', async () => {
    m.acctFindFirst.mockResolvedValue({ id: 'a1', phoneNumberId: 'inst', phoneNumber: 'pendente', displayName: 'x', status: 'PENDING' });
    m.fetchInfo.mockResolvedValue({ state: 'connecting', number: null, profileName: null });
    const svc = new WhatsappProvisioningService(config(), encryption);
    expect(await svc.checkConnection('org-1')).toEqual({ connected: false, state: 'connecting' });
    expect(m.acctUpdate).not.toHaveBeenCalled();
  });

  it('checkConnection sem conta', async () => {
    m.acctFindFirst.mockResolvedValue(null);
    const svc = new WhatsappProvisioningService(config(), encryption);
    expect(await svc.checkConnection('org-1')).toEqual({ connected: false, state: 'no_account' });
  });
});
