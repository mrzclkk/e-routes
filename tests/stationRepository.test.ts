import { afterEach, expect, test, vi } from 'vitest';
import { getCachedProvinceStations } from '@/services/provinceStationsCache';
import { liveGridSearch } from '@/services/regionSearch';
import { loadProvince, loadProvinceFromCache } from '@/services/stationRepository';
import type { Station } from '@/types';

vi.mock('@/services/provinceStationsCache', () => ({ getCachedProvinceStations: vi.fn() }));
vi.mock('@/services/regionSearch', () => ({ liveGridSearch: vi.fn() }));

const st = (id: string, province: string | null = null): Station =>
  ({ id, coords: { latitude: 40, longitude: 30 }, province }) as Station;

afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

test('belge varsa önbellekten döner, canlı aramaya gitmez', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue([st('a', 'Ankara')]);
  const r = await loadProvince('Ankara');
  expect(r).toEqual({ stations: [st('a', 'Ankara')], source: 'cache' });
  expect(liveGridSearch).not.toHaveBeenCalled();
});

test('belge yoksa canlı ızgaraya düşer', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue(null);
  vi.mocked(liveGridSearch).mockResolvedValue([st('b', 'Ankara')]);
  const r = await loadProvince('Ankara');
  expect(r).toEqual({ stations: [st('b', 'Ankara')], source: 'live' });
});

test('istasyonun province alanı kanonik Türkçe il adıyla damgalanır', async () => {
  // Sağlayıcı "Duzce Centre" gibi İngilizce/"Centre" ekli bir değer döndürebilir.
  vi.mocked(getCachedProvinceStations).mockResolvedValue([st('x', 'Duzce Centre'), st('y', null)]);
  const r = await loadProvince('Düzce');
  expect(r.stations.map((s) => s.province)).toEqual(['Düzce', 'Düzce']);
});

test('önbellek okuması patlarsa canlı ızgaraya düşer', async () => {
  vi.mocked(getCachedProvinceStations).mockRejectedValue(new Error('permission'));
  vi.mocked(liveGridSearch).mockResolvedValue([st('c')]);
  const r = await loadProvince('Ankara');
  expect(r.source).toBe('live');
});

// N16 araştırması (kararlar.md): bu yol hem yavaş (9 TomTom isteği) hem
// sessizdi — Firestore'un neden düştüğü hiçbir yerde görünmüyordu.
test('önbellek okuması patlarsa il adı ve Firestore koduyla uyarı verir', async () => {
  const uyari = vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.mocked(getCachedProvinceStations).mockRejectedValue(
    Object.assign(new Error('Missing or insufficient permissions.'), {
      code: 'permission-denied',
    }),
  );
  vi.mocked(liveGridSearch).mockResolvedValue([]);
  await loadProvince('Ankara');
  expect(uyari).toHaveBeenCalledTimes(1);
  expect(uyari.mock.calls[0].join(' ')).toContain('Ankara');
  expect(uyari.mock.calls[0].join(' ')).toContain('permission-denied');
});

// Taranmamış il (belge yok) normal durum — uyarı gürültüsü olmasın.
test('belge yoksa uyarı vermez', async () => {
  const uyari = vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.mocked(getCachedProvinceStations).mockResolvedValue(null);
  vi.mocked(liveGridSearch).mockResolvedValue([]);
  await loadProvince('Ankara');
  expect(uyari).not.toHaveBeenCalled();
});

test('bilinmeyen il adı boş liste döndürür', async () => {
  const r = await loadProvince('Atlantis');
  expect(r).toEqual({ stations: [], source: 'cache' });
});

// Emülatör testi 2026-09-29: Firestore düştüğü için canlı (eksik) veriye
// düşüldüğünü depo bilmeli ki sonradan doğrusuyla değiştirebilsin.
test('Firestore patlayınca canlı yedek "degraded" işaretli döner', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.mocked(getCachedProvinceStations).mockRejectedValue(new Error('unavailable'));
  vi.mocked(liveGridSearch).mockResolvedValue([st('c')]);
  const r = await loadProvince('Ankara');
  expect(r).toMatchObject({ source: 'live', degraded: true });
});

test('belge yoksa canlı yedek "degraded" değil (taranmamış il normal durum)', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue(null);
  vi.mocked(liveGridSearch).mockResolvedValue([st('c')]);
  const r = await loadProvince('Ankara');
  expect(r.source).toBe('live');
  expect(r.degraded).toBeUndefined();
});

test('loadProvinceFromCache yalnız Firestore okur, il adını damgalar, canlı aramaya gitmez', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue([st('a', 'Duzce Centre')]);
  const r = await loadProvinceFromCache('Düzce');
  expect(r?.map((s) => s.province)).toEqual(['Düzce']);
  expect(liveGridSearch).not.toHaveBeenCalled();
});

test('loadProvinceFromCache belge yoksa null, okuma patlarsa hata fırlatır', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValueOnce(null);
  expect(await loadProvinceFromCache('Ankara')).toBeNull();
  vi.mocked(getCachedProvinceStations).mockRejectedValueOnce(new Error('unavailable'));
  await expect(loadProvinceFromCache('Ankara')).rejects.toThrow('unavailable');
  expect(liveGridSearch).not.toHaveBeenCalled();
});
