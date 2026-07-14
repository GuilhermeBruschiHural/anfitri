'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { ApiError, apiPatch } from '../lib/api';

export type BrokerProfile = {
  id: string;
  name: string;
  role: string;
  creci: string | null;
  bio: string | null;
  specialties: string[];
  acceptsNewLeads: boolean;
  leadCapacity: number;
  visitDurationMinutes: number;
  bufferMinutes: number;
  stats: { totalLeads: number; activeLeads: number; visitsCompleted: number; dealsWon: number };
};

/** Edição do perfil de corretor (§4.4.4). Colapsável dentro do card da equipe. */
export function BrokerProfileForm({ broker }: { broker: BrokerProfile }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(event.currentTarget);
    const specialties = String(fd.get('specialties') ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await apiPatch(`/api/brokers/${broker.id}`, {
        creci: String(fd.get('creci') ?? ''),
        bio: String(fd.get('bio') ?? ''),
        specialties,
        acceptsNewLeads: fd.get('acceptsNewLeads') === 'on',
        leadCapacity: Number(fd.get('leadCapacity') ?? 0),
        visitDurationMinutes: Number(fd.get('visitDurationMinutes') ?? 60),
        bufferMinutes: Number(fd.get('bufferMinutes') ?? 30),
      });
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao salvar o perfil.');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs font-medium text-brand hover:underline"
      >
        Editar perfil
      </button>
    );
  }

  const field = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand';

  return (
    <form onSubmit={handleSubmit} className="mt-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block text-xs text-slate-500">CRECI</span>
          <input name="creci" defaultValue={broker.creci ?? ''} className={field} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs text-slate-500">Especialidades (vírgula)</span>
          <input name="specialties" defaultValue={broker.specialties.join(', ')} className={field} />
        </label>
        <label className="block text-sm sm:col-span-2">
          <span className="mb-1 block text-xs text-slate-500">Bio</span>
          <textarea name="bio" defaultValue={broker.bio ?? ''} rows={2} className={field} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-xs text-slate-500">Capacidade de leads</span>
          <input type="number" name="leadCapacity" defaultValue={broker.leadCapacity} min={0} max={1000} className={field} />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-slate-500">Visita (min)</span>
            <input type="number" name="visitDurationMinutes" defaultValue={broker.visitDurationMinutes} min={15} max={480} step={15} className={field} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-slate-500">Deslocamento</span>
            <input type="number" name="bufferMinutes" defaultValue={broker.bufferMinutes} min={0} max={240} step={5} className={field} />
          </label>
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
          <input type="checkbox" name="acceptsNewLeads" defaultChecked={broker.acceptsNewLeads} className="h-4 w-4 rounded border-slate-300 text-brand" />
          Aceita novos leads na distribuição
        </label>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-white"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={busy}
          className="btn-glow rounded-lg bg-brand px-4 py-1.5 text-sm font-semibold text-brand-foreground disabled:opacity-60"
        >
          {busy ? 'Salvando…' : 'Salvar'}
        </button>
      </div>
    </form>
  );
}
