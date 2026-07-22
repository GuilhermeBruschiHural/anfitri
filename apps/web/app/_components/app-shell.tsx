import type { ReactNode } from 'react';
import { Logo } from './logo';
import { LogoutButton } from './logout-button';
import { MobileNav } from './mobile-nav';
import { type NavItem, SidebarNav } from './sidebar-nav';

type ShellUser = { name: string; email: string; role: string };

const NAV: NavItem[] = [
  { label: 'Visão geral', href: '/app', icon: 'home' },
  { label: 'Imóveis', href: '/app/imoveis', icon: 'building' },
  { label: 'Atendimentos', href: '/app/leads', icon: 'chat' },
  { label: 'Assistente IA', href: '/app/ia', icon: 'sparkles' },
  { label: 'Agenda', href: '/app/agenda', icon: 'calendar' },
  { label: 'Documentos', href: '/app/documentos', icon: 'doc' },
  { label: 'Equipe', href: '/app/equipe', icon: 'users' },
  { label: 'Configurações', href: '/app/configuracoes', icon: 'settings' },
];

const ROLE_LABEL: Record<string, string> = { OWNER: 'Dono', ADMIN: 'Admin', BROKER: 'Corretor' };

/**
 * Layout do app: altura fixa (h-screen) com sidebar e header fixos e o conteúdo
 * rolando dentro do <main>. Isso permite telas "quadro" (ex.: Kanban) que rolam
 * internamente em vez de esticar a página inteira.
 */
export function AppShell({
  user,
  orgName,
  children,
}: {
  user: ShellUser;
  orgName?: string;
  children: ReactNode;
}) {
  const initials = user.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-6 sm:flex">
        <div className="px-2">
          <Logo className="text-2xl" />
          {orgName && <p className="mt-1 truncate text-xs text-slate-400">{orgName}</p>}
        </div>
        <SidebarNav items={NAV} />
        <div className="mt-auto rounded-xl bg-slate-50 p-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand/10 text-xs font-semibold text-brand">
              {initials || '·'}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-800">{user.name}</p>
              <p className="truncate text-[11px] text-slate-400">
                {ROLE_LABEL[user.role] ?? user.role}
              </p>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <MobileNav items={NAV} user={user} orgName={orgName} />
        <header className="hidden shrink-0 items-center justify-between border-b border-slate-200 bg-white/80 px-6 py-3 backdrop-blur sm:flex">
          <span className="text-sm font-medium text-slate-500">{orgName ?? 'Painel'}</span>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-800">{user.name}</p>
              <p className="text-xs text-slate-400">{user.email}</p>
            </div>
            <LogoutButton />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
