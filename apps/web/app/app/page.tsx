import type { Metadata } from 'next';
import Link from 'next/link';
import {
  type DashboardOverview,
  LEAD_STAGES,
  PROPERTY_STATUS_LABELS,
} from '@imobia/shared';
import { serverApiGet } from '../lib/api-server';

export const metadata: Metadata = { title: 'Painel — ImobIA' };

const CARDS: { title: string; href: string }[] = [
  { title: 'Imóveis', href: '/app/imoveis' },
  { title: 'Atendimentos', href: '/app/leads' },
  { title: 'Documentos', href: '/app/documentos' },
];

const pct = (n: number) => `${Math.round(n * 100)}%`;

export default async function AppHome() {
  const [org, data] = await Promise.all([
    serverApiGet<{ name: string; cnpj: string | null }>('/api/organization'),
    serverApiGet<DashboardOverview>('/api/dashboard'),
  ]);
  const needsOnboarding = org != null && !org.cnpj;
  const maxStage = data ? Math.max(1, ...LEAD_STAGES.map((s) => data.leads.byStage[s.value] ?? 0)) : 1;

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-slate-900">Visão geral</h1>
      <p className="mt-1 text-slate-500">
        {org?.name ? `Painel da ${org.name}.` : 'Painel da sua imobiliária.'}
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

      {/* Cartões de indicadores */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Imóveis na carteira" value={data?.properties.total ?? 0} href="/app/imoveis" icon="building" tone="brand" />
        <Stat label="Leads no funil" value={data?.leads.total ?? 0} href="/app/leads" icon="funnel" tone="blue" />
        <Stat
          label="Negócios fechados"
          value={data?.leads.won ?? 0}
          hint={data ? `conversão ${pct(data.leads.conversionRate)}` : undefined}
          href="/app/leads"
          icon="trophy"
          tone="emerald"
        />
        <Stat label="Documentos" value={data?.documents.total ?? 0} href="/app/documentos" icon="doc" tone="violet" />
      </div>

      {/* Atendimento (IA/WhatsApp) */}
      {data && data.attendance.conversations > 0 && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Conversas" value={data.attendance.conversations} href="/app/leads" icon="chat" tone="blue" />
          <Stat label="Atendimentos ativos" value={data.attendance.activeConversations} href="/app/leads" icon="clock" tone="brand" />
          <Stat
            label="Aguardando corretor"
            value={data.attendance.handovers}
            hint="handovers para humano"
            href="/app/leads"
            icon="clock"
            tone="amber"
          />
          <Stat label="Respostas da IA" value={data.attendance.aiReplies} href="/app/leads" icon="sparkles" tone="violet" />
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {/* Funil de conversão */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900">Funil de conversão</h2>
            <Link href="/app/leads" className="text-sm text-brand hover:underline">
              Ver pipeline
            </Link>
          </div>
          {!data || data.leads.total === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              Nenhum lead ainda. Cadastre o primeiro em Atendimentos.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {LEAD_STAGES.map((stage) => {
                const n = data.leads.byStage[stage.value] ?? 0;
                return (
                  <li key={stage.value} className="flex items-center gap-3 text-sm">
                    <span className="w-32 shrink-0 text-slate-600">{stage.label}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-brand"
                        style={{ width: pct(n / maxStage) }}
                      />
                    </div>
                    <span className="w-8 shrink-0 text-right font-medium text-slate-800">{n}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Carteira + origens */}
        <section className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-semibold text-slate-900">Carteira por status</h2>
            {data && data.properties.total > 0 ? (
              <dl className="mt-3 space-y-1.5 text-sm">
                {Object.entries(data.properties.byStatus).map(([status, n]) => (
                  <div key={status} className="flex justify-between">
                    <dt className="text-slate-500">
                      {PROPERTY_STATUS_LABELS[status as keyof typeof PROPERTY_STATUS_LABELS] ?? status}
                    </dt>
                    <dd className="font-medium text-slate-800">{n}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-3 text-sm text-slate-500">Sem imóveis cadastrados.</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-semibold text-slate-900">Origem dos leads</h2>
            {data && data.leads.topSources.length > 0 ? (
              <dl className="mt-3 space-y-1.5 text-sm">
                {data.leads.topSources.map((s) => (
                  <div key={s.source} className="flex justify-between">
                    <dt className="text-slate-500">{s.source}</dt>
                    <dd className="font-medium text-slate-800">{s.count}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-3 text-sm text-slate-500">Sem dados de origem ainda.</p>
            )}
          </div>
        </section>
      </div>

      {/* Acesso rápido */}
      <div className="mt-6 flex flex-wrap gap-2">
        {CARDS.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-brand/40 hover:text-brand"
          >
            {card.title} →
          </Link>
        ))}
      </div>
    </div>
  );
}

const STAT_ICON: Record<string, string> = {
  building: 'M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M8 8h3M8 12h3M8 16h3',
  funnel: 'M3 4h18l-7 8v6l-4 2v-8L3 4Z',
  trophy: 'M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4ZM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3',
  doc: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8ZM14 3v5h5',
  chat: 'M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-6.5A8 8 0 1 1 21 12Z',
  bolt: 'm13 2-9 12h7l-1 8 9-12h-7l1-8Z',
  clock: 'M12 7v5l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18Z',
  sparkles: 'M12 3l1.9 4.6L18.5 9.5 13.9 11.4 12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3Z',
};
const STAT_TONE: Record<string, string> = {
  brand: 'bg-brand/10 text-brand',
  blue: 'bg-blue-50 text-blue-600',
  amber: 'bg-amber-50 text-amber-600',
  violet: 'bg-violet-50 text-violet-600',
  emerald: 'bg-emerald-50 text-emerald-600',
};

function Stat({
  label,
  value,
  hint,
  href,
  icon = 'building',
  tone = 'brand',
}: {
  label: string;
  value: number;
  hint?: string;
  href: string;
  icon?: keyof typeof STAT_ICON;
  tone?: keyof typeof STAT_TONE;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg hover:shadow-brand/5"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-slate-500">{label}</p>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${STAT_TONE[tone]}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d={STAT_ICON[icon]} />
          </svg>
        </span>
      </div>
      <p className="mt-2 font-display text-3xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
    </Link>
  );
}
