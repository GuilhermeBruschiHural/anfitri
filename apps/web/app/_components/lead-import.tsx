'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useRef, useState } from 'react';
import type { LeadImportSummary } from '@imobia/shared';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export function LeadImport() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<LeadImportSummary | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSummary(null);
    const file = fileRef.current?.files?.[0];
    if (!file) return setError('Selecione um arquivo CSV.');

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(`${API}/api/leads/import`, {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      const data = (await res.json().catch(() => ({}))) as LeadImportSummary & { message?: string };
      if (!res.ok) throw new Error(data.message ?? 'Falha na importação');
      setSummary(data);
      if (fileRef.current) fileRef.current.value = '';
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha na importação');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-brand/40 hover:text-brand"
      >
        Importar CSV
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full rounded-2xl border border-slate-200 bg-white p-5 sm:w-[420px]">
      <h2 className="font-display text-base font-semibold text-slate-900">Importar leads (CSV)</h2>
      <p className="mt-1 text-xs text-slate-500">
        Colunas aceitas: <span className="font-medium">nome, telefone, email, origem</span>. Telefone é
        obrigatório; duplicados são ignorados.
      </p>
      {error && (
        <p className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      {summary && (
        <div className="mt-3 rounded-lg border border-brand/30 bg-brand/5 px-3 py-2 text-sm text-slate-700">
          <p>
            <span className="font-semibold text-brand">{summary.imported}</span> importados,{' '}
            {summary.skipped} ignorados, {summary.errors.length} com erro.
          </p>
          {summary.errors.length > 0 && (
            <ul className="mt-1 max-h-24 overflow-y-auto text-xs text-slate-500">
              {summary.errors.slice(0, 10).map((e) => (
                <li key={e.line}>
                  Linha {e.line}: {e.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept=".csv,text/csv"
        className="mt-3 block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand/10 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand"
      />
      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError(null);
            setSummary(null);
          }}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          Fechar
        </button>
        <button
          type="submit"
          disabled={busy}
          className="btn-glow rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-60"
        >
          {busy ? 'Importando…' : 'Importar'}
        </button>
      </div>
    </form>
  );
}
