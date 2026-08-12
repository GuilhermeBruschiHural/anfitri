import type { SendResult, SendTextParams, WhatsappClient } from './whatsapp-client.port';

/**
 * Cliente de WhatsApp via Evolution API (self-hosted). Mapeia o contrato genérico
 * `WhatsappClient` para a Evolution:
 *   - `phoneNumberId` → nome da INSTÂNCIA Evolution;
 *   - `accessToken`   → apikey da instância (descriptografada da WhatsappAccount).
 * O base URL do servidor Evolution vem por construtor (config server-wide).
 *
 * Direcionado à Evolution API **v2** (`POST /message/sendText/{instance}`, body
 * `{ number, text }`). Para v1 o body é `{ number, textMessage: { text } }`.
 *
 * ⚠️ §11.1: no modo Baileys é um canal NÃO oficial (risco de banimento) — uso
 * apenas para número de TESTE. Produção deve usar o Meta oficial. Ver ADR-0004.
 */
export class EvolutionWhatsappClient implements WhatsappClient {
  readonly name = 'evolution';

  constructor(private readonly baseUrl: string) {}

  async sendText(params: SendTextParams): Promise<SendResult> {
    const base = this.baseUrl.replace(/\/+$/, '');
    const url = `${base}/message/sendText/${encodeURIComponent(params.phoneNumberId)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { apikey: params.accessToken, 'content-type': 'application/json' },
      body: JSON.stringify({ number: params.message.toWaId, text: params.message.text }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Falha ao enviar via Evolution (${res.status}): ${detail.slice(0, 200)}`);
    }
    const data = (await res.json().catch(() => ({}))) as {
      key?: { id?: string };
      messageId?: string;
    };
    const externalId = data.key?.id ?? data.messageId;
    if (!externalId) throw new Error('Resposta da Evolution sem message id');
    return { externalId };
  }
}
