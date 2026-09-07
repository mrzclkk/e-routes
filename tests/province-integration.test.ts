import { beforeEach, expect, test, vi } from 'vitest';
import { searchProvince } from '@/services/regionSearch';
import { getCachedProvinceStations } from '@/services/provinceStationsCache';
import { searchStations } from '@/services/chargingStations';
import type { Province } from '@/data/turkeyProvinces';
import type { Station } from '@/types';

vi.mock('@/services/provinceStationsCache', () => ({ getCachedProvinceStations: vi.fn() }));
vi.mock('@/services/chargingStations', () => ({
  MAX_SEARCH_RADIUS_M: 25_000,
  searchStations: vi.fn(),
}));

const province = {
  name: 'Test ili',
  boundingBox: { north: 40.2, south: 40, east: 30.2, west: 30 },
} as Province;
const stations = [{ id: 'cached-station' }] as Station[];

beforeEach(() => vi.resetAllMocks());

test('main province cache is used without a live provider request', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue(stations);
  expect(await searchProvince(province)).toEqual(stations);
  expect(getCachedProvinceStations).toHaveBeenCalledWith(province.name);
  expect(searchStations).not.toHaveBeenCalled();
});

test('an empty cached province is a valid result, not a cache miss', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue([]);
  expect(await searchProvince(province)).toEqual([]);
  expect(searchStations).not.toHaveBeenCalled();
});

test('a missing province cache falls back to the audited live search', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue(null);
  vi.mocked(searchStations).mockResolvedValue(stations);
  expect(await searchProvince(province)).toEqual(stations);
  expect(searchStations).toHaveBeenCalledTimes(1);
  expect(searchStations).toHaveBeenCalledWith(
    { latitude: 40.1, longitude: 30.1 },
    25_000,
  );
});

test('cache read failure preserves live fallback and its errors', async () => {
  vi.mocked(getCachedProvinceStations).mockRejectedValue(new Error('cache unavailable'));
  vi.mocked(searchStations).mockRejectedValue(new Error('provider unavailable'));
  await expect(searchProvince(province)).rejects.toThrow('provider unavailable');
});
