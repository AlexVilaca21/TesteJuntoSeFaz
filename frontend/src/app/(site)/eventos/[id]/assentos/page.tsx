import type { Metadata } from 'next';
import { SeatingPicker } from '@/components/seating/seating-picker';

type PageProps = {
  params: Promise<{ id: string }>;
};

export const metadata: Metadata = {
  title: 'Assentos | LugarCerto',
  description: 'Escolha seus assentos no mapa ao vivo.',
};

export default async function SeatsPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <SeatingPicker eventId={decodeURIComponent(id)} />
    </main>
  );
}
