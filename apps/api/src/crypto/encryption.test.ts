import { describe, expect, it } from 'vitest';
import { decryptSecret, encryptSecret } from './encryption';

const KEY = 'test-encryption-key-0123456789';

describe('encryption (AES-256-GCM)', () => {
  it('round-trip: decrypt(encrypt(x)) === x', () => {
    const secret = 'EAAG...meta-access-token...xyz';
    const enc = encryptSecret(secret, KEY);
    expect(decryptSecret(enc, KEY)).toBe(secret);
  });

  it('produz cifra no formato v1:iv:tag:ct e não vaza o texto claro', () => {
    const enc = encryptSecret('sensivel', KEY);
    const parts = enc.split(':');
    expect(parts[0]).toBe('v1');
    expect(parts).toHaveLength(4);
    expect(enc).not.toContain('sensivel');
  });

  it('IV aleatório: duas cifras do mesmo texto diferem', () => {
    expect(encryptSecret('x', KEY)).not.toBe(encryptSecret('x', KEY));
  });

  it('falha ao descriptografar com chave errada', () => {
    const enc = encryptSecret('segredo', KEY);
    expect(() => decryptSecret(enc, 'chave-diferente-totalmente')).toThrow();
  });

  it('detecta adulteração (authTag inválido)', () => {
    const enc = encryptSecret('segredo', KEY);
    const parts = enc.split(':');
    // corrompe o ciphertext
    const tampered = [parts[0], parts[1], parts[2], Buffer.from('outro').toString('base64')].join(':');
    expect(() => decryptSecret(tampered, KEY)).toThrow();
  });

  it('rejeita formato inválido', () => {
    expect(() => decryptSecret('não-é-cifra', KEY)).toThrow('inválido');
    expect(() => decryptSecret('v2:a:b:c', KEY)).toThrow('inválido');
  });

  it('lança se a chave estiver vazia', () => {
    expect(() => encryptSecret('x', '')).toThrow('ENCRYPTION_KEY');
  });
});
