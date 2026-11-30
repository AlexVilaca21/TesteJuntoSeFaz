import { apiRequest } from '@/lib/api/client';
import type { PaymentResponse } from '@/types/payment';
import type { SandboxPaymentStatus } from '@/types/reservation';

export function simulatePaymentWebhook(
  paymentId: string,
  token: string,
  status: SandboxPaymentStatus = 'approved',
): Promise<PaymentResponse> {
  return apiRequest<PaymentResponse>(
    `/payments/${encodeURIComponent(paymentId)}/simulate-webhook`,
    {
      method: 'POST',
      body: { status },
      token,
    },
  );
}
