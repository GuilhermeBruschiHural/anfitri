import { timingSafeEqual } from 'node:crypto';
import { type CanActivate, type ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { ConfigService } from '../config/config.service';

/**
 * Protege o webhook público da Evolution API. A Evolution não assina o corpo como
 * o Meta (sem HMAC), então exigimos um token secreto compartilhado — enviado na
 * URL (`?token=`) ou no header `x-evolution-token` — comparado em tempo constante.
 * Fail-closed: sem `EVOLUTION_WEBHOOK_TOKEN` configurado, rejeita tudo (401).
 */
@Injectable()
export class EvolutionWebhookGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expected = this.config.env.EVOLUTION_WEBHOOK_TOKEN;
    if (!expected) throw new UnauthorizedException('Webhook Evolution não configurado');

    const req = context.switchToHttp().getRequest<FastifyRequest>();
    const query = (req.query ?? {}) as Record<string, unknown>;
    const headerTok = req.headers['x-evolution-token'];
    const received =
      (typeof query.token === 'string' ? query.token : undefined) ??
      (Array.isArray(headerTok) ? headerTok[0] : headerTok);

    if (typeof received !== 'string' || !safeEqual(received, expected)) {
      throw new UnauthorizedException('Token do webhook inválido');
    }
    return true;
  }
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}
