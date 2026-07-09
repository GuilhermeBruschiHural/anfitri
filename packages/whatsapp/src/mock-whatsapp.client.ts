import type { SendResult, SendTextParams, WhatsappClient } from './whatsapp-client.port';

/**
 * Cliente de WhatsApp em memória para dev/test (sem credenciais). Registra as
 * mensagens "enviadas" para inspeção e devolve um externalId determinístico.
 */
export class MockWhatsappClient implements WhatsappClient {
  readonly name = 'mock';
  readonly sent: Array<SendTextParams & { externalId: string }> = [];
  private counter = 0;

  async sendText(params: SendTextParams): Promise<SendResult> {
    this.counter += 1;
    const externalId = `mock-wamid-${this.counter}`;
    this.sent.push({ ...params, externalId });
    return { externalId };
  }

  reset(): void {
    this.sent.length = 0;
    this.counter = 0;
  }
}
