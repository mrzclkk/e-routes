import type { Coordinate } from '../../../../../shared/src/index.ts';

export interface Corridor {
  name: string;
  waypoints: Coordinate[];
}

export const CORRIDORS: Corridor[] = [
  {
    name: 'İstanbul–Ankara',
    waypoints: [
      { lat: 41.01, lon: 28.95 },
      { lat: 40.77, lon: 29.94 },
      { lat: 40.73, lon: 31.6 },
      { lat: 40.18, lon: 31.6 },
      { lat: 39.93, lon: 32.85 },
    ],
  },
  {
    name: 'Ankara–İzmir',
    waypoints: [
      { lat: 39.93, lon: 32.85 },
      { lat: 39.2, lon: 31.2 },
      { lat: 38.9, lon: 29.8 },
      { lat: 38.63, lon: 27.42 },
    ],
  },
];
