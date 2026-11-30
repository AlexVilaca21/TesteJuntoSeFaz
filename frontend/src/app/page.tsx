import Link from 'next/link';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-canvas px-5 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-0 auth-atmosphere" />
      <div className="relative space-y-6">
        <Logo size="hero" />
        <p className="mx-auto max-w-md text-muted">
          Front em construção. Por enquanto, comece pelo login ou cadastro.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button asChild>
            <Link href="/login">Entrar</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/cadastro">Criar conta</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
