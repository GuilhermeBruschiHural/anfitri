import {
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
  UseGuards,
} from '@nestjs/common';
import {
  type CreateLeadData,
  type LeadQuery,
  type MoveLeadStageData,
  type UpdateLeadData,
  createLeadSchema,
  leadQuerySchema,
  moveLeadStageSchema,
  updateLeadSchema,
} from '@imobia/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { type LeadSummary, LeadService } from './lead.service';

@Controller('api/leads')
@UseGuards(SessionGuard)
export class LeadController {
  constructor(private readonly leads: LeadService) {}

  @Post()
  create(
    @CurrentUser() user: SessionUser | undefined,
    @Body(new ZodValidationPipe(createLeadSchema)) body: CreateLeadData,
  ): Promise<{ id: string }> {
    return this.leads.create(requireOrg(user), body);
  }

  @Get()
  list(
    @CurrentUser() user: SessionUser | undefined,
    @Query(new ZodValidationPipe(leadQuerySchema)) query: LeadQuery,
  ): Promise<LeadSummary[]> {
    return this.leads.list(requireOrg(user), query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
  ): Promise<LeadSummary> {
    const lead = await this.leads.findOne(requireOrg(user), id);
    if (!lead) throw new NotFoundException('Lead não encontrado');
    return lead;
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateLeadSchema)) body: UpdateLeadData,
  ): Promise<{ id: string }> {
    const result = await this.leads.update(requireOrg(user), id, body);
    if (!result) throw new NotFoundException('Lead não encontrado');
    return result;
  }

  @Patch(':id/stage')
  async moveStage(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(moveLeadStageSchema)) body: MoveLeadStageData,
  ): Promise<{ id: string; stage: string }> {
    const result = await this.leads.moveStage(requireOrg(user), id, body.stage);
    if (!result) throw new NotFoundException('Lead não encontrado');
    return result;
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
  ): Promise<void> {
    const ok = await this.leads.remove(requireOrg(user), id);
    if (!ok) throw new NotFoundException('Lead não encontrado');
  }
}

function requireOrg(user: SessionUser | undefined): string {
  if (!user?.organizationId) {
    throw new ForbiddenException('Usuário sem organização vinculada');
  }
  return user.organizationId;
}
