import { expect, test } from 'vitest';
import { DEFAULT_STATION_FILTERS } from '@/store/stationFilters';
import { yakinIstasyonlar } from '@/utils/yakinIstasyonlar';
import type { ChargeTier, Station, StationConnector } from '@/types';

const KONUM = { latitude: 40.76, longitude: 30.34 };

/** KONUM'dan doğuya `km` uzakta, verilen soketli istasyon. */
function ist(
  id: string,
  km: number,
  soketler: StationConnector[] = [],
  maxPowerKw: number | null = null,
): Station {
  return {
    id,
    coords: {
      latitude: KONUM.latitude,
      longitude: KONUM.longitude + km / (111.32 * Math.cos((KONUM.latitude * Math.PI) / 180)),
    },
    connectors: soketler,
    maxPowerKw,
    access: 'public',
  } as unknown as Station;
}
const soket = (type: StationConnector['type'], powerKw: number): StationConnector =>
  ({
    type,
    powerKw,
    count: 1,
  }) as StationConnector;

const filtre = (maxDistanceKm: number | null, ekstra: object = {}) => ({
  ...DEFAULT_STATION_FILTERS,
  tiers: new Set<ChargeTier>(),
  maxDistanceKm,
  ...ekstra,
});

test('yalnız seçili yarıçaptaki istasyonlar gelir, yakından uzağa sıralı', () => {
  const havuz = [ist('uzak', 12), ist('yakin', 1.2), ist('orta', 4.5), ist('cokUzak', 30)];
  const sonuc = yakinIstasyonlar(havuz, KONUM, KONUM, filtre(5));
  expect(sonuc.map((x) => x.station.id)).toEqual(['yakin', 'orta']);
  expect(sonuc[0].distanceM).toBeGreaterThan(1100);
  expect(sonuc[0].distanceM).toBeLessThan(1300);
});

test('yarıçap büyüyünce liste büyür, mesafe artarak sıralı', () => {
  const havuz = [ist('a', 1), ist('b', 8), ist('c', 20)];
  expect(yakinIstasyonlar(havuz, KONUM, KONUM, filtre(10)).map((x) => x.station.id)).toEqual([
    'a',
    'b',
  ]);
  expect(yakinIstasyonlar(havuz, KONUM, KONUM, filtre(25)).map((x) => x.station.id)).toEqual([
    'a',
    'b',
    'c',
  ]);
});

test('diğer filtreler de uygulanır: aynı yarıçapta yalnız DC / en az 100 kW', () => {
  const dc = ist('dc', 2, [soket('CCS2', 150)], 150);
  const ac = ist('ac', 1, [soket('Type 2', 22)], 22);
  const havuz = [ac, dc];
  expect(
    yakinIstasyonlar(havuz, KONUM, KONUM, filtre(5, { tiers: new Set<ChargeTier>(['dc']) })).map(
      (x) => x.station.id,
    ),
  ).toEqual(['dc']);
  expect(
    yakinIstasyonlar(havuz, KONUM, KONUM, filtre(5, { minPowerKw: 100 })).map((x) => x.station.id),
  ).toEqual(['dc']);
});

test('özel (restricted) istasyonlar tercih kapalıyken listede yok', () => {
  const ozel = { ...ist('ozel', 1), access: 'restricted' } as Station;
  expect(yakinIstasyonlar([ozel], KONUM, KONUM, filtre(5))).toHaveLength(0);
  expect(yakinIstasyonlar([ozel], KONUM, KONUM, filtre(5, { showRestricted: true }))).toHaveLength(
    1,
  );
});

test('gösterilen mesafe GERÇEK konumdan, süzme yuvarlak konumdan (sıra bozulmaz)', () => {
  const havuz = [ist('a', 2), ist('b', 2.2)];
  // Süzme konumu ~100 m kaymış; sıra ve mesafe gerçek konuma göre.
  const kaymis = { latitude: KONUM.latitude, longitude: KONUM.longitude - 0.001 };
  const sonuc = yakinIstasyonlar(havuz, kaymis, KONUM, filtre(5));
  expect(sonuc.map((x) => x.station.id)).toEqual(['a', 'b']);
  expect(sonuc[0].distanceM).toBeLessThan(sonuc[1].distanceM);
  expect(sonuc[0].distanceM).toBeCloseTo(2000, -2);
});

test('mesafe filtresi kapalıyken (null) yarıçap sınırı yok: hepsi, yakından uzağa', () => {
  const havuz = [ist('uzak', 300), ist('yakin', 1)];
  expect(yakinIstasyonlar(havuz, KONUM, KONUM, filtre(null)).map((x) => x.station.id)).toEqual([
    'yakin',
    'uzak',
  ]);
});
