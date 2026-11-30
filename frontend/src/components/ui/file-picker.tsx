'use client';

import { useId, useRef } from 'react';
import { Paperclip, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type FilePickerProps = {
  id?: string;
  accept?: string;
  file: File | null;
  onChange: (file: File | null) => void;
  required?: boolean;
  className?: string;
  emptyLabel?: string;
};

export function FilePicker({
  id,
  accept,
  file,
  onChange,
  required,
  className,
  emptyLabel = 'Anexar arquivo',
}: FilePickerProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const inputRef = useRef<HTMLInputElement>(null);

  function openPicker() {
    inputRef.current?.click();
  }

  function clear() {
    onChange(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div className={cn('relative flex items-center gap-3', className)}>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        required={required && !file}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
      />

      <button
        type="button"
        onClick={openPicker}
        aria-label={file ? `Trocar arquivo: ${file.name}` : emptyLabel}
        className={cn(
          'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-md',
          'bg-ember text-ink shadow-sm transition',
          'hover:bg-ember/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        )}
      >
        <Paperclip className="h-5 w-5" strokeWidth={2.25} aria-hidden />
      </button>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">
          {file ? file.name : emptyLabel}
        </p>
        <p className="text-xs font-medium text-ink/55">
          {file
            ? `${(file.size / 1024).toFixed(0)} KB · clique no clipe para trocar`
            : 'JPG, PNG ou WEBP · até 4 MB'}
        </p>
      </div>

      {file ? (
        <button
          type="button"
          onClick={clear}
          aria-label="Remover arquivo"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink/55 transition hover:bg-mist hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}
