import type { Metadata } from 'next';
import { ROLE_LABEL } from '@imobia/shared';
import { type BrokerProfile, BrokerProfileForm } from '../../_components/broker-profile-form';
import { InvitationRevokeButton } from '../../_components/invitation-revoke-button';
import { TeamInvite } from '../../_components/team-invite';
import { serverApiGet } from '../../lib/api-server';

export const metadata: Metadata = { title: 'Equipe — ImobIA' };

type Member = { id: string; name: string; email: string; role: string };
type Invitation = { id: string; email: string; role: string; token: string; expiresAt: string };

const roleLabel = (r: string) => ROLE_LABEL[r as keyof typeof ROLE_LABEL] ?? r;

export default async function EquipePage() {
  const [me, members, brokers] = await Promise.all([
    serverApiGet<{ user: { role: string } }>('/api/me'),
    serverApiGet<Member[]>('/api/organization/members'),
    serverApiGet<BrokerProfile[]>('/api/brokers'),
  ]);
  const role = me?.user.role ?? 'BROKER';
  const canManage = role === 'OWNER' || role === 'ADMIN';
  // Gestor edita qualquer corretor; corretor só vê/edita o próprio (a API já filtra).
  const canEdit = canManage || role === 'BROKER';
  const brokerList = brokers ?? [];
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

      <section className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <h2 className="border-b border-slate-100 px-5 py-3 font-display text-base font-semibold text-slate-900">
          Membros
        </h2>
        <table className="w-full min-w-[560px] text-left text-sm">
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

      {brokerList.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 font-display text-base font-semibold text-slate-900">Corretores</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {brokerList.map((b) => (
              <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-900">{b.name}</p>
                    <p className="text-xs text-slate-500">
                      {roleLabel(b.role)}
                      {b.creci && ` · ${b.creci}`}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      b.acceptsNewLeads ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {b.acceptsNewLeads ? 'Recebe leads' : 'Não recebe'}
                  </span>
                </div>

                {b.specialties.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {b.specialties.map((s) => (
                      <span key={s} className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] text-brand">
                        {s}
                      </span>
                    ))}
                  </div>
                )}

                <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
                  <Stat label="Leads" value={b.stats.totalLeads} />
                  <Stat label="Ativos" value={b.stats.activeLeads} />
                  <Stat label="Visitas" value={b.stats.visitsCompleted} />
                  <Stat label="Fechados" value={b.stats.dealsWon} />
                </dl>

                {canEdit && (
                  <div className="mt-3">
                    <BrokerProfileForm broker={b} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {canManage && invitations.length > 0 && (
        <section className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <h2 className="border-b border-slate-100 px-5 py-3 font-display text-base font-semibold text-slate-900">
            Convites pendentes
          </h2>
          <table className="w-full min-w-[560px] text-left text-sm">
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

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-slate-50 py-2">
      <p className="font-display text-lg font-bold text-slate-900">{value}</p>
      <p className="text-[10px] uppercase tracking-wide text-slate-400">{label}</p>
    </div>
  );
}
