import { apiRequest } from '@/lib/api/client';
import type { PaymentResponse } from '@/types/payment';
import type { MyTicket } from '@/types/ticket';

export function listMyPayments(token: string): Promise<PaymentResponse[]> {
  return apiRequest<PaymentResponse[]>('/payments/me', { token });
}

export function getMyPayment(
  paymentId: string,
  token: string,
): Promise<PaymentResponse> {
  return apiRequest<PaymentResponse>(
    `/payments/${encodeURIComponent(paymentId)}`,
    { token },
  );
}

export function listMyTickets(token: string): Promise<MyTicket[]> {
  return apiRequest<MyTicket[]>('/tickets/me', { token });
}
