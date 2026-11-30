'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { clearSession, getStoredUser } from '@/lib/auth/storage';
import type { AuthUser } from '@/types/auth';

export function SiteHeader() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    setUser(getStoredUser());
  }, []);

  function handleLogout() {
    clearSession();
    setUser(null);
    router.push('/');
    router.refresh();
  }

  return (
    <header className="relative z-20 border-b border-line bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Logo size="sm" href="/" />

        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="hidden text-sm font-semibold text-ink/75 transition hover:text-ink sm:inline"
          >
            Eventos
          </Link>

          {user?.role === 'CLIENT' ? (
            <Link
              href="/meus-ingressos"
              className="hidden text-sm font-semibold text-ink/75 transition hover:text-ink sm:inline"
            >
              Ingressos
            </Link>
          ) : null}

          {user?.role === 'ORGANIZER' ? (
            <Link
              href="/organizador"
              className="hidden text-sm font-semibold text-ink/75 transition hover:text-ink sm:inline"
            >
              Cartaz
            </Link>
          ) : null}

          {user?.role === 'GATE' ? (
            <Link
              href="/portaria"
              className="hidden text-sm font-semibold text-ink/75 transition hover:text-ink sm:inline"
            >
              Portaria
            </Link>
          ) : null}

          {user ? (
            <>
              <span className="hidden max-w-[10rem] truncate text-sm font-medium text-ink/80 md:inline">
                {user.name}
              </span>
              <Button type="button" variant="secondary" size="sm" onClick={handleLogout}>
                Sair
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Entrar</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/cadastro">Criar conta</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
