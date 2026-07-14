'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, apiPost } from '../lib/api';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

/**
 * Ações de titular de dados (LGPD art. 18) no detalhe do lead: exportar todos os
 * dados (JSON) e direito ao esquecimento (anonimização). Só para gestores.
 */
export function LeadLgpdPanel({ leadId, leadName }: { leadId: string; leadName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<'export' | 'erase' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleExport() {
    setBusy('export');
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/lgpd/leads/${leadId}/export`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Falha ao exportar os dados.');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dados-lead-${leadId}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao exportar.');
    } finally {
      setBusy(null);
    }
  }

  async function handleErase() {
    const confirmed = window.confirm(
      `Apagar definitivamente os dados pessoais de "${leadName}"?\n\n` +
        'O nome, contato e o conteúdo das mensagens serão anonimizados (direito ao ' +
        'esquecimento, LGPD art. 18). Esta ação não pode ser desfeita.',
    );
    if (!confirmed) return;
    setBusy('erase');
    setError(null);
    try {
      await apiPost(`/api/lgpd/leads/${leadId}/erase`, {});
      router.push('/app/leads');
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Falha ao apagar.');
      setBusy(null);
    }
  }

  return (
    <div>
      {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleExport}
          disabled={busy !== null}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:border-brand/40 hover:text-brand disabled:opacity-60"
        >
          {busy === 'export' ? 'Exportando…' : '↓ Exportar dados (JSON)'}
        </button>
        <button
          type="button"
          onClick={handleErase}
          disabled={busy !== null}
          className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
        >
          {busy === 'erase' ? 'Apagando…' : 'Apagar dados (LGPD)'}
        </button>
      </div>
      <p className="mt-2 text-[11px] text-slate-400">
        Direito de acesso, portabilidade e esquecimento do titular (LGPD art. 18).
      </p>
    </div>
  );
}
