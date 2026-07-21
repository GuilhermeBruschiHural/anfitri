import type { Metadata } from 'next';
import Link from 'next/link';
import {
  PROPERTY_PURPOSE_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  centsToBRL,
} from '@imobia/shared';
import { PropertyImport } from '../../_components/property-import';
import { serverApiGet } from '../../lib/api-server';

export const metadata: Metadata = { title: 'Imóveis — ImobIA' };

type PropertyRow = {
  id: string;
  internalCode: string | null;
  title: string;
  type: string;
  purpose: string;
  status: string;
  neighborhood: string;
  city: string;
  salePriceCents: number | null;
  rentPriceCents: number | null;
  createdAt: string;
};

type SearchParams = Record<string, string | string[] | undefined>;

const label = (map: Record<string, string>, key: string) => map[key] ?? key;
const enumOptions = (map: Record<string, string>) =>
  Object.entries(map).map(([value, text]) => ({ value, text }));

function priceLabel(row: PropertyRow): string {
  if (row.salePriceCents) return centsToBRL(row.salePriceCents);
  if (row.rentPriceCents) return `${centsToBRL(row.rentPriceCents)}/mês`;
  return '—';
}

const selectClass =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand';

export default async function ImoveisPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : '');
  const q = get('q');
  const status = get('status');
  const type = get('type');
  const purpose = get('purpose');

  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (status) params.set('status', status);
  if (type) params.set('type', type);
  if (purpose) params.set('purpose', purpose);
  const qs = params.toString();
  const hasFilters = qs.length > 0;

  const [properties, me] = await Promise.all([
    serverApiGet<PropertyRow[]>(`/api/properties${hasFilters ? `?${qs}` : ''}`),
    serverApiGet<{ user: { role: string } }>('/api/me'),
  ]);
  const rows = properties ?? [];
  const canImport = me?.user.role === 'OWNER' || me?.user.role === 'ADMIN';

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Imóveis</h1>
          <p className="mt-1 text-sm text-slate-500">
            {rows.length} {rows.length === 1 ? 'imóvel' : 'imóveis'}
            {hasFilters ? ' (filtrado)' : ' na carteira'}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canImport && <PropertyImport />}
          <Link
            href="/app/imoveis/novo"
            className="btn-glow whitespace-nowrap rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground"
          >
            + Novo imóvel
          </Link>
        </div>
      </div>

      {/* Busca e filtros (form GET) */}
      <form method="get" className="mt-6 flex flex-wrap items-center gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar por título, código, bairro ou cidade…"
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 sm:min-w-[240px]"
        />
        <select name="type" defaultValue={type} className={selectClass}>
          <option value="">Tipo: todos</option>
          {enumOptions(PROPERTY_TYPE_LABELS).map((o) => (
            <option key={o.value} value={o.value}>
              {o.text}
            </option>
          ))}
        </select>
        <select name="purpose" defaultValue={purpose} className={selectClass}>
          <option value="">Pretensão: todas</option>
          {enumOptions(PROPERTY_PURPOSE_LABELS).map((o) => (
            <option key={o.value} value={o.value}>
              {o.text}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={status} className={selectClass}>
          <option value="">Status: todos</option>
          {enumOptions(PROPERTY_STATUS_LABELS).map((o) => (
            <option key={o.value} value={o.value}>
              {o.text}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-brand-foreground"
        >
          Filtrar
        </button>
        {hasFilters && (
          <Link href="/app/imoveis" className="text-sm text-slate-500 hover:text-brand">
            Limpar
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-slate-600">
            {hasFilters
              ? 'Nenhum imóvel encontrado com esses filtros.'
              : 'Nenhum imóvel cadastrado ainda.'}
          </p>
          {!hasFilters && (
            <Link
              href="/app/imoveis/novo"
              className="mt-4 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground"
            >
              Cadastrar o primeiro imóvel
            </Link>
          )}
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Imóvel</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Pretensão</th>
                <th className="px-4 py-3">Local</th>
                <th className="px-4 py-3">Valor</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/app/imoveis/${p.id}`} className="font-medium text-brand hover:underline">
                      {p.title}
                    </Link>
                    {p.internalCode && <p className="text-xs text-slate-400">{p.internalCode}</p>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{label(PROPERTY_TYPE_LABELS, p.type)}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {label(PROPERTY_PURPOSE_LABELS, p.purpose)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {p.neighborhood}, {p.city}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">{priceLabel(p)}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">
                      {label(PROPERTY_STATUS_LABELS, p.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
