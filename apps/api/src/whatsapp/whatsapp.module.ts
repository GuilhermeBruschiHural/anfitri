import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { AuthModule } from '../auth/auth.module';
import { ConfigModule } from '../config/config.module';
import { ConversationModule } from '../conversation/conversation.module';
import { EvolutionWebhookGuard } from './evolution-webhook.guard';
import { InboundService } from './inbound.service';
import { MetaSignatureGuard } from './meta-signature.guard';
import { WebhookController } from './webhook.controller';
import { WhatsappAccountController } from './whatsapp-account.controller';
import { WhatsappAccountService } from './whatsapp-account.service';
import { WhatsappProvisioningService } from './whatsapp-provisioning.service';

@Module({
  imports: [ConfigModule, ConversationModule, AiModule, AuthModule],
  controllers: [WebhookController, WhatsappAccountController],
  providers: [
    InboundService,
    MetaSignatureGuard,
    EvolutionWebhookGuard,
    WhatsappAccountService,
    WhatsappProvisioningService,
  ],
  exports: [InboundService],
})
export class WhatsappModule {}
