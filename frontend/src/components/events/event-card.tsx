'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { LoaderCircle } from 'lucide-react';
import {
  formatEventDate,
  formatMoney,
  formatVenueLabel,
  resolveMediaUrl,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import type { EventSummary } from '@/types/event';

type EventCardProps = {
  event: EventSummary;
  opening?: boolean;
  disabled?: boolean;
  onOpen?: (eventId: string) => void;
};

export function EventCard({
  event,
  opening = false,
  disabled = false,
  onOpen,
}: EventCardProps) {
  const router = useRouter();
  const imageUrl = resolveMediaUrl(event.imageUrl);
  const price = event.priceRanges[0];
  const venue = formatVenueLabel({
    name: event.venue?.name,
    city: event.venue?.city,
    stateCode: event.venue?.stateCode,
  });

  function handleOpen() {
    if (disabled || opening) return;
    onOpen?.(event.id);
    router.push(`/eventos/${encodeURIComponent(event.id)}`);
  }

  return (
    <button
      type="button"
      onClick={handleOpen}
      disabled={disabled || opening}
      aria-busy={opening}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-xl border border-line bg-surface text-left shadow-[0_10px_30px_-22px_rgba(15,28,36,0.45)] transition duration-300 ease-out',
        !disabled &&
          !opening &&
          'hover:-translate-y-1.5 hover:border-ember hover:shadow-[0_22px_44px_-24px_rgba(255,106,61,0.45)]',
        (disabled || opening) && 'cursor-wait opacity-80',
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden border-b border-line bg-mist">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={event.name}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-[1.05]"
            unoptimized
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-mist to-teal/25 font-display text-2xl font-bold text-ink/30">
            LC
          </div>
        )}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/25 via-transparent to-transparent opacity-0 transition duration-300 group-hover:opacity-100"
        />
        {opening ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-ink/45 backdrop-blur-[2px]">
            <LoaderCircle className="h-8 w-8 animate-spin text-ember" />
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-ember">
          {formatEventDate(event.startDate, event.startTime)}
        </p>
        <h2 className="font-display text-xl font-bold leading-snug text-ink transition group-hover:text-teal">
          {event.name}
        </h2>
        <p className="text-sm font-medium text-ink/75">{venue}</p>
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line/80 pt-3">
          <span className="font-price text-base font-semibold text-ink">
            {price
              ? `A partir de ${formatMoney(price.min, price.currency)}`
              : 'Preço sob consulta'}
          </span>
          <span className="text-sm font-semibold text-ember opacity-0 transition duration-300 group-hover:opacity-100">
            {opening ? 'Abrindo…' : 'Ver →'}
          </span>
        </div>
      </div>
    </button>
  );
}
