import { Module } from '@nestjs/common';
import { MeController } from './me.controller';
import { RolesGuard } from './roles.guard';
import { SessionGuard } from './session.guard';

/**
 * O handler HTTP do BetterAuth (`/api/auth/*`) é montado diretamente no Fastify
 * (ver `registerAuthHandler` em main.ts). Este módulo expõe os recursos Nest que
 * dependem da sessão (guards + endpoints protegidos).
 */
@Module({
  controllers: [MeController],
  providers: [SessionGuard, RolesGuard],
  exports: [SessionGuard, RolesGuard],
})
export class AuthModule {}
