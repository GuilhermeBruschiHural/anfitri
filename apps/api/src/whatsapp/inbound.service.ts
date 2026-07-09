import { Injectable, Logger } from '@nestjs/common';
import { type MessageType, type WhatsappStatus, prisma } from '@imobia/database';
import { maskPhoneE164, onlyDigits } from '@imobia/shared';
import type { InboundMessage } from '@imobia/whatsapp';
import { AgentService } from '../ai/agent.service';
import { ConversationService } from '../conversation/conversation.service';

// Contas realmente inativas: descartamos a mensagem (a org não deve mais receber).
// PENDING (onboarding) e RATE_LIMITED (limite de ENVIO, não de recebimento)
// continuam recebendo — descartá-las perderia leads permanentemente.
const INACTIVE_STATUSES: WhatsappStatus[] = ['BANNED', 'DISCONNECTED'];

export type IngestResult =
  | { status: 'ignored' }
  | { status: 'duplicate'; conversationId: string }
  | { status: 'created'; conversationId: string; leadId: string; organizationId: string };

@Injectable()
export class InboundService {
  private readonly logger = new Logger(InboundService.name);

  constructor(
    private readonly conversations: ConversationService,
    private readonly agent: AgentService,
  ) {}

  /**
   * Ingesta uma mensagem recebida do WhatsApp. Multi-tenant: a organização é
   * resolvida EXCLUSIVAMENTE pelo `phoneNumberId` da conta (nunca pelo telefone
   * do lead nem por default). Fail-closed: conta inexistente/inativa é descartada
   * (log + no-op). Idempotente por `externalId` (wamid).
   */
  async ingest(msg: InboundMessage): Promise<IngestResult> {
    const account = await prisma.whatsappAccount.findUnique({
      where: { phoneNumberId: msg.phoneNumberId },
      select: { id: true, organizationId: true, status: true },
    });
    if (!account || INACTIVE_STATUSES.includes(account.status)) {
      this.logger.warn(
        `Webhook ignorado: conta ${msg.phoneNumberId} inexistente/inativa (${maskPhoneE164('+' + onlyDigits(msg.waId))})`,
      );
      return { status: 'ignored' };
    }

    const organizationId = account.organizationId;
    const phoneE164 = `+${onlyDigits(msg.waId)}`;

    // Upsert do lead pela chave (org, phoneE164). A chave única não filtra
    // deletedAt, então um lead com soft-delete casaria no update; ao receber uma
    // nova mensagem, reativamos o lead (limpamos deletedAt) para não deixar as
    // mensagens órfãs/invisíveis.
    const lead = await prisma.lead.upsert({
      where: { organizationId_phoneE164: { organizationId, phoneE164 } },
      create: {
        organizationId,
        phone: msg.waId,
        phoneE164,
        name: msg.contactName ?? null,
        source: 'whatsapp',
        firstContactAt: new Date(),
        lastContactAt: new Date(),
      },
      update: { lastContactAt: new Date(), deletedAt: null },
      select: { id: true },
    });

    // Conversa do lead nesse número (única por [leadId, whatsappAccountId]).
    const conversation = await prisma.conversation.upsert({
      where: { leadId_whatsappAccountId: { leadId: lead.id, whatsappAccountId: account.id } },
      create: { organizationId, leadId: lead.id, whatsappAccountId: account.id },
      update: {},
      select: { id: true },
    });

    const content = msg.text ?? msg.caption ?? `[${msg.type.toLowerCase()}]`;
    const created = await this.conversations.appendExternalMessage(conversation.id, {
      direction: 'INBOUND',
      channel: 'WHATSAPP',
      type: msg.type as MessageType,
      content,
      sentBy: 'SYSTEM',
      externalId: msg.messageId,
      // timestamp real da mensagem (unix s) — preserva a ordem em entregas fora de ordem.
      sentAt: msg.timestamp > 0 ? new Date(msg.timestamp * 1000) : undefined,
    });

    if (!created) {
      return { status: 'duplicate', conversationId: conversation.id };
    }

    // Dispara a resposta do agente de forma assíncrona (após o ACK do webhook).
    // Só para mensagens novas (idempotente) — não bloqueia a resposta ao Meta.
    void this.agent.handleInbound(conversation.id).catch((err) => {
      this.logger.warn(
        `Falha no atendimento da IA (conv ${conversation.id}): ${err instanceof Error ? err.message : 'erro'}`,
      );
    });

    return { status: 'created', conversationId: conversation.id, leadId: lead.id, organizationId };
  }
}
