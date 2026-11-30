import { apiRequest } from '@/lib/api/client';
import { API_URL } from '@/lib/api/config';
import type {
  EventDetail,
  EventsSearchResponse,
  SearchEventsParams,
} from '@/types/event';
import type { EventSeating } from '@/types/seating';

function toQuery(params: SearchEventsParams = {}): string {
  const search = new URLSearchParams();

  if (params.keyword) search.set('keyword', params.keyword);
  if (params.city) search.set('city', params.city);
  if (params.size !== undefined) search.set('size', String(params.size));
  if (params.page !== undefined) search.set('page', String(params.page));

  const query = search.toString();
  return query ? `?${query}` : '';
}

export function searchEvents(
  params: SearchEventsParams = {},
): Promise<EventsSearchResponse> {
  return apiRequest<EventsSearchResponse>(`/events${toQuery(params)}`);
}

export function getEvent(id: string): Promise<EventDetail> {
  return apiRequest<EventDetail>(`/events/${encodeURIComponent(id)}`);
}

export function getEventSeating(id: string): Promise<EventSeating> {
  return apiRequest<EventSeating>(
    `/events/${encodeURIComponent(id)}/seating`,
  );
}

export function seatingStreamUrl(id: string): string {
  return `${API_URL}/events/${encodeURIComponent(id)}/seating/stream`;
}
