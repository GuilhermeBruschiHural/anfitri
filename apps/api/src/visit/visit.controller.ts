import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  type CreateVisitData,
  type UpdateVisitData,
  type VisitQuery,
  createVisitSchema,
  updateVisitSchema,
  visitQuerySchema,
} from '@imobia/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { LeadService } from '../lead/lead.service';
import { type VisitSummary, VisitService } from './visit.service';

@Controller('api/visits')
@UseGuards(SessionGuard)
export class VisitController {
  constructor(
    private readonly visits: VisitService,
    private readonly leads: LeadService,
  ) {}

  /** Agenda consolidada — corretor vê só as próprias; OWNER/ADMIN veem todas. */
  @Get()
  async list(
    @CurrentUser() user: SessionUser | undefined,
    @Query(new ZodValidationPipe(visitQuerySchema)) query: VisitQuery,
  ): Promise<VisitSummary[]> {
    return this.visits.list(requireOrg(user), query, await this.scopeFor(user));
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
  ): Promise<VisitSummary> {
    const visit = await this.visits.findOne(requireOrg(user), id, await this.scopeFor(user));
    if (!visit) throw new NotFoundException('Visita não encontrada');
    return visit;
  }

  @Post()
  async create(
    @CurrentUser() user: SessionUser | undefined,
    @Body(new ZodValidationPipe(createVisitSchema)) body: CreateVisitData,
  ): Promise<{ id: string }> {
    // Corretor agenda para si por padrão (se não escolher outro).
    const fallbackBrokerId =
      user?.role === 'BROKER' ? ((await this.leads.brokerIdForUser(user.id)) ?? undefined) : undefined;
    return this.visits.create(requireOrg(user), body, fallbackBrokerId);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateVisitSchema)) body: UpdateVisitData,
  ): Promise<VisitSummary> {
    return this.visits.update(requireOrg(user), id, body, await this.scopeFor(user));
  }

  /** BROKER só enxerga/mexe nas próprias visitas; OWNER/ADMIN em todas. */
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
