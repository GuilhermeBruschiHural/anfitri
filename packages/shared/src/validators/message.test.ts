import { describe, expect, it } from 'vitest';
import { addNoteSchema } from './message';

describe('addNoteSchema', () => {
  it('exige conteúdo não vazio e apara espaços', () => {
    expect(addNoteSchema.safeParse({ content: '   ' }).success).toBe(false);
    const parsed = addNoteSchema.parse({ content: '  ligou  ' });
    expect(parsed.content).toBe('ligou');
  });

  it('default de direction é OUTBOUND', () => {
    expect(addNoteSchema.parse({ content: 'x' }).direction).toBe('OUTBOUND');
  });

  it('aceita INBOUND e rejeita valores fora do enum', () => {
    expect(addNoteSchema.safeParse({ content: 'x', direction: 'INBOUND' }).success).toBe(true);
    expect(addNoteSchema.safeParse({ content: 'x', direction: 'SIDEWAYS' }).success).toBe(false);
  });

  it('rejeita conteúdo acima de 4000 caracteres', () => {
    expect(addNoteSchema.safeParse({ content: 'a'.repeat(4001) }).success).toBe(false);
  });
});
