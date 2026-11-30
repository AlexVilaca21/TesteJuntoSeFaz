import Link from 'next/link';
import { cn } from '@/lib/utils';

type LogoProps = {
  href?: string;
  className?: string;
  size?: 'sm' | 'lg' | 'hero';
};

const sizeClass = {
  sm: 'text-xl tracking-tight',
  lg: 'text-3xl tracking-tight',
  hero: 'text-6xl sm:text-7xl md:text-8xl tracking-[-0.04em] leading-[0.92]',
};

export function Logo({ href = '/', className, size = 'lg' }: LogoProps) {
  const mark = (
    <span
      className={cn(
        'font-display font-bold text-ink',
        sizeClass[size],
        className,
      )}
    >
      Lugar
      <span className="text-ember">Certo</span>
    </span>
  );

  if (!href) return mark;

  return (
    <Link href={href} className="inline-flex focus-visible:outline-none">
      {mark}
    </Link>
  );
}
