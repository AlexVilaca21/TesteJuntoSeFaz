import type { Metadata } from 'next';
import { CheckoutForm } from '@/components/checkout/checkout-form';

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paymentId?: string }>;
};

export const metadata: Metadata = {
  title: 'Pagamento | LugarCerto',
  description: 'Finalize a compra com o gateway Juntos Se Faz.',
};

export default async function PaymentPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { paymentId } = await searchParams;

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <CheckoutForm
        eventId={decodeURIComponent(id)}
        resumePaymentId={paymentId}
      />
    </main>
  );
}
