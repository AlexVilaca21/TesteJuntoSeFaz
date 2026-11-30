'use client';

import { cn } from '@/lib/utils';
import type { Seat } from '@/types/seating';

type SeatButtonProps = {
  seat: Seat;
  selected: boolean;
  onToggle: (seatId: string) => void;
};

export function SeatButton({ seat, selected, onToggle }: SeatButtonProps) {
  const sold = seat.status === 'SOLD';

  return (
    <button
      type="button"
      disabled={sold}
      aria-pressed={selected}
      aria-label={`Fileira ${seat.row} assento ${seat.number}${sold ? ' vendido' : ''}`}
      title={`${seat.row}${seat.number}`}
      onClick={() => onToggle(seat.id)}
      className={cn(
        'seat-chip relative flex h-8 w-8 items-center justify-center text-[10px] font-bold transition duration-200 sm:h-9 sm:w-9 sm:text-xs',
        sold &&
          'cursor-not-allowed bg-[#9aa6b2] text-[#eef2f5] opacity-55 shadow-none',
        !sold &&
          !selected &&
          'bg-[#1c2b38] text-[#d7e0e8] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:-translate-y-0.5 hover:bg-teal hover:text-canvas',
        !sold &&
          selected &&
          'z-10 -translate-y-0.5 bg-ember text-ink shadow-[0_8px_18px_-10px_rgba(255,106,61,0.9)] ring-2 ring-ember/40',
      )}
    >
      {seat.number}
    </button>
  );
}
