import { Prisma, prisma } from '@imobia/database';
import type { AgentTool, ToolContext } from '@imobia/ai';
import { z } from 'zod';

const argsSchema = z.object({
  purpose: z.enum(['buy', 'rent']).optional(),
  budgetMaxBRL: z.number().positive().max(1_000_000_000).optional(),
  minBedrooms: z.number().int().min(0).max(20).optional(),
  regionsOfInterest: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  urgency: z.enum(['low', 'medium', 'high']).optional(),
  personalNotes: z.string().trim().max(500).optional(),
});

/** Score de qualificação heurístico (0-100) pela completude do perfil. */
function scoreProfile(p: Record<string, unknown>): number {
  let s = 0;
  if (p.purpose) s += 15;
  if (typeof p.budgetMaxCents === 'number') s += 25;
  if (typeof p.minBedrooms === 'number') s += 10;
  if (Array.isArray(p.regionsOfInterest) && p.regionsOfInterest.length > 0) s += 20;
  if (p.urgency === 'high') s += 30;
  else if (p.urgency === 'medium') s += 15;
  else if (p.urgency === 'low') s += 5;
  return Math.min(100, s);
}

/**
 * Memória do lead (docs/escopo §4.3.4): a IA salva as preferências descobertas na
 * conversa no `profile` do lead e recalcula o score de qualificação. Escopo é
 * SEMPRE do `ctx` (org/lead do servidor) — args do LLM nunca definem quem é o lead.
 */
export const updateProfileTool: AgentTool = {
  name: 'atualizar_perfil',
  description:
    'Salva as preferências do cliente descobertas na conversa (finalidade compra/aluguel, orçamento máximo, nº mínimo de quartos, regiões/bairros de interesse, urgência). Use sempre que o cliente revelar o que procura.',
  inputSchema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      purpose: { type: 'string', enum: ['buy', 'rent'], description: 'comprar ou alugar' },
      budgetMaxBRL: { type: 'number', description: 'Orçamento máximo em reais' },
      minBedrooms: { type: 'number', description: 'Nº mínimo de quartos' },
      regionsOfInterest: {
        type: 'array',
        items: { type: 'string' },
        description: 'Bairros/regiões de interesse',
      },
      urgency: { type: 'string', enum: ['low', 'medium', 'high'] },
      personalNotes: { type: 'string', description: 'Observações relevantes (ex.: tem filhos, pet)' },
    },
  },

  async execute(rawArgs: unknown, ctx: ToolContext): Promise<string> {
    const parsed = argsSchema.safeParse(rawArgs ?? {});
    if (!parsed.success) return 'Não consegui entender as preferências; pode detalhar?';

    const lead = await prisma.lead.findFirst({
      where: { id: ctx.leadId, organizationId: ctx.organizationId, deletedAt: null },
      select: { profile: true },
    });
    if (!lead) return 'Não consegui atualizar o perfil agora.';

    const current =
      lead.profile && typeof lead.profile === 'object' && !Array.isArray(lead.profile)
        ? (lead.profile as Record<string, unknown>)
        : {};
    const next: Record<string, unknown> = { ...current };
    const a = parsed.data;
    if (a.purpose) next.purpose = a.purpose;
    if (a.budgetMaxBRL != null) next.budgetMaxCents = Math.round(a.budgetMaxBRL * 100);
    if (a.minBedrooms != null) next.minBedrooms = a.minBedrooms;
    if (a.regionsOfInterest) next.regionsOfInterest = a.regionsOfInterest;
    if (a.urgency) next.urgency = a.urgency;
    if (a.personalNotes) next.personalNotes = a.personalNotes;

    await prisma.lead.update({
      where: { id: ctx.leadId },
      data: { profile: next as Prisma.InputJsonValue, qualificationScore: scoreProfile(next) },
    });
    return 'Perfil atualizado — vou usar isso para recomendar os imóveis certos.';
  },
};
