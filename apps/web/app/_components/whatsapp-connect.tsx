'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { connectWhatsappSchema } from '@imobia/shared';
import { ApiError, apiDelete, apiGet, apiPost } from '../lib/api';

type Account = {
  id: string;
  phoneNumberId: string;
  wabaId: string;
  phoneNumber: string;
  displayName: string;
  status: string;
  connected: boolean;
} | null;

type QrResult = { qrcode: string | null; pairingCode: string | null; instanceName: string };
type QrStatus =
  | { connected: true; phoneNumber: string; displayName: string }
  | { connected: false; state: string };

type Mode = 'idle' | 'qr' | 'manual';

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-slate-50';

export function WhatsappConnect({ account, canManage }: { account: Account; canManage: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('idle');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- QR flow ---
  const [qr, setQr] = useState<QrResult | null>(null);
  const [connected, setConnected] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
  };

  async function startQr() {
    setError(null);
    setBusy(true);
    setMode('qr');
    setConnected(false);
    setQr(null);
    try {
      const res = await apiPost<QrResult>('/api/whatsapp/account/qr', {});
      setQr(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao gerar o QR Code.');
      setMode('idle');
    } finally {
      setBusy(false);
    }
  }

  // Enquanto o QR está na tela, faz polling do status até conectar.
  useEffect(() => {
    if (mode !== 'qr' || !qr || connected) return;
    pollRef.current = setInterval(async () => {
      try {
        const s = await apiGet<QrStatus>('/api/whatsapp/account/qr/status');
        if (s.connected) {
          setConnected(true);
          stopPolling();
          setTimeout(() => router.refresh(), 1200);
        }
      } catch {
        // silencioso: mantém tentando (a instância pode ainda estar subindo)
      }
    }, 3000);
    return stopPolling;
  }, [mode, qr, connected, router]);

  useEffect(() => stopPolling, []);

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

  function cancel() {
    stopPolling();
    setMode('idle');
    setQr(null);
    setConnected(false);
    setError(null);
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
                : `Aguardando conexão — ${account.displayName}`
              : 'Conecte um número escaneando o QR Code. A IA passa a atender os leads no WhatsApp.'}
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
          {mode === 'idle' && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={startQr}
                disabled={busy}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-60"
              >
                {account ? 'Reconectar por QR Code' : 'Conectar por QR Code'}
              </button>
              <button
                type="button"
                onClick={() => setMode('manual')}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Usar token da Meta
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
          )}

          {mode === 'qr' && (
            <QrPanel
              qr={qr}
              busy={busy}
              connected={connected}
              onRefresh={startQr}
              onCancel={cancel}
            />
          )}

          {mode === 'manual' && (
            <ManualConnectForm account={account} onDone={() => router.refresh()} onCancel={() => setMode('idle')} />
          )}
        </div>
      )}
    </div>
  );
}

function QrPanel({
  qr,
  busy,
  connected,
  onRefresh,
  onCancel,
}: {
  qr: QrResult | null;
  busy: boolean;
  connected: boolean;
  onRefresh: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      {connected ? (
        <div className="flex flex-col items-center py-6 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand/10 text-brand">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </span>
          <p className="mt-3 font-medium text-slate-900">WhatsApp conectado!</p>
          <p className="text-sm text-slate-500">Finalizando a configuração…</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="mx-auto flex h-52 w-52 items-center justify-center rounded-xl border border-slate-200 bg-white">
            {qr?.qrcode ? (
              // eslint-disable-next-line @next/next/no-img-element -- data-URI (QR gerado)
              <img src={qr.qrcode} alt="QR Code do WhatsApp" className="h-48 w-48" />
            ) : (
              <span className="text-sm text-slate-400">{busy ? 'Gerando QR…' : 'Sem QR'}</span>
            )}
          </div>
          <div>
            <p className="font-medium text-slate-900">Escaneie para conectar</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-sm text-slate-600">
              <li>Abra o WhatsApp no celular do número</li>
              <li>Toque em <strong>Aparelhos conectados</strong></li>
              <li>Toque em <strong>Conectar aparelho</strong> e aponte para o QR</li>
            </ol>
            <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
              <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />
              Aguardando a leitura…
            </p>
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={onRefresh} disabled={busy} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 hover:bg-white disabled:opacity-60">
                Gerar novo QR
              </button>
              <button type="button" onClick={onCancel} className="rounded-lg px-3 py-1.5 text-sm text-slate-500 hover:bg-white">
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ManualConnectForm({
  account,
  onDone,
  onCancel,
}: {
  account: Account;
  onDone: () => void;
  onCancel: () => void;
}) {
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

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const parsed = connectWhatsappSchema.safeParse(form);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Dados inválidos');
    setBusy(true);
    try {
      await apiPost('/api/whatsapp/account', parsed.data);
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao conectar.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      {error && <p className="sm:col-span-2 text-sm text-red-700">{error}</p>}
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
        <button type="button" onClick={onCancel} className="rounded-lg border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">
          Cancelar
        </button>
        <button type="submit" disabled={busy} className="rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-60">
          {busy ? 'Conectando…' : 'Conectar'}
        </button>
      </div>
    </form>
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
