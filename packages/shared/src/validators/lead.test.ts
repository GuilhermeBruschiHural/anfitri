import { describe, expect, it } from 'vitest';
import { createLeadSchema, leadQuerySchema, updateLeadSchema } from './lead';

describe('createLeadSchema', () => {
  it('normaliza telefone local para E.164 e injeta phoneE164', () => {
    const parsed = createLeadSchema.parse({ phone: '(11) 99999-0000', name: 'João' });
    expect(parsed.phoneE164).toBe('+5511999990000');
    expect(parsed.phone).toBe('(11) 99999-0000');
  });

  it('aplica defaults de stage e temperature', () => {
    const parsed = createLeadSchema.parse({ phone: '11999990000' });
    expect(parsed.stage).toBe('NEW');
    expect(parsed.temperature).toBe('COLD');
  });

  it('rejeita telefone inválido', () => {
    const res = createLeadSchema.safeParse({ phone: '123' });
    expect(res.success).toBe(false);
  });

  it('rejeita e-mail inválido', () => {
    const res = createLeadSchema.safeParse({ phone: '11999990000', email: 'não-é-email' });
    expect(res.success).toBe(false);
  });

  it('trata strings vazias como ausentes', () => {
    const parsed = createLeadSchema.parse({ phone: '11999990000', name: '', email: '' });
    expect(parsed.name).toBeUndefined();
    expect(parsed.email).toBeUndefined();
  });
});

describe('updateLeadSchema', () => {
  it('aceita objeto vazio (nenhuma mudança)', () => {
    const res = updateLeadSchema.safeParse({});
    expect(res.success).toBe(true);
  });

  it('normaliza telefone quando informado', () => {
    const parsed = updateLeadSchema.parse({ phone: '11988887777' });
    expect(parsed.phoneE164).toBe('+5511988887777');
  });
});

describe('leadQuerySchema', () => {
  it('ignora filtros vazios', () => {
    const parsed = leadQuerySchema.parse({ q: '', stage: '' });
    expect(parsed.q).toBeUndefined();
    expect(parsed.stage).toBeUndefined();
  });

  it('valida estágio do enum', () => {
    expect(leadQuerySchema.safeParse({ stage: 'PROPOSAL' }).success).toBe(true);
    expect(leadQuerySchema.safeParse({ stage: 'INVALIDO' }).success).toBe(false);
  });
});
