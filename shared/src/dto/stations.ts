import type { Station } from '../domain/station.ts';

export interface BoundingBox {
  minLat: number;
  minLon: number;
  maxLat: number;
  maxLon: number;
}

export interface StationsSearchRequest {
  bbox: BoundingBox;
}

export interface StationsSearchResponse {
  stations: Station[];
  partial: boolean;
  degradedProviders: string[];
}
