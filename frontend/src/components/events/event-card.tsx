import Image from 'next/image';
import Link from 'next/link';
import { formatEventDate, formatMoney, formatVenueLabel, resolveMediaUrl } from '@/lib/format';
import type { EventSummary } from '@/types/event';

type EventCardProps = {
  event: EventSummary;
};

export function EventCard({ event }: EventCardProps) {
  const imageUrl = resolveMediaUrl(event.imageUrl);
  const price = event.priceRanges[0];
  const venue = formatVenueLabel({
    name: event.venue?.name,
    city: event.venue?.city,
    stateCode: event.venue?.stateCode,
  });

  return (
    <Link
      href={`/eventos/${encodeURIComponent(event.id)}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-line/80 bg-canvas/70 shadow-[0_18px_50px_-40px_rgba(15,28,36,0.55)] transition duration-300 hover:-translate-y-1 hover:border-ember/40"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-mist">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={event.name}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
            unoptimized
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-mist to-teal/20 font-display text-2xl font-bold text-ink/30">
            LC
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-ember">
          {formatEventDate(event.startDate, event.startTime)}
        </p>
        <h2 className="font-display text-xl font-bold leading-snug text-ink transition group-hover:text-ink/90">
          {event.name}
        </h2>
        <p className="text-sm text-muted">{venue}</p>
        <div className="mt-auto pt-3 text-base font-semibold text-ink">
          {price
            ? `A partir de ${formatMoney(price.min, price.currency)}`
            : 'Preço sob consulta'}
        </div>
      </div>
    </Link>
  );
}
