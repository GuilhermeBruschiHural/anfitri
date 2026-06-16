import '@fastify/multipart';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  type CreateLeadData,
  type LeadImportSummary,
  type LeadQuery,
  type MoveLeadStageData,
  type UpdateLeadData,
  createLeadSchema,
  leadQuerySchema,
  moveLeadStageSchema,
  updateLeadSchema,
} from '@imobia/shared';
import type { FastifyRequest } from 'fastify';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { type LeadSummary, LeadService } from './lead.service';

@Controller('api/leads')
@UseGuards(SessionGuard)
export class LeadController {
  constructor(private readonly leads: LeadService) {}

  @Post()
  async create(
    @CurrentUser() user: SessionUser | undefined,
    @Body(new ZodValidationPipe(createLeadSchema)) body: CreateLeadData,
  ): Promise<{ id: string }> {
    const organizationId = requireOrg(user);
    // Corretor cria leads já atribuídos a si (para constarem na sua carteira).
    if (user?.role === 'BROKER') {
      const brokerId = await this.leads.brokerIdForUser(user.id);
      if (brokerId) body = { ...body, brokerId };
    }
    return this.leads.create(organizationId, body);
  }

  // Importação em massa via CSV (multipart, campo "file").
  @Post('import')
  async importCsv(
    @CurrentUser() user: SessionUser | undefined,
    @Req() req: FastifyRequest,
  ): Promise<LeadImportSummary> {
    const organizationId = requireOrg(user);
    const file = await req.file();
    if (!file) throw new BadRequestException('Envie um arquivo CSV no campo "file".');
    const buffer = await file.toBuffer();
    return this.leads.importCsv(organizationId, buffer.toString('utf-8'));
  }

  @Get()
  async list(
    @CurrentUser() user: SessionUser | undefined,
    @Query(new ZodValidationPipe(leadQuerySchema)) query: LeadQuery,
  ): Promise<LeadSummary[]> {
    return this.leads.list(requireOrg(user), query, await this.scopeFor(user));
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
  ): Promise<LeadSummary> {
    const lead = await this.leads.findOne(requireOrg(user), id, await this.scopeFor(user));
    if (!lead) throw new NotFoundException('Lead não encontrado');
    return lead;
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateLeadSchema)) body: UpdateLeadData,
  ): Promise<{ id: string }> {
    const result = await this.leads.update(requireOrg(user), id, body, await this.scopeFor(user));
    if (!result) throw new NotFoundException('Lead não encontrado');
    return result;
  }

  @Patch(':id/stage')
  async moveStage(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(moveLeadStageSchema)) body: MoveLeadStageData,
  ): Promise<{ id: string; stage: string }> {
    const result = await this.leads.moveStage(
      requireOrg(user),
      id,
      body.stage,
      await this.scopeFor(user),
    );
    if (!result) throw new NotFoundException('Lead não encontrado');
    return result;
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
  ): Promise<void> {
    const ok = await this.leads.remove(requireOrg(user), id, await this.scopeFor(user));
    if (!ok) throw new NotFoundException('Lead não encontrado');
  }

  /**
   * Escopo de visibilidade do ator: OWNER/ADMIN veem tudo (`undefined`); BROKER
   * vê só os próprios leads (seu Broker.id, ou um sentinela que zera a visão se
   * ainda não tiver perfil de corretor).
   */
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
