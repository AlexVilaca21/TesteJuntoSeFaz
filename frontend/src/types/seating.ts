export type SeatStatus = 'AVAILABLE' | 'SOLD';

export type Seat = {
  id: string;
  row: string;
  number: number;
  status: SeatStatus;
};

export type SeatRow = {
  row: string;
  seats: Seat[];
};

export type SeatingEvent = {
  id: string;
  name: string;
  imageUrl?: string;
  startDate?: string;
  startTime?: string;
  venueName?: string;
  venueCity?: string;
  venueStateCode?: string;
  currency: string;
  unitPrice: number;
};

export type EventSeating = {
  event: SeatingEvent;
  rows: SeatRow[];
  availableCount: number;
};
