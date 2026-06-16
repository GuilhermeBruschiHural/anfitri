'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { updateOrganizationSchema } from '@imobia/shared';
import { ApiError, apiPatch } from '../lib/api';

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-slate-50 disabled:text-slate-500';

export function OrganizationForm({
  initial,
  canEdit,
}: {
  initial: { name: string; cnpj: string; primaryColor: string };
  canEdit: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [cnpj, setCnpj] = useState(initial.cnpj);
  const [primaryColor, setPrimaryColor] = useState(initial.primaryColor || '#0f6e56');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    const parsed = updateOrganizationSchema.safeParse({ name, cnpj, primaryColor });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Dados inválidos');
      return;
    }
    setSaving(true);
    try {
      await apiPatch('/api/organization', parsed.data);
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Falha ao salvar.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {!canEdit && (
        <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
          Apenas o dono ou administradores podem editar os dados da imobiliária.
        </p>
      )}
      {error && (
        <p className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      )}
      {saved && (
        <p className="rounded-lg border border-brand/30 bg-brand/5 px-3 py-2 text-sm text-brand">
          Dados salvos.
        </p>
      )}

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="org-name">
          Nome da imobiliária <span className="text-brand">*</span>
        </label>
        <input
          id="org-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={!canEdit}
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="org-cnpj">
          CNPJ
        </label>
        <input
          id="org-cnpj"
          value={cnpj}
          onChange={(e) => setCnpj(e.target.value)}
          disabled={!canEdit}
          placeholder="00.000.000/0000-00"
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-slate-700" htmlFor="org-color">
          Cor principal
        </label>
        <div className="flex items-center gap-3">
          <input
            id="org-color"
            type="color"
            value={primaryColor}
            onChange={(e) => setPrimaryColor(e.target.value)}
            disabled={!canEdit}
            className="h-10 w-14 cursor-pointer rounded border border-slate-200 disabled:cursor-not-allowed"
          />
          <span className="text-sm text-slate-500">{primaryColor}</span>
        </div>
      </div>

      {canEdit && (
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="btn-glow rounded-lg bg-brand px-6 py-2.5 text-sm font-semibold text-brand-foreground disabled:opacity-60"
          >
            {saving ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      )}
    </form>
  );
}
