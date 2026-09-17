import { expect, test } from 'vitest';
import { buildStationIndex, queryMapItems } from '@/services/stationClusters';
import type { MapViewport, Station } from '@/types';

const ist = (id: string, latitude: number, longitude: number) =>
  ({ id, coords: { latitude, longitude }, connectors: [] }) as unknown as Station;

/** Verilen zoom'da, merkezde, 402 pt genişlikte çerçeve. */
function cerceve(zoom: number, latitude = 40.76, longitude = 30.34): MapViewport {
  const longitudeDelta = (402 * 360) / (256 * 2 ** zoom);
  return {
    region: { latitude, longitude, latitudeDelta: longitudeDelta, longitudeDelta },
    widthPt: 402,
  };
}

// Üçü ~100 m içinde (Serdivan), biri ~50 km uzakta (İzmit).
const istasyonlar = [
  ist('a', 40.76, 30.34),
  ist('b', 40.7605, 30.3405),
  ist('c', 40.7609, 30.3399),
  ist('uzak', 40.77, 29.94),
];

test('zoom 10: yakın üçü tek kümede, sayı 3', () => {
  const ogeler = queryMapItems(buildStationIndex(istasyonlar), cerceve(10, 40.76, 30.14));
  const kume = ogeler.find((o) => o.kind === 'cluster');
  expect(kume && kume.kind === 'cluster' && kume.count).toBe(3);
  expect(ogeler.some((o) => o.kind === 'station' && o.id === 'uzak')).toBe(true);
});

test('zoom 17: kümeleme yok, hepsi tek istasyon', () => {
  const ogeler = queryMapItems(buildStationIndex(istasyonlar), cerceve(17));
  expect(ogeler.every((o) => o.kind === 'station')).toBe(true);
  expect(ogeler.map((o) => o.id).sort()).toEqual(['a', 'b', 'c']);
});

test('küme: expansionZoom kümeden büyük, küçük kümede bounds dolu', () => {
  const [kume] = queryMapItems(buildStationIndex(istasyonlar.slice(0, 3)), cerceve(10));
  expect(kume.kind).toBe('cluster');
  if (kume.kind !== 'cluster') return;
  expect(kume.expansionZoom).toBeGreaterThan(10);
  // supercluster enlem/boylamı Web Mercator'a projeksiyon üzerinden saklar —
  // gidiş-dönüşte ~1e-13 kayan nokta hatası birikir, tam eşitlik sınamıyoruz.
  expect(kume.bounds?.north).toBeGreaterThanOrEqual(40.7609 - 1e-6);
  expect(kume.bounds?.south).toBeLessThanOrEqual(40.76 + 1e-6);
});

test('limit: merkeze en yakın N öğe', () => {
  // 8 satır × 5 sütun, ~67 m aralık: zoom 17'de (56 pt ≈ 51 m) hiçbiri birleşmez,
  // hepsi çerçevenin içinde (±0,0021° enlem, ±0,0016° boylam).
  const cok = Array.from({ length: 40 }, (_, i) =>
    ist(`s${i}`, 40.76 + (Math.floor(i / 5) - 3.5) * 0.0006, 30.34 + ((i % 5) - 2) * 0.0008),
  );
  const ogeler = queryMapItems(buildStationIndex(cok), cerceve(17), 5);
  expect(ogeler).toHaveLength(5);
  expect(ogeler.every((o) => o.kind === 'station')).toBe(true);
});
