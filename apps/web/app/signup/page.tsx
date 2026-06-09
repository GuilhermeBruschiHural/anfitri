import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthForm } from '../_components/auth-form';
import { AuthShell } from '../_components/auth-shell';

export const metadata: Metadata = { title: 'Criar conta — ImobIA' };

export default function SignupPage() {
  return (
    <AuthShell
      title="Comece com a ImobIA"
      subtitle="Crie sua conta e coloque a IA pra atender."
      footer={
        <>
          Já tem conta?{' '}
          <Link href="/login" className="font-medium text-brand hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
