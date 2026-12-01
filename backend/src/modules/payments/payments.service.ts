import { Payment, PaymentStatus, Prisma } from '@prisma/client';
import { seatingLiveService } from 'modules/events/seating-live.service';
import { prisma } from 'modules/prisma/prisma';
import { juntosSeFazService } from 'modules/service/juntosefaz/juntosefaz.service';
import { GatewayPaymentResponse } from 'modules/service/juntosefaz/juntosefaz.types';
import { qrCodeService } from 'modules/tickets/qr-code.service';
import { ticketsService } from 'modules/tickets/tickets.service';
import { usersService } from 'modules/users/users.service';
import { AppError } from 'shared/http/app-error';
import {
  CreatePaymentDto,
  PaymentMethodDto,
} from './dto/create-payment.dto';
import { PaymentResponseDto } from './dto/payment-response.dto';
import { WebhookPaymentDto } from './dto/webhook-payment.dto';

function mapGatewayStatus(status: string): PaymentStatus {
  switch (status.toLowerCase()) {
    case 'approved':
      return PaymentStatus.APPROVED;
    case 'declined':
      return PaymentStatus.DECLINED;
    case 'failed':
      return PaymentStatus.FAILED;
    default:
      return PaymentStatus.PENDING;
  }
}

function reservationStatusFromPayment(
  status: PaymentStatus,
): 'PENDING' | 'PAID' | 'REFUSED' {
  if (status === PaymentStatus.APPROVED) {
    return 'PAID';
  }

  if (
    status === PaymentStatus.DECLINED ||
    status === PaymentStatus.FAILED
  ) {
    return 'REFUSED';
  }

  return 'PENDING';
}

function messageFor(status: PaymentStatus): string {
  switch (status) {
    case PaymentStatus.APPROVED:
      return 'Pagamento aprovado pelo gateway. Seus ingressos foram gerados.';
    case PaymentStatus.DECLINED:
      return 'Pagamento recusado pelo gateway. Os lugares continuam disponíveis.';
    case PaymentStatus.FAILED:
      return 'Pagamento falhou no gateway. Os lugares continuam disponíveis.';
    default:
      return 'Pagamento criado no gateway e aguardando confirmação.';
  }
}

type LocalPaymentMeta = {
  eventId?: string;
  seatIds?: string[];
  userId?: string;
};

function readPayloadMeta(payload: unknown): LocalPaymentMeta {
  if (!payload || typeof payload !== 'object') return {};
  const meta = (payload as { metadata?: unknown }).metadata;
  if (!meta || typeof meta !== 'object') return {};
  const record = meta as Record<string, unknown>;
  const seatIds = Array.isArray(record.seatIds)
    ? record.seatIds.filter((id): id is string => typeof id === 'string')
    : undefined;

  return {
    eventId: typeof record.eventId === 'string' ? record.eventId : undefined,
    userId: typeof record.userId === 'string' ? record.userId : undefined,
    seatIds,
  };
}

/** Mantém seatIds locais mesmo quando a resposta do gateway sobrescreve o payload. */
function mergeGatewayPayload(
  existing: unknown,
  incoming: GatewayPaymentResponse,
  localMeta?: LocalPaymentMeta,
): Prisma.InputJsonValue {
  const prevMeta = readPayloadMeta(existing);
  const incomingMeta = readPayloadMeta(incoming);
  const seatIds =
    localMeta?.seatIds ??
    prevMeta.seatIds ??
    incomingMeta.seatIds ??
    [];

  return {
    ...(typeof existing === 'object' && existing ? existing : {}),
    ...incoming,
    metadata: {
      ...prevMeta,
      ...incomingMeta,
      ...(localMeta ?? {}),
      seatIds,
      eventId:
        localMeta?.eventId ??
        prevMeta.eventId ??
        incomingMeta.eventId,
      userId:
        localMeta?.userId ?? prevMeta.userId ?? incomingMeta.userId,
    },
  } as Prisma.InputJsonValue;
}

/** Aprovação local não regride; recusa não sobe para aprovado por engano via refresh. */
function resolveNextStatus(
  current: PaymentStatus,
  incoming: PaymentStatus,
): PaymentStatus {
  if (current === PaymentStatus.APPROVED) {
    return PaymentStatus.APPROVED;
  }

  if (
    (current === PaymentStatus.DECLINED || current === PaymentStatus.FAILED) &&
    incoming === PaymentStatus.PENDING
  ) {
    return current;
  }

  return incoming;
}

class PaymentsService {
  async create(
    userId: string,
    dto: CreatePaymentDto,
  ): Promise<PaymentResponseDto> {
    const user = await usersService.findByIdOrThrow(userId);
    const event = await prisma.publishedEvent.findUnique({
      where: { ticketmasterId: dto.eventId },
    });

    if (!event) {
      throw new AppError(404, 'Este evento ainda não está no cartaz');
    }

    const uniqueSeatIds = [...new Set(dto.seatIds)];
    const seats = await prisma.seat.findMany({
      where: {
        id: { in: uniqueSeatIds },
        eventId: event.id,
      },
      orderBy: [{ row: 'asc' }, { number: 'asc' }],
    });

    if (seats.length !== uniqueSeatIds.length) {
      throw new AppError(404, 'Um ou mais lugares não pertencem a este evento');
    }

    const unavailable = seats.filter((seat) => seat.status !== 'AVAILABLE');
    if (unavailable.length > 0) {
      throw new AppError(
        409,
        'Um ou mais lugares já foram vendidos. Escolha outros assentos.',
      );
    }

    const amount = Number(event.unitPrice) * seats.length;
    const method = dto.method ?? PaymentMethodDto.PIX;
    const reference = `reservation-${event.ticketmasterId}-${userId.slice(0, 8)}-${Date.now()}`;

    const gatewayPayment = await juntosSeFazService.createPayment({
      amount,
      currency: event.currency,
      reference,
      method,
      description: `Ingressos — ${event.name}`,
      name: user.name,
      email: user.email,
      status: dto.status,
      metadata: {
        eventId: event.ticketmasterId,
        seatIds: uniqueSeatIds,
        userId,
      },
    });

    const paymentStatus = mapGatewayStatus(gatewayPayment.status);
    const reservationStatus = reservationStatusFromPayment(paymentStatus);

    const result = await prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.create({
        data: {
          eventId: event.id,
          userId,
          status: reservationStatus,
          total: amount,
          currency: event.currency,
        },
      });

      const localMeta: LocalPaymentMeta = {
        eventId: event.ticketmasterId,
        seatIds: uniqueSeatIds,
        userId,
      };

      const payment = await tx.payment.create({
        data: {
          gatewayPaymentId: gatewayPayment.id,
          reservationId: reservation.id,
          userId,
          amount,
          currency: event.currency,
          method,
          status: paymentStatus,
          reference,
          pixCode: gatewayPayment.pix_code ?? null,
          environment: gatewayPayment.environment ?? null,
          simulated: gatewayPayment.simulated ?? true,
          gatewayPayload: mergeGatewayPayload(
            null,
            gatewayPayment,
            localMeta,
          ),
        },
      });

      // Vincula a seleção à reserva já no pedido (ainda AVAILABLE se pendente).
      await tx.seat.updateMany({
        where: {
          id: { in: uniqueSeatIds },
          eventId: event.id,
        },
        data: {
          reservationId: reservation.id,
        },
      });

      let tickets: Awaited<ReturnType<typeof ticketsService.createForSeats>> =
        [];

      if (paymentStatus === PaymentStatus.APPROVED) {
        const updated = await tx.seat.updateMany({
          where: {
            id: { in: uniqueSeatIds },
            eventId: event.id,
            status: 'AVAILABLE',
          },
          data: {
            status: 'SOLD',
            reservationId: reservation.id,
          },
        });

        if (updated.count !== uniqueSeatIds.length) {
          throw new AppError(
            409,
            'Um ou mais lugares já foram vendidos. Escolha outros assentos.',
          );
        }

        tickets = await ticketsService.createForSeats(tx, {
          userId,
          reservationId: reservation.id,
          seats,
        });
      }

      return { reservation, payment, tickets };
    });

    if (paymentStatus === PaymentStatus.APPROVED) {
      void seatingLiveService.notify(event.ticketmasterId);
    }

    return this.toDto({
      payment: result.payment,
      eventId: event.ticketmasterId,
      eventName: event.name,
      seats: seats.map((seat) => ({
        id: seat.id,
        row: seat.row,
        number: seat.number,
      })),
      tickets: result.tickets,
      event,
    });
  }

  async listMine(userId: string): Promise<PaymentResponseDto[]> {
    const payments = await prisma.payment.findMany({
      where: { userId },
      include: {
        reservation: {
          include: {
            event: true,
            seats: { orderBy: [{ row: 'asc' }, { number: 'asc' }] },
            tickets: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return Promise.all(
      payments.map((payment) =>
        this.toDto({
          payment,
          eventId: payment.reservation.event.ticketmasterId,
          eventName: payment.reservation.event.name,
          seats: payment.reservation.seats.map((seat) => ({
            id: seat.id,
            row: seat.row,
            number: seat.number,
          })),
          tickets: payment.reservation.tickets,
          event: payment.reservation.event,
        }),
      ),
    );
  }

  async getById(userId: string, paymentId: string): Promise<PaymentResponseDto> {
    const payment = await this.findOwnedPayment(userId, paymentId);
    return this.buildDtoFromLocal(payment);
  }

  /** Consulta o gateway e atualiza o status local; confirma ingressos se aprovado. */
  async refreshFromGateway(
    userId: string,
    paymentId: string,
  ): Promise<PaymentResponseDto> {
    const payment = await this.findOwnedPayment(userId, paymentId);
    const gatewayPayment = await juntosSeFazService.getPayment(
      payment.gatewayPaymentId,
    );

    return this.applyGatewayResult(payment, gatewayPayment);
  }

  async approveSandbox(
    userId: string,
    paymentId: string,
  ): Promise<PaymentResponseDto> {
    const payment = await this.findOwnedPayment(userId, paymentId);

    if (payment.status === PaymentStatus.APPROVED) {
      return this.buildDtoFromLocal(payment);
    }

    const gatewayPayment = await juntosSeFazService.approvePayment(
      payment.gatewayPaymentId,
    );

    return this.applyGatewayResult(payment, {
      ...gatewayPayment,
      status: gatewayPayment.status || 'approved',
    });
  }

  async declineSandbox(
    userId: string,
    paymentId: string,
  ): Promise<PaymentResponseDto> {
    const payment = await this.findOwnedPayment(userId, paymentId);

    if (
      payment.status === PaymentStatus.DECLINED ||
      payment.status === PaymentStatus.FAILED
    ) {
      return this.buildDtoFromLocal(payment);
    }

    if (payment.status === PaymentStatus.APPROVED) {
      throw new AppError(409, 'Pagamento já aprovado não pode ser recusado.');
    }

    const gatewayPayment = await juntosSeFazService.declinePayment(
      payment.gatewayPaymentId,
    );

    return this.applyGatewayResult(payment, {
      ...gatewayPayment,
      status: gatewayPayment.status || 'declined',
    });
  }

  /**
   * Recebe notificação estilo webhook do gateway e sincroniza o pagamento local.
   * Identifica por `id` (gatewayPaymentId) ou `reference`.
   */
  async handleWebhook(dto: WebhookPaymentDto): Promise<PaymentResponseDto> {
    if (!dto.id && !dto.reference) {
      throw new AppError(
        400,
        'Informe id (gatewayPaymentId) ou reference no webhook',
      );
    }

    const payment = await this.findPaymentForWebhook(dto);

    return this.applyGatewayResult(payment, {
      id: dto.id ?? payment.gatewayPaymentId,
      status: dto.status,
      method: dto.method ?? payment.method,
      reference: dto.reference ?? payment.reference,
      pix_code: dto.pix_code ?? payment.pixCode ?? undefined,
      environment: dto.environment ?? payment.environment ?? 'staging',
      simulated: dto.simulated ?? true,
    });
  }

  /**
   * Atalho de sandbox: o cliente autenticado simula o webhook do gateway
   * (já que o staging da Juntos Se Faz não dispara callback real).
   */
  async simulateWebhook(
    userId: string,
    paymentId: string,
    status: 'approved' | 'declined' | 'failed' | 'pending' = 'approved',
  ): Promise<PaymentResponseDto> {
    const payment = await this.findOwnedPayment(userId, paymentId);

    return this.handleWebhook({
      id: payment.gatewayPaymentId,
      reference: payment.reference,
      status,
      method: payment.method,
      pix_code: payment.pixCode ?? undefined,
      environment: payment.environment ?? 'staging',
      simulated: true,
    });
  }

  private async findPaymentForWebhook(dto: WebhookPaymentDto) {
    const payment = await prisma.payment.findFirst({
      where: {
        OR: [
          ...(dto.id ? [{ gatewayPaymentId: dto.id }] : []),
          ...(dto.reference ? [{ reference: dto.reference }] : []),
        ],
      },
      include: {
        reservation: {
          include: {
            event: true,
            seats: { orderBy: [{ row: 'asc' }, { number: 'asc' }] },
            tickets: true,
          },
        },
      },
    });

    if (!payment) {
      throw new AppError(404, 'Pagamento do webhook não encontrado');
    }

    return payment;
  }

  private async findOwnedPayment(userId: string, paymentId: string) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        reservation: {
          include: {
            event: true,
            seats: { orderBy: [{ row: 'asc' }, { number: 'asc' }] },
            tickets: true,
          },
        },
      },
    });

    if (!payment || payment.userId !== userId) {
      throw new AppError(404, 'Pagamento não encontrado');
    }

    return payment;
  }

  private async applyGatewayResult(
    payment: Awaited<ReturnType<typeof this.findOwnedPayment>>,
    gatewayPayment: GatewayPaymentResponse,
  ): Promise<PaymentResponseDto> {
    const mappedStatus = mapGatewayStatus(gatewayPayment.status);
    const nextStatus = resolveNextStatus(payment.status, mappedStatus);
    const event = payment.reservation.event;
    const mergedPayload = mergeGatewayPayload(
      payment.gatewayPayload,
      gatewayPayment,
    );

    // Já aprovado: consulta genérica (ex.: sandbox pending) não rebaixa nem reprocessa.
    if (payment.status === PaymentStatus.APPROVED) {
      if (mappedStatus !== PaymentStatus.APPROVED) {
        await prisma.payment.update({
          where: { id: payment.id },
          data: {
            pixCode: gatewayPayment.pix_code ?? payment.pixCode,
            environment: gatewayPayment.environment ?? payment.environment,
            simulated: gatewayPayment.simulated ?? payment.simulated,
            gatewayPayload: mergedPayload,
          },
        });
      }
      const refreshed = await this.findOwnedPayment(payment.userId, payment.id);
      return this.buildDtoFromLocal(refreshed);
    }

    if (nextStatus === PaymentStatus.APPROVED) {
      let seats = payment.reservation.seats;
      const seatIdsFromMeta = readPayloadMeta(mergedPayload).seatIds ?? [];

      if (seats.length === 0) {
        seats = await prisma.seat.findMany({
          where: {
            id: { in: seatIdsFromMeta },
            eventId: event.id,
          },
          orderBy: [{ row: 'asc' }, { number: 'asc' }],
        });
      }

      const expectedSeatIds =
        seats.length > 0 ? seats.map((seat) => seat.id) : seatIdsFromMeta;

      if (
        payment.reservation.tickets.length === 0 &&
        expectedSeatIds.length === 0
      ) {
        throw new AppError(
          409,
          'Não foi possível confirmar os assentos deste pagamento.',
        );
      }

      if (seats.length === 0 && expectedSeatIds.length > 0) {
        throw new AppError(
          409,
          'Não foi possível confirmar os assentos deste pagamento.',
        );
      }

      if (
        seats.length > 0 &&
        expectedSeatIds.length > 0 &&
        seats.length !== expectedSeatIds.length
      ) {
        throw new AppError(
          409,
          'Não foi possível confirmar os assentos deste pagamento.',
        );
      }

      await prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: PaymentStatus.APPROVED,
            pixCode: gatewayPayment.pix_code ?? payment.pixCode,
            environment: gatewayPayment.environment ?? payment.environment,
            simulated: gatewayPayment.simulated ?? payment.simulated,
            gatewayPayload: mergedPayload,
          },
        });

        await tx.reservation.update({
          where: { id: payment.reservationId },
          data: { status: 'PAID' },
        });

        if (payment.reservation.tickets.length === 0) {
          const updated = await tx.seat.updateMany({
            where: {
              id: { in: seats.map((seat) => seat.id) },
              eventId: event.id,
              status: 'AVAILABLE',
            },
            data: {
              status: 'SOLD',
              reservationId: payment.reservationId,
            },
          });

          if (updated.count !== seats.length) {
            throw new AppError(
              409,
              'Um ou mais lugares já foram vendidos. Escolha outros assentos.',
            );
          }

          await ticketsService.createForSeats(tx, {
            userId: payment.userId,
            reservationId: payment.reservationId,
            seats,
          });
        }
      });

      void seatingLiveService.notify(event.ticketmasterId);
    } else if (
      nextStatus === PaymentStatus.DECLINED ||
      nextStatus === PaymentStatus.FAILED
    ) {
      await prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: nextStatus,
            pixCode: gatewayPayment.pix_code ?? payment.pixCode,
            environment: gatewayPayment.environment ?? payment.environment,
            simulated: gatewayPayment.simulated ?? payment.simulated,
            gatewayPayload: mergedPayload,
          },
        });

        await tx.reservation.update({
          where: { id: payment.reservationId },
          data: { status: 'REFUSED' },
        });

        // Libera o vínculo de seleção se a compra não concluiu.
        await tx.seat.updateMany({
          where: {
            reservationId: payment.reservationId,
            status: 'AVAILABLE',
          },
          data: { reservationId: null },
        });
      });
    } else {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: nextStatus,
          pixCode: gatewayPayment.pix_code ?? payment.pixCode,
          environment: gatewayPayment.environment ?? payment.environment,
          simulated: gatewayPayment.simulated ?? payment.simulated,
          gatewayPayload: mergedPayload,
        },
      });
    }

    const refreshed = await this.findOwnedPayment(payment.userId, payment.id);
    return this.buildDtoFromLocal(refreshed);
  }

  private async buildDtoFromLocal(
    payment: Awaited<ReturnType<typeof this.findOwnedPayment>>,
  ): Promise<PaymentResponseDto> {
    const seats =
      payment.reservation.seats.length > 0
        ? payment.reservation.seats
        : await this.seatsFromPayload(payment);

    return this.toDto({
      payment,
      eventId: payment.reservation.event.ticketmasterId,
      eventName: payment.reservation.event.name,
      seats: seats.map((seat) => ({
        id: seat.id,
        row: seat.row,
        number: seat.number,
      })),
      tickets: payment.reservation.tickets,
      event: payment.reservation.event,
    });
  }

  private async seatsFromPayload(payment: Payment & {
    reservation: { event: { id: string } };
  }) {
    const seatIds = readPayloadMeta(payment.gatewayPayload).seatIds ?? [];

    if (seatIds.length === 0) {
      return [];
    }

    return prisma.seat.findMany({
      where: {
        id: { in: seatIds },
        eventId: payment.reservation.event.id,
      },
      orderBy: [{ row: 'asc' }, { number: 'asc' }],
    });
  }

  private async toDto(input: {
    payment: Payment;
    eventId: string;
    eventName: string;
    seats: Array<{ id: string; row: string; number: number }>;
    tickets: Array<{
      id: string;
      code: string;
      shareToken: string;
      seatId: string | null;
      seatRow: string;
      seatNumber: number;
    }>;
    event: { ticketmasterId: string; name: string };
  }): Promise<PaymentResponseDto> {
    const ticketDtos = await Promise.all(
      input.tickets.map(async (ticket) => {
        const seat =
          input.seats.find((item) => item.id === ticket.seatId) ?? {
            id: ticket.seatId ?? '',
            row: ticket.seatRow,
            number: ticket.seatNumber,
          };

        const qrPayload = qrCodeService.sign(ticket.code);
        const qrImage = await qrCodeService.toDataUrl(qrPayload);

        return {
          id: ticket.id,
          code: ticket.code,
          qrPayload,
          qrImage,
          shareToken: ticket.shareToken,
          seat: {
            id: seat.id,
            row: seat.row,
            number: seat.number,
          },
        };
      }),
    );

    return {
      id: input.payment.id,
      gatewayPaymentId: input.payment.gatewayPaymentId,
      reservationId: input.payment.reservationId,
      status: input.payment.status,
      reservationStatus: reservationStatusFromPayment(input.payment.status),
      amount: Number(input.payment.amount),
      currency: input.payment.currency,
      method: input.payment.method,
      reference: input.payment.reference,
      pixCode: input.payment.pixCode,
      environment: input.payment.environment,
      simulated: input.payment.simulated,
      eventId: input.eventId,
      eventName: input.eventName,
      seats: input.seats,
      tickets: ticketDtos,
      message: messageFor(input.payment.status),
      createdAt: input.payment.createdAt.toISOString(),
      updatedAt: input.payment.updatedAt.toISOString(),
    };
  }
}

export const paymentsService = new PaymentsService();
