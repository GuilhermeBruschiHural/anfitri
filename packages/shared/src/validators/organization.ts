import { z } from 'zod';

const emptyToUndefined = (v: unknown) => (v === '' || v == null ? undefined : v);

/** Dados editáveis da imobiliária (tela de configurações / onboarding). */
export const updateOrganizationSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome da imobiliária').max(120),
  cnpj: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .transform((v) => v.replace(/\D/g, ''))
      .refine((d) => d.length === 14, 'CNPJ deve ter 14 dígitos')
      .optional(),
  ),
  primaryColor: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida (use #RRGGBB)')
      .optional(),
  ),
});

export type UpdateOrganizationData = z.output<typeof updateOrganizationSchema>;
