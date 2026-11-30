'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/lib/api/client';
import { getSharedTicket } from '@/lib/api/tickets';
import { formatEventDate, formatVenueLabel } from '@/lib/format';
import type { SharedTicket } from '@/types/ticket';

type SharedTicketViewProps = {
  token: string;
};

export function SharedTicketView({ token }: SharedTicketViewProps) {
  const [ticket, setTicket] = useState<SharedTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await getSharedTicket(token);
        if (!cancelled) setTicket(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Não foi possível carregar o ingresso compartilhado.',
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
  }, [token]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16 sm:px-8">
        <Alert variant="error">{error ?? 'Ingresso não encontrado.'}</Alert>
        <Button asChild variant="secondary" className="mt-6">
          <Link href="/">Voltar ao catálogo</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-5 py-16 sm:px-8">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ink/55">
        Ingresso compartilhado
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-ink">
        {ticket.event.name}
      </h1>
      <p className="mt-3 text-base text-ink/70">
        {formatEventDate(ticket.event.startDate, ticket.event.startTime)}
      </p>
      <p className="text-base text-ink/70">
        {formatVenueLabel({
          name: ticket.event.venueName,
          city: ticket.event.venueCity,
          stateCode: ticket.event.venueStateCode,
        })}
      </p>
      <p className="mt-6 text-base font-semibold text-ink">
        Titular: {ticket.holderName}
      </p>
      <p className="text-base text-ink">
        Assento {ticket.seat.row}
        {ticket.seat.number} · {ticket.status}
      </p>
      <p className="mt-4 text-sm text-ink/60">
        Esta página não exibe QR nem código de entrada — só dados de exibição.
      </p>
      <Button asChild variant="secondary" className="mt-8">
        <Link href="/">Ver eventos</Link>
      </Button>
    </div>
  );
}
