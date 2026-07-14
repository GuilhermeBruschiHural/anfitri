import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { BrokerModule } from './broker/broker.module';
import { ConfigModule } from './config/config.module';
import { ConversationModule } from './conversation/conversation.module';
import { CryptoModule } from './crypto/crypto.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { DocumentModule } from './document/document.module';
import { HealthModule } from './health/health.module';
import { LeadModule } from './lead/lead.module';
import { LgpdModule } from './lgpd/lgpd.module';
import { OrganizationModule } from './organization/organization.module';
import { PropertyModule } from './property/property.module';
import { VisitModule } from './visit/visit.module';
import { WhatsappModule } from './whatsapp/whatsapp.module';

@Module({
  imports: [
    // Rate limiting nos controllers Nest (CLAUDE §4.8). A ponte do BetterAuth
    // (/api/auth/*) roda fora do Nest e é limitada por @fastify/rate-limit (ver main.ts).
    // Default folgado por IP; rotas sensíveis apertam via @Throttle (ex.: upload de fotos).
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 200 }]),
    ConfigModule,
    CryptoModule,
    AuditModule,
    HealthModule,
    AuthModule,
    BrokerModule,
    PropertyModule,
    OrganizationModule,
    LeadModule,
    DocumentModule,
    DashboardModule,
    ConversationModule,
    VisitModule,
    LgpdModule,
    WhatsappModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
