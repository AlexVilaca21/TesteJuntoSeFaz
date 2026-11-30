import type { Metadata } from 'next';
import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterForm } from '@/components/auth/register-form';

export const metadata: Metadata = {
  title: 'Cadastro | LugarCerto',
  description: 'Crie sua conta LugarCerto e garanta seu lugar no evento.',
};

export default function CadastroPage() {
  return (
    <AuthShell
      eyebrow="Novo por aqui"
      title="Criar conta"
      description="Cadastro rápido de cliente. Depois você escolhe o evento e o assento."
    >
      <RegisterForm />
    </AuthShell>
  );
}
