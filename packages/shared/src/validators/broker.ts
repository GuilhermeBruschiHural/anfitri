import { z } from 'zod';

const optionalString = z.preprocess(
  (v) => (v === '' || v == null ? undefined : v),
  z.string().trim().max(500).optional(),
);

/** Edição do perfil de corretor (docs/escopo §4.4.4). Não altera papel/role. */
export const updateBrokerSchema = z
  .object({
    creci: optionalString,
    bio: optionalString,
    specialties: z.array(z.string().trim().min(1)).max(20).optional(),
    acceptsNewLeads: z.boolean().optional(),
    leadCapacity: z.coerce.number().int().min(0).max(1000).optional(),
    visitDurationMinutes: z.coerce.number().int().min(15).max(480).optional(),
    bufferMinutes: z.coerce.number().int().min(0).max(240).optional(),
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), {
    message: 'Informe ao menos um campo para atualizar',
  });

export type UpdateBrokerData = z.output<typeof updateBrokerSchema>;
