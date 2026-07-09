import { describe, expect, it } from 'vitest';
import { extractInboundMessages } from './webhook.schema';

const textEnvelope = {
  object: 'whatsapp_business_account',
  entry: [
    {
      id: 'WABA123',
      changes: [
        {
          field: 'messages',
          value: {
            messaging_product: 'whatsapp',
            metadata: { display_phone_number: '5511999990000', phone_number_id: 'PNID_1' },
            contacts: [{ profile: { name: 'João' }, wa_id: '5511988887777' }],
            messages: [
              {
                from: '5511988887777',
                id: 'wamid.ABC',
                timestamp: '1720000000',
                type: 'text',
                text: { body: 'Olá, tenho interesse no apto' },
              },
            ],
          },
        },
      ],
    },
  ],
};

describe('extractInboundMessages', () => {
  it('extrai mensagem de texto normalizada com contato e phoneNumberId', () => {
    const [msg] = extractInboundMessages(textEnvelope);
    expect(msg).toMatchObject({
      phoneNumberId: 'PNID_1',
      waId: '5511988887777',
      contactName: 'João',
      messageId: 'wamid.ABC',
      type: 'TEXT',
      text: 'Olá, tenho interesse no apto',
      timestamp: 1720000000,
    });
  });

  it('normaliza mídia (imagem) com mediaId, mime e caption', () => {
    const env = structuredClone(textEnvelope);
    env.entry[0]!.changes[0]!.value.messages = [
      {
        from: '5511988887777',
        id: 'wamid.IMG',
        timestamp: '1720000001',
        type: 'image',
        image: { id: 'MEDIA_1', mime_type: 'image/jpeg', caption: 'fachada' },
      } as never,
    ];
    const [msg] = extractInboundMessages(env);
    expect(msg).toMatchObject({
      type: 'IMAGE',
      mediaId: 'MEDIA_1',
      mediaMimeType: 'image/jpeg',
      caption: 'fachada',
      text: null,
    });
  });

  it('ignora envelopes de status (sem messages) → lista vazia', () => {
    const env = {
      object: 'whatsapp_business_account',
      entry: [
        {
          changes: [
            {
              value: {
                metadata: { phone_number_id: 'PNID_1' },
                statuses: [{ id: 'wamid.X', status: 'delivered' }],
              },
            },
          ],
        },
      ],
    };
    expect(extractInboundMessages(env)).toEqual([]);
  });

  it('tipo desconhecido não quebra o parse (cai em TEXT com text null)', () => {
    const env = structuredClone(textEnvelope);
    env.entry[0]!.changes[0]!.value.messages = [
      { from: '551199', id: 'wamid.U', timestamp: '1720000002', type: 'reaction' } as never,
    ];
    const [msg] = extractInboundMessages(env);
    expect(msg!.type).toBe('TEXT');
    expect(msg!.text).toBeNull();
  });

  it('rejeita envelope malformado', () => {
    expect(() => extractInboundMessages({ foo: 'bar' })).toThrow();
  });
});
