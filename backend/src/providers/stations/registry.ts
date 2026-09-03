import type { StationProvider } from './StationProvider.ts';
import { MockStationProvider } from './mock/MockStationProvider.ts';

/** Faz 3'te gerçek adaptörle değiştirilecek tek satır. */
export function getStationProvider(): StationProvider {
  return new MockStationProvider();
}
