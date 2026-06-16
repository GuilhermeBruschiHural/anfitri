'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, apiDelete } from '../lib/api';

export function LeadDeleteButton({ leadId }: { leadId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (!window.confirm('Excluir este lead? Ele sairá do pipeline.')) return;
    setBusy(true);
    setError(null);
    try {
      await apiDelete(`/api/leads/${leadId}`);
      router.push('/app/leads');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao excluir.');
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleDelete}
        disabled={busy}
        className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
      >
        {busy ? 'Excluindo…' : 'Excluir lead'}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
