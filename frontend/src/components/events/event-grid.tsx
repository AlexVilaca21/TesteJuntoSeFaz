import { EventCard } from '@/components/events/event-card';
import type { EventSummary } from '@/types/event';

type EventGridProps = {
  events: EventSummary[];
  openingId?: string | null;
  onOpenEvent?: (eventId: string) => void;
};

export function EventGrid({
  events,
  openingId = null,
  onOpenEvent,
}: EventGridProps) {
  const locked = Boolean(openingId);

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <EventCard
          key={event.id}
          event={event}
          opening={openingId === event.id}
          disabled={locked && openingId !== event.id}
          onOpen={onOpenEvent}
        />
      ))}
    </div>
  );
}
