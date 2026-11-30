import { apiRequest } from '@/lib/api/client';
import type { GateEvent, ValidateTicketPayload, ValidateTicketResult } from '@/types/gate';

export function listGateEvents(token: string): Promise<GateEvent[]> {
  return apiRequest<GateEvent[]>('/gate/events', { token });
}

export function validateGateTicket(
  token: string,
  body: ValidateTicketPayload,
): Promise<ValidateTicketResult> {
  return apiRequest<ValidateTicketResult>('/gate/validate', {
    method: 'POST',
    body,
    token,
  });
}
