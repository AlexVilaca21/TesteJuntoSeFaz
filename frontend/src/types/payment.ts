import type { IssuedTicket, ReservedSeat } from '@/types/reservation';

export type PaymentResponse = {
  id: string;
  gatewayPaymentId: string;
  reservationId: string;
  status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'FAILED';
  reservationStatus: 'PENDING' | 'PAID' | 'REFUSED';
  amount: number;
  currency: string;
  method: string;
  reference: string;
  pixCode?: string | null;
  environment?: string | null;
  simulated: boolean;
  eventId: string;
  eventName: string;
  seats: ReservedSeat[];
  tickets: IssuedTicket[];
  message: string;
  createdAt: string;
  updatedAt: string;
};
