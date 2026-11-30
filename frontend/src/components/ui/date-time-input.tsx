'use client';

import * as React from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from 'lucide-react';
import { cn } from '@/lib/utils';

type DateTimeInputProps = {
  id?: string;
  type: 'date' | 'time';
  value?: string;
  onChange?: (event: { target: { value: string } }) => void;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  name?: string;
};

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const HOURS = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, '0'),
);
const MINUTES = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, '0'),
);

function emitChange(
  onChange: DateTimeInputProps['onChange'],
  value: string,
) {
  onChange?.({ target: { value } });
}

function parseDate(value?: string): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateLabel(value?: string): string {
  const date = parseDate(value);
  if (!date) return 'Selecionar data';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatTimeLabel(value?: string): string {
  if (!value || !/^\d{2}:\d{2}/.test(value)) return 'Selecionar horário';
  return value.slice(0, 5);
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function monthMatrix(view: Date): Array<Array<Date | null>> {
  const year = view.getFullYear();
  const month = view.getMonth();
  const first = new Date(year, month, 1);
  const startPad = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<Date | null> = [];

  for (let i = 0; i < startPad; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) cells.push(null);

  const rows: Array<Array<Date | null>> = [];
  for (let i = 0; i < cells.length; i += 7) {
    rows.push(cells.slice(i, i + 7));
  }
  return rows;
}

export function DateTimeInput({
  id,
  type,
  value = '',
  onChange,
  required,
  disabled,
  className,
  name,
}: DateTimeInputProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [open, setOpen] = React.useState(false);
  const selectedDate = parseDate(value);
  const [viewMonth, setViewMonth] = React.useState(
    () => selectedDate ?? new Date(),
  );

  const hour = value?.slice(0, 2) || '20';
  const minute = value?.slice(3, 5) || '00';

  React.useEffect(() => {
    const next = parseDate(value);
    if (!next) return;
    setViewMonth((current) =>
      current.getFullYear() === next.getFullYear() &&
      current.getMonth() === next.getMonth()
        ? current
        : next,
    );
  }, [value]);

  React.useEffect(() => {
    if (!open || type !== 'time') return;
    const selected = rootRef.current?.querySelectorAll('[data-selected="true"]');
    selected?.forEach((node) => {
      node.scrollIntoView({ block: 'center' });
    });
  }, [open, type]);

  React.useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const Icon = type === 'date' ? CalendarDays : Clock3;
  const label = type === 'date' ? formatDateLabel(value) : formatTimeLabel(value);
  const hasValue = type === 'date' ? Boolean(selectedDate) : /^\d{2}:\d{2}/.test(value);

  function pickDate(date: Date) {
    emitChange(onChange, toIsoDate(date));
    setOpen(false);
  }

  function pickTime(nextHour: string, nextMinute: string) {
    emitChange(onChange, `${nextHour}:${nextMinute}`);
  }

  const monthTitle = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(viewMonth);

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <input
        type="text"
        id={id}
        name={name}
        value={value}
        required={required}
        readOnly
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0"
      />

      <button
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'flex h-12 w-full items-center gap-3 rounded-md border-2 border-ink/25 bg-surface px-3 text-left shadow-sm transition',
          'hover:border-ember/60',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember/45 focus-visible:border-ember',
          open && 'border-ember ring-2 ring-ember/30',
          disabled && 'cursor-not-allowed opacity-50',
        )}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-ember text-ink shadow-sm">
          <Icon className="h-4 w-4" strokeWidth={2.25} aria-hidden />
        </span>
        <span
          className={cn(
            'min-w-0 flex-1 truncate text-base font-semibold',
            hasValue ? 'text-ink' : 'text-ink/45',
          )}
        >
          {label}
        </span>
      </button>

      {open ? (
        <div
          role="dialog"
          className="absolute left-0 z-40 mt-2 w-[min(100%,20rem)] rounded-xl border border-line bg-surface p-3 shadow-[0_18px_40px_-24px_rgba(16,24,32,0.55)]"
        >
          {type === 'date' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  aria-label="Mês anterior"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink transition hover:bg-ember/15"
                  onClick={() =>
                    setViewMonth(
                      new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1),
                    )
                  }
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <p className="text-sm font-bold capitalize text-ink">
                  {monthTitle}
                </p>
                <button
                  type="button"
                  aria-label="Próximo mês"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink transition hover:bg-ember/15"
                  onClick={() =>
                    setViewMonth(
                      new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1),
                    )
                  }
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map((day, index) => (
                  <span
                    key={`${day}-${index}`}
                    className="py-1 text-center text-[0.7rem] font-bold uppercase tracking-wide text-ink/45"
                  >
                    {day}
                  </span>
                ))}
                {monthMatrix(viewMonth).flat().map((day, index) => {
                  if (!day) {
                    return <span key={`empty-${index}`} />;
                  }
                  const iso = toIsoDate(day);
                  const selected = value === iso;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => pickDate(day)}
                      className={cn(
                        'flex h-9 items-center justify-center rounded-md text-sm font-semibold transition',
                        selected
                          ? 'bg-ember text-ink'
                          : 'text-ink hover:bg-ember/15',
                      )}
                    >
                      {day.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-center font-price text-2xl font-bold text-ink">
                {hour}:{minute}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="mb-1.5 text-center text-[0.7rem] font-bold uppercase tracking-wide text-ink/50">
                    Hora
                  </p>
                  <div className="h-44 overflow-y-auto rounded-lg border border-line bg-mist/40 p-1">
                    {HOURS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        data-selected={item === hour ? 'true' : undefined}
                        onClick={() => pickTime(item, minute)}
                        className={cn(
                          'flex h-9 w-full items-center justify-center rounded-md text-sm font-semibold transition',
                          item === hour
                            ? 'bg-ember text-ink'
                            : 'text-ink hover:bg-surface',
                        )}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-1.5 text-center text-[0.7rem] font-bold uppercase tracking-wide text-ink/50">
                    Min
                  </p>
                  <div className="h-44 overflow-y-auto rounded-lg border border-line bg-mist/40 p-1">
                    {MINUTES.map((item) => (
                      <button
                        key={item}
                        type="button"
                        data-selected={item === minute ? 'true' : undefined}
                        onClick={() => {
                          pickTime(hour, item);
                          setOpen(false);
                        }}
                        className={cn(
                          'flex h-9 w-full items-center justify-center rounded-md text-sm font-semibold transition',
                          item === minute
                            ? 'bg-ember text-ink'
                            : 'text-ink hover:bg-surface',
                        )}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
