import type { Metadata } from 'next';
import Link from 'next/link';
import { LeadForm } from '../../../_components/lead-form';
import { serverApiGet } from '../../../lib/api-server';

export const metadata: Metadata = { title: 'Novo lead — ImobIA' };

type Broker = { id: string; name: string };

export default async function NovoLeadPage() {
  const brokers = (await serverApiGet<Broker[]>('/api/organization/brokers')) ?? [];
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/app/leads" className="text-sm text-slate-500 hover:text-brand">
        ← Voltar ao pipeline
      </Link>
      <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">Novo lead</h1>
      <p className="mt-1 text-sm text-slate-500">
        Cadastre um contato manualmente. A IA também cria leads automaticamente via WhatsApp.
      </p>
      <div className="mt-6">
        <LeadForm mode="create" brokers={brokers} />
      </div>
    </div>
  );
}
