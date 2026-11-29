import { Response } from 'express';
import { EventSeatingDto } from './dto/seating.dto';
import { eventsService } from './events.service';

class SeatingLiveService {
  private readonly clients = new Map<string, Set<Response>>();
  private readonly listenerCounts = new Map<string, number>();

  watch(eventId: string, res: Response): void {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const clients = this.clientsFor(eventId);
    clients.add(res);
    this.listenerCounts.set(
      eventId,
      (this.listenerCounts.get(eventId) ?? 0) + 1,
    );

    const onClose = (): void => {
      clients.delete(res);
      const remaining = (this.listenerCounts.get(eventId) ?? 1) - 1;

      if (remaining <= 0) {
        this.listenerCounts.delete(eventId);
        this.clients.delete(eventId);
        return;
      }

      this.listenerCounts.set(eventId, remaining);
    };

    res.on('close', onClose);
    void this.push(eventId);
  }

  async notify(eventId: string): Promise<void> {
    if (!this.clients.has(eventId)) {
      return;
    }

    await this.push(eventId);
  }

  private async push(eventId: string): Promise<void> {
    const clients = this.clients.get(eventId);

    if (!clients?.size) {
      return;
    }

    const data: EventSeatingDto = await eventsService.getEventSeating(eventId);
    const payload = `data: ${JSON.stringify(data)}\n\n`;

    for (const res of clients) {
      if (!res.writableEnded) {
        res.write(payload);
      }
    }
  }

  private clientsFor(eventId: string): Set<Response> {
    const existing = this.clients.get(eventId);

    if (existing) {
      return existing;
    }

    const created = new Set<Response>();
    this.clients.set(eventId, created);
    return created;
  }
}

export const seatingLiveService = new SeatingLiveService();