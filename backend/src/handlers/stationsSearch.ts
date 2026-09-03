import type { BoundingBox, StationsSearchResponse } from '../../../shared/src/index.ts';
import type { StationProvider } from '../providers/stations/StationProvider.ts';

export function parseBboxFromParams(params: URLSearchParams): BoundingBox | null {
  const rawMinLat = params.get('minLat');
  const rawMinLon = params.get('minLon');
  const rawMaxLat = params.get('maxLat');
  const rawMaxLon = params.get('maxLon');
  // `Number(null)` is 0, not NaN — bir parametre eksikse önce burada yakala,
  // yoksa eksik bbox sessizce (0,0) gibi geçerli bir dikdörtgene dönüşür.
  if (rawMinLat === null || rawMinLon === null || rawMaxLat === null || rawMaxLon === null) {
    return null;
  }
  const minLat = Number(rawMinLat);
  const minLon = Number(rawMinLon);
  const maxLat = Number(rawMaxLat);
  const maxLon = Number(rawMaxLon);
  if ([minLat, minLon, maxLat, maxLon].some((value) => Number.isNaN(value))) {
    return null;
  }
  return { minLat, minLon, maxLat, maxLon };
}

export async function handleStationsSearch(
  bbox: BoundingBox,
  provider: StationProvider,
): Promise<StationsSearchResponse> {
  const result = await provider.searchStations(bbox);
  return {
    stations: result.stations,
    partial: result.degradedProviders.length > 0,
    degradedProviders: result.degradedProviders,
  };
}
