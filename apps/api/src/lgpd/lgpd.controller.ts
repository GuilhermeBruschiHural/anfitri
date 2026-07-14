import {
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@imobia/database';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { type AuditTrailItem, type LeadDataExport, LgpdService } from './lgpd.service';

/** Endpoints de titular (LGPD art. 18). Restritos a gestores (dados sensíveis). */
@Controller('api/lgpd')
@UseGuards(SessionGuard, RolesGuard)
@Roles(UserRole.OWNER, UserRole.ADMIN)
export class LgpdController {
  constructor(private readonly lgpd: LgpdService) {}

  /** Exporta todos os dados pessoais do lead (acesso/portabilidade). */
  @Get('leads/:leadId/export')
  async export(
    @CurrentUser() user: SessionUser | undefined,
    @Param('leadId') leadId: string,
  ): Promise<LeadDataExport> {
    return this.lgpd.exportLead(requireOrg(user), leadId, user?.id);
  }

  /** Direito ao esquecimento: anonimiza o lead e apaga o conteúdo das mensagens. */
  @Post('leads/:leadId/erase')
  @HttpCode(200)
  async erase(
    @CurrentUser() user: SessionUser | undefined,
    @Param('leadId') leadId: string,
  ): Promise<{ erased: true }> {
    return this.lgpd.eraseLead(requireOrg(user), leadId, user?.id);
  }

  /** Trilha de auditoria das ações sensíveis da organização. */
  @Get('log')
  async log(@CurrentUser() user: SessionUser | undefined): Promise<AuditTrailItem[]> {
    return this.lgpd.auditTrail(requireOrg(user));
  }
}

function requireOrg(user: SessionUser | undefined): string {
  if (!user?.organizationId) {
    throw new ForbiddenException('Usuário sem organização vinculada');
  }
  return user.organizationId;
}
