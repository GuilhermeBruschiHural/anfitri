import { inferAdditionalFields } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

/**
 * Client do BetterAuth no front. Aponta para a API (auth centralizado — ADR-0001).
 * Em dev, a API roda em :3001; em prod, defina NEXT_PUBLIC_API_URL.
 */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001',
  plugins: [
    inferAdditionalFields({
      user: {
        companyName: { type: 'string', required: false },
        phone: { type: 'string', required: false },
      },
    }),
  ],
});

export const { signIn, signUp, signOut, useSession } = authClient;
