'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { connectWhatsappSchema } from '@imobia/shared';
import { ApiError, apiDelete, apiPost } from '../lib/api';

type Account = {
  id: string;
  phoneNumberId: string;
  wabaId: string;
  phoneNumber: string;
  displayName: string;
  status: string;
  connected: boolean;
} | null;

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-slate-50';

export function WhatsappConnect({ account, canManage }: { account: Account; canManage: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    phoneNumberId: account?.phoneNumberId ?? '',
    wabaId: account?.wabaId ?? '',
    phoneNumber: account?.phoneNumber ?? '',
    displayName: account?.displayName ?? '',
    accessToken: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof form, v: string) => setForm((p) => ({ ...p, [k]: v }));

  async function handleConnect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const parsed = connectWhatsappSchema.safeParse(form);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Dados inválidos');
    setBusy(true);
    try {
      await apiPost('/api/whatsapp/account', parsed.data);
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao conectar.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDisconnect() {
    if (!window.confirm('Desconectar o WhatsApp? A IA para de atender.')) return;
    setBusy(true);
    try {
      await apiDelete('/api/whatsapp/account');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao desconectar.');
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">WhatsApp</h2>
          <p className="text-sm text-slate-500">
            {account
              ? account.connected
                ? `Conectado: ${account.displayName} (${account.phoneNumber})`
                : `Desconectado — ${account.displayName}`
              : 'Nenhum número conectado. A IA atende os leads pelo WhatsApp.'}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            account?.connected ? 'bg-brand/10 text-brand' : 'bg-slate-100 text-slate-500'
          }`}
        >
          {account?.connected ? 'Conectado' : 'Não conectado'}
        </span>
      </div>

      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}

      {canManage && (
        <div className="mt-4">
          {!open ? (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground"
              >
                {account ? 'Reconectar / atualizar' : 'Conectar WhatsApp'}
              </button>
              {account?.connected && (
                <button
                  type="button"
                  onClick={handleDisconnect}
                  disabled={busy}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
                >
                  Desconectar
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleConnect} className="grid gap-3 sm:grid-cols-2">
              <Field label="Phone Number ID" v={form.phoneNumberId} on={(x) => set('phoneNumberId', x)} />
              <Field label="WABA ID" v={form.wabaId} on={(x) => set('wabaId', x)} />
              <Field label="Número exibido" v={form.phoneNumber} on={(x) => set('phoneNumber', x)} placeholder="+5511999990000" />
              <Field label="Nome de exibição" v={form.displayName} on={(x) => set('displayName', x)} />
              <div className="sm:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">Access token (Meta)</label>
                <input
                  type="password"
                  value={form.accessToken}
                  onChange={(e) => set('accessToken', e.target.value)}
                  placeholder="Token permanente do sistema"
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-slate-400">Armazenado criptografado; nunca é exibido de volta.</p>
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">
                  Cancelar
                </button>
                <button type="submit" disabled={busy} className="rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-60">
                  {busy ? 'Conectando…' : 'Conectar'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

function Field({ label, v, on, placeholder }: { label: string; v: string; on: (x: string) => void; placeholder?: string }) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      <input value={v} onChange={(e) => on(e.target.value)} placeholder={placeholder} className={inputClass} />
    </div>
  );
}
