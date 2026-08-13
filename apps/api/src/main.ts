import 'reflect-metadata';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { registerAuthHandler } from './auth/mount';
import { ConfigService } from './config/config.service';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ trustProxy: true }),
    // rawBody: exige o corpo cru p/ validar a assinatura HMAC do webhook Meta
    // sobre os bytes exatos (o JSON re-serializado mudaria o hash).
    { rawBody: true },
  );

  const config = app.get(ConfigService);

  // Headers de segurança (CLAUDE.md §4.8).
  await app.register(helmet);

  // Upload multipart (fotos e documentos) — teto de 20 MB, 1 arquivo por request.
  // Cada serviço impõe seu próprio limite no app (fotos 10 MB, documentos 20 MB).
  await app.register(multipart, { limits: { fileSize: 20 * 1024 * 1024, files: 1 } });

  // Rate limiting na camada Fastify (CLAUDE §4.8). `global: false`: só limita rotas
  // que ativam via `config.rateLimit` — hoje a ponte de auth (/api/auth/*, ver mount.ts),
  // que roda fora do Nest e por isso escapa do @nestjs/throttler. Chave por IP (trustProxy).
  await app.register(rateLimit, {
    global: false,
    errorResponseBuilder: () => ({
      statusCode: 429,
      error: 'Too Many Requests',
      message: 'Muitas requisições. Aguarde alguns instantes e tente novamente.',
    }),
  });

  // CORS restritivo: allowlist de origins, nunca "*". `credentials` é obrigatório
  // para os cookies de sessão do BetterAuth (cross-origin web -> api).
  app.enableCors({
    origin: [config.env.APP_URL],
    credentials: true,
  });

  // Monta o handler do BetterAuth em /api/auth/* (ver ADR-0001).
  registerAuthHandler(app, config.env.API_URL);

  app.enableShutdownHooks();

  const logger = new Logger('Bootstrap');
  // Cloud Run (e afins) injeta a porta em `PORT` (8080). Se presente, ela manda;
  // senão cai no API_PORT (dev/compose). Sempre 0.0.0.0.
  const port = process.env.PORT ? Number(process.env.PORT) : config.env.API_PORT;
  await app.listen({ port, host: '0.0.0.0' });
  logger.log(`API ouvindo em http://0.0.0.0:${port} (${config.env.NODE_ENV})`);
}

void bootstrap();
