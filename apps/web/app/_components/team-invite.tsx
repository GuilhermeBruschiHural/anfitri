'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { INVITABLE_ROLES } from '@imobia/shared';
import { ApiError, apiPost } from '../lib/api';

type Invitation = { id: string; email: string; role: string; token: string; expiresAt: string };

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20';

export function TeamInvite() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<string>(INVITABLE_ROLES[1]?.value ?? 'BROKER');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ link: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setCreated(null);
    setBusy(true);
    try {
      const inv = await apiPost<Invitation>('/api/organization/invitations', { email, role });
      const link = `${window.location.origin}/signup?invite=${inv.token}`;
      setCreated({ link });
      setEmail('');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao convidar.');
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!created) return;
    await navigator.clipboard.writeText(created.link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="font-display text-base font-semibold text-slate-900">Convidar para a equipe</h2>
      <p className="mt-1 text-xs text-slate-500">
        Geramos um link de convite. Envie para a pessoa — ela cria a conta com o e-mail convidado.
      </p>
      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium text-slate-700">E-mail</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="corretor@imobiliaria.com.br"
            className={inputClass}
          />
        </div>
        <div className="sm:w-44">
          <label className="mb-1 block text-sm font-medium text-slate-700">Papel</label>
          <select value={role} onChange={(e) => setRole(e.target.value)} className={inputClass}>
            {INVITABLE_ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="btn-glow rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-brand-foreground disabled:opacity-60"
        >
          {busy ? 'Gerando…' : 'Convidar'}
        </button>
      </form>

      {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
      {created && (
        <div className="mt-3 rounded-lg border border-brand/30 bg-brand/5 p-3">
          <p className="text-xs text-slate-600">Link de convite (válido por 7 dias):</p>
          <div className="mt-1 flex items-center gap-2">
            <code className="flex-1 truncate rounded bg-white px-2 py-1 text-xs text-slate-700">
              {created.link}
            </code>
            <button
              type="button"
              onClick={copy}
              className="shrink-0 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-brand-foreground"
            >
              {copied ? 'Copiado!' : 'Copiar'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
