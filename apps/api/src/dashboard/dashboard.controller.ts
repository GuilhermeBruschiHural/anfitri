import { Controller, ForbiddenException, Get, UseGuards } from '@nestjs/common';
import type { DashboardOverview } from '@imobia/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { DashboardService } from './dashboard.service';

@Controller('api/dashboard')
@UseGuards(SessionGuard)
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get()
  overview(@CurrentUser() user: SessionUser | undefined): Promise<DashboardOverview> {
    if (!user?.organizationId) {
      throw new ForbiddenException('Usuário sem organização vinculada');
    }
    return this.dashboard.overview(user.organizationId);
  }
}
