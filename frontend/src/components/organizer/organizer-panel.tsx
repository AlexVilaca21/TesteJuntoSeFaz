'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { DateTimeInput } from '@/components/ui/date-time-input';
import { FilePicker } from '@/components/ui/file-picker';
import { Input } from '@/components/ui/input';
import { SearchField } from '@/components/ui/search-field';
import { Spinner } from '@/components/ui/spinner';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { ApiError } from '@/lib/api/client';
import {
  createCustomEvent,
  listOrganizerEvents,
  publishEvent,
  searchOrganizerCatalog,
  unpublishEvent,
  updateOrganizerEvent,
} from '@/lib/api/organizer';
import { isLoggedIn, loginPathWithNext } from '@/lib/auth/session';
import { getStoredToken, getStoredUser } from '@/lib/auth/storage';
import { formatEventDate, formatMoney, formatVenueLabel } from '@/lib/format';
import {
  clearOrganizerDraft,
  loadOrganizerDraft,
  saveOrganizerDraft,
} from '@/lib/organizer/draft-cache';
import type { EventSummary } from '@/types/event';
import type { OrganizerEvent } from '@/types/organizer';

type PublishDraft = {
  ticketmasterId: string;
  name: string;
  startDate: string;
  startTime: string;
  venueName: string;
  venueCity: string;
  venueStateCode: string;
  unitPrice: string;
  capacity: string;
};

type CustomDraft = {
  name: string;
  description: string;
  startDate: string;
  startTime: string;
  venueName: string;
  venueCity: string;
  venueStateCode: string;
  unitPrice: string;
  capacity: string;
};

type EditDraft = CustomDraft & { id: string; soldCount: number };

const emptyCustom = (): CustomDraft => ({
  name: '',
  description: '',
  startDate: '',
  startTime: '',
  venueName: '',
  venueCity: '',
  venueStateCode: '',
  unitPrice: '80',
  capacity: '48',
});

export function OrganizerPanel() {
  const router = useRouter();
  const [events, setEvents] = useState<OrganizerEvent[]>([]);
  const [catalog, setCatalog] = useState<EventSummary[]>([]);
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebouncedValue(keyword.trim(), 450);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [custom, setCustom] = useState<CustomDraft>(emptyCustom);
  const [edit, setEdit] = useState<EditDraft | null>(null);
  const [banner, setBanner] = useState<File | null>(null);
  const [editBanner, setEditBanner] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [draft, setDraft] = useState<PublishDraft | null>(null);
  const [cacheReady, setCacheReady] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const cached = loadOrganizerDraft();
    if (cached) {
      setShowCreate(cached.showCreate);
      setKeyword(cached.keyword ?? '');
      setCustom({ ...emptyCustom(), ...cached.custom });
      setDraft(cached.draft);
    }
    setCacheReady(true);
  }, []);

  useEffect(() => {
    if (!cacheReady) return;
    saveOrganizerDraft({
      showCreate,
      keyword,
      custom,
      draft,
    });
  }, [cacheReady, showCreate, keyword, custom, draft]);

  useEffect(() => {
    const user = getStoredUser();
    if (!isLoggedIn()) {
      router.replace(loginPathWithNext('/organizador'));
      return;
    }
    if (user?.role !== 'ORGANIZER') {
      router.replace('/');
      return;
    }
    setAuthReady(true);
  }, [router]);

  async function refreshCartaz(token: string) {
    const data = await listOrganizerEvents(token);
    setEvents(data);
  }

  useEffect(() => {
    if (!authReady) return;

    let cancelled = false;

    async function load() {
      const token = getStoredToken();
      if (!token) return;

      setLoading(true);
      setError(null);
      try {
        await refreshCartaz(token);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Não foi possível carregar o cartaz.',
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
  }, [authReady]);

  useEffect(() => {
    let cancelled = false;

    async function search() {
      const token = getStoredToken();
      if (!token || debouncedKeyword.length < 2) {
        setCatalog([]);
        return;
      }

      setSearching(true);
      setError(null);
      try {
        const result = await searchOrganizerCatalog(token, {
          keyword: debouncedKeyword,
        });
        if (!cancelled) setCatalog(result.events);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Falha ao buscar no catálogo Ticketmaster.',
          );
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }

    void search();
    return () => {
      cancelled = true;
    };
  }, [debouncedKeyword]);

  function openPublish(event: EventSummary) {
    const price = event.priceRanges[0];
    setShowCreate(false);
    setDraft({
      ticketmasterId: event.id,
      name: event.name,
      startDate: event.startDate ?? '',
      startTime: event.startTime?.slice(0, 5) ?? '',
      venueName: event.venue?.name ?? '',
      venueCity: event.venue?.city ?? '',
      venueStateCode: event.venue?.stateCode ?? '',
      unitPrice: String(price?.min ?? 80),
      capacity: '48',
    });
    setMessage(null);
  }

  async function handlePublish() {
    if (!draft) return;
    const token = getStoredToken();
    if (!token) return;

    setPublishingId(draft.ticketmasterId);
    setError(null);
    setMessage(null);

    try {
      await publishEvent(token, {
        ticketmasterId: draft.ticketmasterId,
        startDate: draft.startDate,
        startTime: draft.startTime || undefined,
        venueName: draft.venueName,
        venueCity: draft.venueCity || undefined,
        venueStateCode: draft.venueStateCode || undefined,
        unitPrice: Number(draft.unitPrice),
        capacity: Number(draft.capacity),
      });
      setMessage(`"${draft.name}" publicado no cartaz.`);
      setDraft(null);
      clearOrganizerDraft();
      await refreshCartaz(token);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Não foi possível publicar.',
      );
    } finally {
      setPublishingId(null);
    }
  }

  async function handleCreateCustom(event: React.FormEvent) {
    event.preventDefault();
    const token = getStoredToken();
    if (!token) return;

    if (!banner) {
      setError('Envie o banner do evento (JPG, PNG ou WEBP).');
      return;
    }

    setCreating(true);
    setError(null);
    setMessage(null);

    try {
      const created = await createCustomEvent(
        token,
        {
          name: custom.name.trim(),
          description: custom.description.trim() || undefined,
          startDate: custom.startDate,
          startTime: custom.startTime || undefined,
          venueName: custom.venueName.trim(),
          venueCity: custom.venueCity.trim() || undefined,
          venueStateCode: custom.venueStateCode.trim() || undefined,
          unitPrice: Number(custom.unitPrice),
          capacity: Number(custom.capacity),
        },
        banner,
      );
      setMessage(`"${created.name}" criado e publicado no cartaz.`);
      setCustom(emptyCustom());
      setBanner(null);
      setShowCreate(false);
      clearOrganizerDraft();
      await refreshCartaz(token);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível criar o evento.',
      );
    } finally {
      setCreating(false);
    }
  }

  function openEdit(event: OrganizerEvent) {
    setShowCreate(false);
    setDraft(null);
    setEditBanner(null);
    setEdit({
      id: event.id,
      name: event.name,
      description: event.description ?? '',
      startDate: event.startDate ?? '',
      startTime: event.startTime?.slice(0, 5) ?? '',
      venueName: event.venueName ?? '',
      venueCity: event.venueCity ?? '',
      venueStateCode: event.venueStateCode ?? '',
      unitPrice: String(event.unitPrice),
      capacity: String(event.capacity),
      soldCount: event.soldCount,
    });
    setMessage(null);
    setError(null);
  }

  async function handleUpdate(event: React.FormEvent) {
    event.preventDefault();
    if (!edit) return;
    const token = getStoredToken();
    if (!token) return;

    setSavingEdit(true);
    setError(null);
    setMessage(null);

    try {
      const updated = await updateOrganizerEvent(
        token,
        edit.id,
        {
          name: edit.name.trim(),
          description: edit.description.trim() || undefined,
          startDate: edit.startDate || undefined,
          startTime: edit.startTime || undefined,
          venueName: edit.venueName.trim() || undefined,
          venueCity: edit.venueCity.trim() || undefined,
          venueStateCode: edit.venueStateCode.trim() || undefined,
          unitPrice: Number(edit.unitPrice),
          capacity:
            edit.soldCount === 0 ? Number(edit.capacity) : undefined,
        },
        editBanner,
      );
      setMessage(`"${updated.name}" atualizado.`);
      setEdit(null);
      setEditBanner(null);
      await refreshCartaz(token);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível atualizar o evento.',
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleUnpublish(eventId: string) {
    const token = getStoredToken();
    if (!token) return;

    setRemovingId(eventId);
    setError(null);
    try {
      await unpublishEvent(token, eventId);
      await refreshCartaz(token);
      setMessage('Evento removido do cartaz.');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Não foi possível remover.',
      );
    } finally {
      setRemovingId(null);
    }
  }

  if (!authReady || !cacheReady || loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8">
      <header className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ink/55">
            Organizador
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Cartaz
          </h1>
          <p className="mt-2 max-w-2xl text-base text-ink/70">
            Crie um evento próprio ou publique do Ticketmaster e acompanhe a
            ocupação.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setDraft(null);
            setShowCreate(true);
            setMessage(null);
            setError(null);
          }}
        >
          Criar evento
        </Button>
      </header>

      {error ? (
        <div className="mb-4">
          <Alert variant="error">{error}</Alert>
        </div>
      ) : null}
      {message ? (
        <div className="mb-4">
          <Alert variant="success">{message}</Alert>
        </div>
      ) : null}

      {showCreate ? (
        <section className="mb-12 space-y-4 border border-line bg-surface/90 p-5">
          <h2 className="text-lg font-semibold text-ink">Novo evento</h2>
          {!banner &&
          (custom.name || custom.startDate || custom.venueName) ? (
            <Alert variant="info">
              Rascunho restaurado. Anexe o banner de novo para publicar.
            </Alert>
          ) : null}
          <form
            onSubmit={(e) => void handleCreateCustom(e)}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome" htmlFor="custom-name" className="sm:col-span-2">
                <Input
                  id="custom-name"
                  value={custom.name}
                  onChange={(e) =>
                    setCustom({ ...custom, name: e.target.value })
                  }
                  required
                  minLength={2}
                />
              </Field>
              <Field
                label="Descrição"
                htmlFor="custom-description"
                className="sm:col-span-2"
              >
                <Input
                  id="custom-description"
                  value={custom.description}
                  onChange={(e) =>
                    setCustom({ ...custom, description: e.target.value })
                  }
                />
              </Field>
              <Field label="Data" htmlFor="custom-date">
                <DateTimeInput
                  id="custom-date"
                  type="date"
                  value={custom.startDate}
                  onChange={(e) =>
                    setCustom({ ...custom, startDate: e.target.value })
                  }
                  required
                />
              </Field>
              <Field label="Horário" htmlFor="custom-time">
                <DateTimeInput
                  id="custom-time"
                  type="time"
                  value={custom.startTime}
                  onChange={(e) =>
                    setCustom({ ...custom, startTime: e.target.value })
                  }
                />
              </Field>
              <Field label="Local" htmlFor="custom-venue">
                <Input
                  id="custom-venue"
                  value={custom.venueName}
                  onChange={(e) =>
                    setCustom({ ...custom, venueName: e.target.value })
                  }
                  required
                />
              </Field>
              <Field label="Cidade" htmlFor="custom-city">
                <Input
                  id="custom-city"
                  value={custom.venueCity}
                  onChange={(e) =>
                    setCustom({ ...custom, venueCity: e.target.value })
                  }
                />
              </Field>
              <Field label="UF" htmlFor="custom-uf">
                <Input
                  id="custom-uf"
                  maxLength={2}
                  value={custom.venueStateCode}
                  onChange={(e) =>
                    setCustom({
                      ...custom,
                      venueStateCode: e.target.value.toUpperCase(),
                    })
                  }
                />
              </Field>
              <Field label="Preço unitário (R$)" htmlFor="custom-price">
                <Input
                  id="custom-price"
                  type="number"
                  min={1}
                  step="0.01"
                  value={custom.unitPrice}
                  onChange={(e) =>
                    setCustom({ ...custom, unitPrice: e.target.value })
                  }
                  required
                />
              </Field>
              <Field label="Capacidade" htmlFor="custom-capacity">
                <Input
                  id="custom-capacity"
                  type="number"
                  min={12}
                  max={144}
                  value={custom.capacity}
                  onChange={(e) =>
                    setCustom({ ...custom, capacity: e.target.value })
                  }
                  required
                />
              </Field>
              <Field label="Banner" htmlFor="custom-banner">
                <FilePicker
                  id="custom-banner"
                  accept="image/jpeg,image/png,image/webp"
                  file={banner}
                  onChange={setBanner}
                  required
                  emptyLabel="Anexar banner"
                />
              </Field>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" loading={creating}>
                Publicar evento
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setShowCreate(false);
                  setBanner(null);
                  setCustom(emptyCustom());
                }}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="mb-12 space-y-4">
        <h2 className="text-lg font-semibold text-ink">No cartaz</h2>
        {events.length === 0 ? (
          <p className="text-sm text-ink/65">Nenhum evento publicado.</p>
        ) : (
          <ul className="divide-y divide-line border border-line bg-surface/80">
            {events.map((event) => (
              <li
                key={event.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-ink">{event.name}</p>
                  <p className="text-sm text-ink/65">
                    {formatEventDate(event.startDate, event.startTime)} ·{' '}
                    {formatVenueLabel({
                      name: event.venueName,
                      city: event.venueCity,
                      stateCode: event.venueStateCode,
                    })}
                  </p>
                  <p className="font-price text-sm text-ink/65">
                    {formatMoney(event.unitPrice, event.currency)} ·{' '}
                    {event.soldCount}/{event.capacity} vendidos ·{' '}
                    {event.availableCount} livres
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => openEdit(event)}
                  >
                    Editar
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    loading={removingId === event.id}
                    onClick={() => void handleUnpublish(event.id)}
                  >
                    Remover
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {edit ? (
        <section className="mb-12 space-y-4 border border-line bg-surface/90 p-5">
          <h2 className="text-lg font-semibold text-ink">
            Editar: {edit.name}
          </h2>
          {edit.soldCount > 0 ? (
            <Alert variant="info">
              Já há {edit.soldCount} ingresso(s) vendido(s) — a capacidade não
              pode ser alterada.
            </Alert>
          ) : null}
          <form
            onSubmit={(e) => void handleUpdate(e)}
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome" htmlFor="edit-name" className="sm:col-span-2">
                <Input
                  id="edit-name"
                  value={edit.name}
                  onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                  required
                  minLength={2}
                />
              </Field>
              <Field
                label="Descrição"
                htmlFor="edit-description"
                className="sm:col-span-2"
              >
                <Input
                  id="edit-description"
                  value={edit.description}
                  onChange={(e) =>
                    setEdit({ ...edit, description: e.target.value })
                  }
                />
              </Field>
              <Field label="Data" htmlFor="edit-date">
                <DateTimeInput
                  id="edit-date"
                  type="date"
                  value={edit.startDate}
                  onChange={(e) =>
                    setEdit({ ...edit, startDate: e.target.value })
                  }
                />
              </Field>
              <Field label="Horário" htmlFor="edit-time">
                <DateTimeInput
                  id="edit-time"
                  type="time"
                  value={edit.startTime}
                  onChange={(e) =>
                    setEdit({ ...edit, startTime: e.target.value })
                  }
                />
              </Field>
              <Field label="Local" htmlFor="edit-venue">
                <Input
                  id="edit-venue"
                  value={edit.venueName}
                  onChange={(e) =>
                    setEdit({ ...edit, venueName: e.target.value })
                  }
                />
              </Field>
              <Field label="Cidade" htmlFor="edit-city">
                <Input
                  id="edit-city"
                  value={edit.venueCity}
                  onChange={(e) =>
                    setEdit({ ...edit, venueCity: e.target.value })
                  }
                />
              </Field>
              <Field label="UF" htmlFor="edit-uf">
                <Input
                  id="edit-uf"
                  maxLength={2}
                  value={edit.venueStateCode}
                  onChange={(e) =>
                    setEdit({
                      ...edit,
                      venueStateCode: e.target.value.toUpperCase(),
                    })
                  }
                />
              </Field>
              <Field label="Preço unitário (R$)" htmlFor="edit-price">
                <Input
                  id="edit-price"
                  type="number"
                  min={1}
                  step="0.01"
                  value={edit.unitPrice}
                  onChange={(e) =>
                    setEdit({ ...edit, unitPrice: e.target.value })
                  }
                  required
                />
              </Field>
              <Field label="Capacidade" htmlFor="edit-capacity">
                <Input
                  id="edit-capacity"
                  type="number"
                  min={12}
                  max={144}
                  value={edit.capacity}
                  disabled={edit.soldCount > 0}
                  onChange={(e) =>
                    setEdit({ ...edit, capacity: e.target.value })
                  }
                />
              </Field>
              <Field label="Novo banner (opcional)" htmlFor="edit-banner">
                <FilePicker
                  id="edit-banner"
                  accept="image/jpeg,image/png,image/webp"
                  file={editBanner}
                  onChange={setEditBanner}
                  emptyLabel="Trocar banner"
                />
              </Field>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" loading={savingEdit}>
                Salvar alterações
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setEdit(null);
                  setEditBanner(null);
                }}
              >
                Cancelar
              </Button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">Buscar no Ticketmaster</h2>
        <SearchField
          value={keyword}
          onChange={setKeyword}
          placeholder="Artista, show, cidade…"
          loading={searching}
        />

        {catalog.length > 0 ? (
          <ul className="divide-y divide-line border border-line bg-surface/80">
            {catalog.map((event) => (
              <li
                key={event.id}
                className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-ink">{event.name}</p>
                  <p className="text-sm text-ink/65">
                    {formatEventDate(event.startDate, event.startTime)}
                    {event.venue?.name ? ` · ${event.venue.name}` : ''}
                    {event.status === 'published' ? ' · já no cartaz' : ''}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={event.status === 'published'}
                  onClick={() => openPublish(event)}
                >
                  Publicar
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {draft ? (
        <section className="mt-10 space-y-4 border border-line bg-surface/90 p-5">
          <h2 className="text-lg font-semibold text-ink">
            Publicar: {draft.name}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Data" htmlFor="startDate">
              <DateTimeInput
                id="startDate"
                type="date"
                value={draft.startDate}
                onChange={(e) =>
                  setDraft({ ...draft, startDate: e.target.value })
                }
                required
              />
            </Field>
            <Field label="Horário" htmlFor="startTime">
              <DateTimeInput
                id="startTime"
                type="time"
                value={draft.startTime}
                onChange={(e) =>
                  setDraft({ ...draft, startTime: e.target.value })
                }
              />
            </Field>
            <Field label="Local" htmlFor="venueName">
              <Input
                id="venueName"
                value={draft.venueName}
                onChange={(e) =>
                  setDraft({ ...draft, venueName: e.target.value })
                }
                required
              />
            </Field>
            <Field label="Cidade" htmlFor="venueCity">
              <Input
                id="venueCity"
                value={draft.venueCity}
                onChange={(e) =>
                  setDraft({ ...draft, venueCity: e.target.value })
                }
              />
            </Field>
            <Field label="UF" htmlFor="venueStateCode">
              <Input
                id="venueStateCode"
                maxLength={2}
                value={draft.venueStateCode}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    venueStateCode: e.target.value.toUpperCase(),
                  })
                }
              />
            </Field>
            <Field label="Preço unitário (R$)" htmlFor="unitPrice">
              <Input
                id="unitPrice"
                type="number"
                min={1}
                step="0.01"
                value={draft.unitPrice}
                onChange={(e) =>
                  setDraft({ ...draft, unitPrice: e.target.value })
                }
                required
              />
            </Field>
            <Field label="Capacidade" htmlFor="capacity">
              <Input
                id="capacity"
                type="number"
                min={12}
                max={144}
                value={draft.capacity}
                onChange={(e) =>
                  setDraft({ ...draft, capacity: e.target.value })
                }
                required
              />
            </Field>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              loading={publishingId === draft.ticketmasterId}
              onClick={() => void handlePublish()}
            >
              Confirmar publicação
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDraft(null)}
            >
              Cancelar
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
