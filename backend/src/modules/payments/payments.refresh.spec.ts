jest.mock('modules/prisma/prisma', () => ({
  prisma: {
    payment: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    reservation: {
      update: jest.fn(),
    },
    seat: {
      findMany: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

jest.mock('modules/events/seating-live.service', () => ({
  seatingLiveService: { notify: jest.fn() },
}));

jest.mock('modules/service/juntosefaz/juntosefaz.service', () => ({
  juntosSeFazService: {
    createPayment: jest.fn(),
    getPayment: jest.fn(),
    approvePayment: jest.fn(),
    declinePayment: jest.fn(),
  },
}));

jest.mock('modules/tickets/tickets.service', () => ({
  ticketsService: {
    createForSeats: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('modules/tickets/qr-code.service', () => ({
  qrCodeService: {
    sign: jest.fn((code: string) => `signed:${code}`),
    toDataUrl: jest.fn(async () => 'data:image/png;base64,xx'),
  },
}));

jest.mock('config/env', () => ({
  env: {
    ticketQrSecret: 'test-qr-secret',
    jwtSecret: 'test-jwt',
    juntosSeFazToken: 'token',
    webhookSecret: 'whsec',
  },
}));

import { PaymentStatus } from '@prisma/client';
import { prisma } from 'modules/prisma/prisma';
import { juntosSeFazService } from 'modules/service/juntosefaz/juntosefaz.service';
import { ticketsService } from 'modules/tickets/tickets.service';
import { paymentsService } from './payments.service';

const mockPrisma = prisma as unknown as {
  payment: {
    findUnique: jest.Mock;
    update: jest.Mock;
  };
  reservation: { update: jest.Mock };
  seat: { findMany: jest.Mock; updateMany: jest.Mock };
  $transaction: jest.Mock;
};

function buildPayment(overrides: Record<string, unknown> = {}) {
  return {
    id: 'pay-1',
    gatewayPaymentId: 'gw-1',
    reservationId: 'res-1',
    userId: 'user-1',
    amount: 180,
    currency: 'BRL',
    method: 'pix',
    status: PaymentStatus.PENDING,
    reference: 'reservation-event-user-1',
    pixCode: 'PIX123',
    environment: 'staging',
    simulated: true,
    gatewayPayload: {
      id: 'gw-1',
      status: 'pending',
      metadata: { seatIds: ['seat-1', 'seat-2'], eventId: 'tm-1', userId: 'user-1' },
    },
    createdAt: new Date('2026-01-01T12:00:00.000Z'),
    updatedAt: new Date('2026-01-01T12:00:00.000Z'),
    reservation: {
      id: 'res-1',
      status: 'PENDING',
      seats: [
        { id: 'seat-1', row: 'A', number: 1 },
        { id: 'seat-2', row: 'A', number: 2 },
      ],
      tickets: [],
      event: {
        id: 'evt-db-1',
        ticketmasterId: 'tm-1',
        name: 'Show Teste',
      },
    },
    ...overrides,
  };
}

describe('PaymentsService refresh / aprovação (relatório)', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) =>
      fn({
        payment: { update: mockPrisma.payment.update },
        reservation: { update: mockPrisma.reservation.update },
        seat: { updateMany: mockPrisma.seat.updateMany },
      }),
    );
  });

  it('após aprovado, consulta pending no sandbox não rebaixa o status nem apaga ingressos', async () => {
    const approved = buildPayment({
      status: PaymentStatus.APPROVED,
      reservation: {
        id: 'res-1',
        status: 'PAID',
        seats: [
          { id: 'seat-1', row: 'A', number: 1 },
          { id: 'seat-2', row: 'A', number: 2 },
        ],
        tickets: [
          {
            id: 't1',
            code: 'CODE1',
            shareToken: 'share1',
            seatId: 'seat-1',
            seatRow: 'A',
            seatNumber: 1,
          },
          {
            id: 't2',
            code: 'CODE2',
            shareToken: 'share2',
            seatId: 'seat-2',
            seatRow: 'A',
            seatNumber: 2,
          },
        ],
        event: {
          id: 'evt-db-1',
          ticketmasterId: 'tm-1',
          name: 'Show Teste',
        },
      },
    });

    mockPrisma.payment.findUnique.mockResolvedValue(approved);
    (juntosSeFazService.getPayment as jest.Mock).mockResolvedValue({
      id: 'gw-1',
      status: 'pending',
    });

    const result = await paymentsService.refreshFromGateway('user-1', 'pay-1');

    expect(result.status).toBe('APPROVED');
    expect(result.tickets).toHaveLength(2);
    expect(result.tickets.map((ticket) => ticket.id)).toEqual(['t1', 't2']);
    expect(ticketsService.createForSeats).not.toHaveBeenCalled();
    expect(mockPrisma.payment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.not.objectContaining({ status: PaymentStatus.PENDING }),
      }),
    );
  });

  it('pendente + consulta sem metadata + approve emite 2 ingressos pelos seatIds locais', async () => {
    const pending = buildPayment({
      gatewayPayload: {
        id: 'gw-1',
        status: 'pending',
        metadata: { seatIds: ['seat-1', 'seat-2'], eventId: 'tm-1' },
      },
      reservation: {
        id: 'res-1',
        status: 'PENDING',
        seats: [],
        tickets: [],
        event: {
          id: 'evt-db-1',
          ticketmasterId: 'tm-1',
          name: 'Show Teste',
        },
      },
    });

    const afterRefresh = buildPayment({
      gatewayPayload: {
        id: 'gw-1',
        status: 'pending',
        // metadata preservada pelo merge
        metadata: { seatIds: ['seat-1', 'seat-2'], eventId: 'tm-1' },
      },
      reservation: {
        id: 'res-1',
        status: 'PENDING',
        seats: [],
        tickets: [],
        event: {
          id: 'evt-db-1',
          ticketmasterId: 'tm-1',
          name: 'Show Teste',
        },
      },
    });

    const approved = buildPayment({
      status: PaymentStatus.APPROVED,
      gatewayPayload: {
        id: 'gw-1',
        status: 'approved',
        metadata: { seatIds: ['seat-1', 'seat-2'], eventId: 'tm-1' },
      },
      reservation: {
        id: 'res-1',
        status: 'PAID',
        seats: [
          { id: 'seat-1', row: 'A', number: 1 },
          { id: 'seat-2', row: 'A', number: 2 },
        ],
        tickets: [
          {
            id: 't1',
            code: 'CODE1',
            shareToken: 'share1',
            seatId: 'seat-1',
            seatRow: 'A',
            seatNumber: 1,
          },
          {
            id: 't2',
            code: 'CODE2',
            shareToken: 'share2',
            seatId: 'seat-2',
            seatRow: 'A',
            seatNumber: 2,
          },
        ],
        event: {
          id: 'evt-db-1',
          ticketmasterId: 'tm-1',
          name: 'Show Teste',
        },
      },
    });

    const seatsFromMeta = [
      { id: 'seat-1', row: 'A', number: 1, eventId: 'evt-db-1' },
      { id: 'seat-2', row: 'A', number: 2, eventId: 'evt-db-1' },
    ];

    mockPrisma.payment.findUnique
      .mockResolvedValueOnce(pending)
      .mockResolvedValueOnce(afterRefresh)
      .mockResolvedValueOnce(afterRefresh)
      .mockResolvedValueOnce(approved)
      .mockResolvedValueOnce(approved)
      .mockResolvedValueOnce(approved);

    mockPrisma.seat.findMany.mockResolvedValue(seatsFromMeta);
    mockPrisma.seat.updateMany.mockResolvedValue({ count: 2 });
    (ticketsService.createForSeats as jest.Mock).mockResolvedValue([
      {
        id: 't1',
        code: 'CODE1',
        shareToken: 'share1',
        seatId: 'seat-1',
        seatRow: 'A',
        seatNumber: 1,
      },
      {
        id: 't2',
        code: 'CODE2',
        shareToken: 'share2',
        seatId: 'seat-2',
        seatRow: 'A',
        seatNumber: 2,
      },
    ]);
    (juntosSeFazService.getPayment as jest.Mock).mockResolvedValue({
      id: 'gw-1',
      status: 'pending',
      // sandbox: sem metadata de assentos
    });
    (juntosSeFazService.approvePayment as jest.Mock).mockResolvedValue({
      id: 'gw-1',
      status: 'approved',
    });

    await paymentsService.refreshFromGateway('user-1', 'pay-1');

    const updateAfterRefresh = mockPrisma.payment.update.mock.calls[0][0];
    expect(updateAfterRefresh.data.gatewayPayload.metadata.seatIds).toEqual([
      'seat-1',
      'seat-2',
    ]);
    expect(updateAfterRefresh.data.status).toBe(PaymentStatus.PENDING);

    const firstApprove = await paymentsService.approveSandbox('user-1', 'pay-1');
    expect(firstApprove.status).toBe('APPROVED');
    expect(ticketsService.createForSeats).toHaveBeenCalledTimes(1);
    expect(mockPrisma.seat.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'SOLD' }),
      }),
    );

    // Segunda aprovação: idempotente, mesmos ingressos, sem reemitir
    const secondApprove = await paymentsService.approveSandbox('user-1', 'pay-1');
    expect(secondApprove.status).toBe('APPROVED');
    expect(secondApprove.tickets).toHaveLength(2);
    expect(secondApprove.tickets.map((ticket) => ticket.id)).toEqual(['t1', 't2']);
    expect(ticketsService.createForSeats).toHaveBeenCalledTimes(1);
  });
});
