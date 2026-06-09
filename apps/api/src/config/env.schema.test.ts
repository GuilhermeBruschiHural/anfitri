import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.schema';

const base = {
  DATABASE_URL: 'postgresql://imobia:imobia_dev@localhost:5432/imobia',
};

describe('loadEnv', () => {
  it('aplica defaults sensatos em development', () => {
    const env = loadEnv({ ...base } as NodeJS.ProcessEnv);
    expect(env.NODE_ENV).toBe('development');
    expect(env.API_PORT).toBe(3001);
    expect(env.REDIS_URL).toBe('redis://localhost:6379');
  });

  it('faz coerção de API_PORT para número', () => {
    const env = loadEnv({ ...base, API_PORT: '4000' } as NodeJS.ProcessEnv);
    expect(env.API_PORT).toBe(4000);
  });

  it('falha quando DATABASE_URL está ausente', () => {
    expect(() => loadEnv({} as NodeJS.ProcessEnv)).toThrow(/DATABASE_URL/);
  });

  it('falha quando DATABASE_URL é malformada', () => {
    expect(() => loadEnv({ DATABASE_URL: 'não-é-url' } as NodeJS.ProcessEnv)).toThrow(
      /Configuração de ambiente inválida/,
    );
  });

  it('exige secrets em produção', () => {
    expect(() =>
      loadEnv({ ...base, NODE_ENV: 'production' } as NodeJS.ProcessEnv),
    ).toThrow(/Secrets obrigatórios em produção/);
  });

  it('aceita produção quando os secrets estão presentes', () => {
    const env = loadEnv({
      ...base,
      NODE_ENV: 'production',
      BETTER_AUTH_SECRET: 'um-secret-de-pelo-menos-32-caracteres-aqui',
      ENCRYPTION_KEY: 'uma-chave-de-32-bytes-aqui-ok123',
    } as NodeJS.ProcessEnv);
    expect(env.NODE_ENV).toBe('production');
  });
});
