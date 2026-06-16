import { Controller, Get, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { SkipThrottle, Throttle, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * Integração do rate limiting dos controllers Nest: valida o padrão de wiring
 * usado no AppModule (ThrottlerModule + APP_GUARD ThrottlerGuard) sob o adapter
 * Fastify, incluindo os overrides @Throttle e @SkipThrottle. Limites baixos aqui
 * só para exercitar o disparo do 429 sem centenas de requests.
 */

@Controller('plain')
class PlainController {
  @Get()
  hit(): { ok: true } {
    return { ok: true };
  }
}

@Controller('strict')
class StrictController {
  @Throttle({ default: { ttl: 60_000, limit: 1 } })
  @Get()
  hit(): { ok: true } {
    return { ok: true };
  }
}

@SkipThrottle()
@Controller('open')
class OpenController {
  @Get()
  hit(): { ok: true } {
    return { ok: true };
  }
}

@Module({
  imports: [ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 3 }])],
  controllers: [PlainController, StrictController, OpenController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
class ThrottleTestModule {}

describe('Rate limiting (ThrottlerGuard) — wiring', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [ThrottleTestModule] }).compile();
    app = moduleRef.createNestApplication<NestFastifyApplication>(
      new FastifyAdapter({ trustProxy: true }),
    );
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
  });

  const status = async (url: string): Promise<number> =>
    (await app.inject({ method: 'GET', url })).statusCode;

  it('default: responde 429 após exceder o limite da janela', async () => {
    expect(await status('/plain')).toBe(200);
    expect(await status('/plain')).toBe(200);
    expect(await status('/plain')).toBe(200);
    expect(await status('/plain')).toBe(429);
  });

  it('@Throttle aperta o limite da rota (1/janela)', async () => {
    expect(await status('/strict')).toBe(200);
    expect(await status('/strict')).toBe(429);
  });

  it('@SkipThrottle isenta a rota de qualquer limite', async () => {
    for (let i = 0; i < 6; i += 1) {
      expect(await status('/open')).toBe(200);
    }
  });
});
