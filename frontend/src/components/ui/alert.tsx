'use client';

import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type AlertProps = {
  variant?: 'error' | 'success' | 'info';
  title?: string;
  children: React.ReactNode;
  className?: string;
};

const styles = {
  error: 'border-danger/30 bg-danger/10 text-danger',
  success: 'border-teal/30 bg-teal/10 text-teal',
  info: 'border-line bg-mist/80 text-ink',
};

export function Alert({
  variant = 'info',
  title,
  children,
  className,
}: AlertProps) {
  const Icon = variant === 'success' ? CheckCircle2 : AlertCircle;

  return (
    <div
      role="alert"
      className={cn(
        'flex gap-3 rounded-md border px-3.5 py-3 text-sm',
        styles[variant],
        className,
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="space-y-0.5">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="leading-relaxed opacity-95">{children}</div>
      </div>
    </div>
  );
}
