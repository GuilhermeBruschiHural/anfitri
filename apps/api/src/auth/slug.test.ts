import { describe, expect, it } from 'vitest';
import { organizationSlug } from './slug';

describe('organizationSlug', () => {
  it('normaliza acentos e espaços', () => {
    expect(organizationSlug('Imobiliária São José')).toBe('imobiliaria-sao-jose');
  });

  it('remove caracteres especiais e hifens nas pontas', () => {
    expect(organizationSlug('  Imóveis & Cia!! ')).toBe('imoveis-cia');
  });

  it('limita o tamanho a 40 caracteres', () => {
    expect(organizationSlug('a'.repeat(60)).length).toBe(40);
  });

  it('cai no fallback quando não sobra nada', () => {
    expect(organizationSlug('!!!')).toBe('imobiliaria');
    expect(organizationSlug('')).toBe('imobiliaria');
  });
});
