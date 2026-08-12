import { afterEach, describe, expect, it, vi } from 'vitest';
import { EvolutionWhatsappClient } from './evolution-whatsapp.client';

const okResponse = (body: unknown) =>
  ({ ok: true, status: 201, json: async () => body, text: async () => '' }) as Response;

afterEach(() => {
  vi.restoreAllMocks();
});

describe('EvolutionWhatsappClient', () => {
  it('POSTa em /message/sendText/{instance} com apikey e body {number,text}', async () => {
    const fetchMock = vi.fn(async () => okResponse({ key: { id: 'EVO-1' } }));
    vi.stubGlobal('fetch', fetchMock);

    const client = new EvolutionWhatsappClient('https://oracle.example:8080/');
    const res = await client.sendText({
      accessToken: 'apikey-123',
      phoneNumberId: 'imobia-teste',
      message: { toWaId: '5543999998888', text: 'Olá!' },
    });

    expect(res.externalId).toBe('EVO-1');
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    // trailing slash do baseUrl é normalizado
    expect(url).toBe('https://oracle.example:8080/message/sendText/imobia-teste');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).apikey).toBe('apikey-123');
    expect(JSON.parse(init.body as string)).toEqual({ number: '5543999998888', text: 'Olá!' });
  });

  it('cai para messageId quando não há key.id', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => okResponse({ messageId: 'MID-9' })));
    const client = new EvolutionWhatsappClient('https://x');
    const res = await client.sendText({
      accessToken: 'k',
      phoneNumberId: 'i',
      message: { toWaId: '55', text: 'oi' },
    });
    expect(res.externalId).toBe('MID-9');
  });

  it('lança quando a Evolution responde erro', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 401, text: async () => 'unauthorized' }) as Response),
    );
    const client = new EvolutionWhatsappClient('https://x');
    await expect(
      client.sendText({ accessToken: 'k', phoneNumberId: 'i', message: { toWaId: '55', text: 'oi' } }),
    ).rejects.toThrow(/401/);
  });

  it('lança quando a resposta não traz message id', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => okResponse({ status: 'PENDING' })));
    const client = new EvolutionWhatsappClient('https://x');
    await expect(
      client.sendText({ accessToken: 'k', phoneNumberId: 'i', message: { toWaId: '55', text: 'oi' } }),
    ).rejects.toThrow(/sem message id/);
  });
});
