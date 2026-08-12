import { Module } from '@nestjs/common';
import {
  AnthropicLlmProvider,
  type LlmProvider,
  MockLlmProvider,
  mockText,
} from '@imobia/ai';
import {
  EvolutionWhatsappClient,
  MetaWhatsappClient,
  MockWhatsappClient,
  type WhatsappClient,
} from '@imobia/whatsapp';
import { ConfigModule } from '../config/config.module';
import { ConfigService } from '../config/config.service';
import { ConversationModule } from '../conversation/conversation.module';
import { AgentService } from './agent.service';
import { AGENT_TOOLS, LLM_PROVIDER, PLAYGROUND_TOOLS, WHATSAPP_CLIENT } from './ai.tokens';
import { PlaygroundController } from './playground.controller';
import { AiPlaygroundService } from './playground.service';
import { handoverTool } from './tools/handover.tool';
import { propertyDetailTool } from './tools/property-detail.tool';
import { propertySearchTool } from './tools/property-search.tool';
import { recordInterestTool } from './tools/record-interest.tool';
import { scheduleVisitTool } from './tools/schedule-visit.tool';
import { updateProfileTool } from './tools/update-profile.tool';

/**
 * Módulo da camada de IA/SDR. Seleciona o provider de LLM e o cliente de WhatsApp
 * por factory: adaptador real quando há credenciais, mock caso contrário — assim
 * a pipeline roda em dev/test sem chaves.
 */
@Module({
  imports: [ConfigModule, ConversationModule],
  controllers: [PlaygroundController],
  providers: [
    AgentService,
    AiPlaygroundService,
    {
      provide: AGENT_TOOLS,
      useValue: [
        propertySearchTool,
        propertyDetailTool,
        recordInterestTool,
        updateProfileTool,
        scheduleVisitTool,
        handoverTool,
      ],
    },
    {
      // Playground: só consulta o catálogo, nunca escreve (sem visita/interesse/handover).
      provide: PLAYGROUND_TOOLS,
      useValue: [propertySearchTool, propertyDetailTool],
    },
    {
      provide: LLM_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): LlmProvider => {
        const key = config.env.ANTHROPIC_API_KEY;
        if (key) {
          return new AnthropicLlmProvider({ apiKey: key, model: config.env.ANTHROPIC_MODEL, effort: 'low' });
        }
        // Sem chave: mock determinístico (placeholder até o system prompt/chave — §2.3).
        return new MockLlmProvider(() =>
          mockText(
            'Olá! 👋 Recebi sua mensagem e um corretor já vai te atender. (IA em modo mock — resposta real quando as credenciais forem configuradas.)',
          ),
        );
      },
    },
    {
      provide: WHATSAPP_CLIENT,
      inject: [ConfigService],
      useFactory: (config: ConfigService): WhatsappClient => {
        // Evolution API (self-hosted) tem prioridade quando configurada — canal de
        // TESTE (§11.1/ADR-0004). Sem ela: Meta oficial em prod, mock em dev.
        const evolutionUrl = config.env.EVOLUTION_API_URL;
        if (evolutionUrl) return new EvolutionWhatsappClient(evolutionUrl);
        return config.isProduction ? new MetaWhatsappClient() : new MockWhatsappClient();
      },
    },
  ],
  exports: [AgentService],
})
export class AiModule {}
