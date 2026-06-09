import type { Metadata } from 'next';
import Link from 'next/link';
import { PropertyForm } from '../../../_components/property-form';

export const metadata: Metadata = { title: 'Novo imóvel — ImobIA' };

export default function NovoImovelPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <Link href="/app/imoveis" className="text-sm text-brand hover:underline">
        ← Voltar para imóveis
      </Link>
      <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">Cadastrar imóvel</h1>
      <p className="mt-1 text-sm text-slate-500">
        Preencha os dados da captação. Campos com <span className="text-brand">*</span> são
        obrigatórios.
      </p>
      <div className="mt-6">
        <PropertyForm />
      </div>
    </div>
  );
}
