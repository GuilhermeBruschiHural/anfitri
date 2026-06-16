'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import {
  LEAD_SOURCE_SUGGESTIONS,
  LEAD_STAGES,
  LEAD_TEMPERATURES,
  createLeadSchema,
  updateLeadSchema,
} from '@imobia/shared';
import { ApiError, apiPatch, apiPost } from '../lib/api';
import { Field, SelectInput, TextInput } from './form-fields';

type LeadFormValues = {
  name: string;
  phone: string;
  email: string;
  stage: string;
  temperature: string;
  source: string;
  brokerId: string;
};

const EMPTY: LeadFormValues = {
  name: '',
  phone: '',
  email: '',
  stage: 'NEW',
  temperature: 'COLD',
  source: '',
  brokerId: '',
};

const stageOptions = LEAD_STAGES.map((s) => ({ value: s.value, label: s.label }));
const tempOptions = LEAD_TEMPERATURES.map((t) => ({ value: t.value, label: t.label }));
const sourceOptions = LEAD_SOURCE_SUGGESTIONS.map((s) => ({ value: s, label: s }));

export function LeadForm({
  mode,
  leadId,
  initial,
  brokers = [],
}: {
  mode: 'create' | 'edit';
  leadId?: string;
  initial?: Partial<LeadFormValues>;
  brokers?: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [values, setValues] = useState<LeadFormValues>({ ...EMPTY, ...initial });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof LeadFormValues>(key: K, v: LeadFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: v }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const payload = {
      name: values.name,
      phone: values.phone,
      email: values.email,
      stage: values.stage,
      temperature: values.temperature,
      source: values.source,
      brokerId: values.brokerId,
    };
    const schema = mode === 'create' ? createLeadSchema : updateLeadSchema;
    const parsed = schema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos');
      return;
    }

    setSaving(true);
    try {
      if (mode === 'create') {
        const { id } = await apiPost<{ id: string }>('/api/leads', parsed.data);
        router.push(`/app/leads/${id}`);
      } else {
        await apiPatch(`/api/leads/${leadId}`, parsed.data);
        router.push(`/app/leads/${leadId}`);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao salvar.');
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome">
            <TextInput value={values.name} onChange={(v) => set('name', v)} placeholder="Nome do contato" />
          </Field>
          <Field label="Telefone (WhatsApp)" required hint="Com DDD. Ex: (11) 99999-0000">
            <TextInput value={values.phone} onChange={(v) => set('phone', v)} placeholder="(11) 99999-0000" />
          </Field>
          <Field label="E-mail">
            <TextInput
              type="email"
              value={values.email}
              onChange={(v) => set('email', v)}
              placeholder="email@exemplo.com"
            />
          </Field>
          <Field label="Origem">
            <SelectInput
              value={values.source}
              onChange={(v) => set('source', v)}
              options={sourceOptions}
              placeholder="Como chegou?"
            />
          </Field>
          <Field label="Estágio do funil">
            <SelectInput value={values.stage} onChange={(v) => set('stage', v)} options={stageOptions} />
          </Field>
          <Field label="Temperatura">
            <SelectInput
              value={values.temperature}
              onChange={(v) => set('temperature', v)}
              options={tempOptions}
            />
          </Field>
          {brokers.length > 0 && (
            <Field label="Corretor responsável">
              <SelectInput
                value={values.brokerId}
                onChange={(v) => set('brokerId', v)}
                options={brokers.map((b) => ({ value: b.id, label: b.name }))}
                placeholder="Não atribuído"
              />
            </Field>
          )}
        </div>
      </section>

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="btn-glow rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-brand-foreground disabled:opacity-60"
        >
          {saving ? 'Salvando…' : mode === 'create' ? 'Cadastrar lead' : 'Salvar alterações'}
        </button>
      </div>
    </form>
  );
}
