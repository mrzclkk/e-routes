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

test('il balonları: ekranda üst üste binenler büyüğe katılır, uzak il ayrı kalır', async () => {
  const { mergeProvinceItems } = await import('@/services/stationClusters');
  const il = (province: string, latitude: number, longitude: number, count: number) => ({
    kind: 'province' as const,
    id: `province:${province}`,
    coords: { latitude, longitude },
    count,
    province,
    bounds: {
      north: latitude + 0.3,
      south: latitude - 0.3,
      east: longitude + 0.3,
      west: longitude - 0.3,
    },
  });
  // Türkiye görünümü: 402 pt genişlikte ~19° boylam (zoom ≈ 4,9 → ~21 pt/°).
  const viewport: MapViewport = {
    region: { latitude: 39, longitude: 35, latitudeDelta: 12, longitudeDelta: 19 },
    widthPt: 402,
  };
  const out = mergeProvinceItems(
    [
      il('Kocaeli', 40.8, 29.9, 200),
      il('İstanbul', 41.0, 28.9, 1300),
      il('Ankara', 39.9, 32.8, 700),
    ],
    viewport,
  );
  expect(out).toHaveLength(2);
  const istanbul = out.find((o) => o.id === 'province:İstanbul');
  expect(istanbul?.count).toBe(1500);
  expect(istanbul?.label).toBe('İstanbul +1');
  expect(istanbul?.bounds.east).toBeCloseTo(30.2, 5);
  expect(istanbul?.coords).toEqual({ latitude: 41.0, longitude: 28.9 });
  const ankara = out.find((o) => o.id === 'province:Ankara');
  expect(ankara?.count).toBe(700);
  expect(ankara?.label).toBeUndefined();
});
