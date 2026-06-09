import { type ExecutionContext, createParamDecorator } from '@nestjs/common';
import type { SessionUser } from './session.guard';

/** Injeta o usuário autenticado (populado pelo SessionGuard) no handler. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): SessionUser | undefined => {
    const request = ctx.switchToHttp().getRequest<{ user?: SessionUser }>();
    return request.user;
  },
);
