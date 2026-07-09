import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '../config/config.service';
import { decryptSecret, encryptSecret } from './encryption';

/**
 * Wrapper de DI para a criptografia de segredos (usa o `ENCRYPTION_KEY` do
 * ambiente). Em produção o boot já exige `ENCRYPTION_KEY`; aqui reforçamos.
 */
@Injectable()
export class EncryptionService {
  constructor(private readonly config: ConfigService) {}

  private key(): string {
    const key = this.config.env.ENCRYPTION_KEY;
    if (!key) {
      throw new InternalServerErrorException('ENCRYPTION_KEY não configurada');
    }
    return key;
  }

  encrypt(plaintext: string): string {
    return encryptSecret(plaintext, this.key());
  }

  decrypt(payload: string): string {
    return decryptSecret(payload, this.key());
  }
}
