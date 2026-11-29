export class TicketEventDto {
  id: string;
  name: string;
  imageUrl?: string;
  startDate?: string;
  startTime?: string;
  venueName?: string;
  venueCity?: string;
  venueStateCode?: string;
}

export class TicketSeatDto {
  id: string;
  row: string;
  number: number;
}

/** DTO do dono / portaria autenticada — inclui material do QR. */
export class TicketResponseDto {
  id: string;
  code: string;
  status: 'VALID' | 'USED' | 'CANCELLED';
  qrPayload: string;
  qrImage: string;
  shareToken: string;
  usedAt?: string;
  cancelledAt?: string;
  createdAt: string;
  event: TicketEventDto;
  seat: TicketSeatDto;
}

/**
 * DTO público do link de compartilhamento.
 * Só dados de exibição — nunca qrPayload, qrImage, code ou shareToken.
 */
export class SharedTicketResponseDto {
  status: 'VALID' | 'USED' | 'CANCELLED';
  holderName: string;
  event: TicketEventDto;
  seat: {
    row: string;
    number: number;
  };
  createdAt: string;
}

/** Resumo após validação na portaria (sem reexpor QR assinado). */
export class GateTicketSummaryDto {
  id: string;
  status: 'VALID' | 'USED' | 'CANCELLED';
  holderName?: string;
  event: TicketEventDto;
  seat: TicketSeatDto;
  usedAt?: string;
}

export class ValidateTicketResponseDto {
  result: 'VALID' | 'INVALID' | 'ALREADY_USED' | 'WRONG_EVENT';
  message: string;
  usedAt?: string;
  ticket?: GateTicketSummaryDto;
}
