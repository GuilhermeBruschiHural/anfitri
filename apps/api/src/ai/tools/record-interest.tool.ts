import { prisma } from '@imobia/database';
import type { AgentTool, ToolContext } from '@imobia/ai';
import { z } from 'zod';

const argsSchema = z.object({
  internalCode: z.string().trim().min(1),
  level: z.enum(['SHOWN', 'CLICKED', 'REQUESTED_VISIT']).optional(),
});

/**
 * Registra o interesse do lead num imóvel (docs/escopo §4.3.3): cria/atualiza a
 * relação LeadInterest. Escopo do imóvel e do lead vem do `ctx` (org do servidor)
 * — o LLM só informa o código do imóvel.
 */
export const recordInterestTool: AgentTool = {
  name: 'registrar_interesse',
  description:
    'Registra que o cliente demonstrou interesse num imóvel específico (pelo código interno). Use quando o cliente gostar, pedir detalhes ou fotos de um imóvel.',
  inputSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['internalCode'],
    properties: {
      internalCode: { type: 'string', description: 'Código interno do imóvel' },
      level: {
        type: 'string',
        enum: ['SHOWN', 'CLICKED', 'REQUESTED_VISIT'],
        description: 'Nível de interesse (default CLICKED)',
      },
    },
  },

  async execute(rawArgs: unknown, ctx: ToolContext): Promise<string> {
    const parsed = argsSchema.safeParse(rawArgs ?? {});
    if (!parsed.success) return 'Me diga o código do imóvel para registrar o interesse.';

    const property = await prisma.property.findFirst({
      where: {
        organizationId: ctx.organizationId,
        internalCode: parsed.data.internalCode,
        deletedAt: null,
      },
      select: { id: true, title: true },
    });
    if (!property) return 'Não encontrei esse imóvel para registrar o interesse.';

    const interest = parsed.data.level ?? 'CLICKED';
    await prisma.leadInterest.upsert({
      where: { leadId_propertyId: { leadId: ctx.leadId, propertyId: property.id } },
      update: { interest, source: 'ai_conversation' },
      create: { leadId: ctx.leadId, propertyId: property.id, interest, source: 'ai_conversation' },
    });
    return `Interesse em "${property.title}" registrado.`;
  },
};
