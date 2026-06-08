import { PrismaClient } from '@prisma/client';

/**
 * Singleton do PrismaClient.
 *
 * Reaproveita a mesma instância entre hot-reloads em desenvolvimento para
 * evitar esgotar o pool de conexões do Postgres. Em produção uma única
 * instância é criada por processo.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const logLevels =
  process.env.NODE_ENV === 'development'
    ? (['query', 'warn', 'error'] as const)
    : (['warn', 'error'] as const);

export const prisma: PrismaClient =
  globalForPrisma.prisma ?? new PrismaClient({ log: [...logLevels] });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
