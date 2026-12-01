'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { register as registerUser } from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';
import {
  registerSchema,
  type RegisterFormValues,
} from '@/lib/auth/schemas';
import { resolvePostLoginPath } from '@/lib/auth/session';
import { saveSession } from '@/lib/auth/storage';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { SelectField } from '@/components/ui/select-field';
import type { UserRole } from '@/types/auth';

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: 'CLIENT',
    },
  });

  const role = watch('role');

  async function onSubmit(values: RegisterFormValues) {
    setFormError(null);

    try {
      const auth = await registerUser({
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
      });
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
      setFormError('Não foi possível criar a conta. Tente novamente.');
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit(onSubmit)} noValidate>
      {formError ? <Alert variant="error">{formError}</Alert> : null}

      <Field label="Nome" htmlFor="name" error={errors.name?.message}>
        <Input
          id="name"
          type="text"
          autoComplete="name"
          placeholder="Seu nome"
          {...register('name')}
        />
      </Field>

      <Field label="E-mail" htmlFor="email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="voce@email.com"
          {...register('email')}
        />
      </Field>

      <Field
        label="Tipo de conta"
        htmlFor="role"
        error={errors.role?.message}
      >
        <SelectField
          id="role"
          value={role}
          onChange={(value) => setValue('role', value as UserRole)}
          options={[
            { value: 'CLIENT', label: 'Cliente — comprar ingressos' },
            { value: 'ORGANIZER', label: 'Organizador — montar o cartaz' },
            { value: 'GATE', label: 'Portaria — validar entrada' },
          ]}
        />
      </Field>

      <Field label="Senha" htmlFor="password" error={errors.password?.message}>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          placeholder="Letras e números, mín. 8"
          {...register('password')}
        />
      </Field>

      <Field
        label="Confirmar senha"
        htmlFor="confirmPassword"
        error={errors.confirmPassword?.message}
      >
        <Input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          placeholder="Repita a senha"
          {...register('confirmPassword')}
        />
      </Field>

      <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
        Criar conta
      </Button>

      <p className="text-center text-base text-muted">
        Já tem conta?{' '}
        <Link
          href={
            searchParams.get('next')
              ? `/login?next=${encodeURIComponent(searchParams.get('next')!)}`
              : '/login'
          }
          className="font-semibold text-ink underline decoration-ember/60 underline-offset-4 transition hover:decoration-ember"
        >
          Fazer login
        </Link>
      </p>
    </form>
  );
}
