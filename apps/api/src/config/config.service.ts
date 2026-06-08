import { Injectable } from '@nestjs/common';
import { type AppConfig, loadEnv } from './env.schema';

/**
 * Configuração tipada da aplicação, validada uma vez no boot.
 */
@Injectable()
export class ConfigService {
  readonly env: AppConfig;

  constructor() {
    this.env = loadEnv();
  }

  get isProduction(): boolean {
    return this.env.NODE_ENV === 'production';
  }
}
