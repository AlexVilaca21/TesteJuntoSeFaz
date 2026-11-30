export type PaymentMethod = 'pix' | 'card' | 'boleto';

export type SandboxPaymentStatus =
  | 'pending'
  | 'approved'
  | 'declined'
  | 'failed';

export type CreateReservationPayload = {
  eventId: string;
  seatIds: string[];
  method?: PaymentMethod;
  status?: SandboxPaymentStatus;
};

export type ReservedSeat = {
  id: string;
  row: string;
  number: number;
};

export type IssuedTicket = {
  id: string;
  code: string;
  qrPayload: string;
  qrImage: string;
  shareToken: string;
  seat: ReservedSeat;
};

export type ReservationPaymentSummary = {
  id: string;
  gatewayPaymentId: string;
  status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'FAILED';
  method: string;
  pixCode?: string | null;
  reference: string;
};

export type ReservationResponse = {
  id: string;
  status: 'PENDING' | 'PAID' | 'REFUSED';
  eventId: string;
  eventName: string;
  total: number;
  currency: string;
  seats: ReservedSeat[];
  tickets: IssuedTicket[];
  payment: ReservationPaymentSummary;
  message: string;
};
