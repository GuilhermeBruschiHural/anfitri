import { describe, expect, it } from 'vitest';
import { mapPurpose, mapType, parseArea, parseBrlToCents, parseCount } from './property-csv';

describe('parseBrlToCents', () => {
  it('interpreta formato brasileiro com milhar e decimal', () => {
    expect(parseBrlToCents('R$ 450.000,00')).toBe(45000000);
    expect(parseBrlToCents('1.200,50')).toBe(120050);
    expect(parseBrlToCents('1200,5')).toBe(120050);
  });

  it('interpreta inteiros e decimais simples', () => {
    expect(parseBrlToCents('450000')).toBe(45000000);
    expect(parseBrlToCents('1200.50')).toBe(120050); // ponto decimal com 2 casas
    expect(parseBrlToCents('1.200')).toBe(120000); // ponto de milhar (>2 casas de agrupamento)
  });

  it('vazio → undefined, inválido → null', () => {
    expect(parseBrlToCents('')).toBeUndefined();
    expect(parseBrlToCents(undefined)).toBeUndefined();
    expect(parseBrlToCents('abc')).toBeNull();
    expect(parseBrlToCents('-10')).toBeNull();
  });
});

describe('parseCount / parseArea', () => {
  it('conta inteiros não-negativos', () => {
    expect(parseCount('3')).toBe(3);
    expect(parseCount('')).toBeUndefined();
    expect(parseCount('x')).toBeNull();
    expect(parseCount('-1')).toBeNull();
  });

  it('área aceita decimal e sufixo m²', () => {
    expect(parseArea('72,5')).toBe(72.5);
    expect(parseArea('120 m²')).toBe(120);
    expect(parseArea('inválida')).toBeNull();
  });
});

describe('mapType / mapPurpose', () => {
  it('mapeia rótulos pt-BR, nomes de enum e sinônimos', () => {
    expect(mapType('Apartamento')).toBe('APARTMENT');
    expect(mapType('apto')).toBe('APARTMENT');
    expect(mapType('APARTMENT')).toBe('APARTMENT');
    expect(mapType('Casa em condomínio')).toBe('CONDO_HOUSE');
    expect(mapType('terreno')).toBe('LAND');
    expect(mapType('desconhecido')).toBeUndefined();
  });

  it('mapeia finalidade com sinônimos de aluguel e ambos', () => {
    expect(mapPurpose('Venda')).toBe('SALE');
    expect(mapPurpose('Locação')).toBe('RENT');
    expect(mapPurpose('aluguel')).toBe('RENT');
    expect(mapPurpose('Venda e locação')).toBe('SALE_OR_RENT');
    expect(mapPurpose('ambos')).toBe('SALE_OR_RENT');
  });
});
