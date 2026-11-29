import { ticketmasterService } from 'modules/service/ticketmaster/ticketmaster.service';
import { VenueSummaryDto } from 'modules/venues/dto/venue.dto';
import { compactParams } from 'shared/utils/compact-params';
import {
  mapAttractionSummary,
  mapEventSummary,
  mapVenue,
} from 'shared/utils/ticketmaster.mapper';
import { SuggestQueryDto } from './dto/suggest-query.dto';
import { SuggestResponseDto } from './dto/suggest-response.dto';

class SuggestService {
  async suggest(query: SuggestQueryDto): Promise<SuggestResponseDto> {
    const response = await ticketmasterService.suggest(
      compactParams({
        size: query.size ?? 5,
        keyword: query.keyword,
        countryCode: query.countryCode ?? 'BR',
      }),
    );

    const venues = (response._embedded?.venues ?? [])
      .map((venue) => mapVenue(venue))
      .filter((venue): venue is VenueSummaryDto => Boolean(venue));

    return {
      events: (response._embedded?.events ?? []).map(mapEventSummary),
      venues,
      attractions: (response._embedded?.attractions ?? []).map(
        mapAttractionSummary,
      ),
    };
  }
}

export const suggestService = new SuggestService();