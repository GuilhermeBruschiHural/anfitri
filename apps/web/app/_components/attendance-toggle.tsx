'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, apiPatch } from '../lib/api';

export function AttendanceToggle({
  leadId,
  handoverToHuman,
  handoverReason,
}: {
  leadId: string;
  handoverToHuman: boolean;
  handoverReason: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle(handover: boolean) {
    setBusy(true);
    setError(null);
    try {
      await apiPatch(`/api/leads/${leadId}/handover`, { handover });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao atualizar.');
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
      <div>
        <p className="text-sm font-medium text-slate-800">
          {handoverToHuman ? '👤 Atendimento com o corretor' : '🤖 ImobIA (IA) atendendo'}
        </p>
        <p className="text-xs text-slate-500">
          {handoverToHuman
            ? (handoverReason ?? 'A IA está pausada nesta conversa.')
            : 'A IA responde automaticamente pelo WhatsApp.'}
        </p>
        {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </div>
      {handoverToHuman ? (
        <button
          type="button"
          onClick={() => toggle(false)}
          disabled={busy}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:border-brand/40 hover:text-brand disabled:opacity-60"
        >
          {busy ? '…' : 'Devolver para a IA'}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => toggle(true)}
          disabled={busy}
          className="btn-glow rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-60"
        >
          {busy ? '…' : 'Assumir atendimento'}
        </button>
      )}
    </div>
  );
}
