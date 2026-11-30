import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';

export const metadata: Metadata = {
  title: 'Entrar | LugarCerto',
  description: 'Acesse sua conta LugarCerto para comprar e gerenciar ingressos.',
};

export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Acesso"
      title="Entrar na conta"
      description="Use o e-mail e a senha cadastrados para continuar."
    >
      <LoginForm />
    </AuthShell>
  );
}
