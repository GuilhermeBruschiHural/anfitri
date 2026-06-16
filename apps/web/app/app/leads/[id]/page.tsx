import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LEAD_STAGE_LABEL, LEAD_TEMPERATURE_LABEL } from '@imobia/shared';
import { DocumentsPanel } from '../../../_components/documents-panel';
import { LeadDeleteButton } from '../../../_components/lead-delete-button';
import { LeadForm } from '../../../_components/lead-form';
import { LeadStageSelect } from '../../../_components/lead-stage-select';
import { serverApiGet } from '../../../lib/api-server';

export const metadata: Metadata = { title: 'Lead — ImobIA' };

type Lead = {
  id: string;
  name: string | null;
  email: string | null;
  phoneE164: string;
  stage: string;
  temperature: string;
  source: string | null;
  brokerId: string | null;
  brokerName: string | null;
  qualificationScore: number;
  createdAt: string;
  lastContactAt: string | null;
};

type Broker = { id: string; name: string };

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [lead, brokers, me] = await Promise.all([
    serverApiGet<Lead>(`/api/leads/${id}`),
    serverApiGet<Broker[]>('/api/organization/brokers'),
    serverApiGet<{ user: { role: string } }>('/api/me'),
  ]);
  if (!lead) notFound();
  const canManageDocs = me?.user.role === 'OWNER' || me?.user.role === 'ADMIN';

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/app/leads" className="text-sm text-slate-500 hover:text-brand">
        ← Voltar ao pipeline
      </Link>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {lead.name || lead.phoneE164}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {LEAD_STAGE_LABEL[lead.stage as keyof typeof LEAD_STAGE_LABEL] ?? lead.stage} ·{' '}
            {LEAD_TEMPERATURE_LABEL[lead.temperature as keyof typeof LEAD_TEMPERATURE_LABEL] ??
              lead.temperature}
          </p>
        </div>
        <div className="w-48">
          <span className="mb-1 block text-xs text-slate-400">Estágio</span>
          <LeadStageSelect
            leadId={lead.id}
            stage={lead.stage}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand"
          />
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm sm:grid-cols-3">
        <Info label="Telefone" value={lead.phoneE164} />
        <Info label="E-mail" value={lead.email ?? '—'} />
        <Info label="Origem" value={lead.source ?? '—'} />
        <Info label="Corretor" value={lead.brokerName ?? 'Não atribuído'} />
        <Info label="Score IA" value={String(lead.qualificationScore)} />
        <Info
          label="Último contato"
          value={lead.lastContactAt ? new Date(lead.lastContactAt).toLocaleString('pt-BR') : '—'}
        />
      </dl>

      <div className="mt-6">
        <DocumentsPanel leadId={lead.id} canManage={canManageDocs} />
      </div>

      <h2 className="mt-8 font-display text-lg font-semibold text-slate-900">Editar lead</h2>
      <div className="mt-3">
        <LeadForm
          mode="edit"
          leadId={lead.id}
          brokers={brokers ?? []}
          initial={{
            name: lead.name ?? '',
            phone: lead.phoneE164,
            email: lead.email ?? '',
            stage: lead.stage,
            temperature: lead.temperature,
            source: lead.source ?? '',
            brokerId: lead.brokerId ?? '',
          }}
        />
      </div>

      <div className="mt-6 border-t border-slate-100 pt-4">
        <LeadDeleteButton leadId={lead.id} />
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-800">{value}</dd>
    </div>
  );
}
