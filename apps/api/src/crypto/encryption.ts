import { createDecipheriv, createCipheriv, createHash, randomBytes } from 'node:crypto';

/**
 * Criptografia simétrica em camada de aplicação para segredos sensíveis (ex.:
 * access token do WhatsApp/Meta) antes de irem ao banco (CLAUDE §4.8).
 *
 * AES-256-GCM: confidencialidade + integridade (o authTag é verificado no
 * `final()`; qualquer adulteração lança erro). IV aleatório de 96 bits por
 * operação — nunca reutilizado. A chave de 32 bytes é derivada do `ENCRYPTION_KEY`
 * via SHA-256, então o segredo do ambiente pode ter qualquer tamanho (>= 16).
 *
 * Formato serializado: `v1:<iv b64>:<authTag b64>:<ciphertext b64>`.
 */
const ALGO = 'aes-256-gcm';
const IV_BYTES = 12;
const PREFIX = 'v1';

function deriveKey(secret: string): Buffer {
  if (!secret) throw new Error('ENCRYPTION_KEY ausente para criptografia');
  return createHash('sha256').update(secret, 'utf8').digest();
}

export function encryptSecret(plaintext: string, secret: string): string {
  const key = deriveKey(secret);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGO, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [
    PREFIX,
    iv.toString('base64'),
    authTag.toString('base64'),
    ciphertext.toString('base64'),
  ].join(':');
}

export function decryptSecret(payload: string, secret: string): string {
  const parts = payload.split(':');
  if (parts.length !== 4 || parts[0] !== PREFIX) {
    throw new Error('Formato de dado criptografado inválido');
  }
  const [, ivB64, tagB64, ctB64] = parts;
  const key = deriveKey(secret);
  const decipher = createDecipheriv(ALGO, key, Buffer.from(ivB64!, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64!, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(ctB64!, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}
