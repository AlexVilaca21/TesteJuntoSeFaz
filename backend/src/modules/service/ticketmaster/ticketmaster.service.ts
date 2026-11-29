import axios, { AxiosError } from 'axios';
import { env } from 'config/env';
import { AppError } from 'shared/http/app-error';
import {
  TicketmasterAttraction,
  TicketmasterAttractionsSearchResponse,
  TicketmasterClassificationItem,
  TicketmasterClassificationsSearchResponse,
  TicketmasterEventDetailResponse,
  TicketmasterEventImagesResponse,
  TicketmasterEventsSearchResponse,
  TicketmasterSuggestResponse,
  TicketmasterVenue,
  TicketmasterVenuesSearchResponse,
} from './interfaces/ticketmaster.interface';

const baseUrl = 'https://app.ticketmaster.com/discovery/v2';

class TicketmasterService {
  searchEvents(
    params: Record<string, string | number>,
  ): Promise<TicketmasterEventsSearchResponse> {
    return this.request<TicketmasterEventsSearchResponse>('/events.json', params);
  }

  getEventById(id: string): Promise<TicketmasterEventDetailResponse> {
    return this.request<TicketmasterEventDetailResponse>(`/events/${id}.json`);
  }

  getEventImages(id: string): Promise<TicketmasterEventImagesResponse> {
    return this.request<TicketmasterEventImagesResponse>(
      `/events/${id}/images.json`,
    );
  }

  searchVenues(
    params: Record<string, string | number>,
  ): Promise<TicketmasterVenuesSearchResponse> {
    return this.request<TicketmasterVenuesSearchResponse>(
      '/venues.json',
      params,
    );
  }

  getVenueById(id: string): Promise<TicketmasterVenue> {
    return this.request<TicketmasterVenue>(`/venues/${id}.json`);
  }

  searchAttractions(
    params: Record<string, string | number>,
  ): Promise<TicketmasterAttractionsSearchResponse> {
    return this.request<TicketmasterAttractionsSearchResponse>(
      '/attractions.json',
      params,
    );
  }

  getAttractionById(id: string): Promise<TicketmasterAttraction> {
    return this.request<TicketmasterAttraction>(`/attractions/${id}.json`);
  }

  searchClassifications(
    params: Record<string, string | number>,
  ): Promise<TicketmasterClassificationsSearchResponse> {
    return this.request<TicketmasterClassificationsSearchResponse>(
      '/classifications.json',
      params,
    );
  }

  getClassificationById(id: string): Promise<TicketmasterClassificationItem> {
    return this.request<TicketmasterClassificationItem>(
      `/classifications/${id}.json`,
    );
  }

  suggest(
    params: Record<string, string | number>,
  ): Promise<TicketmasterSuggestResponse> {
    return this.request<TicketmasterSuggestResponse>('/suggest.json', params);
  }

  private async request<T>(
    path: string,
    params: Record<string, string | number> = {},
  ): Promise<T> {
    const apiKey = env.ticketmasterApiKey;

    if (!apiKey) {
      throw new AppError(
        500,
        'A busca no catálogo está indisponível. Falta configurar a Ticketmaster.',
      );
    }

    try {
      const { data } = await axios.get<T>(`${baseUrl}${path}`, {
        params: {
          locale: '*',
          ...params,
          apikey: apiKey,
        },
      });

      return data;
    } catch (error) {
      this.handleError(error);
    }
  }

  private handleError(error: unknown): never {
    if (error instanceof AxiosError) {
      const status = error.response?.status;

      if (status === 404) {
        throw new AppError(
          404,
          'Não encontramos esse item no catálogo Ticketmaster.',
        );
      }

      if (status === 401 || status === 403) {
        throw new AppError(
          500,
          'A chave da Ticketmaster está inválida ou sem permissão.',
        );
      }

      if (status === 429) {
        throw new AppError(
          429,
          'O catálogo está ocupado. Aguarde um instante e tente de novo.',
        );
      }

      console.error(
        `Ticketmaster API error: ${error.message}`,
        error.response?.data,
      );
    }

    throw new AppError(
      500,
      'Não foi possível falar com o catálogo Ticketmaster. Tente novamente.',
    );
  }
}

export const ticketmasterService = new TicketmasterService();