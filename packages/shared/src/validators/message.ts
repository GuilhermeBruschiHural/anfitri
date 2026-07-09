import { z } from 'zod';

/**
 * Nota/registro manual de interação no histórico do lead. `direction` indica se
 * foi algo que o cliente disse (INBOUND) ou que o time disse/fez (OUTBOUND).
 */
export const addNoteSchema = z.object({
  content: z.string().trim().min(1, 'Escreva o conteúdo').max(4000),
  direction: z.enum(['INBOUND', 'OUTBOUND']).default('OUTBOUND'),
});

export type AddNoteData = z.output<typeof addNoteSchema>;
