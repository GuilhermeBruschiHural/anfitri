'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Logo } from './logo';
import { LogoutButton } from './logout-button';
import { type NavItem, SidebarNav } from './sidebar-nav';

/**
 * Navegação mobile (< sm): barra superior com hambúrguer + drawer deslizante.
 * Reaproveita a SidebarNav do desktop. Fecha ao trocar de rota.
 */
export function MobileNav({
  items,
  user,
  orgName,
}: {
  items: NavItem[];
  user: { name: string; email: string };
  orgName?: string;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Fecha o drawer ao navegar.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Trava o scroll do body quando o drawer está aberto.
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [open]);

  return (
    <>
      <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:hidden">
        <button
          type="button"
          aria-label="Abrir menu"
          onClick={() => setOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 active:bg-slate-100"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <Logo className="text-xl" />
        <div className="h-9 w-9" aria-hidden />
      </div>

      {open && (
        <div className="fixed inset-0 z-50 sm:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
          />
          <div className="absolute left-0 top-0 flex h-full w-72 max-w-[80%] flex-col bg-white px-4 py-5 shadow-xl">
            <div className="flex items-center justify-between px-2">
              <div>
                <Logo className="text-2xl" />
                {orgName && <p className="mt-1 truncate text-xs text-slate-400">{orgName}</p>}
              </div>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <div className="mt-2 flex-1 overflow-y-auto">
              <SidebarNav items={items} />
            </div>
            <div className="mt-2 border-t border-slate-100 pt-3">
              <p className="truncate px-1 text-sm font-medium text-slate-800">{user.name}</p>
              <p className="mb-3 truncate px-1 text-xs text-slate-400">{user.email}</p>
              <LogoutButton />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
