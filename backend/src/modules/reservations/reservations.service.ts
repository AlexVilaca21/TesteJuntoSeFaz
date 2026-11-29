import { paymentsService } from 'modules/payments/payments.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationResponseDto } from './dto/reservation.dto';

class ReservationsService {
  /**
   * Mantém o endpoint de reservas, mas a cobrança passa pelo gateway.
   */
  async create(
    userId: string,
    dto: CreateReservationDto,
  ): Promise<ReservationResponseDto> {
    const payment = await paymentsService.create(userId, {
      eventId: dto.eventId,
      seatIds: dto.seatIds,
      method: dto.method,
      status: dto.status,
    });

    return {
      id: payment.reservationId,
      status: payment.reservationStatus,
      eventId: payment.eventId,
      eventName: payment.eventName,
      total: payment.amount,
      currency: payment.currency,
      seats: payment.seats,
      tickets: payment.tickets,
      payment: {
        id: payment.id,
        gatewayPaymentId: payment.gatewayPaymentId,
        status: payment.status,
        method: payment.method,
        pixCode: payment.pixCode,
        reference: payment.reference,
      },
      message: payment.message,
    };
  }
}

export const reservationsService = new ReservationsService();
