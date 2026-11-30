jest.mock('modules/prisma/prisma', () => ({
  prisma: {
    publishedEvent: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
    },
  },
}));

jest.mock('modules/service/ticketmaster/ticketmaster.service', () => ({
  ticketmasterService: {
    searchEvents: jest.fn(),
    getEventById: jest.fn(),
  },
}));

jest.mock('./banner-storage', () => ({
  bannerPublicPath: (filename: string) => `/uploads/banners/${filename}`,
  removeLocalBanner: jest.fn(),
}));

import { SeatStatus } from '@prisma/client';
import { prisma } from 'modules/prisma/prisma';
import { organizerService } from './organizer.service';

const mockPrisma = prisma as unknown as {
  publishedEvent: {
    findMany: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
    delete: jest.Mock;
  };
};

describe('OrganizerService', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('lista eventos do cartaz', async () => {
    mockPrisma.publishedEvent.findMany.mockResolvedValue([
      {
        ticketmasterId: 'seed-1',
        name: 'Show',
        imageUrl: null,
        description: null,
        startDate: '2026-09-18',
        startTime: '21:00:00',
        venueName: 'Galpão',
        venueCity: 'São Paulo',
        venueStateCode: 'SP',
        currency: 'BRL',
        unitPrice: 90,
        seats: [
          { status: SeatStatus.AVAILABLE },
          { status: SeatStatus.SOLD },
        ],
      },
    ]);

    const events = await organizerService.listEvents();
    expect(events).toHaveLength(1);
    expect(events[0].soldCount).toBe(1);
    expect(events[0].availableCount).toBe(1);
    expect(events[0].capacity).toBe(2);
  });

  it('publica evento Ticketmaster com assentos', async () => {
    mockPrisma.publishedEvent.findUnique.mockResolvedValue(null);
    mockPrisma.publishedEvent.create.mockResolvedValue({
      ticketmasterId: 'tm-1',
      name: 'Pitbull',
      imageUrl: null,
      description: null,
      startDate: '2026-10-01',
      startTime: '20:00:00',
      venueName: 'Arena',
      venueCity: 'SP',
      venueStateCode: 'SP',
      currency: 'BRL',
      unitPrice: 150,
      seats: Array.from({ length: 12 }, () => ({
        status: SeatStatus.AVAILABLE,
      })),
    });

    jest
      .spyOn(
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        require('modules/service/ticketmaster/ticketmaster.service')
          .ticketmasterService,
        'getEventById',
      )
      .mockResolvedValue({
        id: 'tm-1',
        name: 'Pitbull',
        images: [],
        dates: { start: { localDate: '2026-10-01', localTime: '20:00:00' } },
        _embedded: {
          venues: [{ name: 'Arena', city: { name: 'SP' }, state: { stateCode: 'SP' } }],
        },
      });

    const created = await organizerService.publish({
      ticketmasterId: 'tm-1',
      startDate: '2026-10-01',
      startTime: '20:00:00',
      venueName: 'Arena',
      venueCity: 'SP',
      venueStateCode: 'SP',
      unitPrice: 150,
      capacity: 12,
    });

    expect(created.id).toBe('tm-1');
    expect(created.capacity).toBe(12);
    expect(mockPrisma.publishedEvent.create).toHaveBeenCalled();
  });

  it('bloqueia unpublish com ingressos vendidos', async () => {
    mockPrisma.publishedEvent.findUnique.mockResolvedValue({
      id: 'db-1',
      imageUrl: null,
      seats: [{ status: SeatStatus.SOLD }, { status: SeatStatus.AVAILABLE }],
    });

    await expect(organizerService.unpublish('tm-1')).rejects.toMatchObject({
      status: 409,
    });
    expect(mockPrisma.publishedEvent.delete).not.toHaveBeenCalled();
  });

  it('remove do cartaz quando não há vendas', async () => {
    mockPrisma.publishedEvent.findUnique.mockResolvedValue({
      id: 'db-1',
      imageUrl: null,
      seats: [{ status: SeatStatus.AVAILABLE }],
    });

    await organizerService.unpublish('tm-1');
    expect(mockPrisma.publishedEvent.delete).toHaveBeenCalledWith({
      where: { id: 'db-1' },
    });
  });
});
