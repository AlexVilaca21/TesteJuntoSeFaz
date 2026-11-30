export type EventVenue = {
  id: string;
  name: string;
  url?: string;
  imageUrl?: string;
  city?: string;
  state?: string;
  stateCode?: string;
  country?: string;
  countryCode?: string;
  address?: string;
  postalCode?: string;
  timezone?: string;
  latitude?: string;
  longitude?: string;
};

export type EventClassification = {
  segment?: string;
  genre?: string;
  subGenre?: string;
};

export type EventPriceRange = {
  type: string;
  currency: string;
  min: number;
  max: number;
};

export type EventSummary = {
  id: string;
  name: string;
  url?: string;
  imageUrl?: string;
  startDate?: string;
  startTime?: string;
  timezone?: string;
  status?: string;
  venue?: EventVenue;
  classification?: EventClassification;
  priceRanges: EventPriceRange[];
  attractions: string[];
};

export type EventDetail = EventSummary & {
  description?: string;
  info?: string;
  pleaseNote?: string;
  seatmapUrl?: string;
  dateTBA?: boolean;
  dateTBD?: boolean;
};

export type EventsSearchResponse = {
  events: EventSummary[];
  page: {
    size: number;
    totalElements: number;
    totalPages: number;
    number: number;
  };
};

export type SearchEventsParams = {
  keyword?: string;
  city?: string;
  size?: number;
  page?: number;
};
