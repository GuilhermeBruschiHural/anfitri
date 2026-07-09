import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyChallengeToken, verifyMetaSignature } from './signature';

const SECRET = 'meta-app-secret-abc';
const body = JSON.stringify({ hello: 'world' });
const sign = (raw: string, secret: string) =>
  `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`;

describe('verifyMetaSignature', () => {
  it('aceita assinatura válida sobre o corpo cru', () => {
    expect(verifyMetaSignature(body, sign(body, SECRET), SECRET)).toBe(true);
  });

  it('rejeita assinatura de outro segredo', () => {
    expect(verifyMetaSignature(body, sign(body, 'outro'), SECRET)).toBe(false);
  });

  it('rejeita quando o corpo foi alterado (re-serializado)', () => {
    const tampered = JSON.stringify({ hello: 'world', extra: 1 });
    expect(verifyMetaSignature(tampered, sign(body, SECRET), SECRET)).toBe(false);
  });

  it('rejeita header ausente ou secret ausente', () => {
    expect(verifyMetaSignature(body, undefined, SECRET)).toBe(false);
    expect(verifyMetaSignature(body, sign(body, SECRET), '')).toBe(false);
  });

  it('rejeita header de tamanho diferente sem lançar', () => {
    expect(verifyMetaSignature(body, 'sha256=abc', SECRET)).toBe(false);
  });
});

describe('verifyChallengeToken', () => {
  it('compara em tempo constante e valida igual', () => {
    expect(verifyChallengeToken('tok-123', 'tok-123')).toBe(true);
    expect(verifyChallengeToken('tok-123', 'tok-999')).toBe(false);
    expect(verifyChallengeToken(undefined, 'tok')).toBe(false);
  });
});
