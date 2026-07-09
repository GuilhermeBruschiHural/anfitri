/**
 * @imobia/whatsapp
 *
 * Cliente e parsers do WhatsApp Cloud API (Meta), independentes de framework.
 * Adaptadores real (Meta) e mock; verificação de assinatura HMAC; parser do
 * envelope do webhook. Testável sem credenciais.
 */
export * from './signature';
export * from './webhook.schema';
export * from './whatsapp-client.port';
export * from './mock-whatsapp.client';
export * from './meta-whatsapp.client';
