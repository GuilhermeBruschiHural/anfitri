import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppShell } from '../_components/app-shell';
import { serverApiGet } from '../lib/api-server';

type Me = {
  id: string;
  email: string;
  name: string;
  role: string;
  organizationId: string | null;
};

/**
 * Valida a sessão no servidor consultando a API (`/api/me`), repassando os
 * cookies da requisição. Auth é centralizado na API (ADR-0001).
 */
async function fetchMe(): Promise<Me | null> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join('; ');
  if (!cookieHeader) return null;

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
  try {
    const res = await fetch(`${apiUrl}/api/me`, {
      headers: { cookie: cookieHeader },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { user: Me };
    return data.user;
  } catch {
    return null;
  }
}

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await fetchMe();
  if (!user) redirect('/login');
  const org = await serverApiGet<{ name: string }>('/api/organization');
  return (
    <AppShell user={user} orgName={org?.name}>
      {children}
    </AppShell>
  );
}
