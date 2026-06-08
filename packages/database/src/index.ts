/**
 * @anfitri/database
 *
 * Ponto único de acesso ao banco. Exporta o singleton `prisma`, o construtor
 * `PrismaClient` (para workers que precisam de instância dedicada) e todos os
 * tipos e enums gerados a partir do schema.
 */
export { prisma } from './client';
export * from '@prisma/client';
