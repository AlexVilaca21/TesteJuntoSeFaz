'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BuyButton } from '@/components/events/buy-button';
import { Alert } from '@/components/ui/alert';
import { getEvent } from '@/lib/api/events';
import { ApiError } from '@/lib/api/client';
import {
  formatEventDate,
  formatMoney,
  formatVenueLabel,
  resolveMediaUrl,
} from '@/lib/format';
import type { EventDetail } from '@/types/event';

type EventDetailViewProps = {
  eventId: string;
};

export function EventDetailView({ eventId }: EventDetailViewProps) {
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await getEvent(eventId);
        if (!cancelled) setEvent(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Não foi possível carregar o evento.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  if (loading) {
    return <p className="text-muted">Carregando evento…</p>;
  }

  if (error || !event) {
    return (
      <div className="space-y-4">
        <Alert variant="error">{error ?? 'Evento não encontrado.'}</Alert>
        <Link href="/" className="font-semibold text-ink underline underline-offset-4">
          Voltar ao catálogo
        </Link>
      </div>
    );
  }

  const imageUrl = resolveMediaUrl(event.imageUrl);
  const price = event.priceRanges[0];
  const description =
    event.description || event.info || event.pleaseNote || 'Sem descrição detalhada.';

  return (
    <article className="overflow-hidden rounded-xl border border-line bg-surface shadow-[0_20px_60px_-40px_rgba(15,28,36,0.55)]">
      <div className="relative aspect-[21/9] min-h-[220px] bg-mist">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={event.name}
            fill
            priority
            sizes="100vw"
            className="object-cover"
            unoptimized
          />
        ) : (
          <div className="flex h-full items-center justify-center font-display text-5xl font-bold text-ink/30">
            LugarCerto
          </div>
        )}
      </div>

      <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.4fr_0.8fr] lg:p-10">
        <div className="space-y-4">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-ember">
            {formatEventDate(event.startDate, event.startTime)}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {event.name}
          </h1>
          <p className="text-base font-medium text-ink">
            {formatVenueLabel({
              name: event.venue?.name,
              city: event.venue?.city,
              stateCode: event.venue?.stateCode,
            })}
          </p>
          {event.classification?.genre ? (
            <p className="text-sm font-medium text-ink/80">
              {[event.classification.segment, event.classification.genre]
                .filter(Boolean)
                .join(' · ')}
            </p>
          ) : null}
          <div className="space-y-3 text-base leading-relaxed text-ink whitespace-pre-wrap">
            {description}
          </div>
        </div>

        <aside className="h-fit rounded-xl border border-line bg-mist p-5 sm:p-6">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-ink/70">
            Ingresso
          </p>
          <p className="mt-3 font-price text-3xl font-bold tracking-tight text-ink">
            {price
              ? formatMoney(price.min, price.currency)
              : 'Sob consulta'}
          </p>
          {price && price.max !== price.min ? (
            <p className="mt-1 font-price text-sm font-medium text-ink/80">
              Até {formatMoney(price.max, price.currency)}
            </p>
          ) : null}
          <p className="mt-4 text-sm leading-relaxed text-ink/85">
            Escolha seus assentos na próxima etapa e finalize com o gateway
            Juntos Se Faz (sandbox).
          </p>
          <div className="mt-6">
            <BuyButton eventId={event.id} />
          </div>
          <Link
            href="/"
            className="mt-4 inline-block text-sm font-semibold text-ink underline decoration-ember underline-offset-4"
          >
            Voltar ao catálogo
          </Link>
        </aside>
      </div>
    </article>
  );
}
