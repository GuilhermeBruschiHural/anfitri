import { z } from 'zod';

/**
 * Parser (Zod) do envelope do webhook do WhatsApp Cloud API (Meta) e extração
 * normalizada das mensagens recebidas. Trata a entrada como NÃO CONFIÁVEL.
 */

const textMessage = z.object({
  from: z.string(),
  id: z.string(),
  timestamp: z.string(),
  type: z.literal('text'),
  text: z.object({ body: z.string() }),
});

const mediaMessage = z.object({
  from: z.string(),
  id: z.string(),
  timestamp: z.string(),
  type: z.enum(['audio', 'image', 'video', 'document', 'sticker']),
  audio: z.object({ id: z.string(), mime_type: z.string().optional() }).optional(),
  image: z.object({ id: z.string(), mime_type: z.string().optional(), caption: z.string().optional() }).optional(),
  video: z.object({ id: z.string(), mime_type: z.string().optional(), caption: z.string().optional() }).optional(),
  document: z.object({ id: z.string(), mime_type: z.string().optional(), filename: z.string().optional(), caption: z.string().optional() }).optional(),
});

const otherMessage = z.object({
  from: z.string(),
  id: z.string(),
  timestamp: z.string(),
  type: z.string(),
});

// União permissiva: tipos desconhecidos caem em `otherMessage` sem quebrar o parse.
const anyMessage = z.union([textMessage, mediaMessage, otherMessage]);

const change = z.object({
  value: z.object({
    metadata: z.object({ phone_number_id: z.string(), display_phone_number: z.string().optional() }),
    contacts: z.array(z.object({ profile: z.object({ name: z.string() }).optional(), wa_id: z.string() })).optional(),
    messages: z.array(anyMessage).optional(),
    statuses: z.array(z.unknown()).optional(),
  }),
  field: z.string().optional(),
});

export const webhookEnvelopeSchema = z.object({
  object: z.string(),
  entry: z.array(z.object({ id: z.string().optional(), changes: z.array(change) })),
});

export type WebhookEnvelope = z.infer<typeof webhookEnvelopeSchema>;

export type InboundMessage = {
  phoneNumberId: string;
  waId: string;
  contactName: string | null;
  messageId: string;
  timestamp: number;
  type: 'TEXT' | 'AUDIO' | 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'LOCATION' | 'INTERACTIVE';
  text: string | null;
  mediaId: string | null;
  mediaMimeType: string | null;
  caption: string | null;
};

const TYPE_MAP: Record<string, InboundMessage['type']> = {
  text: 'TEXT',
  audio: 'AUDIO',
  image: 'IMAGE',
  video: 'VIDEO',
  document: 'DOCUMENT',
  sticker: 'IMAGE',
  location: 'LOCATION',
  interactive: 'INTERACTIVE',
};

/** Faz o parse do envelope e retorna as mensagens recebidas já normalizadas. */
export function extractInboundMessages(raw: unknown): InboundMessage[] {
  const env = webhookEnvelopeSchema.parse(raw);
  const out: InboundMessage[] = [];

  for (const entry of env.entry) {
    for (const ch of entry.changes) {
      const { metadata, contacts, messages } = ch.value;
      if (!messages?.length) continue;
      const nameByWaId = new Map<string, string>();
      for (const c of contacts ?? []) {
        if (c.profile?.name) nameByWaId.set(c.wa_id, c.profile.name);
      }

      for (const msg of messages) {
        const media =
          'audio' in msg ? msg.audio : 'image' in msg ? msg.image : 'video' in msg ? msg.video : 'document' in msg ? msg.document : undefined;
        out.push({
          phoneNumberId: metadata.phone_number_id,
          waId: msg.from,
          contactName: nameByWaId.get(msg.from) ?? null,
          messageId: msg.id,
          timestamp: Number.parseInt(msg.timestamp, 10) || 0,
          type: TYPE_MAP[msg.type] ?? 'TEXT',
          text: 'text' in msg ? msg.text.body : null,
          mediaId: media?.id ?? null,
          mediaMimeType: media?.mime_type ?? null,
          caption:
            (('image' in msg && msg.image?.caption) ||
              ('video' in msg && msg.video?.caption) ||
              ('document' in msg && msg.document?.caption) ||
              null) as string | null,
        });
      }
    }
  }
  return out;
}
