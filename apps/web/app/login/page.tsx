import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthForm } from '../_components/auth-form';
import { AuthShell } from '../_components/auth-shell';

export const metadata: Metadata = { title: 'Entrar — ImobIA' };

export default function LoginPage() {
  return (
    <AuthShell
      title="Bem-vindo de volta"
      subtitle="Entre para acessar seu painel."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link href="/signup" className="font-medium text-brand hover:underline">
            Criar conta
          </Link>
        </>
      }
    >
      <AuthForm mode="login" />
    </AuthShell>
  );
}
