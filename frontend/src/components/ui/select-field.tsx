'use client';

import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

type SelectOption = {
  value: string;
  label: string;
};

type SelectFieldProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  className?: string;
  disabled?: boolean;
};

export function SelectField({
  id,
  value,
  onChange,
  options,
  className,
  disabled,
}: SelectFieldProps) {
  return (
    <div className={cn('relative', className)}>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={cn(
          'flex h-12 w-full appearance-none rounded-xl border border-line bg-surface px-3.5 pr-11 text-base text-ink shadow-sm transition',
          'hover:border-ink/25',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember/35 focus-visible:border-ember/60',
          'disabled:cursor-not-allowed disabled:opacity-50',
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50"
        aria-hidden
      />
    </div>
  );
}
