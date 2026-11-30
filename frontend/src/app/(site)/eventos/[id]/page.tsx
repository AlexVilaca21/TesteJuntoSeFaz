import type { Metadata } from 'next';
import { EventDetailView } from '@/components/events/event-detail-view';

type PageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Evento | LugarCerto`,
    description: `Detalhes do evento ${id}`,
  };
}

export default async function EventDetailPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <EventDetailView eventId={decodeURIComponent(id)} />
    </main>
  );
}
