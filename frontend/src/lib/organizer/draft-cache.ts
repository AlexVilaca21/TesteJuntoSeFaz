const CACHE_KEY = 'lugarcerto.organizer.draft';

export type OrganizerCachedState = {
  showCreate: boolean;
  keyword: string;
  custom: {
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
  draft: {
    ticketmasterId: string;
    name: string;
    startDate: string;
    startTime: string;
    venueName: string;
    venueCity: string;
    venueStateCode: string;
    unitPrice: string;
    capacity: string;
  } | null;
};

export function loadOrganizerDraft(): OrganizerCachedState | null {
  if (typeof window === 'undefined') return null;
  const raw = window.sessionStorage.getItem(CACHE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as OrganizerCachedState;
  } catch {
    return null;
  }
}

export function saveOrganizerDraft(state: OrganizerCachedState): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(state));
}

export function clearOrganizerDraft(): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(CACHE_KEY);
}
