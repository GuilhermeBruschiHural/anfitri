import type { Metadata } from 'next';
import Link from 'next/link';
import { serverApiGet } from '../lib/api-server';

export const metadata: Metadata = { title: 'Painel — ImobIA' };

const CARDS: { title: string; desc: string; href: string | null }[] = [
  { title: 'Imóveis', desc: 'Cadastre e gerencie sua carteira de imóveis.', href: '/app/imoveis' },
  { title: 'Atendimentos', desc: 'Pipeline de leads com a IA atendendo 24/7.', href: '/app/leads' },
  { title: 'Documentos', desc: 'Acervo central por imóvel e por cliente.', href: '/app/documentos' },
];

export default async function AppHome() {
  const org = await serverApiGet<{ name: string; cnpj: string | null }>('/api/organization');
  const needsOnboarding = org != null && !org.cnpj;

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-slate-900">Bem-vindo 👋</h1>
      <p className="mt-1 text-slate-500">
        Comece cadastrando imóveis. Os demais módulos chegam em breve.
      </p>

      {needsOnboarding && (
        <div className="mt-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-brand/30 bg-brand/5 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-medium text-slate-900">Complete o cadastro da sua imobiliária</p>
            <p className="text-sm text-slate-600">
              Adicione o CNPJ e confirme o nome — necessário para publicação e integrações.
            </p>
          </div>
          <Link
            href="/app/configuracoes"
            className="btn-glow whitespace-nowrap rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground"
          >
            Completar agora
          </Link>
        </div>
      )}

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
