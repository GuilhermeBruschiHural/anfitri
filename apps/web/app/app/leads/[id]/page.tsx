import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LEAD_STAGE_LABEL, LEAD_TEMPERATURE_LABEL } from '@imobia/shared';
import type { MessageTimelineItem } from '@imobia/shared';
import { AddNoteForm } from '../../../_components/add-note-form';
import { AttendanceToggle } from '../../../_components/attendance-toggle';
import { DocumentsPanel } from '../../../_components/documents-panel';
import { LeadDeleteButton } from '../../../_components/lead-delete-button';
import { LeadForm } from '../../../_components/lead-form';
import { LeadLgpdPanel } from '../../../_components/lead-lgpd-panel';
import { LeadStageSelect } from '../../../_components/lead-stage-select';
import { VisitForm } from '../../../_components/visit-form';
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
type Attendance = { handoverToHuman: boolean; handoverReason: string | null; hasWhatsapp: boolean };
type PropertyRow = { id: string; title: string; internalCode: string | null };

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [lead, brokers, me, messages, attendance, properties] = await Promise.all([
    serverApiGet<Lead>(`/api/leads/${id}`),
    serverApiGet<Broker[]>('/api/organization/brokers'),
    serverApiGet<{ user: { role: string } }>('/api/me'),
    serverApiGet<MessageTimelineItem[]>(`/api/leads/${id}/messages`),
    serverApiGet<Attendance>(`/api/leads/${id}/attendance`),
    serverApiGet<PropertyRow[]>('/api/properties'),
  ]);
  if (!lead) notFound();
  const canManageDocs = me?.user.role === 'OWNER' || me?.user.role === 'ADMIN';
  const timeline = messages ?? [];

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

      {attendance?.hasWhatsapp && (
        <div className="mt-6">
          <AttendanceToggle
            leadId={lead.id}
            handoverToHuman={attendance.handoverToHuman}
            handoverReason={attendance.handoverReason}
          />
        </div>
      )}

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">Histórico</h2>
        {timeline.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            Nenhuma interação registrada. As mensagens do WhatsApp aparecerão aqui.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {timeline.map((msg) => (
              <li
                key={msg.id}
                className={`rounded-lg border p-3 text-sm ${
                  msg.direction === 'INBOUND'
                    ? 'border-slate-200 bg-slate-50'
                    : 'border-brand/20 bg-brand/5'
                }`}
              >
                <div className="mb-1 flex items-center gap-2 text-[11px] text-slate-400">
                  <span className="font-medium text-slate-500">
                    {msg.direction === 'INBOUND' ? 'Cliente' : (msg.authorName ?? sentByLabel(msg.sentBy))}
                  </span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5">{channelLabel(msg.channel)}</span>
                  <span>{new Date(msg.sentAt).toLocaleString('pt-BR')}</span>
                </div>
                <p className="whitespace-pre-line text-slate-700">{msg.content}</p>
              </li>
            ))}
          </ul>
        )}
        <AddNoteForm leadId={lead.id} />
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">Agendar visita</h2>
        <p className="mt-1 text-xs text-slate-500">
          Marque uma visita deste lead a um imóvel da carteira.
        </p>
        <div className="mt-3">
          <VisitForm
            leads={[]}
            properties={(properties ?? []).map((p) => ({
              id: p.id,
              label: p.internalCode ? `${p.title} (${p.internalCode})` : p.title,
            }))}
            brokers={(brokers ?? []).map((b) => ({ id: b.id, label: b.name }))}
            defaultLeadId={lead.id}
            canChooseBroker={canManageDocs}
          />
        </div>
      </section>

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

      {canManageDocs && (
        <div className="mt-6 border-t border-slate-100 pt-4">
          <h2 className="mb-2 text-sm font-semibold text-slate-700">Dados pessoais &amp; LGPD</h2>
          <LeadLgpdPanel leadId={lead.id} leadName={lead.name || lead.phoneE164} />
        </div>
      )}

      <div className="mt-6 border-t border-slate-100 pt-4">
        <LeadDeleteButton leadId={lead.id} />
      </div>
    </div>
  );
}

const sentByLabel = (s: string) =>
  ({ AI: 'ImobIA (IA)', HUMAN: 'Time', SYSTEM: 'Sistema' })[s] ?? s;
const channelLabel = (c: string) =>
  ({ WHATSAPP: 'WhatsApp', INTERNAL: 'nota', EMAIL: 'e-mail', SMS: 'SMS' })[c] ?? c;

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-800">{value}</dd>
    </div>
  );
}
