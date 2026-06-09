import { randomBytes } from 'node:crypto';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { Plan, UserRole, prisma } from '@imobia/database';
import { loadEnv } from '../config/env.schema';
import { organizationSlug } from './slug';

const env = loadEnv();
const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);


const TRIAL_DAYS = 14;

/**
 * Instância do BetterAuth (auth centralizado na API — ver ADR-0001).
 * - Adapter Prisma sobre o banco compartilhado.
 * - E-mail/senha habilitado; Google opcional (só quando há credenciais).
 * - No signup, um hook cria a Organização (imobiliária, plano TRIAL) e marca o
 *   usuário como OWNER.
 */
export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.API_URL,
  basePath: '/api/auth',
  trustedOrigins: [env.APP_URL],
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    autoSignIn: true,
    minPasswordLength: 8,
  },
  ...(googleEnabled
    ? {
        socialProviders: {
          google: {
            clientId: env.GOOGLE_CLIENT_ID as string,
            clientSecret: env.GOOGLE_CLIENT_SECRET as string,
          },
        },
      }
    : {}),
  user: {
    additionalFields: {
      // Definidos pelo servidor (não aceitam input do cliente).
      role: { type: 'string', required: false, input: false, defaultValue: 'OWNER' },
      organizationId: { type: 'string', required: false, input: false },
      // Informados no signup.
      companyName: { type: 'string', required: false, input: true },
      phone: { type: 'string', required: false, input: true },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const u = user as { name?: string | null; companyName?: string | null };
          const orgName = u.companyName?.trim() || u.name?.trim() || 'Minha Imobiliária';
          const slug = `${organizationSlug(orgName)}-${randomBytes(3).toString('hex')}`;
          const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
          const org = await prisma.organization.create({
            data: { name: orgName, slug, plan: Plan.TRIAL, trialEndsAt },
          });
          return { data: { ...user, organizationId: org.id, role: UserRole.OWNER } };
        },
      },
    },
  },
});

export type Auth = typeof auth;
