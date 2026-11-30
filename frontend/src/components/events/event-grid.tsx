import { EventCard } from '@/components/events/event-card';
import type { EventSummary } from '@/types/event';

type EventGridProps = {
  events: EventSummary[];
};

export function EventGrid({ events }: EventGridProps) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </div>
  );
}
