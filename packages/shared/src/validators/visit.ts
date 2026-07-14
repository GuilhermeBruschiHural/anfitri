import { VisitOutcome, VisitStatus } from '@imobia/database';
import { z } from 'zod';

const emptyToUndefined = (v: unknown) => (v === '' || v == null ? undefined : v);
const optionalString = z.preprocess(
  (v) => (v === '' || v == null ? undefined : v),
  z.string().trim().optional(),
);

/** Criação de visita (docs/functions §4.4.3). Corretor é opcional: BROKER assume a si. */
export const createVisitSchema = z.object({
  leadId: z.string().min(1, 'Lead obrigatório'),
  propertyId: z.string().min(1, 'Imóvel obrigatório'),
  brokerId: optionalString,
  scheduledAt: z.coerce.date({ invalid_type_error: 'Data/hora inválida' }),
  durationMinutes: z.coerce.number().int().min(15).max(480).default(60),
});

export type CreateVisitData = z.output<typeof createVisitSchema>;

/** Atualização de visita: status, resultado pós-visita, anotações e reagendamento. */
export const updateVisitSchema = z
  .object({
    status: z.nativeEnum(VisitStatus).optional(),
    outcome: z.nativeEnum(VisitOutcome).optional(),
    outcomeNotes: optionalString,
    feedbackFromBroker: optionalString,
    scheduledAt: z.coerce.date().optional(),
    durationMinutes: z.coerce.number().int().min(15).max(480).optional(),
    cancelReason: optionalString,
  })
  .refine((d) => Object.values(d).some((v) => v !== undefined), {
    message: 'Informe ao menos um campo para atualizar',
  });

export type UpdateVisitData = z.output<typeof updateVisitSchema>;

/** Filtros da agenda (query string). Strings vazias = sem filtro. */
export const visitQuerySchema = z.object({
  status: z.preprocess(emptyToUndefined, z.nativeEnum(VisitStatus).optional()),
  brokerId: z.preprocess(emptyToUndefined, z.string().optional()),
  from: z.preprocess(emptyToUndefined, z.coerce.date().optional()),
  to: z.preprocess(emptyToUndefined, z.coerce.date().optional()),
});

export type VisitQuery = z.output<typeof visitQuerySchema>;
