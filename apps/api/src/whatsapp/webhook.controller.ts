import { Body, Controller, Get, HttpCode, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { extractInboundMessages, verifyChallengeToken } from '@imobia/whatsapp';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ConfigService } from '../config/config.service';
import { InboundService } from './inbound.service';
import { MetaSignatureGuard } from './meta-signature.guard';

/**
 * Webhook público do WhatsApp Cloud API (sem sessão).
 * - GET: verificação do webhook (hub.verify_token) — Meta espera o challenge ecoado.
 * - POST: recebimento de mensagens — assinatura HMAC validada no guard (sobre o
 *   corpo cru) antes de qualquer parse/DB. ACK 200 imediato; ingestão idempotente.
 */
@Controller('api/webhooks/whatsapp')
export class WebhookController {
  constructor(
    private readonly config: ConfigService,
    private readonly inbound: InboundService,
  ) {}

  @Get()
  verify(
    @Query('hub.mode') mode: string | undefined,
    @Query('hub.verify_token') token: string | undefined,
    @Query('hub.challenge') challenge: string | undefined,
    @Res() reply: FastifyReply,
  ): void {
    const expected = this.config.env.META_WEBHOOK_VERIFY_TOKEN;
    if (mode === 'subscribe' && expected && verifyChallengeToken(token, expected)) {
      void reply.status(200).type('text/plain').send(challenge ?? '');
      return;
    }
    void reply.status(403).send('Forbidden');
  }

  @Throttle({ default: { ttl: 60_000, limit: 120 } })
  @UseGuards(MetaSignatureGuard)
  @Post()
  @HttpCode(200)
  async receive(
    @Body() body: unknown,
    @Req() _req: FastifyRequest,
  ): Promise<{ received: true }> {
    // A assinatura já foi validada no guard. Faz o parse e ingere cada mensagem.
    let messages;
    try {
      messages = extractInboundMessages(body);
    } catch {
      // Payload que não é de mensagem (status, etc.) — apenas ACK.
      return { received: true };
    }
    for (const msg of messages) {
      await this.inbound.ingest(msg);
    }
    return { received: true };
  }
}
