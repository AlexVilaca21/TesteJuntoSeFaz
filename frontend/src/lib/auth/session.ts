import { getStoredToken, getStoredUser } from '@/lib/auth/storage';

export function isLoggedIn(): boolean {
  return Boolean(getStoredToken() && getStoredUser());
}

export function loginPathWithNext(nextPath: string): string {
  const next = nextPath.startsWith('/') ? nextPath : `/${nextPath}`;
  return `/login?next=${encodeURIComponent(next)}`;
}

export function homePathForRole(role: string | null | undefined): string {
  if (role === 'ORGANIZER') return '/organizador';
  if (role === 'GATE') return '/portaria';
  return '/';
}

export function resolvePostLoginPath(
  next: string | null | undefined,
  role?: string | null,
): string {
  if (next && next.startsWith('/') && !next.startsWith('//')) {
    return next;
  }
  return homePathForRole(role);
}

const SEATS_KEY_PREFIX = 'lugarcerto.selectedSeats.';

export function saveSelectedSeats(eventId: string, seatIds: string[]): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(
    `${SEATS_KEY_PREFIX}${eventId}`,
    JSON.stringify(seatIds),
  );
}

export function getSelectedSeats(eventId: string): string[] {
  if (typeof window === 'undefined') return [];
  const raw = window.sessionStorage.getItem(`${SEATS_KEY_PREFIX}${eventId}`);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string');
  } catch {
    return [];
  }
}

export function clearSelectedSeats(eventId: string): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(`${SEATS_KEY_PREFIX}${eventId}`);
}
