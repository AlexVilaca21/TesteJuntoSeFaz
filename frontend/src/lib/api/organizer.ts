import { apiFormRequest, apiRequest } from '@/lib/api/client';
import type { EventSummary, EventsSearchResponse } from '@/types/event';
import type {
  CreateCustomEventPayload,
  OrganizerEvent,
  PublishEventPayload,
  UpdateEventPayload,
} from '@/types/organizer';

export function listOrganizerEvents(token: string): Promise<OrganizerEvent[]> {
  return apiRequest<OrganizerEvent[]>('/organizer/events', { token });
}

export function searchOrganizerCatalog(
  token: string,
  params: { keyword?: string; city?: string },
): Promise<EventsSearchResponse> {
  const query = new URLSearchParams();
  if (params.keyword) query.set('keyword', params.keyword);
  if (params.city) query.set('city', params.city);
  const qs = query.toString();
  return apiRequest<EventsSearchResponse>(
    `/organizer/catalog${qs ? `?${qs}` : ''}`,
    { token },
  );
}

export type { EventSummary };

export function publishEvent(
  token: string,
  body: PublishEventPayload,
): Promise<OrganizerEvent> {
  return apiRequest<OrganizerEvent>('/organizer/events', {
    method: 'POST',
    body,
    token,
  });
}

export function unpublishEvent(
  token: string,
  eventId: string,
): Promise<void> {
  return apiRequest(`/organizer/events/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
    token,
  });
}

export function createCustomEvent(
  token: string,
  payload: CreateCustomEventPayload,
  banner: File,
): Promise<OrganizerEvent> {
  const body = new FormData();
  body.append('name', payload.name);
  if (payload.description) body.append('description', payload.description);
  body.append('startDate', payload.startDate);
  if (payload.startTime) body.append('startTime', payload.startTime);
  body.append('venueName', payload.venueName);
  if (payload.venueCity) body.append('venueCity', payload.venueCity);
  if (payload.venueStateCode) {
    body.append('venueStateCode', payload.venueStateCode);
  }
  body.append('unitPrice', String(payload.unitPrice));
  body.append('capacity', String(payload.capacity));
  if (payload.currency) body.append('currency', payload.currency);
  body.append('banner', banner);

  return apiFormRequest<OrganizerEvent>('/organizer/events/custom', {
    method: 'POST',
    body,
    token,
  });
}

export function updateOrganizerEvent(
  token: string,
  eventId: string,
  payload: UpdateEventPayload,
  banner?: File | null,
): Promise<OrganizerEvent> {
  const body = new FormData();
  if (payload.name !== undefined) body.append('name', payload.name);
  if (payload.description !== undefined) {
    body.append('description', payload.description);
  }
  if (payload.startDate !== undefined) body.append('startDate', payload.startDate);
  if (payload.startTime !== undefined) body.append('startTime', payload.startTime);
  if (payload.venueName !== undefined) body.append('venueName', payload.venueName);
  if (payload.venueCity !== undefined) body.append('venueCity', payload.venueCity);
  if (payload.venueStateCode !== undefined) {
    body.append('venueStateCode', payload.venueStateCode);
  }
  if (payload.unitPrice !== undefined) {
    body.append('unitPrice', String(payload.unitPrice));
  }
  if (payload.capacity !== undefined) {
    body.append('capacity', String(payload.capacity));
  }
  if (banner) body.append('banner', banner);

  return apiFormRequest<OrganizerEvent>(
    `/organizer/events/${encodeURIComponent(eventId)}`,
    {
      method: 'PATCH',
      body,
      token,
    },
  );
}
