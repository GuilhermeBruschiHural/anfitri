import { type CanActivate, type ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { auth } from './auth';
import { toWebHeaders } from './headers';

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  organizationId: string | null;
};

export type AuthedRequest = FastifyRequest & { user?: SessionUser };

/**
 * Protege rotas validando a sessão do BetterAuth (cookie) e anexando o usuário
 * autenticado em `request.user`.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const result = await auth.api.getSession({ headers: toWebHeaders(request.headers) });

    if (!result?.user) {
      throw new UnauthorizedException('Sessão inválida ou ausente');
    }

    const user = result.user as {
      id: string;
      email: string;
      name: string;
      role?: string | null;
      organizationId?: string | null;
    };

    request.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role ?? 'BROKER',
      organizationId: user.organizationId ?? null,
    };
    return true;
  }
}
