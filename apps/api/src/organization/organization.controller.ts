import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@imobia/database';
import { type UpdateOrganizationData, updateOrganizationSchema } from '@imobia/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { type OrganizationView, OrganizationService } from './organization.service';

@Controller('api/organization')
@UseGuards(SessionGuard)
export class OrganizationController {
  constructor(private readonly organizations: OrganizationService) {}

  /** Organização do usuário logado (qualquer membro). */
  @Get()
  async get(@CurrentUser() user: SessionUser | undefined): Promise<OrganizationView> {
    const organizationId = requireOrg(user);
    const org = await this.organizations.get(organizationId);
    if (!org) throw new NotFoundException('Organização não encontrada');
    return org;
  }

  /** Atualiza dados da imobiliária — apenas OWNER/ADMIN. */
  @Patch()
  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  update(
    @CurrentUser() user: SessionUser | undefined,
    @Body(new ZodValidationPipe(updateOrganizationSchema)) body: UpdateOrganizationData,
  ): Promise<OrganizationView> {
    const organizationId = requireOrg(user);
    return this.organizations.update(organizationId, body);
  }
}

function requireOrg(user: SessionUser | undefined): string {
  if (!user?.organizationId) {
    throw new ForbiddenException('Usuário sem organização vinculada');
  }
  return user.organizationId;
}
