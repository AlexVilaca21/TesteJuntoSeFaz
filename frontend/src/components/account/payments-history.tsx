'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { listMyPayments, listMyTickets } from '@/lib/api/me';
import { ApiError } from '@/lib/api/client';
import { isLoggedIn, loginPathWithNext } from '@/lib/auth/session';
import { getStoredToken } from '@/lib/auth/storage';
import { formatEventDate, formatMoney, formatVenueLabel } from '@/lib/format';
import type { PaymentResponse } from '@/types/payment';
import type { MyTicket } from '@/types/ticket';

const STATUS_LABEL: Record<PaymentResponse['status'], string> = {
  PENDING: 'Pendente',
  APPROVED: 'Aprovado',
  DECLINED: 'Recusado',
  FAILED: 'Falhou',
};

export function PaymentsHistory() {
  const router = useRouter();
  const [payments, setPayments] = useState<PaymentResponse[]>([]);
  const [tickets, setTickets] = useState<MyTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace(loginPathWithNext('/meus-ingressos'));
    }
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const token = getStoredToken();
      if (!token) return;

      setLoading(true);
      setError(null);

      try {
        const [paymentsData, ticketsData] = await Promise.all([
          listMyPayments(token),
          listMyTickets(token),
        ]);
        if (cancelled) return;
        setPayments(paymentsData);
        setTickets(ticketsData);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Não foi possível carregar seu histórico.',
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
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8">
      <header className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ink/55">
          Conta
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Meus ingressos
        </h1>
        <p className="mt-2 max-w-xl text-base text-ink/70">
          Pagamentos e QR codes dos eventos que você comprou.
        </p>
      </header>

      {error ? <Alert variant="error">{error}</Alert> : null}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">Ingressos</h2>
        {tickets.length === 0 ? (
          <p className="text-sm text-ink/65">
            Nenhum ingresso ainda.{' '}
            <Link href="/" className="font-semibold text-ink underline-offset-2 hover:underline">
              Ver eventos
            </Link>
          </p>
        ) : (
          <ul className="space-y-4">
            {tickets.map((ticket) => (
              <li
                key={ticket.id}
                className="flex flex-col gap-4 border border-line bg-surface/80 p-4 sm:flex-row sm:items-center"
              >
                {ticket.qrImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={ticket.qrImage}
                    alt={`QR do ingresso ${ticket.code}`}
                    className="mx-auto h-28 w-28 border border-line bg-white p-1 sm:mx-0"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">{ticket.event.name}</p>
                  <p className="mt-1 text-sm text-ink/65">
                    {formatEventDate(
                      ticket.event.startDate ?? undefined,
                      ticket.event.startTime ?? undefined,
                    )}
                  </p>
                  <p className="text-sm text-ink/65">
                    {formatVenueLabel({
                      name: ticket.event.venueName ?? undefined,
                      city: ticket.event.venueCity ?? undefined,
                      stateCode: ticket.event.venueStateCode ?? undefined,
                    })}
                  </p>
                  <p className="mt-2 text-sm font-medium text-ink">
                    Assento {ticket.seat.row}
                    {ticket.seat.number} · {ticket.status}
                  </p>
                  <p className="mt-2 text-sm text-ink">
                    Código para a portaria:{' '}
                    <span className="font-mono font-semibold tracking-wide">
                      {ticket.code}
                    </span>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                    <button
                      type="button"
                      className="text-sm font-semibold text-ember underline-offset-2 hover:underline"
                      onClick={() => {
                        void navigator.clipboard.writeText(ticket.code);
                      }}
                    >
                      Copiar código
                    </button>
                    {ticket.qrPayload ? (
                      <button
                        type="button"
                        className="text-sm font-semibold text-ember underline-offset-2 hover:underline"
                        onClick={() => {
                          void navigator.clipboard.writeText(ticket.qrPayload);
                        }}
                      >
                        Copiar payload do QR
                      </button>
                    ) : null}
                    {ticket.shareToken ? (
                      <button
                        type="button"
                        className="text-sm font-semibold text-ember underline-offset-2 hover:underline"
                        onClick={() => {
                          const url = `${window.location.origin}/ingresso/${ticket.shareToken}`;
                          void navigator.clipboard.writeText(url);
                        }}
                      >
                        Copiar link de compartilhamento
                      </button>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12 space-y-4">
        <h2 className="text-lg font-semibold text-ink">Pagamentos</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-ink/65">Nenhum pagamento registrado.</p>
        ) : (
          <ul className="divide-y divide-line border border-line bg-surface/80">
            {payments.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-ink">{payment.eventName}</p>
                  <p className="text-sm text-ink/65">
                    {STATUS_LABEL[payment.status]} · {payment.method.toUpperCase()} ·{' '}
                    {new Date(payment.createdAt).toLocaleString('pt-BR')}
                  </p>
                  {payment.seats.length > 0 ? (
                    <p className="text-sm text-ink/65">
                      Assentos{' '}
                      {payment.seats
                        .map((seat) => `${seat.row}${seat.number}`)
                        .join(', ')}
                    </p>
                  ) : null}
                  {payment.status === 'PENDING' ? (
                    <Link
                      href={`/eventos/${encodeURIComponent(payment.eventId)}/pagamento?paymentId=${encodeURIComponent(payment.id)}`}
                      className="mt-2 inline-block text-sm font-semibold text-ember underline-offset-2 hover:underline"
                    >
                      Retomar pagamento pendente
                    </Link>
                  ) : null}
                </div>
                <p className="font-price text-base font-semibold text-ink">
                  {formatMoney(payment.amount, payment.currency)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-10">
        <Button asChild variant="secondary">
          <Link href="/">Voltar ao catálogo</Link>
        </Button>
      </div>
    </div>
  );
}
