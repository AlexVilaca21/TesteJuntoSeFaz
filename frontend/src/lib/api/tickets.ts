import { apiRequest } from '@/lib/api/client';
import type { MyTicket } from '@/types/ticket';
import type { SharedTicket } from '@/types/ticket';

export function getSharedTicket(token: string): Promise<SharedTicket> {
  return apiRequest<SharedTicket>(
    `/tickets/shared/${encodeURIComponent(token)}`,
  );
}

export function listMyTickets(token: string): Promise<MyTicket[]> {
  return apiRequest<MyTicket[]>('/tickets/me', { token });
}
