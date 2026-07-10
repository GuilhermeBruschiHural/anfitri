import type { Metadata } from 'next';
import Link from 'next/link';
import { LEAD_STAGES, LEAD_TEMPERATURE_LABEL } from '@imobia/shared';
import { LeadImport } from '../../_components/lead-import';
import { LeadStageSelect } from '../../_components/lead-stage-select';
import { serverApiGet } from '../../lib/api-server';

export const metadata: Metadata = { title: 'Pipeline — ImobIA' };

type LeadRow = {
  id: string;
  name: string | null;
  email: string | null;
  phoneE164: string;
  stage: string;
  temperature: string;
  source: string | null;
  brokerName: string | null;
  handoverToHuman: boolean;
  createdAt: string;
};

type SearchParams = Record<string, string | string[] | undefined>;

const TEMP_BADGE: Record<string, string> = {
  HOT: 'bg-red-100 text-red-700',
  WARM: 'bg-amber-100 text-amber-700',
  COLD: 'bg-sky-100 text-sky-700',
};

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q : '';
  const brokerId = typeof sp.brokerId === 'string' ? sp.brokerId : '';
  const attention = sp.attention === 'handover' ? 'handover' : '';

  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (brokerId) params.set('brokerId', brokerId);
  if (attention) params.set('attention', attention);
  const query = params.toString();

  const [leads, brokers] = await Promise.all([
    serverApiGet<LeadRow[]>(`/api/leads${query ? `?${query}` : ''}`),
    serverApiGet<{ id: string; name: string }[]>('/api/organization/brokers'),
  ]);
  const leadList = leads ?? [];
  const brokerList = brokers ?? [];
  const byStage = new Map<string, LeadRow[]>(LEAD_STAGES.map((s) => [s.value, []]));
  for (const lead of leadList) {
    const bucket = byStage.get(lead.stage);
    if (bucket) bucket.push(lead);
  }
  const hasFilters = Boolean(q || brokerId || attention);

  // Link do filtro "Aguardando corretor" preservando busca/corretor selecionados.
  const attnParams = new URLSearchParams();
  if (q) attnParams.set('q', q);
  if (brokerId) attnParams.set('brokerId', brokerId);
  if (!attention) attnParams.set('attention', 'handover');
  const attnHref = `/app/leads${attnParams.toString() ? `?${attnParams.toString()}` : ''}`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Pipeline</h1>
          <p className="mt-1 text-sm text-slate-500">
            {leadList.length} {leadList.length === 1 ? 'lead' : 'leads'} no funil
            {hasFilters ? ' (filtrado)' : ''}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={attnHref}
            className={`whitespace-nowrap rounded-lg border px-3 py-2 text-sm font-medium ${
              attention
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:text-amber-700'
            }`}
          >
            {attention ? '✓ Aguardando corretor' : '⏳ Aguardando corretor'}
          </Link>
          <form method="get" className="flex items-center gap-2">
            {attention && <input type="hidden" name="attention" value="handover" />}
            <input
              name="q"
              defaultValue={q}
              placeholder="Buscar nome, e-mail, telefone…"
              className="min-w-[200px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            {brokerList.length > 0 && (
              <select
                name="brokerId"
                defaultValue={brokerId}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand"
              >
                <option value="">Corretor: todos</option>
                {brokerList.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="submit"
              className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-foreground"
            >
              Filtrar
            </button>
          </form>
          <LeadImport />
          <Link
            href="/app/leads/novo"
            className="btn-glow whitespace-nowrap rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground"
          >
            + Novo lead
          </Link>
        </div>
      </div>

      {leadList.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-slate-600">
            {hasFilters ? 'Nenhum lead encontrado com esses filtros.' : 'Nenhum lead no pipeline ainda.'}
          </p>
          {!hasFilters && (
            <Link
              href="/app/leads/novo"
              className="mt-4 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground"
            >
              Cadastrar o primeiro lead
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-6 flex gap-4 overflow-x-auto pb-4">
          {LEAD_STAGES.map((stage) => {
            const items = byStage.get(stage.value) ?? [];
            return (
              <div key={stage.value} className="flex w-72 shrink-0 flex-col">
                <div className="flex items-center justify-between px-1 pb-2">
                  <h2 className="text-sm font-semibold text-slate-700">{stage.label}</h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                    {items.length}
                  </span>
                </div>
                <div className="flex min-h-[80px] flex-1 flex-col gap-2 rounded-2xl bg-slate-100/60 p-2">
                  {items.map((lead) => (
                    <div
                      key={lead.id}
                      className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/app/leads/${lead.id}`}
                          className="font-medium text-slate-900 hover:text-brand hover:underline"
                        >
                          {lead.name || lead.phoneE164}
                        </Link>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            TEMP_BADGE[lead.temperature] ?? 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {LEAD_TEMPERATURE_LABEL[lead.temperature as keyof typeof LEAD_TEMPERATURE_LABEL] ??
                            lead.temperature}
                        </span>
                      </div>
                      {lead.name && <p className="text-xs text-slate-400">{lead.phoneE164}</p>}
                      {lead.handoverToHuman && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                          👤 Aguardando corretor
                        </span>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-slate-400">
                        {lead.source && <span>via {lead.source}</span>}
                        {lead.brokerName && <span>· {lead.brokerName}</span>}
                      </div>
                      <div className="mt-2">
                        <LeadStageSelect leadId={lead.id} stage={lead.stage} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
