export class ReservedSeatDto {
  id: string;
  row: string;
  number: number;
}

export class IssuedTicketDto {
  id: string;
  code: string;
  qrPayload: string;
  qrImage: string;
  shareToken: string;
  seat: ReservedSeatDto;
}

export class ReservationPaymentSummaryDto {
  id: string;
  gatewayPaymentId: string;
  status: 'PENDING' | 'APPROVED' | 'DECLINED' | 'FAILED';
  method: string;
  pixCode?: string | null;
  reference: string;
}

export class ReservationResponseDto {
  id: string;
  status: 'PENDING' | 'PAID' | 'REFUSED';
  eventId: string;
  eventName: string;
  total: number;
  currency: string;
  seats: ReservedSeatDto[];
  tickets: IssuedTicketDto[];
  payment: ReservationPaymentSummaryDto;
  message: string;
}
