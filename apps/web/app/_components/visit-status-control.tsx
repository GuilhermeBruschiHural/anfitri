'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { VISIT_OUTCOMES, VISIT_STATUSES } from '@imobia/shared';
import { apiPatch } from '../lib/api';

/**
 * Controle inline do card da agenda: muda o status e registra o resultado
 * pós-visita. Cada alteração faz PATCH /api/visits/:id (o servidor move o lead
 * no funil quando há resultado).
 */
export function VisitStatusControl({
  visitId,
  status,
  outcome,
}: {
  visitId: string;
  status: string;
  outcome: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function patch(body: Record<string, unknown>) {
    setBusy(true);
    setError(false);
    try {
      await apiPatch(`/api/visits/${visitId}`, body);
      router.refresh();
    } catch {
      setError(true);
      setBusy(false);
    }
  }

  const showOutcome = status === 'COMPLETED';
  const sel = `rounded-md border bg-white px-2 py-1 text-xs outline-none focus:border-brand disabled:opacity-60 ${
    error ? 'border-red-400' : 'border-slate-200'
  }`;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Status da visita"
        value={status}
        disabled={busy}
        onChange={(e) => patch({ status: e.target.value })}
        className={`${sel} text-slate-700`}
      >
        {VISIT_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      {showOutcome && (
        <select
          aria-label="Resultado da visita"
          value={outcome ?? ''}
          disabled={busy}
          onChange={(e) => patch({ outcome: e.target.value })}
          className={`${sel} text-slate-600`}
        >
          <option value="" disabled>
            Resultado…
          </option>
          {VISIT_OUTCOMES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
