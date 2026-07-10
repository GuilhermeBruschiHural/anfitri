import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { type AddNoteData, type MessageTimelineItem, addNoteSchema } from '@imobia/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { LeadService } from '../lead/lead.service';
import { ConversationService } from './conversation.service';

@Controller('api/leads/:leadId')
@UseGuards(SessionGuard)
export class ConversationController {
  constructor(
    private readonly conversations: ConversationService,
    private readonly leads: LeadService,
  ) {}

  /** Histórico de mensagens/notas do lead (respeita a visibilidade do corretor). */
  @Get('messages')
  async timeline(
    @CurrentUser() user: SessionUser | undefined,
    @Param('leadId') leadId: string,
  ): Promise<MessageTimelineItem[]> {
    return this.conversations.timelineForLead(requireOrg(user), leadId, await this.scopeFor(user));
  }

  /** Registra uma nota manual no histórico do lead. */
  @Post('messages')
  async addNote(
    @CurrentUser() user: SessionUser | undefined,
    @Param('leadId') leadId: string,
    @Body(new ZodValidationPipe(addNoteSchema)) body: AddNoteData,
  ): Promise<MessageTimelineItem> {
    return this.conversations.addNote(
      requireOrg(user),
      leadId,
      user!.id,
      body,
      await this.scopeFor(user),
    );
  }

  /** Estado do atendimento (IA x humano) do lead. */
  @Get('attendance')
  async attendance(
    @CurrentUser() user: SessionUser | undefined,
    @Param('leadId') leadId: string,
  ): Promise<{ handoverToHuman: boolean; handoverReason: string | null; hasWhatsapp: boolean }> {
    return this.conversations.attendance(requireOrg(user), leadId, await this.scopeFor(user));
  }

  /** Assume o atendimento (handover) ou devolve para a IA. */
  @Patch('handover')
  async setHandover(
    @CurrentUser() user: SessionUser | undefined,
    @Param('leadId') leadId: string,
    @Body(new ZodValidationPipe(z.object({ handover: z.boolean() }))) body: { handover: boolean },
  ): Promise<{ handoverToHuman: boolean }> {
    const ok = await this.conversations.setHandover(
      requireOrg(user),
      leadId,
      body.handover,
      await this.scopeFor(user),
    );
    if (!ok) throw new NotFoundException('Este lead não tem conversa de WhatsApp.');
    return { handoverToHuman: body.handover };
  }

  /** BROKER vê só os próprios leads; OWNER/ADMIN veem tudo. */
  private async scopeFor(user: SessionUser | undefined): Promise<string | undefined> {
    if (user?.role !== 'BROKER') return undefined;
    return (await this.leads.brokerIdForUser(user.id)) ?? '__no_broker__';
  }
}

function requireOrg(user: SessionUser | undefined): string {
  if (!user?.organizationId) {
    throw new ForbiddenException('Usuário sem organização vinculada');
  }
  return user.organizationId;
}
