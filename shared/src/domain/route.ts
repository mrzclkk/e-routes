import type { Coordinate } from './geo.ts';

export interface RoutePoint {
  coordinate: Coordinate;
  label: string;
}

export interface Route {
  origin: RoutePoint;
  destination: RoutePoint;
  polyline: Coordinate[];
  distanceKm: number;
  estimatedDurationMin: number;
}
