import { z } from 'zod';
import type { InboundMessage } from './webhook.schema';

/**
 * Parser (Zod) do webhook da Evolution API (evento `messages.upsert`) →
 * `InboundMessage` normalizada (MESMO formato do Meta, para reusar a ingestão).
 * Entrada NÃO CONFIÁVEL: schema permissivo; eventos que não sejam mensagens
 * recebidas fazem o parse falhar (o controller apenas dá ACK).
 *
 * Evolution v2 posta: `{ event, instance, data: { key:{remoteJid,fromMe,id},
 * pushName, message:{conversation|extendedTextMessage:{text}|imageMessage...},
 * messageTimestamp } }`. `data` pode vir como objeto único ou array (batch).
 */

const keySchema = z.object({
  remoteJid: z.string(),
  fromMe: z.boolean().optional(),
  id: z.string(),
});

const messageDataSchema = z.object({
  key: keySchema,
  pushName: z.string().nullish(),
  message: z.record(z.unknown()).nullish(),
  messageTimestamp: z.union([z.number(), z.string()]).nullish(),
});

// `data` é validado item-a-item (safeParse) dentro da função — assim eventos que
// não são de mensagem (connection.update, etc.) não estouram o parse do envelope.
const envelopeSchema = z.object({
  event: z.string().optional(),
  instance: z.string().optional(),
  data: z.unknown().optional(),
});

type ParsedContent = {
  type: InboundMessage['type'];
  text: string | null;
  caption: string | null;
};

const asStr = (v: unknown): string | null => (typeof v === 'string' ? v : null);

/** Extrai tipo/texto/legenda do objeto `message` do Baileys/Evolution. */
function parseContent(message: Record<string, unknown> | null | undefined): ParsedContent {
  if (!message) return { type: 'TEXT', text: null, caption: null };

  const conversation = asStr(message.conversation);
  if (conversation !== null) return { type: 'TEXT', text: conversation, caption: null };

  const ext = message.extendedTextMessage as { text?: unknown } | undefined;
  const extText = ext ? asStr(ext.text) : null;
  if (extText !== null) return { type: 'TEXT', text: extText, caption: null };

  const img = message.imageMessage as { caption?: unknown } | undefined;
  if (img) return { type: 'IMAGE', text: null, caption: asStr(img.caption) };

  const vid = message.videoMessage as { caption?: unknown } | undefined;
  if (vid) return { type: 'VIDEO', text: null, caption: asStr(vid.caption) };

  if (message.audioMessage || message.pttMessage) return { type: 'AUDIO', text: null, caption: null };

  const doc = message.documentMessage as { caption?: unknown } | undefined;
  if (doc) return { type: 'DOCUMENT', text: null, caption: asStr(doc.caption) };

  if (message.stickerMessage) return { type: 'IMAGE', text: null, caption: null };
  if (message.locationMessage) return { type: 'LOCATION', text: null, caption: null };

  return { type: 'TEXT', text: null, caption: null };
}

/** Deriva o wa_id (só dígitos) do remoteJid. Ignora grupos e broadcast. */
function waIdFromJid(jid: string): string | null {
  if (jid.endsWith('@g.us') || jid === 'status@broadcast') return null; // grupo/broadcast
  const at = jid.indexOf('@');
  const local = at >= 0 ? jid.slice(0, at) : jid;
  const digits = local.replace(/\D/g, '');
  return digits.length > 0 ? digits : null;
}

/** Faz o parse do webhook da Evolution e retorna as mensagens recebidas normalizadas. */
export function extractEvolutionInboundMessages(raw: unknown): InboundMessage[] {
  const env = envelopeSchema.parse(raw); // só estoura se `raw` não for um objeto
  // Se o evento vier no corpo e não for de mensagem, ignora (o path também pode
  // carregar o evento — nesse caso `event` é ausente e seguimos pelo formato).
  if (env.event && env.event !== 'messages.upsert') return [];
  if (!env.instance || env.data == null) return [];

  const rawItems = Array.isArray(env.data) ? env.data : [env.data];
  const out: InboundMessage[] = [];

  for (const item of rawItems) {
    const parsed = messageDataSchema.safeParse(item);
    if (!parsed.success) continue; // não tem a forma de uma mensagem — pula
    const d = parsed.data;

    if (d.key.fromMe) continue; // eco da nossa própria mensagem
    const waId = waIdFromJid(d.key.remoteJid);
    if (!waId) continue; // grupo/broadcast

    const { type, text, caption } = parseContent(d.message ?? null);
    const ts =
      typeof d.messageTimestamp === 'string'
        ? Number.parseInt(d.messageTimestamp, 10) || 0
        : (d.messageTimestamp ?? 0);

    out.push({
      phoneNumberId: env.instance, // a org é resolvida pelo nome da instância
      waId,
      contactName: d.pushName ?? null,
      messageId: d.key.id,
      timestamp: ts,
      type,
      text,
      // Mídia da Evolution vem por fluxo próprio (base64/endpoint) — fora do escopo
      // do teste de texto; download seguro (anti-SSRF) é BT-016 quando ativar mídia.
      mediaId: null,
      mediaMimeType: null,
      caption,
    });
  }
  return out;
}
