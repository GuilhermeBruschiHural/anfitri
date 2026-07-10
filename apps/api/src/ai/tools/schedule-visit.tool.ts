import { prisma } from '@imobia/database';
import type { AgentTool, ToolContext } from '@imobia/ai';
import { z } from 'zod';

const argsSchema = z.object({
  internalCode: z.string().trim().min(1),
  preferredTime: z.string().trim().min(1).max(200).optional(),
});

/**
 * Registra uma SOLICITAÇÃO de visita: valida o imóvel na org, marca a conversa
 * para handover humano (um corretor confirma dia/horário e atribui a agenda) e
 * guarda a preferência do cliente. Não cria a visita direto — pré-agendamento
 * (functions.md §5.4): a confirmação/atribuição de corretor é do humano.
 */
export const scheduleVisitTool: AgentTool = {
  name: 'agendar_visita',
  description:
    'Registra o pedido de visita do cliente a um imóvel (pelo código) e encaminha para um corretor confirmar. Use quando o cliente quiser agendar/visitar um imóvel.',
  inputSchema: {
    type: 'object',
    additionalProperties: false,
    required: ['internalCode'],
    properties: {
      internalCode: { type: 'string', description: 'Código interno do imóvel' },
      preferredTime: { type: 'string', description: 'Preferência de dia/horário informada pelo cliente' },
    },
  },

  async execute(rawArgs: unknown, ctx: ToolContext): Promise<string> {
    const parsed = argsSchema.safeParse(rawArgs ?? {});
    if (!parsed.success) return 'Para agendar, me diga o código do imóvel.';

    const property = await prisma.property.findFirst({
      where: { organizationId: ctx.organizationId, internalCode: parsed.data.internalCode, deletedAt: null },
      select: { title: true, internalCode: true, status: true },
    });
    if (!property) return 'Não encontrei esse imóvel para agendar a visita.';
    if (property.status !== 'AVAILABLE') return `O imóvel "${property.title}" não está mais disponível para visita.`;

    const pref = parsed.data.preferredTime ? ` — preferência: ${parsed.data.preferredTime}` : '';
    await prisma.conversation.update({
      where: { id: ctx.conversationId },
      data: {
        handoverToHuman: true,
        handoverReason: `Visita solicitada: ${property.title} (cód. ${property.internalCode ?? '—'})${pref}`,
        handoverAt: new Date(),
      },
    });
    return 'Pedido de visita registrado! Um corretor vai confirmar o dia e horário com você em instantes.';
  },
};
