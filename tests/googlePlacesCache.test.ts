import { expect, test } from 'vitest';
import { excludePrefetchedGoogleStations } from '@/services/provinceStationsCache';
import type { Station } from '@/types';

const station = (id: string, source: Station['source'], name = id) =>
  ({ id, source, name, coords: { latitude: 40, longitude: 30 } }) as Station;

test('önceden çekilmiş Google Places kayıtları yaşı ne olursa olsun gösterilmez', () => {
  const stations = [station('tomtom', 'tomtom'), station('google', 'google', 'Google adı')];
  expect(excludePrefetchedGoogleStations(stations)).toEqual([stations[0]]);
});

test('Google kaydı yoksa liste aynı referansla döner', () => {
  const stations = [station('tomtom', 'tomtom')];
  expect(excludePrefetchedGoogleStations(stations)).toBe(stations);
});
