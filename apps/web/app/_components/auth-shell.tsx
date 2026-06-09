import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logo } from './logo';

/**
 * Moldura das telas de autenticação: fundo tecnológico leve (sem canvas, para
 * manter o formulário legível) + cartão centralizado.
 */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-12">
      {/* Fundo decorativo */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,rgba(18,184,134,0.10),transparent_60%)]" />
        <div className="tech-grid absolute inset-0" />
        <div className="absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2">
          <div className="hud-ring animate-spin-slow absolute inset-0" />
          <div className="hud-ring animate-spin-slow-reverse absolute inset-20 opacity-70" />
        </div>
        <div className="animate-float absolute -right-10 top-20 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(18,184,134,0.14),transparent_70%)] blur-2xl" />
      </div>

      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-block">
            <Logo className="text-3xl" />
          </Link>
        </div>

        <div className="glass-card rounded-2xl p-8 shadow-xl shadow-brand/5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
      </div>
    </main>
  );
}
