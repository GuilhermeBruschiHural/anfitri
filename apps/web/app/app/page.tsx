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
        <Stat label="Imóveis na carteira" value={data?.properties.total ?? 0} href="/app/imoveis" />
        <Stat label="Leads no funil" value={data?.leads.total ?? 0} href="/app/leads" />
        <Stat
          label="Negócios fechados"
          value={data?.leads.won ?? 0}
          hint={data ? `conversão ${pct(data.leads.conversionRate)}` : undefined}
          href="/app/leads"
        />
        <Stat label="Documentos" value={data?.documents.total ?? 0} href="/app/documentos" />
      </div>

      {/* Atendimento (IA/WhatsApp) */}
      {data && data.attendance.conversations > 0 && (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Conversas" value={data.attendance.conversations} href="/app/leads" />
          <Stat label="Atendimentos ativos" value={data.attendance.activeConversations} href="/app/leads" />
          <Stat
            label="Aguardando corretor"
            value={data.attendance.handovers}
            hint="handovers para humano"
            href="/app/leads"
          />
          <Stat label="Respostas da IA" value={data.attendance.aiReplies} href="/app/leads" />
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

function Stat({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: number;
  hint?: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-brand/40 hover:shadow-md"
    >
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 font-display text-3xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
    </Link>
  );
}
