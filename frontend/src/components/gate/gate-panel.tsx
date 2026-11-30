'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { SelectField } from '@/components/ui/select-field';
import { Spinner } from '@/components/ui/spinner';
import { ApiError } from '@/lib/api/client';
import { listGateEvents, validateGateTicket } from '@/lib/api/gate';
import { isLoggedIn, loginPathWithNext } from '@/lib/auth/session';
import { getStoredToken, getStoredUser } from '@/lib/auth/storage';
import { formatEventDate, formatVenueLabel } from '@/lib/format';
import type { GateEvent, ValidateTicketResult } from '@/types/gate';

export function GatePanel() {
  const router = useRouter();
  const [events, setEvents] = useState<GateEvent[]>([]);
  const [eventId, setEventId] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ValidateTicketResult | null>(null);

  useEffect(() => {
    const user = getStoredUser();
    if (!isLoggedIn()) {
      router.replace(loginPathWithNext('/portaria'));
      return;
    }
    if (user && user.role !== 'GATE') {
      router.replace('/');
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
        const data = await listGateEvents(token);
        if (cancelled) return;
        setEvents(data);
        if (data[0]) setEventId(data[0].id);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Não foi possível carregar os eventos da portaria.',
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

  async function handleValidate(event: React.FormEvent) {
    event.preventDefault();
    const token = getStoredToken();
    if (!token || !code.trim()) return;

    setValidating(true);
    setError(null);
    setResult(null);

    try {
      const payload =
        code.trim().includes('.') || code.trim().length > 24
          ? { qrPayload: code.trim(), eventId: eventId || undefined }
          : { code: code.trim(), eventId: eventId || undefined };

      const response = await validateGateTicket(token, payload);
      setResult(response);
      setCode('');

      const refreshed = await listGateEvents(token);
      setEvents(refreshed);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Falha ao validar o ingresso.',
      );
    } finally {
      setValidating(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  const selected = events.find((item) => item.id === eventId);

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-10 sm:px-8">
      <header className="mb-10">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ink/55">
          Portaria
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Validar ingresso
        </h1>
        <p className="mt-2 text-base text-ink/70">
          Informe o código ou cole o payload do QR. Cada ingresso vale uma vez.
        </p>
      </header>

      {error ? (
        <div className="mb-4">
          <Alert variant="error">{error}</Alert>
        </div>
      ) : null}

      <form onSubmit={(e) => void handleValidate(e)} className="space-y-5">
        <Field label="Evento" htmlFor="gate-event">
          <SelectField
            id="gate-event"
            value={eventId}
            onChange={(value) => setEventId(value)}
            options={events.map((item) => ({
              value: item.id,
              label: item.name,
            }))}
          />
        </Field>

        {selected ? (
          <p className="text-sm text-ink/65">
            {formatEventDate(selected.startDate, selected.startTime)} ·{' '}
            {formatVenueLabel({
              name: selected.venueName,
              city: selected.venueCity,
              stateCode: selected.venueStateCode,
            })}
            <br />
            Válidos: {selected.validCount} · Usados: {selected.usedCount}
          </p>
        ) : null}

        <Field label="Código ou QR" htmlFor="gate-code">
          <Input
            id="gate-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Cole o payload ou digite o código"
            autoComplete="off"
            required
          />
        </Field>

        <Button type="submit" loading={validating} className="w-full sm:w-auto">
          Validar entrada
        </Button>
      </form>

      {result ? (
        <div className="mt-8">
          <Alert
            variant={result.result === 'VALID' ? 'success' : 'error'}
            title={result.result}
          >
            <p>{result.message}</p>
            {result.ticket ? (
              <p className="mt-2">
                {result.ticket.holderName ?? 'Titular'} ·{' '}
                {result.ticket.event.name} · Assento {result.ticket.seat.row}
                {result.ticket.seat.number}
              </p>
            ) : null}
          </Alert>
        </div>
      ) : null}
    </div>
  );
}
