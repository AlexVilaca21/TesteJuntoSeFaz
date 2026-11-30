import { apiRequest } from '@/lib/api/client';
import type {
  CreateReservationPayload,
  ReservationResponse,
} from '@/types/reservation';

export function createReservation(
  payload: CreateReservationPayload,
  token: string,
): Promise<ReservationResponse> {
  return apiRequest<ReservationResponse>('/reservations', {
    method: 'POST',
    body: payload,
    token,
  });
}
