import { afterEach, expect, test, vi } from 'vitest';
import { loadProvince, loadProvinceFromCache } from '@/services/stationRepository';
import {
  ensureProvince,
  getStations,
  invalidateProvince,
  provinceErrorMessage,
  resetStationStore,
  retryErroredProvinces,
  useStationStore,
} from '@/store/stationStore';
import type { Station } from '@/types';

vi.mock('@/services/stationRepository', () => ({
  loadProvince: vi.fn(),
  loadProvinceFromCache: vi.fn(),
}));

const st = (id: string): Station => ({ id, coords: { latitude: 40, longitude: 30 } }) as Station;

afterEach(() => {
  vi.useRealTimers();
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

test('provinceErrorMessage yalnız error durumundaki il için mesaj verir', async () => {
  vi.mocked(loadProvince).mockRejectedValueOnce(new Error('fetch failed'));
  await ensureProvince('Ankara');
  expect(provinceErrorMessage('Ankara')).toMatch(/İnternete ulaşılamıyor/);
  expect(provinceErrorMessage('Kırıkkale')).toBeNull();
});

test('error durumundaki il kendiliğinden yeniden dener ve sonunda ready olur (D1 kök neden)', async () => {
  vi.useFakeTimers();
  vi.mocked(loadProvince)
    .mockRejectedValueOnce(new Error('fetch failed'))
    .mockRejectedValueOnce(new Error('fetch failed'))
    .mockResolvedValueOnce({ stations: [st('a')], source: 'cache' });

  await ensureProvince('Ankara');
  expect(useStationStore.getState().provinces.Ankara.status).toBe('error');
  expect(loadProvince).toHaveBeenCalledTimes(1);

  // İlk gecikme (3 sn) — hâlâ hata, ikinci deneme atıldı.
  await vi.advanceTimersByTimeAsync(3_000);
  expect(useStationStore.getState().provinces.Ankara.status).toBe('error');
  expect(loadProvince).toHaveBeenCalledTimes(2);

  // İkinci gecikme (10 sn) — bu sefer başarılı.
  await vi.advanceTimersByTimeAsync(10_000);
  expect(useStationStore.getState().provinces.Ankara).toMatchObject({ status: 'ready' });
  expect(loadProvince).toHaveBeenCalledTimes(3);
});

test('retryErroredProvinces hata durumundaki ili backoff süresini beklemeden hemen dener', async () => {
  vi.mocked(loadProvince).mockRejectedValueOnce(new Error('fetch failed'));
  await ensureProvince('Ankara');
  expect(useStationStore.getState().provinces.Ankara.status).toBe('error');

  vi.mocked(loadProvince).mockResolvedValueOnce({ stations: [], source: 'cache' });
  retryErroredProvinces();
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(useStationStore.getState().provinces.Ankara.status).toBe('ready');
  expect(loadProvince).toHaveBeenCalledTimes(2);
});

test('elle ensureProvince çağrısı bekleyen otomatik yeniden denemeyi iptal eder (çift istek yok)', async () => {
  vi.useFakeTimers();
  vi.mocked(loadProvince).mockRejectedValueOnce(new Error('fetch failed'));
  await ensureProvince('Ankara');

  vi.mocked(loadProvince).mockResolvedValueOnce({ stations: [], source: 'cache' });
  await ensureProvince('Ankara'); // elle tekrar dene — bekleyen 3 sn'lik zamanlayıcıyı iptal etmeli

  await vi.advanceTimersByTimeAsync(30_000);
  expect(loadProvince).toHaveBeenCalledTimes(2); // otomatik deneme tetiklenmedi
});

// Emülatör testi 2026-09-29: Firestore düştüğü için canlı (eksik) veriyle
// `ready` olan il oturum boyunca öyle kalıyordu.
const canliYedek = (ids: string[]) => ({
  stations: ids.map(st),
  source: 'live' as const,
  degraded: true as const,
});

test('canlı yedekle (degraded) yüklenen il, Firestore erişilince doğru veriyle değiştirilir', async () => {
  vi.useFakeTimers();
  vi.mocked(loadProvince).mockResolvedValue(canliYedek(['canli']));
  vi.mocked(loadProvinceFromCache).mockResolvedValue([st('db1'), st('db2')]);

  await ensureProvince('Ankara');
  expect(useStationStore.getState().provinces.Ankara).toMatchObject({
    status: 'ready',
    source: 'live',
  });

  await vi.advanceTimersByTimeAsync(3_000);
  expect(useStationStore.getState().provinces.Ankara).toMatchObject({
    status: 'ready',
    source: 'cache',
  });
  expect(getStations(['Ankara']).map((s) => s.id)).toEqual(['db1', 'db2']);
  expect(loadProvince).toHaveBeenCalledTimes(1); // canlı arama tekrarlanmadı
});

test('yükseltme Firestore hâlâ patlıyorsa artan aralıkla yeniden dener', async () => {
  vi.useFakeTimers();
  vi.mocked(loadProvince).mockResolvedValue(canliYedek(['canli']));
  vi.mocked(loadProvinceFromCache)
    .mockRejectedValueOnce(new Error('unavailable'))
    .mockResolvedValue([st('db1')]);

  await ensureProvince('Ankara');
  await vi.advanceTimersByTimeAsync(3_000);
  expect(loadProvinceFromCache).toHaveBeenCalledTimes(1);
  expect(useStationStore.getState().provinces.Ankara).toMatchObject({ source: 'live' });

  await vi.advanceTimersByTimeAsync(10_000);
  expect(loadProvinceFromCache).toHaveBeenCalledTimes(2);
  expect(useStationStore.getState().provinces.Ankara).toMatchObject({ source: 'cache' });
});

test('belge yoksa (taranmamış il) canlı yedek yükseltilmez, Firestore hiç sorulmaz', async () => {
  vi.useFakeTimers();
  vi.mocked(loadProvince).mockResolvedValue({ stations: [st('canli')], source: 'live' });

  await ensureProvince('Ankara');
  await vi.advanceTimersByTimeAsync(60_000);
  expect(loadProvinceFromCache).not.toHaveBeenCalled();
});

test('yükseltmede belge çıkmazsa (null) bir daha denenmez, canlı veri kalır', async () => {
  vi.useFakeTimers();
  vi.mocked(loadProvince).mockResolvedValue(canliYedek(['canli']));
  vi.mocked(loadProvinceFromCache).mockResolvedValue(null);

  await ensureProvince('Ankara');
  await vi.advanceTimersByTimeAsync(60_000);
  expect(loadProvinceFromCache).toHaveBeenCalledTimes(1);
  expect(useStationStore.getState().provinces.Ankara).toMatchObject({ source: 'live' });
});

test('invalidateProvince bekleyen yükseltmeyi iptal eder', async () => {
  vi.useFakeTimers();
  vi.mocked(loadProvince).mockResolvedValue(canliYedek(['canli']));

  await ensureProvince('Ankara');
  invalidateProvince('Ankara');
  await vi.advanceTimersByTimeAsync(60_000);
  expect(loadProvinceFromCache).not.toHaveBeenCalled();
  expect(useStationStore.getState().provinces.Ankara).toBeUndefined();
});

test('retryErroredProvinces canlı yedekli ili de backoff beklemeden yükseltmeyi dener', async () => {
  vi.useFakeTimers();
  vi.mocked(loadProvince).mockResolvedValue(canliYedek(['canli']));
  vi.mocked(loadProvinceFromCache).mockResolvedValue([st('db1')]);

  await ensureProvince('Ankara');
  retryErroredProvinces(); // 3 sn'lik zamanlayıcıyı beklemiyor
  await vi.advanceTimersByTimeAsync(0);
  expect(useStationStore.getState().provinces.Ankara).toMatchObject({ source: 'cache' });
  expect(loadProvinceFromCache).toHaveBeenCalledTimes(1);

  await vi.advanceTimersByTimeAsync(60_000); // eski zamanlayıcı artık ateşlenmemeli
  expect(loadProvinceFromCache).toHaveBeenCalledTimes(1);
});
