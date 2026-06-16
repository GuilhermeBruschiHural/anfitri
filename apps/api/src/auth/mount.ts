import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { auth } from './auth';
import { toWebHeaders } from './headers';

/**
 * Monta o handler do BetterAuth em `/api/auth/*` na instância Fastify.
 *
 * O BetterAuth expõe um handler web-standard (`Request` -> `Response`); aqui
 * fazemos a ponte com o Fastify. Atenção ao `Set-Cookie`: `headers.forEach`
 * colapsaria múltiplos cookies em um só, então usamos `getSetCookie()`.
 */
export function registerAuthHandler(app: NestFastifyApplication, apiUrl: string): void {
  const fastify = app.getHttpAdapter().getInstance() as FastifyInstance;

  fastify.route({
    method: ['GET', 'POST'],
    url: '/api/auth/*',
    // Anti brute-force: login/signup/reset são o endpoint público mais sensível.
    // 20 req/min por IP (@fastify/rate-limit é registrado com global:false em main.ts).
    config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
    handler: async (request: FastifyRequest, reply: FastifyReply) => {
      const webRequest = new Request(new URL(request.url, apiUrl), {
        method: request.method,
        headers: toWebHeaders(request.headers),
        body: request.body != null ? JSON.stringify(request.body) : undefined,
      });

      const response = await auth.handler(webRequest);

      reply.status(response.status);
      for (const [key, value] of response.headers.entries()) {
        if (key.toLowerCase() === 'set-cookie') continue;
        reply.header(key, value);
      }
      const cookies = response.headers.getSetCookie();
      if (cookies.length > 0) reply.header('set-cookie', cookies);

      const body = response.body ? await response.text() : null;
      return reply.send(body);
    },
  });
}
