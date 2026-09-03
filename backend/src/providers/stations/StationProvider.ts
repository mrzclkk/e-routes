import type { BoundingBox, Station } from '../../../../shared/src/index.ts';

export interface StationSearchResult {
  stations: Station[];
  degradedProviders: string[];
}

export interface StationProvider {
  searchStations(bbox: BoundingBox): Promise<StationSearchResult>;
  getStationById(id: string): Promise<Station>;
}
