import { Injectable, NotFoundException } from '@nestjs/common';
import {
  type MessageChannel,
  type MessageDirection,
  type MessageSender,
  type MessageType,
  Prisma,
  prisma,
} from '@imobia/database';
import type { AddNoteData, MessageTimelineItem } from '@imobia/shared';

const MESSAGE_SELECT = {
  id: true,
  direction: true,
  channel: true,
  type: true,
  content: true,
  sentBy: true,
  sentAt: true,
  user: { select: { name: true } },
} satisfies Prisma.MessageSelect;

type MessageRow = Prisma.MessageGetPayload<{ select: typeof MESSAGE_SELECT }>;

const toTimelineItem = (row: MessageRow): MessageTimelineItem => {
  const { user, ...rest } = row;
  return {
    ...rest,
    sentAt: rest.sentAt.toISOString(),
    authorName: user?.name ?? null,
  } as MessageTimelineItem;
};

export type AppendMessageInput = {
  direction: MessageDirection;
  channel: MessageChannel;
  type: MessageType;
  content: string;
  sentBy: MessageSender;
  userId?: string | null;
  externalId?: string | null;
  aiMetadata?: Prisma.InputJsonValue;
  /** Momento real da mensagem (ex.: timestamp do WhatsApp); default = agora. */
  sentAt?: Date;
};

@Injectable()
export class ConversationService {
  /**
   * Verifica que o lead pertence à organização (e ao corretor, se restrito).
   * Lança 404 se não visível. Retorna o id do lead.
   */
  private async assertLeadVisible(
    organizationId: string,
    leadId: string,
    restrictBrokerId?: string,
  ): Promise<void> {
    const lead = await prisma.lead.findFirst({
      where: {
        id: leadId,
        organizationId,
        deletedAt: null,
        ...(restrictBrokerId == null ? {} : { brokerId: restrictBrokerId }),
      },
      select: { id: true },
    });
    if (!lead) throw new NotFoundException('Lead não encontrado');
  }

  /** Estado de atendimento do lead (handover IA↔humano). */
  async attendance(
    organizationId: string,
    leadId: string,
    restrictBrokerId?: string,
  ): Promise<{ handoverToHuman: boolean; handoverReason: string | null; hasWhatsapp: boolean }> {
    await this.assertLeadVisible(organizationId, leadId, restrictBrokerId);
    const conv = await prisma.conversation.findFirst({
      where: { organizationId, leadId, whatsappAccountId: { not: null } },
      select: { handoverToHuman: true, handoverReason: true },
    });
    return {
      handoverToHuman: conv?.handoverToHuman ?? false,
      handoverReason: conv?.handoverReason ?? null,
      hasWhatsapp: conv != null,
    };
  }

  /**
   * Define o atendimento como humano (handover) ou devolve para a IA. Atua na
   * conversa de WhatsApp do lead. `false` se não há conversa de WhatsApp.
   */
  async setHandover(
    organizationId: string,
    leadId: string,
    handover: boolean,
    restrictBrokerId?: string,
  ): Promise<boolean> {
    await this.assertLeadVisible(organizationId, leadId, restrictBrokerId);
    const conv = await prisma.conversation.findFirst({
      where: { organizationId, leadId, whatsappAccountId: { not: null } },
      select: { id: true },
    });
    if (!conv) return false;
    await prisma.conversation.update({
      where: { id: conv.id },
      data: {
        handoverToHuman: handover,
        handoverAt: handover ? new Date() : null,
        handoverReason: handover ? 'Assumido manualmente por um corretor' : null,
      },
    });
    return true;
  }

  /** Histórico (todas as mensagens das conversas do lead), ordem cronológica. */
  async timelineForLead(
    organizationId: string,
    leadId: string,
    restrictBrokerId?: string,
  ): Promise<MessageTimelineItem[]> {
    await this.assertLeadVisible(organizationId, leadId, restrictBrokerId);
    const rows = await prisma.message.findMany({
      where: { conversation: { leadId, organizationId } },
      orderBy: { sentAt: 'asc' },
      select: MESSAGE_SELECT,
    });
    return rows.map(toTimelineItem);
  }

  /** Registra uma nota manual do time no histórico do lead. */
  async addNote(
    organizationId: string,
    leadId: string,
    userId: string,
    data: AddNoteData,
    restrictBrokerId?: string,
  ): Promise<MessageTimelineItem> {
    await this.assertLeadVisible(organizationId, leadId, restrictBrokerId);
    const conversation = await this.getOrCreateInternalConversation(organizationId, leadId);
    const message = await this.appendMessage(conversation.id, {
      direction: data.direction as MessageDirection,
      channel: 'INTERNAL',
      type: 'TEXT',
      content: data.content,
      sentBy: 'HUMAN',
      userId,
    });
    return message;
  }

  /** Conversa interna (canal manual) do lead — cria se não existir. */
  async getOrCreateInternalConversation(
    organizationId: string,
    leadId: string,
  ): Promise<{ id: string }> {
    const existing = await prisma.conversation.findFirst({
      where: { organizationId, leadId, whatsappAccountId: null },
      select: { id: true },
    });
    if (existing) return existing;
    return prisma.conversation.create({
      data: { organizationId, leadId },
      select: { id: true },
    });
  }

  /**
   * Anexa uma mensagem a uma conversa e atualiza os contadores (messageCount,
   * lastMessageAt) na mesma transação. Reutilizado pela nota manual e, depois,
   * pelo webhook do WhatsApp.
   */
  /**
   * Igual ao `appendMessage`, mas idempotente por `externalId` (wamid): se a
   * mensagem já foi inserida (P2002 no índice único), retorna `null` — o webhook
   * usa isso para não reprocessar/duplicar. Requer `externalId` no input.
   */
  async appendExternalMessage(
    conversationId: string,
    input: AppendMessageInput,
  ): Promise<MessageTimelineItem | null> {
    try {
      return await this.appendMessage(conversationId, input);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        return null;
      }
      throw err;
    }
  }

  async appendMessage(
    conversationId: string,
    input: AppendMessageInput,
  ): Promise<MessageTimelineItem> {
    const [message] = await prisma.$transaction([
      prisma.message.create({
        data: {
          conversationId,
          direction: input.direction,
          channel: input.channel,
          type: input.type,
          content: input.content,
          sentBy: input.sentBy,
          userId: input.userId ?? null,
          externalId: input.externalId ?? null,
          aiMetadata: input.aiMetadata,
          ...(input.sentAt ? { sentAt: input.sentAt } : {}),
        },
        select: MESSAGE_SELECT,
      }),
      prisma.conversation.update({
        where: { id: conversationId },
        data: { messageCount: { increment: 1 }, lastMessageAt: new Date() },
      }),
    ]);
    return toTimelineItem(message);
  }
}
