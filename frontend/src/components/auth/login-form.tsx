'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { login } from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';
import { loginSchema, type LoginFormValues } from '@/lib/auth/schemas';
import { resolvePostLoginPath } from '@/lib/auth/session';
import { saveSession } from '@/lib/auth/storage';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: LoginFormValues) {
    setFormError(null);

    try {
      const auth = await login(values);
      saveSession(auth);
      router.push(
        resolvePostLoginPath(searchParams.get('next'), auth.user.role),
      );
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError) {
        setFormError(error.message);
        return;
      }
      setFormError('Não foi possível entrar. Tente novamente.');
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
      {formError ? <Alert variant="error">{formError}</Alert> : null}

      <Field label="E-mail" htmlFor="email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="voce@email.com"
          {...register('email')}
        />
      </Field>

      <Field label="Senha" htmlFor="password" error={errors.password?.message}>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          {...register('password')}
        />
      </Field>

      <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
        Entrar
      </Button>

      <p className="text-center text-base text-muted">
        Ainda não tem conta?{' '}
        <Link
          href={
            searchParams.get('next')
              ? `/cadastro?next=${encodeURIComponent(searchParams.get('next')!)}`
              : '/cadastro'
          }
          className="font-semibold text-ink underline decoration-ember/60 underline-offset-4 transition hover:decoration-ember"
        >
          Criar cadastro
        </Link>
      </p>
    </form>
  );
}
