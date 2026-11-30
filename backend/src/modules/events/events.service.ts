import { Prisma, PublishedEvent } from '@prisma/client';
import { prisma } from 'modules/prisma/prisma';
import { ticketmasterService } from 'modules/service/ticketmaster/ticketmaster.service';
import { AppError } from 'shared/http/app-error';
import { catalogUnitPrice } from 'shared/utils/catalog-price';
import { compactParams } from 'shared/utils/compact-params';
import { isCustomEventId } from 'shared/utils/event-id';
import { DEFAULT_CAPACITY, buildSeatLayout } from 'shared/utils/seat-layout';
import { mapEventSummary, mapPage } from 'shared/utils/ticketmaster.mapper';
import {
  EventDetailDto,
  EventImagesDto,
  EventSummaryDto,
  EventsSearchResponseDto,
} from './dto/event.dto';
import {
  EventSortOrder,
  SearchEventsQueryDto,
} from './dto/search-events-query.dto';
import { EventSeatingDto } from './dto/seating.dto';
import { mapPublishedToSummary } from './published-event.mapper';

class EventsService {
  async searchEvents(
    query: SearchEventsQueryDto,
  ): Promise<EventsSearchResponseDto> {
    const size = query.size ?? 20;
    const page = query.page ?? 0;

    const response = await ticketmasterService.searchEvents(
      this.buildTicketmasterParams(query, page, size),
    );

    const remoteEvents = response._embedded?.events ?? [];
    const published = await prisma.publishedEvent.findMany({
      where: {
        ticketmasterId: { in: remoteEvents.map((event) => event.id) },
      },
      select: { ticketmasterId: true, unitPrice: true, currency: true },
    });
    const publishedById = new Map(
      published.map((item) => [item.ticketmasterId, item]),
    );

    const events: EventSummaryDto[] = remoteEvents.map((event) => {
      const summary = mapEventSummary(event);
      const local = publishedById.get(event.id);
      const fallback = local
        ? {
            currency: local.currency,
            unitPrice: Number(local.unitPrice),
          }
        : catalogUnitPrice(event.id);

      return {
        ...summary,
        status: local ? 'published' : summary.status,
        priceRanges: summary.priceRanges.length
          ? summary.priceRanges
          : [
              {
                type: 'standard',
                currency: fallback.currency,
                min: fallback.unitPrice,
                max: fallback.unitPrice,
              },
            ],
      };
    });

    // Eventos próprios do cartaz (custom/seed) não vêm da Ticketmaster.
    if (page === 0) {
      const localOnly = await prisma.publishedEvent.findMany({
        where: this.buildLocalOnlyWhere(query),
        orderBy: this.buildPublishedOrder(query),
        take: size,
      });

      for (const item of localOnly) {
        if (events.some((event) => event.id === item.ticketmasterId)) {
          continue;
        }
        events.unshift(mapPublishedToSummary(item));
      }
    }

    return {
      events,
      page: mapPage(response.page, {
        size,
        number: page,
        totalElements: response.page?.totalElements ?? events.length,
      }),
    };
  }

  async getEventById(id: string): Promise<EventDetailDto> {
    const published = await prisma.publishedEvent.findUnique({
      where: { ticketmasterId: id },
    });

    if (published && isCustomEventId(id)) {
      return {
        ...mapPublishedToSummary(published),
        description: published.description ?? undefined,
      };
    }

    if (published && id.startsWith('seed-')) {
      return {
        ...mapPublishedToSummary(published),
        description: published.description ?? undefined,
      };
    }

    try {
      const remote = await ticketmasterService.getEventById(id);
      const mapped = mapEventSummary(remote);
      const fallback = published
        ? {
            currency: published.currency,
            unitPrice: Number(published.unitPrice),
          }
        : catalogUnitPrice(id);

      return {
        ...mapped,
        status: published ? 'published' : mapped.status,
        description: published?.description ?? remote.description,
        info: remote.info,
        pleaseNote: remote.pleaseNote,
        seatmapUrl: remote.seatmap?.staticUrl,
        dateTBA: remote.dates?.start?.dateTBA,
        dateTBD: remote.dates?.start?.dateTBD,
        priceRanges: mapped.priceRanges.length
          ? mapped.priceRanges
          : [
              {
                type: 'standard',
                currency: fallback.currency,
                min: fallback.unitPrice,
                max: fallback.unitPrice,
              },
            ],
      };
    } catch (error) {
      if (published) {
        return {
          ...mapPublishedToSummary(published),
          description: published.description ?? undefined,
        };
      }
      throw error;
    }
  }

  async getEventSeating(id: string): Promise<EventSeatingDto> {
    const published = await this.ensurePublishedOnCartaz(id);

    const seats = await prisma.seat.findMany({
      where: { eventId: published.id },
      orderBy: [{ row: 'asc' }, { number: 'asc' }],
    });

    const rows = [...new Set(seats.map((seat) => seat.row))].map((row) => ({
      row,
      seats: seats
        .filter((seat) => seat.row === row)
        .map((seat) => ({
          id: seat.id,
          row: seat.row,
          number: seat.number,
          status: seat.status,
        })),
    }));

    return {
      event: {
        id: published.ticketmasterId,
        name: published.name,
        imageUrl: published.imageUrl ?? undefined,
        startDate: published.startDate ?? undefined,
        startTime: published.startTime ?? undefined,
        venueName: published.venueName ?? undefined,
        venueCity: published.venueCity ?? undefined,
        venueStateCode: published.venueStateCode ?? undefined,
        currency: published.currency,
        unitPrice: Number(published.unitPrice),
      },
      rows,
      availableCount: seats.filter((seat) => seat.status === 'AVAILABLE')
        .length,
    };
  }

  async getEventImages(id: string): Promise<EventImagesDto> {
    const response = await ticketmasterService.getEventImages(id);
    const images = response.images ?? [];

    if (!images.length) {
      throw new AppError(404, 'Não encontramos imagens para este evento');
    }

    return {
      images: images.map((image) => ({
        url: image.url,
        ratio: image.ratio,
        width: image.width,
        height: image.height,
      })),
    };
  }

  /**
   * Garante evento no cartaz local com mapa de assentos.
   * Eventos Ticketmaster ainda não publicados são materializados na 1ª venda.
   * Trata corrida entre GET /seating e o stream SSE.
   */
  private async ensurePublishedOnCartaz(id: string): Promise<PublishedEvent> {
    const existing = await prisma.publishedEvent.findUnique({
      where: { ticketmasterId: id },
    });

    if (existing) {
      return existing;
    }

    if (isCustomEventId(id) || id.startsWith('seed-')) {
      throw new AppError(
        404,
        'Este evento ainda não está no cartaz para venda de assentos',
      );
    }

    const remote = await ticketmasterService.getEventById(id);
    const summary = mapEventSummary(remote);
    const price = summary.priceRanges[0];
    const fallback = catalogUnitPrice(id);

    try {
      return await prisma.publishedEvent.create({
        data: {
          ticketmasterId: id,
          name: summary.name,
          imageUrl: summary.imageUrl,
          startDate: summary.startDate,
          startTime: summary.startTime,
          venueName: summary.venue?.name,
          venueCity: summary.venue?.city,
          venueStateCode: summary.venue?.stateCode,
          currency: price?.currency ?? fallback.currency,
          unitPrice: new Prisma.Decimal(price?.min ?? fallback.unitPrice),
          seats: {
            create: buildSeatLayout(DEFAULT_CAPACITY),
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const created = await prisma.publishedEvent.findUnique({
          where: { ticketmasterId: id },
        });

        if (created) {
          return created;
        }
      }

      throw error;
    }
  }

  private buildTicketmasterParams(
    query: SearchEventsQueryDto,
    page: number,
    size: number,
  ): Record<string, string | number> {
    const scopedByEntity = Boolean(query.venueId || query.attractionId);

    return compactParams({
      size,
      page,
      sort: query.sort ?? EventSortOrder.RELEVANCE_DESC,
      countryCode: scopedByEntity
        ? query.countryCode
        : (query.countryCode ?? 'BR'),
      keyword: query.keyword,
      city: query.city,
      stateCode: query.stateCode,
      venueId: query.venueId,
      attractionId: query.attractionId,
      classificationName: query.classificationName,
      startDateTime: query.startDateTime,
      endDateTime: query.endDateTime,
    });
  }

  private buildLocalOnlyWhere(
    query: SearchEventsQueryDto,
  ): Prisma.PublishedEventWhereInput {
    const filters: Prisma.PublishedEventWhereInput[] = [
      {
        OR: [
          { ticketmasterId: { startsWith: 'custom-' } },
          { ticketmasterId: { startsWith: 'seed-' } },
        ],
      },
    ];

    if (query.keyword) {
      filters.push({
        OR: [
          { name: { contains: query.keyword, mode: 'insensitive' } },
          { venueName: { contains: query.keyword, mode: 'insensitive' } },
        ],
      });
    }

    if (query.city) {
      filters.push({
        venueCity: { contains: query.city, mode: 'insensitive' },
      });
    }

    if (query.stateCode) {
      filters.push({ venueStateCode: query.stateCode });
    }

    return { AND: filters };
  }

  private buildPublishedOrder(
    query: SearchEventsQueryDto,
  ): Prisma.PublishedEventOrderByWithRelationInput[] {
    switch (query.sort) {
      case EventSortOrder.NAME_ASC:
        return [{ name: 'asc' }];
      case EventSortOrder.NAME_DESC:
        return [{ name: 'desc' }];
      case EventSortOrder.DATE_DESC:
        return [{ startDate: 'desc' }, { name: 'asc' }];
      default:
        return [{ startDate: 'asc' }, { name: 'asc' }];
    }
  }
}

export const eventsService = new EventsService();
