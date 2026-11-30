import type { Metadata } from 'next';
import { Catalog } from '@/components/events/catalog';

export const metadata: Metadata = {
  title: 'Eventos | LugarCerto',
  description: 'Escolha o evento certo e garanta seu assento.',
};

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="mb-10 max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ember">
          Catálogo
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          Encontre o lugar certo
        </h1>
        <p className="mt-3 text-lg font-medium text-ink/80">
          Explore os eventos, veja os detalhes e escolha seu assento.
        </p>
      </div>

      <Catalog />
    </main>
  );
}
