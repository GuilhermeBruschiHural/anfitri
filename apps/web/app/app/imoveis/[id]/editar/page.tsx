import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PropertyForm } from '../../../../_components/property-form';
import { serverApiGet } from '../../../../lib/api-server';
import { type RawProperty, propertyToFormInitial } from '../../../../lib/property-to-form';

export const metadata: Metadata = { title: 'Editar imóvel — ImobIA' };

export default async function EditarImovelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const property = await serverApiGet<RawProperty>(`/api/properties/${id}`);
  if (!property) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/app/imoveis/${id}`} className="text-sm text-brand hover:underline">
        ← Voltar para o imóvel
      </Link>
      <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">Editar imóvel</h1>
      <p className="mt-1 text-sm text-slate-500">
        Ajuste os dados e salve. Campos com <span className="text-brand">*</span> são obrigatórios.
      </p>
      <div className="mt-6">
        <PropertyForm mode="edit" propertyId={id} initial={propertyToFormInitial(property)} />
      </div>
    </div>
  );
}
