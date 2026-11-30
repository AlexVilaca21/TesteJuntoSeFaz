'use client';

import { LoaderCircle, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type SearchFieldProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  loading?: boolean;
  className?: string;
};

export function SearchField({
  id = 'search',
  value,
  onChange,
  placeholder = 'Buscar…',
  loading = false,
  className,
}: SearchFieldProps) {
  return (
    <div className={cn('relative w-full', className)}>
      <Search
        className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/45"
        aria-hidden
      />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        className={cn(
          'flex h-14 w-full rounded-xl border border-line bg-surface pl-12 pr-12 text-base text-ink shadow-[0_10px_30px_-22px_rgba(15,28,36,0.4)] transition',
          'placeholder:text-ink/45',
          'hover:border-ink/25',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember/35 focus-visible:border-ember/60',
        )}
      />
      <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1">
        {loading ? (
          <LoaderCircle
            className="h-5 w-5 animate-spin text-ember"
            aria-label="Buscando"
          />
        ) : null}
        {value && !loading ? (
          <button
            type="button"
            onClick={() => onChange('')}
            className="rounded-md p-1 text-ink/50 transition hover:bg-mist hover:text-ink"
            aria-label="Limpar busca"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
