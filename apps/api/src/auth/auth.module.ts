import { Module } from '@nestjs/common';
import { MeController } from './me.controller';
import { SessionGuard } from './session.guard';

/**
 * O handler HTTP do BetterAuth (`/api/auth/*`) é montado diretamente no Fastify
 * (ver `registerAuthHandler` em main.ts). Este módulo expõe os recursos Nest que
 * dependem da sessão (guard + endpoints protegidos).
 */
@Module({
  controllers: [MeController],
  providers: [SessionGuard],
  exports: [SessionGuard],
})
export class AuthModule {}
