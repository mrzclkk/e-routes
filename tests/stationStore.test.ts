import { afterEach, expect, test, vi } from 'vitest';
import { loadProvince } from '@/services/stationRepository';
import {
  ensureProvince,
  getStations,
  invalidateProvince,
  resetStationStore,
  useStationStore,
} from '@/store/stationStore';
import type { Station } from '@/types';

vi.mock('@/services/stationRepository', () => ({ loadProvince: vi.fn() }));

const st = (id: string): Station => ({ id, coords: { latitude: 40, longitude: 30 } }) as Station;

afterEach(() => {
  vi.resetAllMocks();
  resetStationStore();
});

test('ensureProvince ili yükleyip ready duruma alır', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: [st('a')], source: 'cache' });
  await ensureProvince('Ankara');
  expect(useStationStore.getState().provinces.Ankara).toMatchObject({
    status: 'ready',
    stations: [st('a')],
    source: 'cache',
  });
});

test('aynı anda iki ensureProvince tek loadProvince isteği yapar', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: [], source: 'cache' });
  await Promise.all([ensureProvince('Ankara'), ensureProvince('Ankara')]);
  expect(loadProvince).toHaveBeenCalledTimes(1);
});

test('il yüklenirken çağrılan ensureProvince erken dönmez, yükleme bitene kadar bekler', async () => {
  let cozumle!: (v: { stations: Station[]; source: 'cache' }) => void;
  vi.mocked(loadProvince).mockReturnValue(
    new Promise((resolve) => {
      cozumle = resolve;
    }),
  );

  const ilk = ensureProvince('Ankara'); // durum: loading
  let ikinciBitti = false;
  const ikinci = ensureProvince('Ankara').then((s) => {
    ikinciBitti = true;
    return s;
  });

  await Promise.resolve();
  expect(ikinciBitti).toBe(false); // loading iken çözülmedi

  cozumle({ stations: [st('a')], source: 'cache' });
  expect(await ikinci).toBe('ready');
  await ilk;
  expect(useStationStore.getState().provinces.Ankara).toMatchObject({ status: 'ready' });
});

test('zaten ready olan ili tekrar yüklemez', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: [], source: 'cache' });
  await ensureProvince('Ankara');
  await ensureProvince('Ankara');
  expect(loadProvince).toHaveBeenCalledTimes(1);
});

test('getStations birden çok ilin birleşimini id ile tekilleştirir', async () => {
  vi.mocked(loadProvince)
    .mockResolvedValueOnce({ stations: [st('a'), st('b')], source: 'cache' })
    .mockResolvedValueOnce({ stations: [st('b'), st('c')], source: 'cache' });
  await ensureProvince('Ankara');
  await ensureProvince('Kırıkkale');
  const ids = getStations(['Ankara', 'Kırıkkale'])
    .map((s) => s.id)
    .sort();
  expect(ids).toEqual(['a', 'b', 'c']);
});

test('loadProvince patlarsa error duruma geçer', async () => {
  vi.mocked(loadProvince).mockRejectedValue(new Error('offline'));
  await ensureProvince('Ankara');
  expect(useStationStore.getState().provinces.Ankara.status).toBe('error');
});

test('invalidateProvince ili siler, sonraki ensureProvince yeniden yükler', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: [], source: 'cache' });
  await ensureProvince('Ankara');
  invalidateProvince('Ankara');
  expect(useStationStore.getState().provinces.Ankara).toBeUndefined();
  await ensureProvince('Ankara');
  expect(loadProvince).toHaveBeenCalledTimes(2);
});
