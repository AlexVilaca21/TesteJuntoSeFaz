export function formatEventDate(
  startDate?: string,
  startTime?: string,
): string {
  if (!startDate) return 'Data a confirmar';

  const iso = startTime
    ? `${startDate}T${startTime.length === 8 ? startTime : `${startTime}:00`}`
    : `${startDate}T12:00:00`;

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return startTime ? `${startDate} · ${startTime}` : startDate;
  }

  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(startTime
      ? { hour: '2-digit', minute: '2-digit' }
      : {}),
  }).format(date);
}

export function formatMoney(amount: number, currency = 'BRL'): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency,
  }).format(amount);
}

export function formatVenueLabel(parts: {
  name?: string;
  city?: string;
  stateCode?: string;
}): string {
  const place = [parts.city, parts.stateCode].filter(Boolean).join('/');
  if (parts.name && place) return `${parts.name} · ${place}`;
  return parts.name || place || 'Local a confirmar';
}

export function resolveMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api';
  const origin = apiBase.replace(/\/api\/?$/, '');
  if (url.startsWith('/')) return `${origin}${url}`;
  return `${origin}/${url}`;
}
