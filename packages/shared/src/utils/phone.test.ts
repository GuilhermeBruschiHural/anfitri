import { describe, expect, it } from 'vitest';
import { isValidE164, maskPhoneE164, onlyDigits, toE164 } from './phone';

describe('toE164', () => {
  it('prefixa o DDI 55 em número local de 11 dígitos', () => {
    expect(toE164('11999990000')).toBe('+5511999990000');
  });

  it('prefixa o DDI em número local de 10 dígitos (fixo)', () => {
    expect(toE164('1133334444')).toBe('+551133334444');
  });

  it('aceita números já formatados com máscara', () => {
    expect(toE164('(11) 99999-0000')).toBe('+5511999990000');
  });

  it('mantém número que já vem com DDI', () => {
    expect(toE164('+55 11 99999-0000')).toBe('+5511999990000');
  });

  it('trata DDD 55 (RS) sem confundir com DDI', () => {
    expect(toE164('55999990000')).toBe('+5555999990000');
  });

  it('remove prefixo internacional discado 00', () => {
    expect(toE164('005511999990000')).toBe('+5511999990000');
  });

  it('retorna null para entradas inválidas', () => {
    expect(toE164('')).toBeNull();
    expect(toE164('abc')).toBeNull();
    expect(toE164('123')).toBeNull();
  });
});

describe('isValidE164', () => {
  it('valida formato E.164', () => {
    expect(isValidE164('+5511999990000')).toBe(true);
    expect(isValidE164('5511999990000')).toBe(false);
    expect(isValidE164('+0511999990000')).toBe(false);
  });
});

describe('maskPhoneE164', () => {
  it('mantém DDI+DDD e os 4 últimos dígitos', () => {
    expect(maskPhoneE164('+5511999990000')).toBe('+5511***0000');
  });

  it('protege contra entradas curtas', () => {
    expect(maskPhoneE164('+551')).toBe('+***');
  });
});

describe('onlyDigits', () => {
  it('remove tudo que não é dígito', () => {
    expect(onlyDigits('+55 (11) 99999-0000')).toBe('5511999990000');
  });
});
