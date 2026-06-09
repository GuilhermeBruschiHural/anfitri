import type { Metadata } from 'next';
import Link from 'next/link';
import {
  PROPERTY_PURPOSE_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  centsToBRL,
} from '@imobia/shared';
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

const label = (map: Record<string, string>, key: string) => map[key] ?? key;

function priceLabel(row: PropertyRow): string {
  if (row.salePriceCents) return centsToBRL(row.salePriceCents);
  if (row.rentPriceCents) return `${centsToBRL(row.rentPriceCents)}/mês`;
  return '—';
}

export default async function ImoveisPage() {
  const properties = (await serverApiGet<PropertyRow[]>('/api/properties')) ?? [];

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Imóveis</h1>
          <p className="mt-1 text-sm text-slate-500">
            {properties.length} {properties.length === 1 ? 'imóvel' : 'imóveis'} na carteira.
          </p>
        </div>
        <Link
          href="/app/imoveis/novo"
          className="btn-glow rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground"
        >
          + Novo imóvel
        </Link>
      </div>

      {properties.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-slate-600">Nenhum imóvel cadastrado ainda.</p>
          <Link
            href="/app/imoveis/novo"
            className="mt-4 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground"
          >
            Cadastrar o primeiro imóvel
          </Link>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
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
              {properties.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{p.title}</p>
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
