'use client';

import { SeatButton } from '@/components/seating/seat-button';
import { cn } from '@/lib/utils';
import type { Seat, SeatRow } from '@/types/seating';

type SeatMapProps = {
  rows: SeatRow[];
  selectedIds: string[];
  onToggle: (seatId: string) => void;
};

function splitAisle(seats: Seat[]): [Seat[], Seat[]] {
  if (seats.length < 4) {
    return [seats, []];
  }
  const mid = Math.ceil(seats.length / 2);
  return [seats.slice(0, mid), seats.slice(mid)];
}

export function SeatMap({ rows, selectedIds, onToggle }: SeatMapProps) {
  const selected = new Set(selectedIds);
  const totalRows = Math.max(rows.length, 1);

  return (
    <div className="seat-venue relative overflow-hidden rounded-2xl border border-[#243140] bg-[#101820] p-4 text-canvas shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background:
            'radial-gradient(ellipse 70% 40% at 50% 0%, rgba(255,106,61,0.22), transparent 55%), radial-gradient(ellipse 80% 60% at 50% 100%, rgba(15,118,110,0.12), transparent 50%)',
        }}
      />

      <div className="relative mx-auto mb-8 max-w-xl">
        <div className="seat-stage mx-auto h-3 max-w-sm rounded-full bg-gradient-to-r from-transparent via-ember to-transparent opacity-90 blur-[1px]" />
        <div className="relative -mt-1 overflow-hidden rounded-b-[2rem] border border-[#2c3b4a] bg-gradient-to-b from-[#1a2733] to-[#121b24] px-6 py-4 text-center shadow-[0_18px_40px_-24px_rgba(255,106,61,0.55)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-ember">
            Palco
          </p>
          <p className="mt-1 text-xs text-[#8fa0b0]">visão da plateia</p>
        </div>
      </div>

      <div className="relative mx-auto flex w-full max-w-3xl flex-col items-center gap-2.5 overflow-x-auto pb-2 pt-1">
        {rows.map((row, index) => {
          const [left, right] = splitAisle(row.seats);
          const depth = index / Math.max(totalRows - 1, 1);
          const scale = 0.92 + depth * 0.08;

          return (
            <div
              key={row.row}
              className="flex w-full items-center justify-center gap-2 sm:gap-3"
              style={{
                transform: `scale(${scale})`,
                transformOrigin: 'center top',
              }}
            >
              <span className="w-5 shrink-0 text-center text-xs font-bold text-[#7f8f9e] sm:w-6">
                {row.row}
              </span>

              <div className="flex items-center gap-1 sm:gap-1.5">
                {left.map((seat) => (
                  <SeatButton
                    key={seat.id}
                    seat={seat}
                    selected={selected.has(seat.id)}
                    onToggle={onToggle}
                  />
                ))}
              </div>

              {right.length ? (
                <div
                  aria-hidden
                  className="mx-1 h-8 w-4 shrink-0 rounded-full bg-[#0b1218]/sm:mx-2 sm:w-6"
                />
              ) : null}

              {right.length ? (
                <div className="flex items-center gap-1 sm:gap-1.5">
                  {right.map((seat) => (
                    <SeatButton
                      key={seat.id}
                      seat={seat}
                      selected={selected.has(seat.id)}
                      onToggle={onToggle}
                    />
                  ))}
                </div>
              ) : null}

              <span className="w-5 shrink-0 text-center text-xs font-bold text-[#7f8f9e] sm:w-6">
                {row.row}
              </span>
            </div>
          );
        })}
      </div>

      <div className="relative mt-8 flex flex-wrap items-center justify-center gap-5 border-t border-[#243140] pt-5 text-sm text-[#9aabba]">
        <LegendSwatch className="bg-[#1c2b38]" label="Livre" />
        <LegendSwatch className="bg-ember" label="Selecionado" />
        <LegendSwatch className="bg-[#9aa6b2] opacity-70" label="Vendido" />
      </div>
    </div>
  );
}

function LegendSwatch({
  className,
  label,
}: {
  className: string;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={cn('seat-chip h-3.5 w-3.5', className)} />
      {label}
    </span>
  );
}
