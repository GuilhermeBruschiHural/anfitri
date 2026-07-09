import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { verifyMetaSignature } from '@imobia/whatsapp';
import type { FastifyRequest } from 'fastify';
import { ConfigService } from '../config/config.service';

type RawRequest = FastifyRequest & { rawBody?: Buffer };

/**
 * Valida a assinatura `X-Hub-Signature-256` do webhook Meta sobre o corpo cru,
 * ANTES de qualquer parse/DB. Fail-closed: sem `META_APP_SECRET` configurado, o
 * webhook rejeita tudo (401). Requer `rawBody: true` no bootstrap.
 */
@Injectable()
export class MetaSignatureGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RawRequest>();
    const secret = this.config.env.META_APP_SECRET;
    if (!secret) {
      throw new UnauthorizedException('Webhook não configurado');
    }
    if (!request.rawBody) {
      throw new InternalServerErrorException('rawBody indisponível para verificar assinatura');
    }
    const signature = request.headers['x-hub-signature-256'];
    const header = Array.isArray(signature) ? signature[0] : signature;
    if (!verifyMetaSignature(request.rawBody, header, secret)) {
      throw new UnauthorizedException('Assinatura inválida');
    }
    return true;
  }
}
