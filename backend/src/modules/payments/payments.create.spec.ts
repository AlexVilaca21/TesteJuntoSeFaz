jest.mock('modules/prisma/prisma', () => ({
  prisma: {
    publishedEvent: { findUnique: jest.fn() },
    seat: { findMany: jest.fn(), updateMany: jest.fn() },
    reservation: { create: jest.fn() },
    payment: { create: jest.fn(), findUnique: jest.fn(), findFirst: jest.fn() },
    $transaction: jest.fn(),
  },
}));

jest.mock('modules/events/seating-live.service', () => ({
  seatingLiveService: { notify: jest.fn() },
}));

jest.mock('modules/service/juntosefaz/juntosefaz.service', () => ({
  juntosSeFazService: {
    createPayment: jest.fn(),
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

jest.mock('modules/users/users.service', () => ({
  usersService: {
    findByIdOrThrow: jest.fn(),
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
import { juntosSeFazService } from 'modules/service/juntosefaz/juntosefaz.service';
import { ticketsService } from 'modules/tickets/tickets.service';
import { usersService } from 'modules/users/users.service';
import { SandboxPaymentStatusDto } from './dto/create-payment.dto';
import { paymentsService } from './payments.service';

const mockPrisma = prisma as unknown as {
  publishedEvent: { findUnique: jest.Mock };
  seat: { findMany: jest.Mock; updateMany: jest.Mock };
  payment: { findUnique: jest.Mock; findFirst: jest.Mock };
  $transaction: jest.Mock;
};

describe('PaymentsService create + simulateWebhook', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    (usersService.findByIdOrThrow as jest.Mock).mockResolvedValue({
      id: 'user-1',
      name: 'Cliente',
      email: 'cliente@lugarcerto.dev',
    });
  });

  it('falha se evento não está no cartaz', async () => {
    mockPrisma.publishedEvent.findUnique.mockResolvedValue(null);

    await expect(
      paymentsService.create('user-1', {
        eventId: 'missing',
        seatIds: ['s1'],
        status: SandboxPaymentStatusDto.APPROVED,
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('cria pagamento aprovado, vende assentos e emite ingressos', async () => {
    const event = {
      id: 'evt-db',
      ticketmasterId: 'seed-abertura-lugarcerto',
      name: 'Abertura',
      unitPrice: 90,
      currency: 'BRL',
    };
    const seats = [{ id: 'seat-1', row: 'A', number: 1, status: 'AVAILABLE' }];

    mockPrisma.publishedEvent.findUnique.mockResolvedValue(event);
    mockPrisma.seat.findMany.mockResolvedValue(seats);
    (juntosSeFazService.createPayment as jest.Mock).mockResolvedValue({
      id: 'gw-1',
      status: 'approved',
      method: 'pix',
      pix_code: 'PIX',
      environment: 'staging',
      simulated: true,
    });

    mockPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => unknown) =>
      fn({
        reservation: {
          create: jest.fn().mockResolvedValue({
            id: 'res-1',
            status: 'PAID',
            total: 90,
            currency: 'BRL',
          }),
        },
        payment: {
          create: jest.fn().mockResolvedValue({
            id: 'pay-1',
            gatewayPaymentId: 'gw-1',
            reservationId: 'res-1',
            userId: 'user-1',
            amount: 90,
            currency: 'BRL',
            method: 'pix',
            status: PaymentStatus.APPROVED,
            reference: 'ref-1',
            pixCode: 'PIX',
            environment: 'staging',
            simulated: true,
            createdAt: new Date('2026-01-01T12:00:00.000Z'),
            updatedAt: new Date('2026-01-01T12:00:00.000Z'),
          }),
        },
        seat: {
          updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        },
      }),
    );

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

    const result = await paymentsService.create('user-1', {
      eventId: 'seed-abertura-lugarcerto',
      seatIds: ['seat-1'],
      method: 'pix' as never,
      status: SandboxPaymentStatusDto.APPROVED,
    });

    expect(result.status).toBe('APPROVED');
    expect(result.tickets).toHaveLength(1);
    expect(seatingLiveService.notify).toHaveBeenCalledWith(
      'seed-abertura-lugarcerto',
    );
  });

  it('simulateWebhook exige dono do pagamento', async () => {
    mockPrisma.payment.findUnique.mockResolvedValue({
      id: 'pay-1',
      userId: 'outro',
      gatewayPaymentId: 'gw-1',
      reference: 'ref',
      method: 'pix',
      pixCode: null,
      environment: 'staging',
      reservation: {
        event: { id: 'e', ticketmasterId: 'tm', name: 'Show' },
        seats: [],
        tickets: [],
      },
    });

    await expect(
      paymentsService.simulateWebhook('user-1', 'pay-1', 'approved'),
    ).rejects.toMatchObject({ status: 404 });
  });
});
