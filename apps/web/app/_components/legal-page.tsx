import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Layout das páginas legais. Exibe um aviso claro de que o texto é rascunho
 * pendente de revisão jurídica e aprovação humana (CLAUDE.md §2.2) — o conteúdo
 * final ainda não foi definido.
 */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <Link href="/" className="text-sm text-brand hover:underline">
        ← Voltar
      </Link>

      <h1 className="mt-6 text-3xl font-bold tracking-tight text-gray-900">{title}</h1>

      <div
        role="note"
        className="mt-6 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
      >
        <strong>Rascunho.</strong> Este documento está pendente de redação e revisão jurídica. O
        texto definitivo será publicado antes do lançamento. Dúvidas:{' '}
        <a className="underline" href="mailto:juridico@anfitri.com.br">
          juridico@anfitri.com.br
        </a>
        .
      </div>

      <article className="prose mt-8 max-w-none text-gray-700">{children}</article>
    </main>
  );
}
