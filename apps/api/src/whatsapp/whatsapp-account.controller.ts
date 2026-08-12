import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  NotFoundException,
  Post,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@imobia/database';
import { type ConnectWhatsappData, connectWhatsappSchema } from '@imobia/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { type WhatsappAccountView, WhatsappAccountService } from './whatsapp-account.service';
import {
  type ConnectionStatus,
  type QrConnectResult,
  WhatsappProvisioningService,
} from './whatsapp-provisioning.service';

@Controller('api/whatsapp/account')
@UseGuards(SessionGuard)
export class WhatsappAccountController {
  constructor(
    private readonly accounts: WhatsappAccountService,
    private readonly provisioning: WhatsappProvisioningService,
  ) {}

  /** Conta da imobiliária (qualquer membro; sem o token). */
  @Get()
  get(@CurrentUser() user: SessionUser | undefined): Promise<WhatsappAccountView> {
    return this.accounts.get(requireOrg(user));
  }

  /** Onboarding automático: cria a instância na Evolution e devolve o QR. OWNER/ADMIN. */
  @Post('qr')
  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  startQr(@CurrentUser() user: SessionUser | undefined): Promise<QrConnectResult> {
    return this.provisioning.startQrConnect(requireOrg(user));
  }

  /** Polling do status da conexão do QR (finaliza a conta ao conectar). */
  @Get('qr/status')
  qrStatus(@CurrentUser() user: SessionUser | undefined): Promise<ConnectionStatus> {
    return this.provisioning.checkConnection(requireOrg(user));
  }

  /** Conecta/atualiza o número — OWNER/ADMIN. */
  @Post()
  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  connect(
    @CurrentUser() user: SessionUser | undefined,
    @Body(new ZodValidationPipe(connectWhatsappSchema)) body: ConnectWhatsappData,
  ): Promise<NonNullable<WhatsappAccountView>> {
    return this.accounts.connect(requireOrg(user), body);
  }

  /** Desconecta o número — OWNER/ADMIN. */
  @Delete()
  @UseGuards(RolesGuard)
  @Roles(UserRole.OWNER, UserRole.ADMIN)
  @HttpCode(204)
  async disconnect(@CurrentUser() user: SessionUser | undefined): Promise<void> {
    const ok = await this.accounts.disconnect(requireOrg(user));
    if (!ok) throw new NotFoundException('Nenhuma conta conectada');
  }
}

function requireOrg(user: SessionUser | undefined): string {
  if (!user?.organizationId) {
    throw new ForbiddenException('Usuário sem organização vinculada');
  }
  return user.organizationId;
}
