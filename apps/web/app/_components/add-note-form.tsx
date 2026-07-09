'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { ApiError, apiPost } from '../lib/api';

export function AddNoteForm({ leadId }: { leadId: string }) {
  const router = useRouter();
  const [content, setContent] = useState('');
  const [direction, setDirection] = useState<'OUTBOUND' | 'INBOUND'>('OUTBOUND');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!content.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/api/leads/${leadId}/messages`, { content: content.trim(), direction });
      setContent('');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao registrar.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-3 space-y-2">
      {error && <p className="text-sm text-red-700">{error}</p>}
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={2}
        placeholder="Registrar uma interação (ligação, visita, observação)…"
        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
      />
      <div className="flex items-center justify-between gap-2">
        <select
          value={direction}
          onChange={(e) => setDirection(e.target.value as 'OUTBOUND' | 'INBOUND')}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-600 outline-none focus:border-brand"
        >
          <option value="OUTBOUND">Time / corretor</option>
          <option value="INBOUND">Cliente disse</option>
        </select>
        <button
          type="submit"
          disabled={busy || !content.trim()}
          className="rounded-lg bg-brand px-4 py-1.5 text-sm font-semibold text-brand-foreground disabled:opacity-60"
        >
          {busy ? 'Registrando…' : 'Registrar'}
        </button>
      </div>
    </form>
  );
}
