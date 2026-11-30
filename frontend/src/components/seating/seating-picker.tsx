'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { SeatMap } from '@/components/seating/seat-map';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { getEventSeating, seatingStreamUrl } from '@/lib/api/events';
import { ApiError } from '@/lib/api/client';
import {
  isLoggedIn,
  loginPathWithNext,
  saveSelectedSeats,
} from '@/lib/auth/session';
import { formatMoney } from '@/lib/format';
import type { EventSeating } from '@/types/seating';

const MAX_SEATS = 6;

type SeatingPickerProps = {
  eventId: string;
};

export function SeatingPicker({ eventId }: SeatingPickerProps) {
  const router = useRouter();
  const [seating, setSeating] = useState<EventSeating | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace(
        loginPathWithNext(`/eventos/${encodeURIComponent(eventId)}/assentos`),
      );
    }
  }, [eventId, router]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await getEventSeating(eventId);
        if (!cancelled) setSeating(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Não foi possível carregar o mapa de assentos.',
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

  useEffect(() => {
    const source = new EventSource(seatingStreamUrl(eventId));

    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as EventSeating;
        setSeating(data);
        setSelectedIds((current) =>
          current.filter((id) =>
            data.rows.some((row) =>
              row.seats.some(
                (seat) => seat.id === id && seat.status === 'AVAILABLE',
              ),
            ),
          ),
        );
      } catch {
        // ignore malformed SSE payloads
      }
    };

    source.onerror = () => {
      // browser reconnects automatically
    };

    return () => source.close();
  }, [eventId]);

  const handleToggle = useCallback((seatId: string) => {
    setNotice(null);
    setSelectedIds((current) => {
      if (current.includes(seatId)) {
        return current.filter((id) => id !== seatId);
      }
      if (current.length >= MAX_SEATS) {
        setNotice(`Você pode escolher no máximo ${MAX_SEATS} assentos.`);
        return current;
      }
      return [...current, seatId];
    });
  }, []);

  const total = useMemo(() => {
    if (!seating) return 0;
    return selectedIds.length * seating.event.unitPrice;
  }, [seating, selectedIds.length]);

  function continueToPayment() {
    if (!selectedIds.length) {
      setNotice('Selecione pelo menos um assento.');
      return;
    }
    saveSelectedSeats(eventId, selectedIds);
    router.push(`/eventos/${encodeURIComponent(eventId)}/pagamento`);
  }

  if (loading) {
    return <p className="text-muted">Carregando mapa de assentos…</p>;
  }

  if (error || !seating) {
    return (
      <div className="space-y-4">
        <Alert variant="error">{error ?? 'Mapa indisponível.'}</Alert>
        <Link href={`/eventos/${encodeURIComponent(eventId)}`} className="font-semibold underline">
          Voltar ao evento
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_0.8fr]">
      <section className="space-y-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-ember">
            Assentos
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink">
            {seating.event.name}
          </h1>
          <p className="mt-2 font-medium text-ink/80">
            {seating.availableCount} livres · até {MAX_SEATS} por compra
          </p>
        </div>
        <SeatMap
          rows={seating.rows}
          selectedIds={selectedIds}
          onToggle={handleToggle}
        />
      </section>

      <aside className="h-fit rounded-xl border border-line bg-mist/50 p-5 sm:p-6">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-ink/70">
          Resumo
        </p>
        <p className="mt-3 text-lg font-semibold text-ink">
          {selectedIds.length} assento{selectedIds.length === 1 ? '' : 's'}
        </p>
        <p className="mt-1 font-price text-sm font-medium text-ink/80">
          {formatMoney(seating.event.unitPrice, seating.event.currency)} cada
        </p>
        <p className="mt-4 font-price text-3xl font-bold tracking-tight text-ink">
          {formatMoney(total, seating.event.currency)}
        </p>

        {notice ? (
          <div className="mt-4">
            <Alert variant="info">{notice}</Alert>
          </div>
        ) : null}

        <div className="mt-6 space-y-3">
          <Button
            type="button"
            size="lg"
            className="w-full"
            onClick={continueToPayment}
            disabled={!selectedIds.length}
          >
            Continuar para pagamento
          </Button>
          <Link
            href={`/eventos/${encodeURIComponent(eventId)}`}
            className="block text-center text-sm font-semibold text-ink underline decoration-ember/50 underline-offset-4"
          >
            Voltar aos detalhes
          </Link>
        </div>
      </aside>
    </div>
  );
}
