import { describe, expect, it } from 'vitest';
import { createDocumentSchema, documentQuerySchema, updateDocumentSchema } from './document';

describe('createDocumentSchema', () => {
  it('exige título com ao menos 2 caracteres', () => {
    expect(createDocumentSchema.safeParse({ title: 'x' }).success).toBe(false);
    expect(createDocumentSchema.safeParse({ title: 'Contrato' }).success).toBe(true);
  });

  it('aplica categoria default OTHER', () => {
    const parsed = createDocumentSchema.parse({ title: 'Documento' });
    expect(parsed.category).toBe('OTHER');
  });

  it('valida o enum de categoria', () => {
    expect(createDocumentSchema.safeParse({ title: 'Doc', category: 'IDENTITY' }).success).toBe(true);
    expect(createDocumentSchema.safeParse({ title: 'Doc', category: 'XPTO' }).success).toBe(false);
  });

  it('trata strings vazias de vínculo como ausentes', () => {
    const parsed = createDocumentSchema.parse({ title: 'Doc', propertyId: '', leadId: '' });
    expect(parsed.propertyId).toBeUndefined();
    expect(parsed.leadId).toBeUndefined();
  });
});

describe('updateDocumentSchema', () => {
  it('aceita objeto vazio', () => {
    expect(updateDocumentSchema.safeParse({}).success).toBe(true);
  });
});

describe('documentQuerySchema', () => {
  it('ignora filtros vazios', () => {
    const parsed = documentQuerySchema.parse({ q: '', category: '' });
    expect(parsed.q).toBeUndefined();
    expect(parsed.category).toBeUndefined();
  });
});
