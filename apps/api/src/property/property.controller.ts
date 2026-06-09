import { Body, Controller, ForbiddenException, Get, Post, UseGuards } from '@nestjs/common';
import { type CreatePropertyData, createPropertySchema } from '@imobia/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { CurrentUser } from '../auth/current-user.decorator';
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

  @Get()
  list(@CurrentUser() user: SessionUser | undefined): Promise<PropertySummary[]> {
    const organizationId = requireOrg(user);
    return this.properties.list(organizationId);
  }
}

function requireOrg(user: SessionUser | undefined): string {
  if (!user?.organizationId) {
    throw new ForbiddenException('Usuário sem organização vinculada');
  }
  return user.organizationId;
}
