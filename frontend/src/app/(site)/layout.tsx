import { SiteHeader } from '@/components/layout/site-header';

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen bg-canvas text-ink">
      <div aria-hidden className="pointer-events-none absolute inset-0 auth-atmosphere opacity-80" />
      <div className="relative z-10 flex min-h-screen flex-col">
        <SiteHeader />
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
