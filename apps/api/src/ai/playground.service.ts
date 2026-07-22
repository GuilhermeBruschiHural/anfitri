import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@imobia/database';
import {
  type AgentTool,
  type LlmMessage,
  type LlmProvider,
  buildSystemPrompt,
  runAgent,
} from '@imobia/ai';
import { ConfigService } from '../config/config.service';
import { LLM_PROVIDER, PLAYGROUND_TOOLS } from './ai.tokens';

/** Um turno de conversa vindo do playground (texto puro; sem tool_use/tool_result). */
export type PlaygroundTurn = { role: 'user' | 'assistant'; text: string };

export type PlaygroundReply = {
  reply: string;
  toolCalls: { name: string; ok: boolean }[];
  usage: { inputTokens: number; outputTokens: number };
  /** `true` quando a IA está em MOCK (sem ANTHROPIC_API_KEY) — a UI sinaliza isso. */
  mock: boolean;
};

/** Teto de tokens da resposta do playground (respostas de SDR são curtas). */
const PLAYGROUND_MAX_TOKENS = 1024;

/**
 * Playground de demonstração da IA: roda o MESMO agente SDR (system prompt e loop
 * de tool-use validados) que o WhatsApp, mas (a) com o subconjunto SOMENTE-LEITURA
 * de tools — nunca escreve no banco — e (b) sobre um histórico efêmero enviado pela
 * UI, sem persistir mensagens. A org vem SEMPRE do usuário autenticado (server-side);
 * as tools escopam tudo por ela (anti prompt-injection / multi-tenant).
 */
@Injectable()
export class AiPlaygroundService {
  constructor(
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(LLM_PROVIDER) private readonly llm: LlmProvider,
    @Inject(PLAYGROUND_TOOLS) private readonly tools: AgentTool[],
  ) {}

  async reply(organizationId: string, turns: PlaygroundTurn[]): Promise<PlaygroundReply> {
    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { name: true },
    });
    if (!org) throw new NotFoundException('Organização não encontrada');

    const messages: LlmMessage[] = turns.map((t) => ({
      role: t.role,
      content: [{ type: 'text', text: t.text }],
    }));

    const result = await runAgent({
      provider: this.llm,
      system: buildSystemPrompt({
        organizationName: org.name,
        isFirstMessage: messages.length <= 1,
      }),
      messages,
      tools: this.tools,
      // leadId/conversationId são placeholders: as tools read-only só usam a org.
      ctx: { organizationId, leadId: 'playground', conversationId: 'playground' },
      maxIterations: this.config.env.AI_MAX_TOOL_ITERATIONS,
      maxTokens: PLAYGROUND_MAX_TOKENS,
    });

    return {
      reply: result.text,
      toolCalls: result.toolCalls,
      usage: result.usage,
      mock: this.llm.name !== 'anthropic',
    };
  }
}
