import type { Metadata } from 'next';
import { PLAN_LIMITS } from '@imobia/shared';
import { OrganizationForm } from '../../_components/organization-form';
import { WhatsappConnect } from '../../_components/whatsapp-connect';
import { serverApiGet } from '../../lib/api-server';

export const metadata: Metadata = { title: 'Configurações — ImobIA' };

type Org = {
  name: string;
  slug: string;
  cnpj: string | null;
  plan: string;
  primaryColor: string | null;
  trialEndsAt: string | null;
};

type WhatsappAccount = {
  id: string;
  phoneNumberId: string;
  wabaId: string;
  phoneNumber: string;
  displayName: string;
  status: string;
  connected: boolean;
} | null;

const planLabel = (plan: string) =>
  (PLAN_LIMITS as Record<string, { label: string } | undefined>)[plan]?.label ?? plan;

export default async function ConfiguracoesPage() {
  const [org, me, whatsapp] = await Promise.all([
    serverApiGet<Org>('/api/organization'),
    serverApiGet<{ user: { role: string } }>('/api/me'),
    serverApiGet<WhatsappAccount>('/api/whatsapp/account'),
  ]);
  const role = me?.user.role ?? 'BROKER';
  const canEdit = role === 'OWNER' || role === 'ADMIN';

  if (!org) {
    return <p className="text-slate-600">Não foi possível carregar os dados da imobiliária.</p>;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-2xl font-bold text-slate-900">Configurações</h1>
      <p className="mt-1 text-sm text-slate-500">Dados da sua imobiliária.</p>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <OrganizationForm
          initial={{ name: org.name, cnpj: org.cnpj ?? '', primaryColor: org.primaryColor ?? '' }}
          canEdit={canEdit}
        />
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6">
        <WhatsappConnect account={whatsapp ?? null} canManage={canEdit} />
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">Plano</h2>
        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500">Plano atual</dt>
            <dd className="font-medium text-slate-800">{planLabel(org.plan)}</dd>
          </div>
          {org.trialEndsAt && (
            <div className="flex justify-between">
              <dt className="text-slate-500">Trial até</dt>
              <dd className="font-medium text-slate-800">
                {new Date(org.trialEndsAt).toLocaleDateString('pt-BR')}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  );
}
