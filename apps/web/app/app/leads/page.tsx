import type { Metadata } from 'next';
import Link from 'next/link';
import { LEAD_STAGES } from '@imobia/shared';
import { LeadImport } from '../../_components/lead-import';
import { LeadKanbanBoard } from '../../_components/lead-kanban-board';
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
  const hasFilters = Boolean(q || brokerId || attention);

  // Link do filtro "Aguardando corretor" preservando busca/corretor selecionados.
  const attnParams = new URLSearchParams();
  if (q) attnParams.set('q', q);
  if (brokerId) attnParams.set('brokerId', brokerId);
  if (!attention) attnParams.set('attention', 'handover');
  const attnHref = `/app/leads${attnParams.toString() ? `?${attnParams.toString()}` : ''}`;

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Pipeline</h1>
          <p className="mt-1 text-sm text-slate-500">
            {leadList.length} {leadList.length === 1 ? 'lead' : 'leads'} no funil
            {hasFilters ? ' (filtrado)' : ''}.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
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
          <form method="get" className="flex flex-1 flex-wrap items-center gap-2 sm:flex-none">
            {attention && <input type="hidden" name="attention" value="handover" />}
            <input
              name="q"
              defaultValue={q}
              placeholder="Buscar nome, e-mail, telefone…"
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 sm:min-w-[200px] sm:flex-none"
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
        <div className="mt-5 min-h-0 flex-1">
          <LeadKanbanBoard initialLeads={leadList} stages={LEAD_STAGES} />
        </div>
      )}
    </div>
  );
}
