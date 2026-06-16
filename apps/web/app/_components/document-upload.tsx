'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useRef, useState } from 'react';
import { DOCUMENT_CATEGORIES, DOCUMENT_MAX_BYTES } from '@imobia/shared';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20';

export function DocumentUpload({
  propertyId,
  leadId,
  compact,
}: {
  propertyId?: string;
  leadId?: string;
  compact?: boolean;
} = {}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('OTHER');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setTitle('');
    setCategory('OTHER');
    setDescription('');
    if (fileRef.current) fileRef.current.value = '';
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const file = fileRef.current?.files?.[0];
    if (!file) return setError('Selecione um arquivo.');
    if (file.size > DOCUMENT_MAX_BYTES) return setError('Arquivo maior que 20 MB.');
    if (title.trim().length < 2) return setError('Informe um título.');

    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('category', category);
      if (description.trim()) fd.append('description', description.trim());
      if (propertyId) fd.append('propertyId', propertyId);
      if (leadId) fd.append('leadId', leadId);
      fd.append('file', file);
      const res = await fetch(`${API}/api/documents`, {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(data.message ?? 'Falha no upload');
      }
      reset();
      setOpen(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha no upload');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          compact
            ? 'rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-brand/40 hover:text-brand'
            : 'btn-glow rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground'
        }
      >
        + Enviar documento
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full rounded-2xl border border-slate-200 bg-white p-5 sm:w-[420px]"
    >
      <h2 className="font-display text-base font-semibold text-slate-900">Novo documento</h2>
      {error && (
        <p className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      <div className="mt-3 space-y-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Título *</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex.: Contrato de locação — Apto 101"
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Categoria</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
            {DOCUMENT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Descrição</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Opcional"
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Arquivo *</label>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx"
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand/10 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand"
          />
          <p className="mt-1 text-xs text-slate-400">PDF, imagem, Word ou Excel — até 20 MB.</p>
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={busy}
          className="btn-glow rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-60"
        >
          {busy ? 'Enviando…' : 'Enviar'}
        </button>
      </div>
    </form>
  );
}
