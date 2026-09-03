import type { BoundingBox, StationsSearchResponse } from 'shared';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:54321/functions/v1';

export async function fetchStationsInBbox(bbox: BoundingBox): Promise<StationsSearchResponse> {
  const params = new URLSearchParams({
    minLat: String(bbox.minLat),
    minLon: String(bbox.minLon),
    maxLat: String(bbox.maxLat),
    maxLon: String(bbox.maxLon),
  });
  const response = await fetch(`${API_BASE_URL}/stations-search?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`stations-search başarısız: ${response.status}`);
  }
  return (await response.json()) as StationsSearchResponse;
}
