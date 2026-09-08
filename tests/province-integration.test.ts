import { afterEach, expect, test, vi } from 'vitest';
import { loadProvince } from '@/services/stationRepository';
import { getCachedProvinceStations } from '@/services/provinceStationsCache';
import { searchStations } from '@/services/chargingStations';
import type { Station } from '@/types';

// Firestore önbelleğini ve canlı sağlayıcıyı mock'luyoruz; aradaki
// `stationRepository.loadProvince` + `regionSearch.liveGridSearch` GERÇEK
// (önbellek → yoksa ızgara → hepsi patlarsa fırlat davranışının entegrasyonu).
vi.mock('@/services/provinceStationsCache', () => ({ getCachedProvinceStations: vi.fn() }));
vi.mock('@/services/chargingStations', () => ({
  MAX_SEARCH_RADIUS_M: 25_000,
  searchStations: vi.fn(),
}));

// Gerçek bir il adı gerekiyor — `loadProvince` `TURKEY_PROVINCES`'te arıyor
// ve `liveGridSearch` ilin `boundingBox`'ından ızgara kuruyor.
const IL = 'Bartın';
const stations = [{ id: 'cached-station' }] as Station[];
// `loadProvince` her istasyonun `province` alanını kanonik il adıyla damgalıyor.
const damgali = [{ id: 'cached-station', province: IL }] as Station[];

afterEach(() => vi.resetAllMocks());

test('il önbelleği varsa canlı sağlayıcıya hiç gidilmiyor', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue(stations);
  expect(await loadProvince(IL)).toEqual({ stations: damgali, source: 'cache' });
  expect(getCachedProvinceStations).toHaveBeenCalledWith(IL);
  expect(searchStations).not.toHaveBeenCalled();
});

test('boş önbellek geçerli bir sonuç, "önbellek yok" değil', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue([]);
  expect(await loadProvince(IL)).toEqual({ stations: [], source: 'cache' });
  expect(searchStations).not.toHaveBeenCalled();
});

test('önbellek yoksa denetlenmiş canlı ızgaraya düşüyor', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue(null);
  vi.mocked(searchStations).mockResolvedValue(stations);
  const sonuc = await loadProvince(IL);
  expect(sonuc.source).toBe('live');
  expect(sonuc.stations).toEqual(damgali); // ızgara hücreleri id ile tekilleştiriliyor + il damgası
  expect(searchStations).toHaveBeenCalled();
});

test('önbellek okuması patlarsa canlı yedek ve onun hatası korunuyor', async () => {
  vi.mocked(getCachedProvinceStations).mockRejectedValue(new Error('cache unavailable'));
  vi.mocked(searchStations).mockRejectedValue(new Error('provider unavailable'));
  await expect(loadProvince(IL)).rejects.toThrow('provider unavailable');
});
