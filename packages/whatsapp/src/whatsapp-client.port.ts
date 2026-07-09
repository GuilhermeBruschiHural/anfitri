/** Contrato do cliente de envio do WhatsApp (adaptadores: Meta real ou mock). */
export type OutboundText = { toWaId: string; text: string };
export type SendResult = { externalId: string };

export type SendTextParams = {
  /** Access token (já descriptografado) da WhatsappAccount. */
  accessToken: string;
  phoneNumberId: string;
  message: OutboundText;
};

export interface WhatsappClient {
  readonly name: string;
  sendText(params: SendTextParams): Promise<SendResult>;
}
