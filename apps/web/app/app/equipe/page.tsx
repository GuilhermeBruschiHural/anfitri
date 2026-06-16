import type { Metadata } from 'next';
import { ROLE_LABEL } from '@imobia/shared';
import { InvitationRevokeButton } from '../../_components/invitation-revoke-button';
import { TeamInvite } from '../../_components/team-invite';
import { serverApiGet } from '../../lib/api-server';

export const metadata: Metadata = { title: 'Equipe — ImobIA' };

type Member = { id: string; name: string; email: string; role: string };
type Invitation = { id: string; email: string; role: string; token: string; expiresAt: string };

const roleLabel = (r: string) => ROLE_LABEL[r as keyof typeof ROLE_LABEL] ?? r;

export default async function EquipePage() {
  const [me, members] = await Promise.all([
    serverApiGet<{ user: { role: string } }>('/api/me'),
    serverApiGet<Member[]>('/api/organization/members'),
  ]);
  const role = me?.user.role ?? 'BROKER';
  const canManage = role === 'OWNER' || role === 'ADMIN';
  const invitations = canManage
    ? ((await serverApiGet<Invitation[]>('/api/organization/invitations')) ?? [])
    : [];
  const list = members ?? [];

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-bold text-slate-900">Equipe</h1>
      <p className="mt-1 text-sm text-slate-500">
        {list.length} {list.length === 1 ? 'membro' : 'membros'}.{' '}
        {canManage ? 'Você pode convidar e gerenciar.' : 'Visualização da equipe.'}
      </p>

      {canManage && (
        <div className="mt-6">
          <TeamInvite />
        </div>
      )}

      <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <h2 className="border-b border-slate-100 px-5 py-3 font-display text-base font-semibold text-slate-900">
          Membros
        </h2>
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-2">Nome</th>
              <th className="px-5 py-2">E-mail</th>
              <th className="px-5 py-2">Papel</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map((member) => (
              <tr key={member.id}>
                <td className="px-5 py-3 font-medium text-slate-800">{member.name}</td>
                <td className="px-5 py-3 text-slate-600">{member.email}</td>
                <td className="px-5 py-3">
                  <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">
                    {roleLabel(member.role)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {canManage && invitations.length > 0 && (
        <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <h2 className="border-b border-slate-100 px-5 py-3 font-display text-base font-semibold text-slate-900">
            Convites pendentes
          </h2>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-2">E-mail</th>
                <th className="px-5 py-2">Papel</th>
                <th className="px-5 py-2">Expira</th>
                <th className="px-5 py-2 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invitations.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-5 py-3 text-slate-700">{inv.email}</td>
                  <td className="px-5 py-3 text-slate-600">{roleLabel(inv.role)}</td>
                  <td className="px-5 py-3 text-slate-500">
                    {new Date(inv.expiresAt).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-5 py-3 text-right">
                    <InvitationRevokeButton invitationId={inv.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
