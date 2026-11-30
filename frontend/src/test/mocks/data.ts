import type { AuthResponse, AuthUser } from '@/types/auth';
import type { EventSummary } from '@/types/event';
import type { PaymentResponse } from '@/types/payment';
import type { MyTicket, SharedTicket } from '@/types/ticket';
import type { GateEvent, ValidateTicketResult } from '@/types/gate';
import type { OrganizerEvent } from '@/types/organizer';
import type { EventSeating } from '@/types/seating';

export const mockClient: AuthUser = {
  id: 'user-client-1',
  name: 'Cliente Ana',
  email: 'cliente@lugarcerto.dev',
  role: 'CLIENT',
};

export const mockOrganizer: AuthUser = {
  id: 'user-org-1',
  name: 'Organizador',
  email: 'organizador@lugarcerto.dev',
  role: 'ORGANIZER',
};

export const mockGateUser: AuthUser = {
  id: 'user-gate-1',
  name: 'Portaria',
  email: 'portaria@lugarcerto.dev',
  role: 'GATE',
};

export const mockAuthResponse: AuthResponse = {
  accessToken: 'mock.jwt.token',
  tokenType: 'Bearer',
  expiresIn: '7d',
  user: mockClient,
};

export const mockCatalogEvent: EventSummary = {
  id: 'seed-abertura-lugarcerto',
  name: 'Abertura LugarCerto — Noite no Galpão',
  imageUrl: undefined,
  startDate: '2026-09-18',
  startTime: '21:00:00',
  status: 'published',
  venue: {
    id: 'venue-1',
    name: 'Galpão LugarCerto',
    city: 'São Paulo',
    stateCode: 'SP',
  },
  priceRanges: [
    { type: 'standard', currency: 'BRL', min: 90, max: 90 },
  ],
  attractions: ['LugarCerto'],
};

export const mockSeating: EventSeating = {
  event: {
    id: 'seed-abertura-lugarcerto',
    name: 'Abertura LugarCerto — Noite no Galpão',
    startDate: '2026-09-18',
    startTime: '21:00:00',
    venueName: 'Galpão LugarCerto',
    venueCity: 'São Paulo',
    venueStateCode: 'SP',
    unitPrice: 90,
    currency: 'BRL',
  },
  availableCount: 2,
  rows: [
    {
      row: 'A',
      seats: [
        { id: 'seat-1', row: 'A', number: 1, status: 'AVAILABLE' },
        { id: 'seat-2', row: 'A', number: 2, status: 'AVAILABLE' },
        { id: 'seat-3', row: 'A', number: 3, status: 'SOLD' },
      ],
    },
  ],
};

export const mockPaymentApproved: PaymentResponse = {
  id: 'pay-1',
  gatewayPaymentId: 'gw-1',
  reservationId: 'res-1',
  status: 'APPROVED',
  reservationStatus: 'PAID',
  amount: 180,
  currency: 'BRL',
  method: 'pix',
  reference: 'reservation-seed-abertura-lugarcerto-user-1',
  pixCode: 'PIX-MOCK',
  environment: 'staging',
  simulated: true,
  eventId: 'seed-abertura-lugarcerto',
  eventName: 'Abertura LugarCerto — Noite no Galpão',
  seats: [
    { id: 'seat-1', row: 'A', number: 1 },
    { id: 'seat-2', row: 'A', number: 2 },
  ],
  tickets: [
    {
      id: 't1',
      code: 'ABC123DEF456',
      qrPayload: 'ABC123DEF456.signed',
      qrImage: 'data:image/png;base64,xx',
      shareToken: 'a'.repeat(32),
      seat: { id: 'seat-1', row: 'A', number: 1 },
    },
  ],
  message: 'Pagamento aprovado pelo gateway. Seus ingressos foram gerados.',
  createdAt: '2026-01-01T12:00:00.000Z',
  updatedAt: '2026-01-01T12:00:00.000Z',
};

export const mockMyTicket: MyTicket = {
  id: 't1',
  code: 'ABC123DEF456',
  status: 'VALID',
  qrPayload: 'ABC123DEF456.signed',
  qrImage: 'data:image/png;base64,xx',
  shareToken: 'a'.repeat(32),
  createdAt: '2026-01-01T12:00:00.000Z',
  event: {
    id: 'seed-abertura-lugarcerto',
    name: 'Abertura LugarCerto — Noite no Galpão',
    startDate: '2026-09-18',
    startTime: '21:00:00',
    venueName: 'Galpão LugarCerto',
    venueCity: 'São Paulo',
    venueStateCode: 'SP',
  },
  seat: { id: 'seat-1', row: 'A', number: 1 },
};

export const mockSharedTicket: SharedTicket = {
  status: 'VALID',
  holderName: 'Cliente Ana',
  createdAt: '2026-01-01T12:00:00.000Z',
  event: mockMyTicket.event,
  seat: { row: 'A', number: 1 },
};

export const mockOrganizerEvent: OrganizerEvent = {
  id: 'seed-abertura-lugarcerto',
  name: 'Abertura LugarCerto — Noite no Galpão',
  startDate: '2026-09-18',
  startTime: '21:00:00',
  venueName: 'Galpão LugarCerto',
  venueCity: 'São Paulo',
  venueStateCode: 'SP',
  currency: 'BRL',
  unitPrice: 90,
  capacity: 96,
  availableCount: 94,
  soldCount: 2,
};

export const mockGateEvent: GateEvent = {
  id: 'seed-abertura-lugarcerto',
  name: 'Abertura LugarCerto — Noite no Galpão',
  startDate: '2026-09-18',
  startTime: '21:00:00',
  venueName: 'Galpão LugarCerto',
  venueCity: 'São Paulo',
  venueStateCode: 'SP',
  validCount: 2,
  usedCount: 0,
};

export const mockValidateOk: ValidateTicketResult = {
  result: 'VALID',
  message: 'Ingresso validado com sucesso.',
  ticket: {
    id: 't1',
    status: 'USED',
    holderName: 'Cliente Ana',
    event: { id: 'seed-abertura-lugarcerto', name: 'Abertura LugarCerto' },
    seat: { id: 'seat-1', row: 'A', number: 1 },
  },
};
