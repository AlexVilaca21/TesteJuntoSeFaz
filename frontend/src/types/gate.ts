export type GateEvent = {
  id: string;
  name: string;
  startDate?: string;
  startTime?: string;
  venueName?: string;
  venueCity?: string;
  venueStateCode?: string;
  validCount: number;
  usedCount: number;
};

export type ValidateTicketPayload = {
  qrPayload?: string;
  code?: string;
  eventId?: string;
};

export type ValidateTicketResult = {
  result: 'VALID' | 'INVALID' | 'ALREADY_USED' | 'WRONG_EVENT';
  message: string;
  usedAt?: string;
  ticket?: {
    id: string;
    status: string;
    holderName?: string;
    event: { id: string; name: string };
    seat: { id: string; row: string; number: number };
  };
};
