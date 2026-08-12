/**
 * @imobia/whatsapp
 *
 * Cliente e parsers do WhatsApp, independentes de framework. Canais: Meta Cloud
 * API (oficial) e Evolution API (self-hosted, p/ teste — ver ADR-0004), + mock.
 * Verificação de assinatura HMAC (Meta); parsers de webhook. Testável sem chaves.
 */
export * from './signature';
export * from './webhook.schema';
export * from './whatsapp-client.port';
export * from './mock-whatsapp.client';
export * from './meta-whatsapp.client';
export * from './evolution-whatsapp.client';
export * from './evolution-webhook.schema';
export * from './evolution-admin.client';
