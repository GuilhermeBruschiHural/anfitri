import type { Metadata } from 'next';
import Link from 'next/link';
import { ROLE_LABEL } from '@imobia/shared';
import { AuthForm, type InviteContext } from '../_components/auth-form';
import { AuthShell } from '../_components/auth-shell';
import { serverApiGet } from '../lib/api-server';

export const metadata: Metadata = { title: 'Criar conta — ImobIA' };

type PublicInvite = { email: string; role: string; organizationName: string; valid: boolean };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const token = typeof sp.invite === 'string' ? sp.invite : '';

  let invite: InviteContext | undefined;
  if (token) {
    const data = await serverApiGet<PublicInvite>(`/api/invitations/${encodeURIComponent(token)}`);
    if (data?.valid) {
      invite = {
        email: data.email,
        organizationName: data.organizationName,
        roleLabel: ROLE_LABEL[data.role as keyof typeof ROLE_LABEL] ?? data.role,
      };
    }
  }

  return (
    <AuthShell
      title={invite ? `Entrar na ${invite.organizationName}` : 'Comece com a ImobIA'}
      subtitle={
        invite ? 'Crie sua conta para acessar a equipe.' : 'Crie sua conta e coloque a IA pra atender.'
      }
      footer={
        <>
          Já tem conta?{' '}
          <Link href="/login" className="font-medium text-brand hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      {token && !invite && (
        <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Este convite é inválido ou expirou. Você ainda pode criar uma conta nova abaixo.
        </p>
      )}
      <AuthForm mode="signup" invite={invite} />
    </AuthShell>
  );
}
