import { Injectable, Logger } from '@nestjs/common';
import { type MessageType, prisma } from '@imobia/database';
import { maskPhoneE164, onlyDigits } from '@imobia/shared';
import type { InboundMessage } from '@imobia/whatsapp';
import { ConversationService } from '../conversation/conversation.service';

export type IngestResult =
  | { status: 'ignored' }
  | { status: 'duplicate'; conversationId: string }
  | { status: 'created'; conversationId: string; leadId: string; organizationId: string };

@Injectable()
export class InboundService {
  private readonly logger = new Logger(InboundService.name);

  constructor(private readonly conversations: ConversationService) {}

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
    if (!account || account.status !== 'CONNECTED') {
      this.logger.warn(
        `Webhook ignorado: conta ${msg.phoneNumberId} inexistente/inativa (${maskPhoneE164('+' + onlyDigits(msg.waId))})`,
      );
      return { status: 'ignored' };
    }

    const organizationId = account.organizationId;
    const phoneE164 = `+${onlyDigits(msg.waId)}`;

    // Upsert do lead pela chave (org, phoneE164). Não sobrescreve dados existentes.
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
      update: { lastContactAt: new Date() },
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
    });

    if (!created) {
      return { status: 'duplicate', conversationId: conversation.id };
    }
    return { status: 'created', conversationId: conversation.id, leadId: lead.id, organizationId };
  }
}
