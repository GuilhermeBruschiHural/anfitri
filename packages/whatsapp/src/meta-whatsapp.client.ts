import type { SendResult, SendTextParams, WhatsappClient } from './whatsapp-client.port';

const GRAPH_VERSION = 'v21.0';

/**
 * Cliente real do WhatsApp Cloud API (Graph). Usado quando há credenciais; em
 * dev/test o `MockWhatsappClient` assume no lugar (factory por ConfigService).
 */
export class MetaWhatsappClient implements WhatsappClient {
  readonly name = 'meta';

  constructor(private readonly baseUrl = `https://graph.facebook.com/${GRAPH_VERSION}`) {}

  async sendText(params: SendTextParams): Promise<SendResult> {
    const res = await fetch(`${this.baseUrl}/${params.phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${params.accessToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: params.message.toWaId,
        type: 'text',
        text: { body: params.message.text },
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Falha ao enviar WhatsApp (${res.status}): ${detail.slice(0, 200)}`);
    }
    const data = (await res.json()) as { messages?: Array<{ id: string }> };
    const externalId = data.messages?.[0]?.id;
    if (!externalId) throw new Error('Resposta do Meta sem message id');
    return { externalId };
  }
}
