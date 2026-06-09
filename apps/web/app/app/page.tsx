import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Painel — ImobIA' };

const CARDS = [
  { title: 'Imóveis', desc: 'Cadastre e gerencie sua carteira de imóveis.' },
  { title: 'Atendimentos', desc: 'Pipeline de leads com a IA atendendo 24/7.' },
  { title: 'Documentos', desc: 'Acervo central por imóvel e por cliente.' },
];

export default function AppHome() {
  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-slate-900">Bem-vindo 👋</h1>
      <p className="mt-1 text-slate-500">
        Seu painel está pronto. Os módulos chegam em breve — começando pelo cadastro de imóveis.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((card) => (
          <div key={card.title} className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-900">{card.title}</h2>
              <span className="rounded bg-brand/10 px-2 py-0.5 text-[10px] font-medium text-brand">
                em breve
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600">{card.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
