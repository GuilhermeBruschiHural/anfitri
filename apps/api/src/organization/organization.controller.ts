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
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@imobia/database';
import {
  type CreateInvitationData,
  type UpdateOrganizationData,
  createInvitationSchema,
  updateOrganizationSchema,
} from '@imobia/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import {
  type BrokerOption,
  type InvitationView,
  InvitationService,
  type MemberView,
} from './invitation.service';
import { type OrganizationView, OrganizationService } from './organization.service';

@Controller('api/organization')
@UseGuards(SessionGuard)
export class OrganizationController {
  constructor(
    private readonly organizations: OrganizationService,
    private readonly invitations: InvitationService,
  ) {}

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

  /** Membros da organização (qualquer membro vê a equipe). */
  @Get('members')
  members(@CurrentUser() user: SessionUser | undefined): Promise<MemberView[]> {
    return this.invitations.listMembers(requireOrg(user));
  }

  /** Corretores da organização para atribuição de leads (qualquer membro). */
  @Get('brokers')
  brokers(@CurrentUser() user: SessionUser | undefined): Promise<BrokerOption[]> {
    return this.invitations.listBrokers(requireOrg(user));
  }

  /** Convites pendentes — OWNER/ADMIN. */
  @Get('invitations')
  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  listInvitations(@CurrentUser() user: SessionUser | undefined): Promise<InvitationView[]> {
    return this.invitations.listPending(requireOrg(user));
  }

  /** Cria um convite — OWNER/ADMIN. */
  @Post('invitations')
  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  createInvitation(
    @CurrentUser() user: SessionUser | undefined,
    @Body(new ZodValidationPipe(createInvitationSchema)) body: CreateInvitationData,
  ): Promise<InvitationView> {
    return this.invitations.create(requireOrg(user), user!.id, body);
  }

  /** Revoga um convite — OWNER/ADMIN. */
  @Delete('invitations/:id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @HttpCode(204)
  async revokeInvitation(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
  ): Promise<void> {
    const ok = await this.invitations.revoke(requireOrg(user), id);
    if (!ok) throw new NotFoundException('Convite não encontrado');
  }
}

function requireOrg(user: SessionUser | undefined): string {
  if (!user?.organizationId) {
    throw new ForbiddenException('Usuário sem organização vinculada');
  }
  return user.organizationId;
}
