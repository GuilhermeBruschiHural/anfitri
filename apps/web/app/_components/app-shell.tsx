import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from './logo';
import { LogoutButton } from './logout-button';

type ShellUser = { name: string; email: string; role: string };

const NAV: { label: string; href: string; enabled: boolean }[] = [
  { label: 'Visão geral', href: '/app', enabled: true },
  { label: 'Imóveis', href: '/app/imoveis', enabled: true },
  { label: 'Atendimentos', href: '/app/leads', enabled: true },
  { label: 'Agenda', href: '/app/agenda', enabled: true },
  { label: 'Documentos', href: '/app/documentos', enabled: true },
  { label: 'Equipe', href: '/app/equipe', enabled: true },
  { label: 'Configurações', href: '/app/configuracoes', enabled: true },
];

export function AppShell({
  user,
  orgName,
  children,
}: {
  user: ShellUser;
  orgName?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white px-4 py-6 sm:flex">
        <div className="px-2">
          <Logo className="text-2xl" />
          {orgName && <p className="mt-1 truncate text-xs text-slate-400">{orgName}</p>}
        </div>
        <nav className="mt-8 space-y-1">
          {NAV.map((item) =>
            item.enabled ? (
              <Link
                key={item.href}
                href={item.href}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                {item.label}
              </Link>
            ) : (
              <span
                key={item.href}
                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-400"
              >
                {item.label}
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">em breve</span>
              </span>
            ),
          )}
        </nav>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
          <span className="text-sm text-slate-500">Painel</span>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-800">{user.name}</p>
              <p className="text-xs text-slate-400">{user.email}</p>
            </div>
            <LogoutButton />
          </div>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
