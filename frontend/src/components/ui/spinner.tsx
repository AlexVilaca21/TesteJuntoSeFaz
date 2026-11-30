import { LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

type SpinnerProps = {
  className?: string;
  label?: string;
};

export function Spinner({ className, label = 'Carregando' }: SpinnerProps) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-ink/75', className)}>
      <LoaderCircle className="h-5 w-5 animate-spin text-ember" aria-hidden />
      <span className="text-sm font-medium">{label}</span>
    </span>
  );
}
