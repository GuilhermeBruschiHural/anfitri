import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  PROPERTY_CATEGORY_LABELS,
  PROPERTY_CONDITION_LABELS,
  PROPERTY_PURPOSE_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  STANDARD_LEVEL_LABELS,
  centsToBRL,
} from '@imobia/shared';
import { serverApiGet } from '../../../lib/api-server';

export const metadata: Metadata = { title: 'Imóvel — ImobIA' };

type Detail = {
  id: string;
  internalCode: string | null;
  title: string;
  description: string | null;
  type: string;
  purpose: string;
  category: string | null;
  status: string;
  branch: string | null;
  ownerName: string | null;
  ownerPhone: string | null;
  ownerEmail: string | null;
  ownerMediaSource: string | null;
  address: string;
  number: string | null;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
  salePriceCents: number | null;
  rentPriceCents: number | null;
  condoFeeCents: number | null;
  iptuYearCents: number | null;
  standard: string | null;
  condition: string | null;
  yearBuilt: number | null;
  zoning: string | null;
  authorizedToSell: boolean;
  isExclusive: boolean;
  acceptsFinancing: boolean;
  totalAreaM2: number | null;
  usableAreaM2: number | null;
  privateAreaM2: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  suites: number | null;
  parkingSpots: number | null;
  floorNumber: number | null;
  infrastructure: string[];
  services: string[];
  leisure: string[];
  closets: string[];
  flooring: string[];
  published: boolean;
  portals: string[];
  portalTitle: string | null;
  photos: { id: string; url: string; thumbnailUrl: string | null }[];
};

const label = (map: Record<string, string>, key: string | null) => (key ? (map[key] ?? key) : '—');
const money = (c: number | null) => (c != null ? centsToBRL(c) : '—');
const num = (n: number | null, suffix = '') => (n != null ? `${n}${suffix}` : '—');

function Row({ label: l, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-100 py-2 text-sm last:border-0">
      <span className="text-slate-500">{l}</span>
      <span className="text-right font-medium text-slate-800">{value}</span>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="font-display text-base font-semibold text-slate-900">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Chips({ items }: { items: string[] }) {
  if (items.length === 0) return <p className="text-sm text-slate-400">—</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((i) => (
        <span key={i} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
          {i}
        </span>
      ))}
    </div>
  );
}

export default async function ImovelDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await serverApiGet<Detail>(`/api/properties/${id}`);
  if (!p) notFound();

  const fullAddress = [p.address, p.number, p.complement].filter(Boolean).join(', ');

  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/app/imoveis" className="text-sm text-brand hover:underline">
        ← Voltar para imóveis
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">{p.title}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {label(PROPERTY_TYPE_LABELS, p.type)} · {label(PROPERTY_PURPOSE_LABELS, p.purpose)}
            {p.internalCode ? ` · ${p.internalCode}` : ''}
          </p>
        </div>
        <span className="rounded-full bg-brand/10 px-3 py-1 text-sm font-medium text-brand">
          {label(PROPERTY_STATUS_LABELS, p.status)}
        </span>
      </div>

      {/* Galeria de fotos (upload chega quando o R2 estiver liberado) */}
      <div className="mt-6">
        {p.photos.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {p.photos.map((photo) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={photo.id}
                src={photo.thumbnailUrl ?? photo.url}
                alt={p.title}
                className="aspect-square w-full rounded-xl object-cover"
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-400">
            Sem fotos ainda — o upload será liberado em breve.
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Card title="Localização">
          <Row label="Endereço" value={fullAddress || '—'} />
          <Row label="Bairro" value={p.neighborhood} />
          <Row label="Cidade/UF" value={`${p.city}/${p.state}`} />
          <Row label="CEP" value={p.zipCode} />
        </Card>

        <Card title="Valores">
          <Row label="Venda" value={money(p.salePriceCents)} />
          <Row label="Locação" value={money(p.rentPriceCents)} />
          <Row label="Condomínio" value={money(p.condoFeeCents)} />
          <Row label="IPTU/ITR" value={money(p.iptuYearCents)} />
        </Card>

        <Card title="Características">
          <Row label="Dormitórios" value={num(p.bedrooms)} />
          <Row label="Banheiros" value={num(p.bathrooms)} />
          <Row label="Suítes" value={num(p.suites)} />
          <Row label="Vagas" value={num(p.parkingSpots)} />
          <Row label="Andar" value={num(p.floorNumber)} />
          <Row label="Área total" value={num(p.totalAreaM2, ' m²')} />
          <Row label="Área útil" value={num(p.usableAreaM2, ' m²')} />
          <Row label="Padrão" value={label(STANDARD_LEVEL_LABELS, p.standard)} />
          <Row label="Situação" value={label(PROPERTY_CONDITION_LABELS, p.condition)} />
          <Row label="Ano de construção" value={num(p.yearBuilt)} />
        </Card>

        <Card title="Comercial">
          <Row label="Finalidade" value={label(PROPERTY_CATEGORY_LABELS, p.category)} />
          <Row label="Exclusividade" value={p.isExclusive ? 'Sim' : 'Não'} />
          <Row label="Autorizado a comercializar" value={p.authorizedToSell ? 'Sim' : 'Não'} />
          <Row label="Aceita financiamento" value={p.acceptsFinancing ? 'Sim' : 'Não'} />
          <Row label="Anunciado" value={p.published ? 'Sim' : 'Não'} />
          <Row label="Zoneamento" value={p.zoning ?? '—'} />
        </Card>

        <Card title="Proprietário">
          <Row label="Nome" value={p.ownerName ?? '—'} />
          <Row label="Telefone" value={p.ownerPhone ?? '—'} />
          <Row label="E-mail" value={p.ownerEmail ?? '—'} />
          <Row label="Origem" value={p.ownerMediaSource ?? '—'} />
        </Card>

        <Card title="Infraestrutura">
          <Chips items={p.infrastructure} />
        </Card>
        <Card title="Lazer">
          <Chips items={p.leisure} />
        </Card>
        <Card title="Serviços">
          <Chips items={p.services} />
        </Card>
      </div>

      {p.description && (
        <Card title="Descrição">
          <p className="whitespace-pre-line text-sm text-slate-700">{p.description}</p>
        </Card>
      )}
    </div>
  );
}
