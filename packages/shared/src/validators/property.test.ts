import { PropertyPurpose, PropertyStatus, PropertyType } from '@imobia/database';
import { describe, expect, it } from 'vitest';
import { createPropertySchema } from './property';

const base = {
  title: 'Apartamento teste',
  type: PropertyType.APARTMENT,
  purpose: PropertyPurpose.SALE,
  address: 'Rua Joaquim Floriano',
  neighborhood: 'Itaim Bibi',
  city: 'São Paulo',
  state: 'SP',
  zipCode: '04534-000',
};

describe('createPropertySchema', () => {
  it('aceita payload mínimo e aplica defaults', () => {
    const r = createPropertySchema.parse(base);
    expect(r.status).toBe(PropertyStatus.PROVISIONAL);
    expect(r.infrastructure).toEqual([]);
    expect(r.published).toBe(false);
    expect(r.useTitleOnSite).toBe(true);
  });

  it('trata strings vazias como ausentes', () => {
    const r = createPropertySchema.parse({ ...base, internalCode: '', zoning: '' });
    expect(r.internalCode).toBeUndefined();
    expect(r.zoning).toBeUndefined();
  });

  it('exige título e localização', () => {
    const r = createPropertySchema.safeParse({
      type: PropertyType.HOUSE,
      purpose: PropertyPurpose.RENT,
    });
    expect(r.success).toBe(false);
  });

  it('bloqueia anunciar sem autorização para comercialização (§2.8)', () => {
    const r = createPropertySchema.safeParse({ ...base, published: true, authorizedToSell: false });
    expect(r.success).toBe(false);
  });

  it('permite anunciar quando autorizado', () => {
    const r = createPropertySchema.safeParse({ ...base, published: true, authorizedToSell: true });
    expect(r.success).toBe(true);
  });
});
