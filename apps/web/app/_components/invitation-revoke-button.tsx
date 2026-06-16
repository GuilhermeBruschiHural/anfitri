'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, apiDelete } from '../lib/api';

export function InvitationRevokeButton({ invitationId }: { invitationId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleRevoke() {
    if (!window.confirm('Revogar este convite?')) return;
    setBusy(true);
    try {
      await apiDelete(`/api/organization/invitations/${invitationId}`);
      router.refresh();
    } catch (err) {
      window.alert(err instanceof ApiError ? err.message : 'Falha ao revogar.');
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleRevoke}
      disabled={busy}
      className="text-xs font-medium text-red-600 hover:underline disabled:opacity-60"
    >
      {busy ? '…' : 'Revogar'}
    </button>
  );
}
