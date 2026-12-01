'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { SelectField } from '@/components/ui/select-field';
import { getEventSeating } from '@/lib/api/events';
import { getMyPayment } from '@/lib/api/me';
import { simulatePaymentWebhook } from '@/lib/api/payments';
import { createReservation } from '@/lib/api/reservations';
import { ApiError } from '@/lib/api/client';
import {
  clearSelectedSeats,
  getSelectedSeats,
  isLoggedIn,
  loginPathWithNext,
  saveSelectedSeats,
} from '@/lib/auth/session';
import { getStoredToken } from '@/lib/auth/storage';
import { formatMoney } from '@/lib/format';
import type { PaymentResponse } from '@/types/payment';
import type {
  PaymentMethod,
  ReservationResponse,
  SandboxPaymentStatus,
} from '@/types/reservation';
import type { EventSeating } from '@/types/seating';

type CheckoutFormProps = {
  eventId: string;
  resumePaymentId?: string;
};

function paymentToReservation(payment: PaymentResponse): ReservationResponse {
  return {
    id: payment.reservationId,
    status: payment.reservationStatus,
    eventId: payment.eventId,
    eventName: payment.eventName,
    total: payment.amount,
    currency: payment.currency,
    seats: payment.seats,
    tickets: payment.tickets,
    payment: {
      id: payment.id,
      gatewayPaymentId: payment.gatewayPaymentId,
      status: payment.status,
      method: payment.method,
      pixCode: payment.pixCode,
      reference: payment.reference,
    },
    message: payment.message,
  };
}

export function CheckoutForm({ eventId, resumePaymentId }: CheckoutFormProps) {
  const router = useRouter();
  const [seating, setSeating] = useState<EventSeating | null>(null);
  const [seatIds, setSeatIds] = useState<string[]>([]);
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [sandboxStatus, setSandboxStatus] =
    useState<SandboxPaymentStatus>('approved');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [simulatingWebhook, setSimulatingWebhook] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seatWarning, setSeatWarning] = useState<string | null>(null);
  const [result, setResult] = useState<ReservationResponse | null>(null);

  useEffect(() => {
    if (!isLoggedIn()) {
      const next = resumePaymentId
        ? `/eventos/${encodeURIComponent(eventId)}/pagamento?paymentId=${encodeURIComponent(resumePaymentId)}`
        : `/eventos/${encodeURIComponent(eventId)}/pagamento`;
      router.replace(loginPathWithNext(next));
    }
  }, [eventId, resumePaymentId, router]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setSeatWarning(null);

      const token = getStoredToken();

      if (resumePaymentId) {
        if (!token) {
          if (!cancelled) setLoading(false);
          return;
        }

        try {
          const payment = await getMyPayment(resumePaymentId, token);
          if (cancelled) return;

          if (payment.eventId !== eventId) {
            setError('Este pagamento não pertence a este evento.');
            return;
          }

          setResult(paymentToReservation(payment));
        } catch (err) {
          if (!cancelled) {
            setError(
              err instanceof ApiError
                ? err.message
                : 'Não foi possível retomar o pagamento.',
            );
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
        return;
      }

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

        const lostCount = selected.length - stillAvailable.length;

        if (!stillAvailable.length) {
          setError('Os assentos escolhidos não estão mais disponíveis.');
          setSeatIds([]);
        } else {
          setSeatIds(stillAvailable);
          setSeating(data);
          if (lostCount > 0) {
            saveSelectedSeats(eventId, stillAvailable);
            setSeatWarning(
              `${lostCount} assento(s) da sua seleção já não estão disponíveis e foram removidos do checkout. Confira o resumo antes de pagar.`,
            );
          }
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
  }, [eventId, resumePaymentId]);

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

  async function handleSimulateWebhook(
    status: SandboxPaymentStatus = 'approved',
  ) {
    if (!result?.payment.id) return;
    const token = getStoredToken();
    if (!token) return;

    setSimulatingWebhook(true);
    setError(null);

    try {
      const payment = await simulatePaymentWebhook(
        result.payment.id,
        token,
        status,
      );
      setResult(paymentToReservation(payment));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Falha ao simular o webhook do gateway.',
      );
    } finally {
      setSimulatingWebhook(false);
    }
  }

  if (result) {
    const pending = result.payment.status === 'PENDING';

    return (
      <div className="mx-auto max-w-xl space-y-5 rounded-xl border border-line bg-surface p-6 sm:p-8">
        <Alert
          variant={result.payment.status === 'APPROVED' ? 'success' : 'info'}
          title={result.message}
        >
          Reserva {result.status} · pagamento {result.payment.status} via{' '}
          {result.payment.method}.
        </Alert>

        {pending ? (
          <Alert variant="info" title="Aguardando webhook">
            Em produção o gateway avisaria em{' '}
            <code className="text-xs">POST /api/webhooks/juntosefaz</code>. No
            sandbox, simule a notificação abaixo.
          </Alert>
        ) : null}

        {error ? <Alert variant="error">{error}</Alert> : null}

        <div className="space-y-2 text-base text-ink">
          <p>
            <span className="font-semibold">Evento:</span> {result.eventName}
          </p>
          <p>
            <span className="font-semibold">Total:</span>{' '}
            <span className="font-price font-semibold">
              {formatMoney(result.total, result.currency)}
            </span>
          </p>
          <p>
            <span className="font-semibold">Assentos:</span>{' '}
            {result.seats.map((seat) => `${seat.row}${seat.number}`).join(', ')}
          </p>
          {result.payment.pixCode ? (
            <p className="break-all rounded-md bg-mist p-3 text-sm font-medium text-ink">
              <span className="font-semibold">PIX (sandbox):</span>{' '}
              {result.payment.pixCode}
            </p>
          ) : null}
          {result.tickets.length ? (
            <p className="text-sm font-medium text-ink/80">
              {result.tickets.length} ingresso(s) gerado(s).
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-3">
          {pending ? (
            <>
              <Button
                type="button"
                loading={simulatingWebhook}
                onClick={() => void handleSimulateWebhook('approved')}
              >
                Simular webhook (aprovar)
              </Button>
              <Button
                type="button"
                variant="secondary"
                loading={simulatingWebhook}
                onClick={() => void handleSimulateWebhook('declined')}
              >
                Simular recusa
              </Button>
            </>
          ) : null}
          <Button asChild variant={pending ? 'ghost' : 'primary'}>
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
          <p className="mt-2 font-medium text-ink/80">
            Cobrança via gateway Juntos Se Faz em ambiente de staging.
          </p>
        </div>

        {error ? <Alert variant="error">{error}</Alert> : null}
        {seatWarning ? (
          <Alert variant="info" title="Seleção atualizada">
            {seatWarning}
          </Alert>
        ) : null}

        <Field label="Método" htmlFor="method">
          <SelectField
            id="method"
            value={method}
            onChange={(value) => setMethod(value as PaymentMethod)}
            options={[
              { value: 'pix', label: 'PIX' },
              { value: 'card', label: 'Cartão' },
              { value: 'boleto', label: 'Boleto' },
            ]}
          />
        </Field>

        <div className="space-y-3 rounded-xl border border-dashed border-ember/40 bg-ember/5 p-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-ember">
              Simulação do sandbox (demo)
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink/80">
              No staging o gateway não confirma pagamento real. Force o status
              só para validar aprovação, recusa ou pendência — em produção isso
              viria do pagamento/webhook.
            </p>
          </div>
          <Field label="Status forçado" htmlFor="sandboxStatus">
            <SelectField
              id="sandboxStatus"
              value={sandboxStatus}
              onChange={(value) =>
                setSandboxStatus(value as SandboxPaymentStatus)
              }
              options={[
                {
                  value: 'approved',
                  label: 'approved — aprovar e gerar ingresso',
                },
                { value: 'pending', label: 'pending — aguardando' },
                { value: 'declined', label: 'declined — recusar' },
                { value: 'failed', label: 'failed — falha' },
              ]}
            />
          </Field>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          Pagar agora
        </Button>
      </div>

      <aside className="h-fit rounded-xl border border-line bg-mist/50 p-5">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-ink/70">
          Resumo
        </p>
        <p className="mt-3 text-base font-semibold text-ink">
          Assentos: {selectedLabels.join(', ') || '—'}
        </p>
        <p className="mt-2 font-price text-sm font-medium text-ink/80">
          {seatIds.length} ×{' '}
          {seating
            ? formatMoney(seating.event.unitPrice, seating.event.currency)
            : '—'}
        </p>
        <p className="mt-4 font-price text-3xl font-bold tracking-tight text-ink">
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
