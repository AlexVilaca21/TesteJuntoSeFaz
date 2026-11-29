export class PaymentSeatDto {
  id: string;
  row: string;
  number: number;
}

export class PaymentTicketDto {
  id: string;
  code: string;
  qrPayload: string;
  qrImage: string;
  shareToken: string;
  seat: PaymentSeatDto;
}

export class PaymentResponseDto {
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
  seats: PaymentSeatDto[];
  tickets: PaymentTicketDto[];
  message: string;
  createdAt: string;
  updatedAt: string;
}
