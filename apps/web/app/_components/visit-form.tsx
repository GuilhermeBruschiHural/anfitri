'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { ApiError, apiPost } from '../lib/api';

type Option = { id: string; label: string };

/**
 * Form de agendamento de visita. Usado na Agenda (lead livre) e no detalhe do
 * lead (lead fixo). Corretor é opcional para gestores; o BROKER agenda para si.
 */
export function VisitForm({
  leads,
  properties,
  brokers,
  defaultLeadId,
  canChooseBroker,
  compact,
}: {
  leads: Option[];
  properties: Option[];
  brokers: Option[];
  defaultLeadId?: string;
  canChooseBroker: boolean;
  compact?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(Boolean(compact));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(event.currentTarget);
    const payload = {
      leadId: defaultLeadId ?? String(fd.get('leadId') ?? ''),
      propertyId: String(fd.get('propertyId') ?? ''),
      brokerId: canChooseBroker ? String(fd.get('brokerId') ?? '') || undefined : undefined,
      scheduledAt: String(fd.get('scheduledAt') ?? ''),
      durationMinutes: Number(fd.get('durationMinutes') ?? 60),
    };
    try {
      await apiPost('/api/visits', payload);
      (event.target as HTMLFormElement).reset();
      if (!compact) setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível agendar a visita.');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-glow whitespace-nowrap rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground"
      >
        + Nova visita
      </button>
    );
  }

  const field = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand';

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full rounded-2xl border border-slate-200 bg-white p-5 sm:w-[440px]"
    >
      <h2 className="font-display text-base font-semibold text-slate-900">Agendar visita</h2>
      {error && (
        <p className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      <div className="mt-3 space-y-3">
        {!defaultLeadId && (
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-slate-500">Lead</span>
            <select name="leadId" required className={field} defaultValue="">
              <option value="" disabled>
                Selecione o lead
              </option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block text-sm">
          <span className="mb-1 block text-xs text-slate-500">Imóvel</span>
          <select name="propertyId" required className={field} defaultValue="">
            <option value="" disabled>
              Selecione o imóvel
            </option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        {canChooseBroker && (
          <label className="block text-sm">
            <span className="mb-1 block text-xs text-slate-500">Corretor</span>
            <select name="brokerId" required className={field} defaultValue="">
              <option value="" disabled>
                Selecione o corretor
              </option>
              {brokers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="flex gap-3">
          <label className="block flex-1 text-sm">
            <span className="mb-1 block text-xs text-slate-500">Data e hora</span>
            <input type="datetime-local" name="scheduledAt" required className={field} />
          </label>
          <label className="block w-28 text-sm">
            <span className="mb-1 block text-xs text-slate-500">Duração (min)</span>
            <input
              type="number"
              name="durationMinutes"
              defaultValue={60}
              min={15}
              max={480}
              step={15}
              className={field}
            />
          </label>
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        {!compact && (
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setError(null);
            }}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Fechar
          </button>
        )}
        <button
          type="submit"
          disabled={busy}
          className="btn-glow rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-60"
        >
          {busy ? 'Agendando…' : 'Agendar'}
        </button>
      </div>
    </form>
  );
}
