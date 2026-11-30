export type TicketEventInfo = {
  id: string;
  name: string;
  imageUrl?: string;
  startDate?: string;
  startTime?: string;
  venueName?: string;
  venueCity?: string;
  venueStateCode?: string;
};

export type MyTicket = {
  id: string;
  code: string;
  status: 'VALID' | 'USED' | 'CANCELLED';
  qrPayload: string;
  qrImage: string;
  shareToken: string;
  usedAt?: string;
  cancelledAt?: string;
  createdAt: string;
  event: TicketEventInfo;
  seat: {
    id: string;
    row: string;
    number: number;
  };
};

/** DTO público — sem QR, código ou shareToken. */
export type SharedTicket = {
  status: 'VALID' | 'USED' | 'CANCELLED';
  holderName: string;
  event: TicketEventInfo;
  seat: {
    row: string;
    number: number;
  };
  createdAt: string;
};
