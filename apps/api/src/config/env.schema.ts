import { z } from 'zod';

/**
 * Schema de variáveis de ambiente da API. Validado no boot — se algo
 * obrigatório faltar ou estiver malformado, o processo falha cedo com mensagem
 * clara em vez de quebrar em runtime.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  APP_URL: z.string().url().default('http://localhost:3000'),
  API_URL: z.string().url().default('http://localhost:3001'),
  API_PORT: z.coerce.number().int().positive().default(3001),

  DATABASE_URL: z.string().url({ message: 'DATABASE_URL deve ser uma URL de conexão válida' }),
  REDIS_URL: z.string().url().default('redis://localhost:6379'),

  // Secrets de auth/criptografia. BetterAuth exige secret de no mínimo 32 chars.
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  ENCRYPTION_KEY: z.string().min(16).optional(),

  // Google OAuth (login social). Provider só é ativado se ambos presentes.
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),

  // Cloudflare R2 (S3-compatible) — armazenamento de mídia.
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET_NAME: z.string().optional(),
  R2_PUBLIC_URL: z.string().url().optional(),

  // Integrações externas: opcionais nesta fase (preenchidas pelo humano depois).
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default('claude-opus-4-8'),
  AI_MAX_TOOL_ITERATIONS: z.coerce.number().int().positive().max(10).default(5),
  // Teto de respostas da IA por conversa por minuto (anti-flood/custo — BT-015).
  AI_MAX_REPLIES_PER_MIN: z.coerce.number().int().positive().max(60).default(10),
  META_WEBHOOK_VERIFY_TOKEN: z.string().optional(),
  META_APP_SECRET: z.string().optional(), // assinatura HMAC do webhook (obrigatório em prod quando IA ativa)
});

export type AppConfig = z.infer<typeof envSchema>;

/**
 * Carrega e valida `process.env`. Lança erro formatado em caso de configuração
 * inválida. Em produção, exige os secrets de auth/criptografia.
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Configuração de ambiente inválida:\n${issues}`);
  }

  const config = parsed.data;

  if (config.NODE_ENV === 'production') {
    const missing: string[] = [];
    if (!config.BETTER_AUTH_SECRET) missing.push('BETTER_AUTH_SECRET');
    if (!config.ENCRYPTION_KEY) missing.push('ENCRYPTION_KEY');
    if (missing.length > 0) {
      throw new Error(`Secrets obrigatórios em produção ausentes: ${missing.join(', ')}`);
    }
  }

  return config;
}
