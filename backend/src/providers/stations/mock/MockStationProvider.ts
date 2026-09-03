import type { BoundingBox, Station } from '../../../../../shared/src/index.ts';
import type { StationProvider, StationSearchResult } from '../StationProvider.ts';
import { ProviderError } from '../../ProviderError.ts';
import { MOCK_STATIONS } from './mockStations.ts';

function isInBbox(station: Station, bbox: BoundingBox): boolean {
  const { lat, lon } = station.location;
  return lat >= bbox.minLat && lat <= bbox.maxLat && lon >= bbox.minLon && lon <= bbox.maxLon;
}

export class MockStationProvider implements StationProvider {
  private readonly stations: Station[];

  constructor(stations: Station[] = MOCK_STATIONS) {
    this.stations = stations;
  }

  async searchStations(bbox: BoundingBox): Promise<StationSearchResult> {
    return {
      stations: this.stations.filter((station) => isInBbox(station, bbox)),
      degradedProviders: [],
    };
  }

  async getStationById(id: string): Promise<Station> {
    const station = this.stations.find((candidate) => candidate.id === id);
    if (station === undefined) {
      throw new ProviderError('NOT_FOUND', `İstasyon bulunamadı: ${id}`);
    }
    return station;
  }
}
