import { describe, expect, it } from 'vitest';
import { brlToCents, centsToBRL } from './money';

// Intl pt-BR usa espaço não-quebrável (U+00A0 ou U+202F) entre "R$" e o número.
// Normalizamos para espaço comum nas asserções, sem usar whitespace irregular no código.
const norm = (s: string) => s.replace(/[\u00A0\u202F]/g, ' ');

describe('centsToBRL', () => {
  it('formata centavos como BRL', () => {
    expect(norm(centsToBRL(185000000))).toBe('R$ 1.850.000,00');
    expect(norm(centsToBRL(29700))).toBe('R$ 297,00');
  });

  it('aceita bigint', () => {
    expect(norm(centsToBRL(320000000n))).toBe('R$ 3.200.000,00');
  });
});

describe('brlToCents', () => {
  it('converte string formatada para centavos', () => {
    expect(brlToCents('R$ 1.850.000,00')).toBe(185000000);
    expect(brlToCents('1.500.000,00')).toBe(150000000);
    expect(brlToCents('297,90')).toBe(29790);
  });

  it('converte número para centavos', () => {
    expect(brlToCents(297)).toBe(29700);
    expect(brlToCents(1850000.5)).toBe(185000050);
  });

  it('retorna null para valores inválidos', () => {
    expect(brlToCents('abc')).toBeNull();
    expect(brlToCents('')).toBeNull();
  });
});
