'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { getEventSeating } from '@/lib/api/events';
import { createReservation } from '@/lib/api/reservations';
import { ApiError } from '@/lib/api/client';
import {
  clearSelectedSeats,
  getSelectedSeats,
  isLoggedIn,
  loginPathWithNext,
} from '@/lib/auth/session';
import { getStoredToken } from '@/lib/auth/storage';
import { formatMoney } from '@/lib/format';
import type {
  PaymentMethod,
  ReservationResponse,
  SandboxPaymentStatus,
} from '@/types/reservation';
import type { EventSeating } from '@/types/seating';

type CheckoutFormProps = {
  eventId: string;
};

export function CheckoutForm({ eventId }: CheckoutFormProps) {
  const router = useRouter();
  const [seating, setSeating] = useState<EventSeating | null>(null);
  const [seatIds, setSeatIds] = useState<string[]>([]);
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [sandboxStatus, setSandboxStatus] =
    useState<SandboxPaymentStatus>('approved');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReservationResponse | null>(null);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace(
        loginPathWithNext(`/eventos/${encodeURIComponent(eventId)}/pagamento`),
      );
    }
  }, [eventId, router]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      const selected = getSelectedSeats(eventId);
      if (!selected.length) {
        if (!cancelled) {
          setError('Nenhum assento selecionado. Volte e escolha no mapa.');
          setLoading(false);
        }
        return;
      }

      try {
        const data = await getEventSeating(eventId);
        if (cancelled) return;

        const stillAvailable = selected.filter((id) =>
          data.rows.some((row) =>
            row.seats.some(
              (seat) => seat.id === id && seat.status === 'AVAILABLE',
            ),
          ),
        );

        if (!stillAvailable.length) {
          setError('Os assentos escolhidos não estão mais disponíveis.');
          setSeatIds([]);
        } else {
          setSeatIds(stillAvailable);
          setSeating(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Não foi possível preparar o pagamento.',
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

  const total = useMemo(() => {
    if (!seating) return 0;
    return seatIds.length * seating.event.unitPrice;
  }, [seatIds.length, seating]);

  const selectedLabels = useMemo(() => {
    if (!seating) return [];
    return seatIds
      .map((id) => {
        for (const row of seating.rows) {
          const seat = row.seats.find((item) => item.id === id);
          if (seat) return `${seat.row}${seat.number}`;
        }
        return null;
      })
      .filter((label): label is string => Boolean(label));
  }, [seatIds, seating]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const token = getStoredToken();
    if (!token) {
      router.replace(
        loginPathWithNext(`/eventos/${encodeURIComponent(eventId)}/pagamento`),
      );
      return;
    }

    if (!seatIds.length) {
      setError('Selecione assentos antes de pagar.');
      return;
    }

    setSubmitting(true);
    try {
      const reservation = await createReservation(
        {
          eventId,
          seatIds,
          method,
          status: sandboxStatus,
        },
        token,
      );
      clearSelectedSeats(eventId);
      setResult(reservation);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Falha ao processar o pagamento.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <p className="text-muted">Preparando checkout…</p>;
  }

  if (result) {
    return (
      <div className="mx-auto max-w-xl space-y-5 rounded-xl border border-line/80 bg-canvas/75 p-6 sm:p-8">
        <Alert
          variant={result.payment.status === 'APPROVED' ? 'success' : 'info'}
          title={result.message}
        >
          Reserva {result.status} · pagamento {result.payment.status} via{' '}
          {result.payment.method}.
        </Alert>

        <div className="space-y-2 text-base text-ink">
          <p>
            <span className="font-semibold">Evento:</span> {result.eventName}
          </p>
          <p>
            <span className="font-semibold">Total:</span>{' '}
            {formatMoney(result.total, result.currency)}
          </p>
          <p>
            <span className="font-semibold">Assentos:</span>{' '}
            {result.seats.map((seat) => `${seat.row}${seat.number}`).join(', ')}
          </p>
          {result.payment.pixCode ? (
            <p className="break-all rounded-md bg-mist/70 p-3 text-sm">
              <span className="font-semibold">PIX (sandbox):</span>{' '}
              {result.payment.pixCode}
            </p>
          ) : null}
          {result.tickets.length ? (
            <p className="text-sm text-muted">
              {result.tickets.length} ingresso(s) gerado(s).
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/">Voltar ao catálogo</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href={`/eventos/${encodeURIComponent(eventId)}`}>
              Ver evento
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  if (error && !seating) {
    return (
      <div className="space-y-4">
        <Alert variant="error">{error}</Alert>
        <Link
          href={`/eventos/${encodeURIComponent(eventId)}/assentos`}
          className="font-semibold underline"
        >
          Escolher assentos
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto grid w-full max-w-3xl gap-8 rounded-xl border border-line/80 bg-canvas/75 p-6 sm:p-8 lg:grid-cols-[1.1fr_0.9fr]"
    >
      <div className="space-y-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-ember">
            Pagamento
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink">
            {seating?.event.name ?? 'Checkout'}
          </h1>
          <p className="mt-2 text-muted">
            Cobrança via gateway Juntos Se Faz em ambiente de staging.
          </p>
        </div>

        {error ? <Alert variant="error">{error}</Alert> : null}

        <Field label="Método" htmlFor="method">
          <select
            id="method"
            value={method}
            onChange={(event) => setMethod(event.target.value as PaymentMethod)}
            className="flex h-12 w-full rounded-md border border-line bg-canvas/80 px-3.5 text-base text-ink shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember/40"
          >
            <option value="pix">PIX</option>
            <option value="card">Cartão</option>
            <option value="boleto">Boleto</option>
          </select>
        </Field>

        <div className="space-y-3 rounded-xl border border-dashed border-ember/40 bg-ember/5 p-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-ember">
              Simulação do sandbox (demo)
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              No staging o gateway não confirma pagamento real. Force o status
              só para validar aprovação, recusa ou pendência — em produção isso
              viria do pagamento/webhook.
            </p>
          </div>
          <Field label="Status forçado" htmlFor="sandboxStatus">
            <select
              id="sandboxStatus"
              value={sandboxStatus}
              onChange={(event) =>
                setSandboxStatus(event.target.value as SandboxPaymentStatus)
              }
              className="flex h-12 w-full rounded-md border border-line bg-canvas/80 px-3.5 text-base text-ink shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember/40"
            >
              <option value="approved">approved — aprovar e gerar ingresso</option>
              <option value="pending">pending — aguardando</option>
              <option value="declined">declined — recusar</option>
              <option value="failed">failed — falha</option>
            </select>
          </Field>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          Pagar agora
        </Button>
      </div>

      <aside className="h-fit rounded-xl border border-line bg-mist/50 p-5">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-muted">
          Resumo
        </p>
        <p className="mt-3 text-base text-ink">
          Assentos: {selectedLabels.join(', ') || '—'}
        </p>
        <p className="mt-2 text-sm text-muted">
          {seatIds.length} ×{' '}
          {seating
            ? formatMoney(seating.event.unitPrice, seating.event.currency)
            : '—'}
        </p>
        <p className="mt-4 font-display text-3xl font-bold text-ink">
          {seating ? formatMoney(total, seating.event.currency) : '—'}
        </p>
        <Link
          href={`/eventos/${encodeURIComponent(eventId)}/assentos`}
          className="mt-5 inline-block text-sm font-semibold text-ink underline decoration-ember/50 underline-offset-4"
        >
          Alterar assentos
        </Link>
      </aside>
    </form>
  );
}
