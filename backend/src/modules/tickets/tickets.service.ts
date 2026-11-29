import {
  Prisma,
  PublishedEvent,
  Seat,
  SeatStatus,
  Ticket,
  TicketStatus,
} from '@prisma/client';
import { AuthUser } from 'modules/auth/types/auth-user';
import { seatingLiveService } from 'modules/events/seating-live.service';
import { prisma } from 'modules/prisma/prisma';
import { AppError } from 'shared/http/app-error';
import {
  GateTicketSummaryDto,
  SharedTicketResponseDto,
  TicketResponseDto,
  ValidateTicketResponseDto,
} from './dto/ticket.dto';
import { ValidateTicketDto } from './dto/validate-ticket.dto';
import { qrCodeService } from './qr-code.service';

type TicketWithRelations = Ticket & {
  seat: Seat | null;
  user?: { name: string } | null;
  reservation: {
    event: PublishedEvent;
  };
};

class TicketsService {
  async createForSeats(
    tx: Prisma.TransactionClient,
    params: {
      userId: string;
      reservationId: string;
      seats: Seat[];
    },
  ): Promise<Ticket[]> {
    const tickets: Ticket[] = [];

    for (const seat of params.seats) {
      const ticket = await tx.ticket.create({
        data: {
          code: qrCodeService.generateCode(),
          shareToken: qrCodeService.generateShareToken(),
          userId: params.userId,
          reservationId: params.reservationId,
          seatId: seat.id,
          seatRow: seat.row,
          seatNumber: seat.number,
        },
      });

      tickets.push(ticket);
    }

    return tickets;
  }

  async listMine(userId: string): Promise<TicketResponseDto[]> {
    const tickets = await prisma.ticket.findMany({
      where: { userId },
      include: {
        seat: true,
        reservation: { include: { event: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return Promise.all(tickets.map((ticket) => this.toDto(ticket)));
  }

  async findOne(
    id: string,
    user: AuthUser,
  ): Promise<TicketResponseDto | ReturnType<TicketsService['toGateSummary']>> {
    const ticket = await this.findWithRelations(id);
    this.assertCanView(ticket, user);

    // QR assinado só para o dono autenticado.
    if (user.role === 'CLIENT' && ticket.userId === user.id) {
      return this.toDto(ticket);
    }

    return this.toGateSummary(ticket);
  }

  async findByShareToken(token: string): Promise<SharedTicketResponseDto> {
    const ticket = await prisma.ticket.findUnique({
      where: { shareToken: token },
      include: {
        seat: true,
        user: { select: { name: true } },
        reservation: { include: { event: true } },
      },
    });

    if (!ticket) {
      throw new AppError(404, 'Link de ingresso inválido');
    }

    return this.toSharedDto(ticket);
  }

  async share(id: string, userId: string): Promise<{ shareToken: string }> {
    const ticket = await prisma.ticket.findUnique({ where: { id } });

    if (!ticket) {
      throw new AppError(404, 'Ingresso não encontrado');
    }

    if (ticket.userId !== userId) {
      throw new AppError(403, 'Este ingresso não pertence a você');
    }

    if (ticket.status !== TicketStatus.VALID) {
      throw new AppError(400, 'Só é possível compartilhar um ingresso válido');
    }

    return { shareToken: ticket.shareToken };
  }

  async cancel(id: string, userId: string): Promise<TicketResponseDto> {
    const ticket = await this.findWithRelations(id);

    if (ticket.userId !== userId) {
      throw new AppError(403, 'Este ingresso não pertence a você');
    }

    if (ticket.status === TicketStatus.USED) {
      throw new AppError(
        400,
        'Ingresso já foi usado na portaria e não pode ser cancelado',
      );
    }

    if (ticket.status === TicketStatus.CANCELLED) {
      throw new AppError(400, 'Este ingresso já foi cancelado');
    }

    if (!ticket.seatId) {
      throw new AppError(409, 'Não foi possível devolver o lugar deste ingresso');
    }

    const seatId = ticket.seatId;

    const cancelled = await prisma.$transaction(async (tx) => {
      const updated = await tx.ticket.updateMany({
        where: { id: ticket.id, status: TicketStatus.VALID },
        data: {
          status: TicketStatus.CANCELLED,
          cancelledAt: new Date(),
          seatId: null,
        },
      });

      if (updated.count !== 1) {
        throw new AppError(
          409,
          'Não foi possível cancelar o ingresso. Tente novamente.',
        );
      }

      await tx.seat.update({
        where: { id: seatId },
        data: {
          status: SeatStatus.AVAILABLE,
          reservationId: null,
        },
      });

      return tx.ticket.findUniqueOrThrow({
        where: { id: ticket.id },
        include: {
          seat: true,
          reservation: { include: { event: true } },
        },
      });
    });

    void seatingLiveService.notify(cancelled.reservation.event.ticketmasterId);

    return this.toDto(cancelled);
  }

  async validate(dto: ValidateTicketDto): Promise<ValidateTicketResponseDto> {
    if (!dto.qrPayload && !dto.code) {
      throw new AppError(400, 'Informe o QR code ou o código do ingresso');
    }

    const code = this.resolveCode(dto);

    if (!code) {
      return {
        result: 'INVALID',
        message: 'Ingresso inválido',
      };
    }

    const ticket = await prisma.ticket.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        seat: true,
        user: { select: { name: true } },
        reservation: { include: { event: true } },
      },
    });

    if (!ticket) {
      return {
        result: 'INVALID',
        message: 'Ingresso inválido',
      };
    }

    if (
      dto.eventId &&
      ticket.reservation.event.ticketmasterId !== dto.eventId
    ) {
      return {
        result: 'WRONG_EVENT',
        message: 'Este ingresso é de outro evento',
      };
    }

    if (ticket.status === TicketStatus.CANCELLED) {
      return {
        result: 'INVALID',
        message: 'Este ingresso foi cancelado',
      };
    }

    if (ticket.status === TicketStatus.USED) {
      return {
        result: 'ALREADY_USED',
        message: 'Ingresso já utilizado',
        usedAt: ticket.usedAt?.toISOString(),
        ticket: this.toGateSummary(ticket),
      };
    }

    const updated = await prisma.ticket.updateMany({
      where: { id: ticket.id, status: TicketStatus.VALID },
      data: { status: TicketStatus.USED, usedAt: new Date() },
    });

    if (updated.count !== 1) {
      return {
        result: 'ALREADY_USED',
        message: 'Ingresso já utilizado',
      };
    }

    const fresh = await this.findWithRelations(ticket.id);

    return {
      result: 'VALID',
      message: 'Ingresso válido',
      ticket: this.toGateSummary(fresh),
      usedAt: fresh.usedAt?.toISOString(),
    };
  }

  /** Resposta autenticada do dono — único lugar que emite QR assinado. */
  async toDto(ticket: TicketWithRelations): Promise<TicketResponseDto> {
    const cancelled = ticket.status === TicketStatus.CANCELLED;
    const qrPayload = cancelled ? '' : qrCodeService.sign(ticket.code);
    const qrImage = cancelled
      ? ''
      : await qrCodeService.toDataUrl(qrPayload);
    const event = ticket.reservation.event;

    return {
      id: ticket.id,
      code: ticket.code,
      status: ticket.status,
      qrPayload,
      qrImage,
      shareToken: ticket.shareToken,
      usedAt: ticket.usedAt?.toISOString(),
      cancelledAt: ticket.cancelledAt?.toISOString(),
      createdAt: ticket.createdAt.toISOString(),
      event: this.toEventDto(event),
      seat: {
        id: ticket.seat?.id ?? ticket.seatId ?? '',
        row: ticket.seatRow,
        number: ticket.seatNumber,
      },
    };
  }

  /** Link público: só exibição, sem material de entrada. */
  toSharedDto(ticket: TicketWithRelations): SharedTicketResponseDto {
    return {
      status: ticket.status,
      holderName: ticket.user?.name ?? 'Titular',
      event: this.toEventDto(ticket.reservation.event),
      seat: {
        row: ticket.seatRow,
        number: ticket.seatNumber,
      },
      createdAt: ticket.createdAt.toISOString(),
    };
  }

  toGateSummary(ticket: TicketWithRelations): GateTicketSummaryDto {
    return {
      id: ticket.id,
      status: ticket.status,
      holderName: ticket.user?.name,
      event: this.toEventDto(ticket.reservation.event),
      seat: {
        id: ticket.seat?.id ?? ticket.seatId ?? '',
        row: ticket.seatRow,
        number: ticket.seatNumber,
      },
      usedAt: ticket.usedAt?.toISOString(),
    };
  }

  private toEventDto(event: PublishedEvent) {
    return {
      id: event.ticketmasterId,
      name: event.name,
      imageUrl: event.imageUrl ?? undefined,
      startDate: event.startDate ?? undefined,
      startTime: event.startTime ?? undefined,
      venueName: event.venueName ?? undefined,
      venueCity: event.venueCity ?? undefined,
      venueStateCode: event.venueStateCode ?? undefined,
    };
  }

  private resolveCode(dto: ValidateTicketDto): string | null {
    const raw = (dto.qrPayload ?? dto.code ?? '').trim();

    if (!raw) {
      return null;
    }

    if (raw.includes('.')) {
      return qrCodeService.verify(raw);
    }

    return raw.toUpperCase();
  }

  private async findWithRelations(id: string): Promise<TicketWithRelations> {
    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        seat: true,
        user: { select: { name: true } },
        reservation: { include: { event: true } },
      },
    });

    if (!ticket) {
      throw new AppError(404, 'Ingresso não encontrado');
    }

    return ticket;
  }

  private assertCanView(ticket: Ticket, user: AuthUser): void {
    if (user.role === 'GATE' || user.role === 'ORGANIZER') {
      return;
    }

    if (ticket.userId !== user.id) {
      throw new AppError(403, 'Este ingresso não pertence a você');
    }
  }
}

export const ticketsService = new TicketsService();