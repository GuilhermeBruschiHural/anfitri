import { prisma } from '@imobia/database';
import type { AgentTool, ToolContext } from '@imobia/ai';
import { z } from 'zod';

const argsSchema = z.object({ reason: z.string().trim().max(280).optional() });

/**
 * Escala a conversa para um atendente humano (marca handoverToHuman na conversa
 * do contexto). Use quando o cliente pedir humano, ficar hostil, ou o pedido
 * fugir do escopo (jurídico, negociação fora da alçada).
 */
export const handoverTool: AgentTool = {
  name: 'falar_com_humano',
  description:
    'Transfere o atendimento para um corretor humano. Use quando o cliente pedir, ficar irritado, ou a dúvida sair do escopo (jurídico, negociação de valores).',
  inputSchema: {
    type: 'object',
    additionalProperties: false,
    properties: { reason: { type: 'string', description: 'Motivo breve da transferência' } },
  },

  async execute(rawArgs: unknown, ctx: ToolContext): Promise<string> {
    const parsed = argsSchema.safeParse(rawArgs ?? {});
    const reason = parsed.success ? (parsed.data.reason ?? null) : null;
    await prisma.conversation.update({
      where: { id: ctx.conversationId }, // sempre do contexto
      data: { handoverToHuman: true, handoverReason: reason, handoverAt: new Date() },
    });
    return 'Transferência para um corretor humano registrada. Avise o cliente que um atendente dará sequência.';
  },
};
