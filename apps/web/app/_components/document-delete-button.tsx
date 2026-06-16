'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, apiDelete } from '../lib/api';

export function DocumentDeleteButton({ documentId }: { documentId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!window.confirm('Excluir este documento? O arquivo será removido.')) return;
    setBusy(true);
    try {
      await apiDelete(`/api/documents/${documentId}`);
      router.refresh();
    } catch (err) {
      window.alert(err instanceof ApiError ? err.message : 'Falha ao excluir.');
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={busy}
      className="text-xs font-medium text-red-600 hover:underline disabled:opacity-60"
    >
      {busy ? '…' : 'Excluir'}
    </button>
  );
}
