import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { ConfigModule } from '../config/config.module';
import { ConversationModule } from '../conversation/conversation.module';
import { InboundService } from './inbound.service';
import { MetaSignatureGuard } from './meta-signature.guard';
import { WebhookController } from './webhook.controller';

@Module({
  imports: [ConfigModule, ConversationModule, AiModule],
  controllers: [WebhookController],
  providers: [InboundService, MetaSignatureGuard],
  exports: [InboundService],
})
export class WhatsappModule {}
