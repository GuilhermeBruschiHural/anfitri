import { Global, Module } from '@nestjs/common';
import { ConfigService } from './config.service';

/**
 * Módulo global de configuração: expõe o ConfigService validado para toda a app.
 */
@Global()
@Module({
  providers: [ConfigService],
  exports: [ConfigService],
})
export class ConfigModule {}
