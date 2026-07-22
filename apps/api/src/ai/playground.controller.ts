import { Body, Controller, ForbiddenException, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { CurrentUser } from '../auth/current-user.decorator';
import { SessionGuard, type SessionUser } from '../auth/session.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AiPlaygroundService, type PlaygroundReply } from './playground.service';

const playgroundSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().trim().min(1).max(2000),
      }),
    )
    .min(1)
    .max(20)
    .refine((m) => m[0]?.role === 'user', {
      message: 'A conversa deve começar por uma mensagem do cliente.',
    }),
});
type PlaygroundBody = z.infer<typeof playgroundSchema>;

/**
 * Playground da IA (demonstração). Protegido por sessão e com rate-limit apertado
 * (§4.8): é um endpoint que consome a API paga da Anthropic, então limitamos por IP
 * bem abaixo do teto global.
 */
@Controller('api/ai')
@UseGuards(SessionGuard)
export class PlaygroundController {
  constructor(private readonly playground: AiPlaygroundService) {}

  @Post('playground')
  @Throttle({ default: { ttl: 60_000, limit: 20 } })
  async reply(
    @CurrentUser() user: SessionUser | undefined,
    @Body(new ZodValidationPipe(playgroundSchema)) body: PlaygroundBody,
  ): Promise<PlaygroundReply> {
    if (!user?.organizationId) {
      throw new ForbiddenException('Usuário sem organização vinculada');
    }
    return this.playground.reply(user.organizationId, body.messages);
  }
}
