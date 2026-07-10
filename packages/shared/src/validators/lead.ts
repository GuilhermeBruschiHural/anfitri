import { LeadStage, LeadTemperature } from '@imobia/database';
import { z } from 'zod';
import { toE164 } from '../utils/phone';

const emptyToUndefined = (v: unknown) => (v === '' || v == null ? undefined : v);
const optionalString = z.preprocess(emptyToUndefined, z.string().trim().optional());
const optionalEmail = z.preprocess(
  emptyToUndefined,
  z.string().trim().email('E-mail inválido').optional(),
);

/** Normaliza para E.164 ou registra erro de validação no campo `phone`. */
function normalizePhone(phone: string, ctx: z.RefinementCtx): string {
  const e164 = toE164(phone);
  if (!e164) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Telefone inválido', path: ['phone'] });
    return z.NEVER as never;
  }
  return e164;
}

/**
 * Criação manual de lead (corretor). Telefone é obrigatório (chave do pipeline);
 * o `Lead` guarda os dois: `phone` cru e `phoneE164` para o match via WhatsApp.
 */
export const createLeadSchema = z
  .object({
    name: optionalString,
    email: optionalEmail,
    phone: z.string().trim().min(8, 'Informe um telefone válido'),
    stage: z.nativeEnum(LeadStage).default(LeadStage.NEW),
    temperature: z.nativeEnum(LeadTemperature).default(LeadTemperature.COLD),
    source: optionalString,
    sourceCampaign: optionalString,
    brokerId: optionalString,
  })
  .transform((data, ctx) => ({ ...data, phoneE164: normalizePhone(data.phone, ctx) }));

export type CreateLeadInput = z.input<typeof createLeadSchema>;
export type CreateLeadData = z.output<typeof createLeadSchema>;

/** Edição de lead — todos os campos opcionais. */
export const updateLeadSchema = z
  .object({
    name: optionalString,
    email: optionalEmail,
    phone: z.preprocess(
      emptyToUndefined,
      z.string().trim().min(8, 'Informe um telefone válido').optional(),
    ),
    stage: z.nativeEnum(LeadStage).optional(),
    temperature: z.nativeEnum(LeadTemperature).optional(),
    source: optionalString,
    sourceCampaign: optionalString,
    brokerId: optionalString,
  })
  .transform((data, ctx) =>
    data.phone == null ? data : { ...data, phoneE164: normalizePhone(data.phone, ctx) },
  );

export type UpdateLeadData = z.output<typeof updateLeadSchema>;

/** Mudança de estágio no funil (drag/quick action no Kanban). */
export const moveLeadStageSchema = z.object({
  stage: z.nativeEnum(LeadStage),
});

export type MoveLeadStageData = z.output<typeof moveLeadStageSchema>;

/** Filtros da listagem (query string). Strings vazias = sem filtro. */
export const leadQuerySchema = z.object({
  q: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional()),
  stage: z.preprocess(emptyToUndefined, z.nativeEnum(LeadStage).optional()),
  temperature: z.preprocess(emptyToUndefined, z.nativeEnum(LeadTemperature).optional()),
  brokerId: z.preprocess(emptyToUndefined, z.string().optional()),
  // "handover" = apenas leads cujo atendimento de WhatsApp foi escalado para humano.
  attention: z.preprocess(emptyToUndefined, z.enum(['handover']).optional()),
});

export type LeadQuery = z.output<typeof leadQuerySchema>;
