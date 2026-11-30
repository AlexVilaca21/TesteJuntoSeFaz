'use client';

import { useEffect, useState } from 'react';
import { EventGrid } from '@/components/events/event-grid';
import { Alert } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { searchEvents } from '@/lib/api/events';
import { ApiError } from '@/lib/api/client';
import type { EventSummary } from '@/types/event';

export function Catalog() {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [keyword, setKeyword] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(keyword.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await searchEvents({
          keyword: query || undefined,
          size: 24,
          page: 0,
        });
        if (!cancelled) {
          setEvents(response.events);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Não foi possível carregar o catálogo.',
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
  }, [query]);

  return (
    <div className="space-y-8">
      <div className="mx-auto max-w-xl">
        <label htmlFor="catalog-search" className="sr-only">
          Buscar eventos
        </label>
        <Input
          id="catalog-search"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Buscar por nome, cidade ou atração"
          className="h-12 bg-canvas/90"
        />
      </div>

      {error ? <Alert variant="error">{error}</Alert> : null}

      {loading ? (
        <p className="text-center text-muted">Carregando eventos…</p>
      ) : null}

      {!loading && !error && events.length === 0 ? (
        <Alert variant="info" title="Nenhum evento encontrado">
          Tente outra busca ou publique um evento no painel do organizador.
        </Alert>
      ) : null}

      {!loading && events.length > 0 ? <EventGrid events={events} /> : null}
    </div>
  );
}
