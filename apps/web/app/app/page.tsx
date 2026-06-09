import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Painel — ImobIA' };

const CARDS = [
  {
    title: 'Imóveis',
    desc: 'Cadastre e gerencie sua carteira de imóveis.',
    href: '/app/imoveis',
  },
  { title: 'Atendimentos', desc: 'Pipeline de leads com a IA atendendo 24/7.', href: null },
  { title: 'Documentos', desc: 'Acervo central por imóvel e por cliente.', href: null },
] as const;

export default function AppHome() {
  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-slate-900">Bem-vindo 👋</h1>
      <p className="mt-1 text-slate-500">
        Comece cadastrando imóveis. Os demais módulos chegam em breve.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((card) => {
          const inner = (
            <>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-slate-900">{card.title}</h2>
                {card.href ? (
                  <span className="rounded bg-brand px-2 py-0.5 text-[10px] font-medium text-brand-foreground">
                    abrir
                  </span>
                ) : (
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                    em breve
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-slate-600">{card.desc}</p>
            </>
          );
          return card.href ? (
            <Link
              key={card.title}
              href={card.href}
              className="rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-brand/40 hover:shadow-md"
            >
              {inner}
            </Link>
          ) : (
            <div key={card.title} className="rounded-2xl border border-slate-200 bg-white p-6">
              {inner}
            </div>
          );
        })}
      </div>
    </div>
  );
}
