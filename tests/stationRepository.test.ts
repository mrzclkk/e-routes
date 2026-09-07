import { afterEach, expect, test, vi } from 'vitest';
import { getCachedProvinceStations } from '@/services/provinceStationsCache';
import { liveGridSearch } from '@/services/regionSearch';
import { loadProvince } from '@/services/stationRepository';
import type { Station } from '@/types';

vi.mock('@/services/provinceStationsCache', () => ({ getCachedProvinceStations: vi.fn() }));
vi.mock('@/services/regionSearch', () => ({ liveGridSearch: vi.fn() }));

const st = (id: string): Station => ({ id, coords: { latitude: 40, longitude: 30 } }) as Station;

afterEach(() => vi.resetAllMocks());

test('belge varsa önbellekten döner, canlı aramaya gitmez', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue([st('a')]);
  const r = await loadProvince('Ankara');
  expect(r).toEqual({ stations: [st('a')], source: 'cache' });
  expect(liveGridSearch).not.toHaveBeenCalled();
});

test('belge yoksa canlı ızgaraya düşer', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue(null);
  vi.mocked(liveGridSearch).mockResolvedValue([st('b')]);
  const r = await loadProvince('Ankara');
  expect(r).toEqual({ stations: [st('b')], source: 'live' });
});

test('önbellek okuması patlarsa canlı ızgaraya düşer', async () => {
  vi.mocked(getCachedProvinceStations).mockRejectedValue(new Error('permission'));
  vi.mocked(liveGridSearch).mockResolvedValue([st('c')]);
  const r = await loadProvince('Ankara');
  expect(r.source).toBe('live');
});

test('bilinmeyen il adı boş liste döndürür', async () => {
  const r = await loadProvince('Atlantis');
  expect(r).toEqual({ stations: [], source: 'cache' });
});
