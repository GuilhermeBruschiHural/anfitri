import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Verifica a assinatura `X-Hub-Signature-256` do webhook da Meta.
 *
 * A assinatura é HMAC-SHA256 do **corpo cru** (bytes exatos recebidos) usando o
 * app secret do Meta, no formato `sha256=<hexdigest>`. Comparação em tempo
 * constante (`timingSafeEqual`); qualquer diferença de tamanho já reprova.
 *
 * IMPORTANTE: precisa do corpo cru (rawBody), nunca do JSON re-serializado — a
 * ordem/whitespace mudaria o hash. Rejeitar ANTES de qualquer parse/DB.
 */
export function verifyMetaSignature(
  rawBody: Buffer | string,
  signatureHeader: string | undefined | null,
  appSecret: string,
): boolean {
  if (!signatureHeader || !appSecret) return false;
  const expected = `sha256=${createHmac('sha256', appSecret).update(rawBody).digest('hex')}`;
  const received = Buffer.from(signatureHeader);
  const computed = Buffer.from(expected);
  if (received.length !== computed.length) return false;
  return timingSafeEqual(received, computed);
}

/**
 * Compara o `hub.verify_token` (verificação GET do webhook) em tempo constante.
 */
export function verifyChallengeToken(received: string | undefined, expected: string): boolean {
  if (!received || !expected) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
