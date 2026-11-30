'use client';

import { useEffect, useState } from 'react';
import { EventGrid } from '@/components/events/event-grid';
import { Alert } from '@/components/ui/alert';
import { SearchField } from '@/components/ui/search-field';
import { Spinner } from '@/components/ui/spinner';
import { searchEvents } from '@/lib/api/events';
import { ApiError } from '@/lib/api/client';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import type { EventSummary } from '@/types/event';

export function Catalog() {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const debouncedKeyword = useDebouncedValue(keyword.trim(), 450);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const response = await searchEvents({
          keyword: debouncedKeyword || undefined,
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
  }, [debouncedKeyword]);

  return (
    <div className="space-y-8">
      <div className="mx-auto max-w-2xl">
        <label htmlFor="catalog-search" className="sr-only">
          Buscar eventos
        </label>
        <SearchField
          id="catalog-search"
          value={keyword}
          onChange={setKeyword}
          loading={loading}
          placeholder="Buscar por nome, cidade ou atração"
        />
      </div>

      {error ? <Alert variant="error">{error}</Alert> : null}

      {loading && events.length === 0 ? (
        <div className="flex justify-center py-10">
          <Spinner label="Carregando eventos…" />
        </div>
      ) : null}

      {!loading && !error && events.length === 0 ? (
        <Alert variant="info" title="Nenhum evento encontrado">
          Tente outra busca ou publique um evento no painel do organizador.
        </Alert>
      ) : null}

      {events.length > 0 ? (
        <div className={loading ? 'opacity-60 transition' : 'transition'}>
          <EventGrid
            events={events}
            openingId={openingId}
            onOpenEvent={setOpeningId}
          />
        </div>
      ) : null}
    </div>
  );
}
