import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { type UpdateBrokerData, updateBrokerSchema } from '@imobia/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { type BrokerProfile, BrokerService } from './broker.service';

@Controller('api/brokers')
@UseGuards(SessionGuard)
export class BrokerController {
  constructor(private readonly brokers: BrokerService) {}

  /** Lista os corretores: gestor vê todos; corretor vê só o próprio perfil. */
  @Get()
  async list(@CurrentUser() user: SessionUser | undefined): Promise<BrokerProfile[]> {
    const org = requireOrg(user);
    if (user!.role === 'OWNER' || user!.role === 'ADMIN') return this.brokers.list(org);
    const ownBrokerId = await this.brokers.brokerIdForUser(org, user!.id);
    return ownBrokerId ? [await this.brokers.profile(org, ownBrokerId)] : [];
  }

  /** Perfil + estatísticas do corretor logado (painel pessoal §4.4.4). */
  @Get('me')
  async me(@CurrentUser() user: SessionUser | undefined): Promise<BrokerProfile> {
    const org = requireOrg(user);
    const brokerId = await this.brokers.brokerIdForUser(org, user!.id);
    if (!brokerId) throw new NotFoundException('Você não tem um perfil de corretor.');
    return this.brokers.profile(org, brokerId);
  }

  @Get(':id')
  async get(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
  ): Promise<BrokerProfile> {
    await this.assertCanManage(user, id);
    return this.brokers.profile(requireOrg(user), id);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: SessionUser | undefined,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateBrokerSchema)) body: UpdateBrokerData,
  ): Promise<BrokerProfile> {
    await this.assertCanManage(user, id);
    return this.brokers.update(requireOrg(user), id, body);
  }

  /** OWNER/ADMIN mexem em qualquer corretor; BROKER só no próprio perfil. */
  private async assertCanManage(user: SessionUser | undefined, brokerId: string): Promise<void> {
    const org = requireOrg(user);
    if (user!.role === 'OWNER' || user!.role === 'ADMIN') return;
    const ownBrokerId = await this.brokers.brokerIdForUser(org, user!.id);
    if (ownBrokerId !== brokerId) {
      throw new ForbiddenException('Você só pode acessar o seu próprio perfil.');
    }
  }
}

function requireOrg(user: SessionUser | undefined): string {
  if (!user?.organizationId) {
    throw new ForbiddenException('Usuário sem organização vinculada');
  }
  return user.organizationId;
}
