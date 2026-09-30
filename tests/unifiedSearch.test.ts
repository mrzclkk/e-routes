import { expect, test, vi } from 'vitest';
import { mergeSearchResults } from '@/services/unifiedSearch';
import type { PlaceResult } from '@/services/providers/placeSearch';
import type { Station } from '@/types';

const ist = (id: string, name: string, operator: string | null, lat: number) =>
  ({ id, name, operator, coords: { latitude: lat, longitude: 30 } }) as Station;
const yer = (id: string, kind: PlaceResult['kind']): PlaceResult => ({
  id,
  name: id,
  address: '',
  coords: { latitude: 40, longitude: 30 },
  kind,
});
const near = { latitude: 40, longitude: 30 };

test('istasyon sıralaması: ad başı > kelime başı > içerir > operatör; eşitte yakın önce', () => {
  const s = mergeSearchResults({
    query: 'zes',
    near,
    places: [],
    stations: [
      ist('icerir', 'Otopark Bizes', null, 40.001),
      ist('kelime', 'Kampüs Zes Noktası', null, 40.002),
      ist('bas-uzak', 'ZES Serdivan', null, 40.5),
      ist('bas-yakin', 'Zes Adapazarı', null, 40.01),
      ist('operator', 'AVM Otopark', 'ZES', 40.0),
    ],
  });
  expect(s.stations.map((r) => r.id)).toEqual([
    'station:bas-yakin',
    'station:bas-uzak',
    'station:kelime',
    'station:icerir',
    'station:operator',
  ]);
});

test('Türkçe karakterden bağımsız: "sarj" "Şarj"ı bulur', () => {
  const s = mergeSearchResults({
    query: 'sarj',
    near: null,
    places: [],
    stations: [ist('a', 'Şarj Noktası', null, 40)],
  });
  expect(s.stations).toHaveLength(1);
  expect(s.stations[0].distanceM).toBeNull();
});

test('yerler: charging türü ayıklanır, sağlayıcı sırası korunur, eşik altı boş', () => {
  const s = mergeSearchResults({
    query: 'sakarya',
    near,
    stations: [],
    places: [yer('şehir', 'city'), yer('şarj', 'charging'), yer('adres', 'address')],
  });
  expect(s.places.map((r) => r.id)).toEqual(['place:şehir', 'place:adres']);
  expect(
    mergeSearchResults({ query: 'sa', near, stations: [], places: [yer('x', 'city')] }).places,
  ).toEqual([]);
});

test('limit uygulanır', () => {
  const cok = Array.from({ length: 20 }, (_, i) => ist(`s${i}`, `Zes ${i}`, null, 40 + i / 100));
  expect(
    mergeSearchResults({ query: 'zes', near, places: [], stations: cok, limit: 5 }).stations,
  ).toHaveLength(5);
});

test('istasyon adları istasyon başına bir kez normalleştirilir (her tuşta değil)', async () => {
  const text = await import('@/utils/text');
  const casus = vi.spyOn(text, 'normalizeSearch');
  const liste = [ist('a', 'Şarj Noktası', 'ZES', 40), ist('b', 'Eşarj', null, 40.1)];
  for (const q of ['sa', 'sar', 'sarj']) {
    mergeSearchResults({ query: q, stations: liste, places: [], near });
  }
  // 3 sorgu × (anahtar) + her istasyon için ad/operatör ilk seferde — sonra önbellekten.
  const istasyonCagrisi = casus.mock.calls.filter(
    ([v]) => v !== 'sa' && v !== 'sar' && v !== 'sarj',
  );
  expect(istasyonCagrisi.length).toBeLessThanOrEqual(3);
  casus.mockRestore();
});
