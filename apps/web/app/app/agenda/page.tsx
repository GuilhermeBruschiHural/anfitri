import type { Metadata } from 'next';
import Link from 'next/link';
import {
  VISIT_OUTCOME_LABELS,
  VISIT_STATUS_BADGE,
  VISIT_STATUS_LABELS,
  VISIT_STATUSES,
} from '@imobia/shared';
import { VisitForm } from '../../_components/visit-form';
import { VisitStatusControl } from '../../_components/visit-status-control';
import { serverApiGet } from '../../lib/api-server';

export const metadata: Metadata = { title: 'Agenda — ImobIA' };

type Visit = {
  id: string;
  scheduledAt: string;
  durationMinutes: number;
  status: string;
  outcome: string | null;
  outcomeNotes: string | null;
  leadId: string;
  leadName: string | null;
  leadPhone: string;
  propertyId: string;
  propertyTitle: string;
  propertyCode: string | null;
  brokerId: string;
  brokerName: string | null;
};
type LeadRow = { id: string; name: string | null; phoneE164: string };
type PropertyRow = { id: string; title: string; internalCode: string | null };
type Broker = { id: string; name: string };
type SearchParams = Record<string, string | string[] | undefined>;

const dayKey = (iso: string) => iso.slice(0, 10);
const fmtDay = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const selectClass =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand';

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const status = typeof sp.status === 'string' ? sp.status : '';
  const brokerId = typeof sp.brokerId === 'string' ? sp.brokerId : '';

  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (brokerId) params.set('brokerId', brokerId);
  const qs = params.toString();

  const [visits, leads, properties, brokers, me] = await Promise.all([
    serverApiGet<Visit[]>(`/api/visits${qs ? `?${qs}` : ''}`),
    serverApiGet<LeadRow[]>('/api/leads'),
    serverApiGet<PropertyRow[]>('/api/properties'),
    serverApiGet<Broker[]>('/api/organization/brokers'),
    serverApiGet<{ user: { role: string } }>('/api/me'),
  ]);
  const visitList = visits ?? [];
  const brokerList = brokers ?? [];
  const canChooseBroker = me?.user.role === 'OWNER' || me?.user.role === 'ADMIN';
  const hasFilters = Boolean(status || brokerId);

  // Agrupa por dia (as visitas já vêm ordenadas por scheduledAt).
  const groups = new Map<string, Visit[]>();
  for (const v of visitList) {
    const key = dayKey(v.scheduledAt);
    (groups.get(key) ?? groups.set(key, []).get(key)!).push(v);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Agenda de visitas</h1>
          <p className="mt-1 text-sm text-slate-500">
            {visitList.length} {visitList.length === 1 ? 'visita' : 'visitas'}
            {hasFilters ? ' (filtrado)' : ' agendadas'}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <form method="get" className="flex items-center gap-2">
            <select name="status" defaultValue={status} className={selectClass}>
              <option value="">Status: todos</option>
              {VISIT_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            {canChooseBroker && brokerList.length > 0 && (
              <select name="brokerId" defaultValue={brokerId} className={selectClass}>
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
          <VisitForm
            leads={(leads ?? []).map((l) => ({ id: l.id, label: l.name || l.phoneE164 }))}
            properties={(properties ?? []).map((p) => ({
              id: p.id,
              label: p.internalCode ? `${p.title} (${p.internalCode})` : p.title,
            }))}
            brokers={brokerList.map((b) => ({ id: b.id, label: b.name }))}
            canChooseBroker={canChooseBroker}
          />
        </div>
      </div>

      {visitList.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-slate-600">
            {hasFilters ? 'Nenhuma visita com esses filtros.' : 'Nenhuma visita agendada ainda.'}
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {Array.from(groups.entries()).map(([key, dayVisits]) => (
            <section key={key}>
              <h2 className="mb-2 text-sm font-semibold capitalize text-slate-500">
                {fmtDay(dayVisits[0]!.scheduledAt)}
              </h2>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <ul className="divide-y divide-slate-100">
                  {dayVisits.map((v) => (
                    <li key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                      <div className="w-14 shrink-0">
                        <p className="font-display text-lg font-semibold text-slate-900">
                          {fmtTime(v.scheduledAt)}
                        </p>
                        <p className="text-[11px] text-slate-400">{v.durationMinutes}min</p>
                      </div>
                      <div className="min-w-[180px] flex-1">
                        <Link
                          href={`/app/leads/${v.leadId}`}
                          className="font-medium text-slate-900 hover:text-brand hover:underline"
                        >
                          {v.leadName || v.leadPhone}
                        </Link>
                        <p className="text-xs text-slate-500">
                          <Link href={`/app/imoveis/${v.propertyId}`} className="hover:text-brand">
                            {v.propertyCode ? `${v.propertyTitle} · ${v.propertyCode}` : v.propertyTitle}
                          </Link>
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {v.brokerName ?? 'Sem corretor'}
                          {v.outcome && ` · ${VISIT_OUTCOME_LABELS[v.outcome as keyof typeof VISIT_OUTCOME_LABELS] ?? v.outcome}`}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          VISIT_STATUS_BADGE[v.status as keyof typeof VISIT_STATUS_BADGE] ??
                          'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {VISIT_STATUS_LABELS[v.status as keyof typeof VISIT_STATUS_LABELS] ?? v.status}
                      </span>
                      <div className="shrink-0">
                        <VisitStatusControl visitId={v.id} status={v.status} outcome={v.outcome} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
