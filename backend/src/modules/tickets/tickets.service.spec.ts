import { TicketStatus } from '@prisma/client';

jest.mock('modules/prisma/prisma', () => ({
  prisma: {
    ticket: {
      findUnique: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      findMany: jest.fn(),
      updateMany: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

jest.mock('modules/events/seating-live.service', () => ({
  seatingLiveService: { notify: jest.fn() },
}));

jest.mock('config/env', () => ({
  env: {
    ticketQrSecret: 'test-qr-secret-for-specs',
    jwtSecret: 'test-jwt',
  },
}));

import { prisma } from 'modules/prisma/prisma';
import { AppError } from 'shared/http/app-error';
import { qrCodeService } from './qr-code.service';
import { ticketsService } from './tickets.service';

const mockPrisma = prisma as unknown as {
  ticket: {
    findUnique: jest.Mock;
    findMany: jest.Mock;
    updateMany: jest.Mock;
  };
};

function buildTicket(overrides: Record<string, unknown> = {}) {
  return {
    id: 'ticket-1',
    code: 'ABC123DEF456',
    shareToken: 'a'.repeat(32),
    status: TicketStatus.VALID,
    usedAt: null,
    cancelledAt: null,
    userId: 'user-1',
    reservationId: 'res-1',
    seatId: 'seat-1',
    seatRow: 'A',
    seatNumber: 1,
    createdAt: new Date('2026-01-01T12:00:00.000Z'),
    seat: { id: 'seat-1', row: 'A', number: 1 },
    user: { name: 'Cliente Ana' },
    reservation: {
      event: {
        ticketmasterId: 'seed-abertura-lugarcerto',
        name: 'Abertura LugarCerto — Noite no Galpão',
        imageUrl: null,
        startDate: '2026-09-18',
        startTime: '21:00:00',
        venueName: 'Galpão LugarCerto',
        venueCity: 'São Paulo',
        venueStateCode: 'SP',
      },
    },
    ...overrides,
  };
}

describe('TicketsService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findByShareToken (compartilhamento público)', () => {
    it('retorna só dados de exibição, sem QR/código/shareToken', async () => {
      mockPrisma.ticket.findUnique.mockResolvedValue(buildTicket());

      const shared = await ticketsService.findByShareToken('a'.repeat(32));

      expect(shared).toEqual({
        status: 'VALID',
        holderName: 'Cliente Ana',
        event: expect.objectContaining({
          id: 'seed-abertura-lugarcerto',
          name: 'Abertura LugarCerto — Noite no Galpão',
          startDate: '2026-09-18',
          venueCity: 'São Paulo',
        }),
        seat: { row: 'A', number: 1 },
        createdAt: '2026-01-01T12:00:00.000Z',
      });

      expect(shared).not.toHaveProperty('qrPayload');
      expect(shared).not.toHaveProperty('qrImage');
      expect(shared).not.toHaveProperty('code');
      expect(shared).not.toHaveProperty('shareToken');
    });

    it('lança 404 para token inexistente', async () => {
      mockPrisma.ticket.findUnique.mockResolvedValue(null);

      await expect(
        ticketsService.findByShareToken('b'.repeat(32)),
      ).rejects.toBeInstanceOf(AppError);
    });
  });

  describe('share (autorização)', () => {
    it('bloqueia quem não é o dono', async () => {
      mockPrisma.ticket.findUnique.mockResolvedValue(
        buildTicket({ userId: 'outro-user' }),
      );

      await expect(
        ticketsService.share('ticket-1', 'user-1'),
      ).rejects.toMatchObject({ status: 403 });
    });

    it('devolve shareToken apenas para o dono com ingresso válido', async () => {
      mockPrisma.ticket.findUnique.mockResolvedValue(buildTicket());

      await expect(
        ticketsService.share('ticket-1', 'user-1'),
      ).resolves.toEqual({ shareToken: 'a'.repeat(32) });
    });
  });

  describe('findOne (autorização do QR)', () => {
    it('dono CLIENT recebe QR assinado', async () => {
      mockPrisma.ticket.findUnique.mockResolvedValue(buildTicket());

      const dto = await ticketsService.findOne('ticket-1', {
        id: 'user-1',
        name: 'Ana',
        email: 'ana@test.dev',
        role: 'CLIENT',
      });

      expect(dto).toHaveProperty('qrPayload');
      expect(dto).toHaveProperty('qrImage');
      expect((dto as { qrPayload: string }).qrPayload).toContain('.');
    });

    it('GATE não recebe QR assinado no GET por id', async () => {
      mockPrisma.ticket.findUnique.mockResolvedValue(buildTicket());

      const dto = await ticketsService.findOne('ticket-1', {
        id: 'gate-1',
        name: 'Portaria',
        email: 'gate@test.dev',
        role: 'GATE',
      });

      expect(dto).not.toHaveProperty('qrPayload');
      expect(dto).not.toHaveProperty('qrImage');
      expect(dto).toMatchObject({
        id: 'ticket-1',
        holderName: 'Cliente Ana',
        seat: { row: 'A', number: 1 },
      });
    });

    it('outro CLIENT não acessa ingresso alheio', async () => {
      mockPrisma.ticket.findUnique.mockResolvedValue(buildTicket());

      await expect(
        ticketsService.findOne('ticket-1', {
          id: 'intruso',
          name: 'Intruso',
          email: 'x@test.dev',
          role: 'CLIENT',
        }),
      ).rejects.toMatchObject({ status: 403 });
    });
  });

  describe('validate (portaria)', () => {
    it('aceita QR assinado válido e marca como usado sem devolver QR', async () => {
      const ticket = buildTicket();
      const qrPayload = qrCodeService.sign(ticket.code);

      mockPrisma.ticket.findUnique
        .mockResolvedValueOnce(ticket)
        .mockResolvedValueOnce({
          ...ticket,
          status: TicketStatus.USED,
          usedAt: new Date('2026-01-01T13:00:00.000Z'),
        });
      mockPrisma.ticket.updateMany.mockResolvedValue({ count: 1 });

      const result = await ticketsService.validate({
        qrPayload,
        eventId: 'seed-abertura-lugarcerto',
      });

      expect(result.result).toBe('VALID');
      expect(result.ticket).toBeDefined();
      expect(result.ticket).not.toHaveProperty('qrPayload');
      expect(result.ticket).not.toHaveProperty('qrImage');
      expect(mockPrisma.ticket.updateMany).toHaveBeenCalled();
    });

    it('rejeita QR com assinatura inválida', async () => {
      const result = await ticketsService.validate({
        qrPayload: 'ABC123DEF456.assinatura-falsa',
      });

      expect(result.result).toBe('INVALID');
      expect(mockPrisma.ticket.findUnique).not.toHaveBeenCalled();
    });

    it('detecta ingresso já utilizado', async () => {
      mockPrisma.ticket.findUnique.mockResolvedValue(
        buildTicket({
          status: TicketStatus.USED,
          usedAt: new Date('2026-01-01T12:30:00.000Z'),
        }),
      );

      const result = await ticketsService.validate({
        code: 'ABC123DEF456',
      });

      expect(result.result).toBe('ALREADY_USED');
    });

    it('detecta evento errado', async () => {
      mockPrisma.ticket.findUnique.mockResolvedValue(buildTicket());

      const result = await ticketsService.validate({
        code: 'ABC123DEF456',
        eventId: 'outro-evento',
      });

      expect(result.result).toBe('WRONG_EVENT');
    });
  });
});
