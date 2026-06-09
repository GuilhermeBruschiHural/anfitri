import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser } from './current-user.decorator';
import { SessionGuard, type SessionUser } from './session.guard';

@Controller('api')
export class MeController {
  /** Retorna o usuário autenticado. Útil para o front confirmar a sessão. */
  @UseGuards(SessionGuard)
  @Get('me')
  me(@CurrentUser() user: SessionUser): { user: SessionUser } {
    return { user };
  }
}
