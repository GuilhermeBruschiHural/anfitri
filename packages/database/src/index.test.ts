import { afterAll, describe, expect, it } from 'vitest';
import { OrgStatus, Plan, prisma } from './index';

describe('@anfitri/database exports', () => {
  it('expõe os enums gerados pelo Prisma', () => {
    expect(Plan.TRIAL).toBe('TRIAL');
    expect(Plan.IMOBILIARIA).toBe('IMOBILIARIA');
    expect(OrgStatus.ACTIVE).toBe('ACTIVE');
  });

  it('expõe um singleton de PrismaClient utilizável', () => {
    expect(typeof prisma.$connect).toBe('function');
    expect(typeof prisma.$queryRaw).toBe('function');
    expect(typeof prisma.organization.findMany).toBe('function');
  });
});

// Só roda quando há um banco disponível (CI define DATABASE_URL; local após `docker compose up`).
const itDb = process.env.DATABASE_URL ? it : it.skip;

describe('@anfitri/database conectividade', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  itDb('conecta e executa uma query trivial', async () => {
    const rows = await prisma.$queryRaw<{ ok: number }[]>`SELECT 1 as ok`;
    expect(rows[0]?.ok).toBe(1);
  });

  itDb('aplica o multi-tenant: organizations existe e aceita insert/rollback', async () => {
    await prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: { name: 'Teste Tx', slug: `teste-tx-${Date.now()}` },
      });
      expect(org.plan).toBe('TRIAL');
      expect(org.maxProperties).toBe(50);
      // Aborta a transação para não deixar resíduo no banco.
      throw new Error('rollback');
    }).catch((err: Error) => {
      if (err.message !== 'rollback') throw err;
    });
  });
});
