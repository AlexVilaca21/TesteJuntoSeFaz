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
import { seatingLiveService } from 'modules/events/seating-live.service';
import { ticketsService } from 'modules/tickets/tickets.service';
import { AppError } from 'shared/http/app-error';
import { paymentsService } from './payments.service';

const mockPrisma = prisma as unknown as {
  payment: {
    findFirst: jest.Mock;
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
    gatewayPayload: { metadata: { seatIds: ['seat-1'] } },
    createdAt: new Date('2026-01-01T12:00:00.000Z'),
    updatedAt: new Date('2026-01-01T12:00:00.000Z'),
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
    ...overrides,
  };
}

describe('PaymentsService webhook', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) =>
      fn({
        payment: { update: mockPrisma.payment.update },
        reservation: { update: mockPrisma.reservation.update },
        seat: {
          updateMany: mockPrisma.seat.updateMany,
        },
      }),
    );
  });

  it('exige id ou reference', async () => {
    await expect(
      paymentsService.handleWebhook({ status: 'approved' }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it('retorna 404 quando pagamento não existe', async () => {
    mockPrisma.payment.findFirst.mockResolvedValue(null);

    await expect(
      paymentsService.handleWebhook({
        id: 'gw-missing',
        status: 'approved',
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('aprova via webhook, vende assentos e notifica mapa', async () => {
    const pending = buildPayment();
    const approved = buildPayment({
      status: PaymentStatus.APPROVED,
      reservation: {
        ...pending.reservation,
        status: 'PAID',
        seats: [{ id: 'seat-1', row: 'A', number: 1 }],
        tickets: [
          {
            id: 't1',
            code: 'CODE1',
            shareToken: 'share',
            seatId: 'seat-1',
            seatRow: 'A',
            seatNumber: 1,
          },
        ],
      },
    });

    mockPrisma.payment.findFirst.mockResolvedValue(pending);
    mockPrisma.seat.findMany.mockResolvedValue([
      { id: 'seat-1', row: 'A', number: 1, eventId: 'evt-db-1' },
    ]);
    mockPrisma.seat.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma.payment.findUnique.mockResolvedValue(approved);
    (ticketsService.createForSeats as jest.Mock).mockResolvedValue([
      {
        id: 't1',
        code: 'CODE1',
        shareToken: 'share',
        seatId: 'seat-1',
        seatRow: 'A',
        seatNumber: 1,
      },
    ]);

    const result = await paymentsService.handleWebhook({
      id: 'gw-1',
      reference: 'reservation-event-user-1',
      status: 'approved',
    });

    expect(result.status).toBe('APPROVED');
    expect(result.reservationStatus).toBe('PAID');
    expect(mockPrisma.seat.updateMany).toHaveBeenCalled();
    expect(ticketsService.createForSeats).toHaveBeenCalled();
    expect(seatingLiveService.notify).toHaveBeenCalledWith('tm-1');
  });

  it('recusa via webhook sem emitir ingresso', async () => {
    const pending = buildPayment();
    const declined = buildPayment({
      status: PaymentStatus.DECLINED,
      reservation: {
        ...pending.reservation,
        status: 'REFUSED',
        seats: [{ id: 'seat-1', row: 'A', number: 1 }],
      },
    });

    mockPrisma.payment.findFirst.mockResolvedValue(pending);
    mockPrisma.payment.findUnique.mockResolvedValue(declined);

    const result = await paymentsService.handleWebhook({
      reference: 'reservation-event-user-1',
      status: 'declined',
    });

    expect(result.status).toBe('DECLINED');
    expect(ticketsService.createForSeats).not.toHaveBeenCalled();
    expect(seatingLiveService.notify).not.toHaveBeenCalled();
  });
});
