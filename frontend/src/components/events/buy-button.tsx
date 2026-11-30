'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { isLoggedIn, loginPathWithNext } from '@/lib/auth/session';

type BuyButtonProps = {
  eventId: string;
};

export function BuyButton({ eventId }: BuyButtonProps) {
  const router = useRouter();
  const seatsPath = `/eventos/${encodeURIComponent(eventId)}/assentos`;

  function handleBuy() {
    if (!isLoggedIn()) {
      router.push(loginPathWithNext(seatsPath));
      return;
    }
    router.push(seatsPath);
  }

  return (
    <Button type="button" size="lg" className="w-full sm:w-auto" onClick={handleBuy}>
      Comprar ingresso
    </Button>
  );
}
