import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '../config/config.module';
import { EncryptionService } from './encryption.service';

/** Cripto disponível em toda a app (tokens Meta, etc.). */
@Global()
@Module({
  imports: [ConfigModule],
  providers: [EncryptionService],
  exports: [EncryptionService],
})
export class CryptoModule {}
