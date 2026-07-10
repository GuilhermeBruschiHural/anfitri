import '@fastify/multipart';
import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@imobia/database';
import {
  type CreatePropertyData,
  type PropertyImportSummary,
  type PropertyQuery,
  createPropertySchema,
  propertyQuerySchema,
} from '@imobia/shared';
import type { FastifyRequest } from 'fastify';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { type PropertySummary, PropertyService } from './property.service';

@Controller('api/properties')
@UseGuards(SessionGuard)
export class PropertyController {
  constructor(private readonly properties: PropertyService) {}

  @Post()
  create(
    @CurrentUser() user: SessionUser | undefined,
    @Body(new ZodValidationPipe(createPropertySchema)) body: CreatePropertyData,
  ): Promise<{ id: string }> {
    const organizationId = requireOrg(user);
    return this.properties.create(organizationId, body);
  }

  // Importação em massa via CSV (multipart, campo "file"). Restrito a gestores.
  @Post('import')
  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  async importCsv(
    @CurrentUser() user: SessionUser | undefined,
    @Req() req: FastifyRequest,
  ): Promise<PropertyImportSummary> {
    const organizationId = requireOrg(user);
    const file = await req.file();
    if (!file) throw new BadRequestException('Envie um arquivo CSV no campo "file".');
    const buffer = await file.toBuffer();
    return this.properties.importCsv(organizationId, buffer.toString('utf-8'));
  }

  @Get()
  list(
    @CurrentUser() user: SessionUser | undefined,
    @Query(new ZodValidationPipe(propertyQuerySchema)) query: PropertyQuery,
  ): Promise<PropertySummary[]> {
    const organizationId = requireOrg(user);
    return this.properties.list(organizationId, query);
  }

  @Get(':id')
  async findOne(@CurrentUser() user: SessionUser | undefined, @Param('id') id: string) {
    const organizationId = requireOrg(user);
    const property = await this.properties.findOne(organizationId, id);
    if (!property) {
      throw new NotFoundException('Imóvel não encontrado');
    }
    return property;
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(createPropertySchema)) body: CreatePropertyData,
  ): Promise<{ id: string }> {
    const organizationId = requireOrg(user);
    const result = await this.properties.update(organizationId, id, body);
    if (!result) throw new NotFoundException('Imóvel não encontrado');
    return result;
  }
}

function requireOrg(user: SessionUser | undefined): string {
  if (!user?.organizationId) {
    throw new ForbiddenException('Usuário sem organização vinculada');
  }
  return user.organizationId;
}
