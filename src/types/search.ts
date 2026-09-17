import type { PlaceResult } from '@/services/providers/placeSearch';
import type { Station } from '@/types/station';

/** Birleşik arama sonucu (V2, Phase 0) — ikon türü `kind`'dan seçilir. */
export type StationSearchResult = {
  kind: 'station';
  id: string;
  station: Station;
  distanceM: number | null;
};
export type PlaceSearchResult = {
  kind: 'place';
  id: string;
  place: PlaceResult;
  distanceM: number | null;
};
export type SearchResult = StationSearchResult | PlaceSearchResult;

export interface SearchSections {
  stations: StationSearchResult[];
  places: PlaceSearchResult[];
}

/** İstasyon adında aramaya bu kadar harfle başlanır (yerel, ağ yok). */
export const STATION_QUERY_MIN = 2;
/** Yer araması (TomTom) bu kadar harf ister — `usePlaceSearch` ile aynı. */
export const PLACE_QUERY_MIN = 3;
