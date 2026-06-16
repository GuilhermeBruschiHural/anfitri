'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LEAD_STAGES } from '@imobia/shared';
import { ApiError, apiPatch } from '../lib/api';

/** Move o lead entre estágios do funil (usado nos cards do Kanban e no detalhe). */
export function LeadStageSelect({
  leadId,
  stage,
  className,
}: {
  leadId: string;
  stage: string;
  className?: string;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function onChange(next: string) {
    if (next === stage) return;
    setSaving(true);
    setError(false);
    try {
      await apiPatch(`/api/leads/${leadId}/stage`, { stage: next });
      router.refresh();
    } catch (err) {
      setError(!(err instanceof ApiError) || err.status !== 0);
      setSaving(false);
    }
  }

  return (
    <select
      aria-label="Mover de estágio"
      value={stage}
      disabled={saving}
      onChange={(e) => onChange(e.target.value)}
      className={
        className ??
        `w-full rounded-md border bg-white px-2 py-1 text-xs text-slate-600 outline-none focus:border-brand disabled:opacity-60 ${
          error ? 'border-red-400' : 'border-slate-200'
        }`
      }
    >
      {LEAD_STAGES.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </select>
  );
}
