import { z } from 'zod';
import { isValidE164, onlyDigits, toE164 } from '../utils/phone';

/** Telefone já em E.164. */
export const e164Schema = z
  .string()
  .refine(isValidE164, { message: 'Telefone deve estar no formato E.164 (ex: +5511999999999)' });

/** Aceita telefone em qualquer formato e normaliza para E.164. */
export const phoneInputSchema = z
  .string()
  .transform((raw, ctx) => {
    const normalized = toE164(raw);
    if (!normalized) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Telefone inválido' });
      return z.NEVER;
    }
    return normalized;
  });

/** CNPJ apenas com validação de formato (14 dígitos). Validação de dígito verificador fica para o backend. */
export const cnpjSchema = z
  .string()
  .transform((value) => onlyDigits(value))
  .refine((digits) => digits.length === 14, { message: 'CNPJ deve ter 14 dígitos' });

/** Query de paginação padrão da API. */
export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
