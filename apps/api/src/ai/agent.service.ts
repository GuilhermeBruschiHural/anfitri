import { Inject, Injectable, Logger } from '@nestjs/common';
import { prisma } from '@imobia/database';
import { onlyDigits } from '@imobia/shared';
import {
  type AgentTool,
  type LlmMessage,
  type LlmProvider,
  buildSystemPrompt,
  runAgent,
} from '@imobia/ai';
import type { WhatsappClient } from '@imobia/whatsapp';
import { ConfigService } from '../config/config.service';
import { ConversationService } from '../conversation/conversation.service';
import { EncryptionService } from '../crypto/encryption.service';
import { AGENT_TOOLS, LLM_PROVIDER, WHATSAPP_CLIENT } from './ai.tokens';

const HISTORY_LIMIT = 20;

@Injectable()
export class AgentService {
  private readonly logger = new Logger(AgentService.name);

  constructor(
    // @Inject explícito em todos os params: sob o esbuild (tsx dev), misturar
    // params sem decorator com params @Inject(Symbol) emite paramtypes
    // inconsistentes e o 1º (ConfigService) vinha como undefined no boot.
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(ConversationService) private readonly conversations: ConversationService,
    @Inject(EncryptionService) private readonly encryption: EncryptionService,
    @Inject(LLM_PROVIDER) private readonly llm: LlmProvider,
    @Inject(WHATSAPP_CLIENT) private readonly whatsapp: WhatsappClient,
    @Inject(AGENT_TOOLS) private readonly tools: AgentTool[],
  ) {}

  /**
   * Gera e envia a resposta do agente para uma conversa (disparado após ingestão
   * de mensagem INBOUND). Curto-circuita se a conversa está em handover humano.
   */
  async handleInbound(conversationId: string): Promise<void> {
    const conv = await prisma.conversation.findUnique({
      where: { id: conversationId },
      select: {
        organizationId: true,
        leadId: true,
        handoverToHuman: true,
        lead: { select: { name: true, phoneE164: true } },
        organization: { select: { name: true } },
        whatsappAccount: { select: { phoneNumberId: true, accessTokenEncrypted: true } },
      },
    });
    if (!conv || conv.handoverToHuman) return;

    // Teto de custo (BT-015): limita respostas da IA por conversa/minuto. Sob um
    // flood de mensagens, paramos de invocar o LLM em vez de gastar sem limite.
    const repliesLastMinute = await prisma.message.count({
      where: {
        conversationId,
        direction: 'OUTBOUND',
        sentBy: 'AI',
        sentAt: { gte: new Date(Date.now() - 60_000) },
      },
    });
    if (repliesLastMinute >= this.config.env.AI_MAX_REPLIES_PER_MIN) {
      this.logger.warn(`Teto de respostas/min atingido na conversa ${conversationId} — pulando IA`);
      return;
    }

    const rows = await prisma.message.findMany({
      where: { conversationId },
      orderBy: { sentAt: 'asc' },
      take: HISTORY_LIMIT,
      select: { direction: true, content: true },
    });
    const messages: LlmMessage[] = rows.map((m) => ({
      role: m.direction === 'INBOUND' ? 'user' : 'assistant',
      content: [{ type: 'text', text: m.content }],
    }));
    if (messages.length === 0 || messages[0]!.role !== 'user') return; // precisa começar com o lead

    let result;
    try {
      result = await runAgent({
        provider: this.llm,
        system: buildSystemPrompt({
          organizationName: conv.organization.name,
          leadName: conv.lead.name,
          isFirstMessage: messages.length <= 1,
        }),
        messages,
        tools: this.tools,
        ctx: { organizationId: conv.organizationId, leadId: conv.leadId, conversationId },
        maxIterations: this.config.env.AI_MAX_TOOL_ITERATIONS,
      });
    } catch (err) {
      this.logger.warn(`Falha ao gerar resposta da IA (conv ${conversationId}): ${msg(err)}`);
      return;
    }

    // Persiste a resposta como OUTBOUND (sentBy AI), independentemente do envio.
    await this.conversations.appendMessage(conversationId, {
      direction: 'OUTBOUND',
      channel: 'WHATSAPP',
      type: 'TEXT',
      content: result.text,
      sentBy: 'AI',
      aiMetadata: { model: this.llm.name, toolCalls: result.toolCalls, usage: result.usage },
    });

    // Envia via WhatsApp (mock em dev). O token é descriptografado só aqui e NUNCA
    // entra no contexto do LLM. Falha de envio não deve derrubar o fluxo.
    if (!conv.whatsappAccount) return;
    try {
      const accessToken = this.encryption.decrypt(conv.whatsappAccount.accessTokenEncrypted);
      await this.whatsapp.sendText({
        accessToken,
        phoneNumberId: conv.whatsappAccount.phoneNumberId,
        message: { toWaId: onlyDigits(conv.lead.phoneE164), text: result.text },
      });
    } catch (err) {
      this.logger.warn(`Falha ao enviar resposta no WhatsApp (conv ${conversationId}): ${msg(err)}`);
    }
  }
}

const msg = (e: unknown): string => (e instanceof Error ? e.message : 'erro');
