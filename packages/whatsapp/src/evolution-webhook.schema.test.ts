import { describe, expect, it } from 'vitest';
import { extractEvolutionInboundMessages } from './evolution-webhook.schema';

const upsert = (over: Record<string, unknown> = {}) => ({
  event: 'messages.upsert',
  instance: 'imobia-teste',
  data: {
    key: { remoteJid: '5543999998888@s.whatsapp.net', fromMe: false, id: 'WAMID-1' },
    pushName: 'Fulano',
    message: { conversation: 'oi, tem apê de 2 quartos?' },
    messageTimestamp: 1_690_000_000,
    ...over,
  },
});

describe('extractEvolutionInboundMessages', () => {
  it('normaliza uma mensagem de texto (conversation)', () => {
    const out = extractEvolutionInboundMessages(upsert());
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({
      phoneNumberId: 'imobia-teste', // a org é resolvida pelo nome da instância
      waId: '5543999998888',
      contactName: 'Fulano',
      messageId: 'WAMID-1',
      timestamp: 1_690_000_000,
      type: 'TEXT',
      text: 'oi, tem apê de 2 quartos?',
    });
  });

  it('lê extendedTextMessage', () => {
    const out = extractEvolutionInboundMessages(
      upsert({ message: { extendedTextMessage: { text: 'quero visitar o AP-101' } } }),
    );
    expect(out[0]?.text).toBe('quero visitar o AP-101');
  });

  it('ignora mensagens fromMe (eco nosso)', () => {
    const out = extractEvolutionInboundMessages(
      upsert({ key: { remoteJid: '5543999998888@s.whatsapp.net', fromMe: true, id: 'X' } }),
    );
    expect(out).toHaveLength(0);
  });

  it('ignora grupos e broadcast', () => {
    expect(
      extractEvolutionInboundMessages(
        upsert({ key: { remoteJid: '123-456@g.us', fromMe: false, id: 'G' } }),
      ),
    ).toHaveLength(0);
    expect(
      extractEvolutionInboundMessages(
        upsert({ key: { remoteJid: 'status@broadcast', fromMe: false, id: 'B' } }),
      ),
    ).toHaveLength(0);
  });

  it('classifica mídia com legenda', () => {
    const out = extractEvolutionInboundMessages(
      upsert({ message: { imageMessage: { caption: 'olha essa foto' } } }),
    );
    expect(out[0]).toMatchObject({ type: 'IMAGE', text: null, caption: 'olha essa foto' });
  });

  it('aceita data como array (batch) e timestamp string', () => {
    const out = extractEvolutionInboundMessages({
      event: 'messages.upsert',
      instance: 'i1',
      data: [
        {
          key: { remoteJid: '5511988887777@s.whatsapp.net', fromMe: false, id: 'A' },
          message: { conversation: 'primeira' },
          messageTimestamp: '1690000123',
        },
      ],
    });
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ waId: '5511988887777', text: 'primeira', timestamp: 1_690_000_123 });
  });

  it('ignora eventos que não são messages.upsert', () => {
    expect(
      extractEvolutionInboundMessages({ event: 'connection.update', instance: 'i1', data: { state: 'open' } }),
    ).toEqual([]);
  });

  it('ignora messages.upsert sem forma de mensagem (item sem key)', () => {
    expect(
      extractEvolutionInboundMessages({ event: 'messages.upsert', instance: 'i1', data: { foo: 'bar' } }),
    ).toEqual([]);
  });

  it('lança quando o corpo não é sequer um objeto (controller dá ACK)', () => {
    expect(() => extractEvolutionInboundMessages('nope')).toThrow();
  });
});
