import { expect, test } from 'vitest';
import {
  buildStationIndex,
  KORIDOR_PIN_ARALIGI_PT,
  queryMapItems,
} from '@/services/stationClusters';
import { CLUSTER_OFF_ZOOM as KAPANIS, zoomForViewport } from '@/types';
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

/**
 * Aynı enlemde, `aralikPt` ekran noktası arayla iki istasyon (verilen zoom'da).
 * Boylam derecesi/pt = 360 / (256 · 2^z) — enlemden bağımsız.
 */
function ciftIstasyon(aralikPt: number, zoom: number) {
  const dBoylam = (aralikPt * 360) / (256 * 2 ** zoom);
  return [ist('x', 40.76, 30.34), ist('y', 40.76, 30.34 + dBoylam)];
}
const kumeSayisi = (ogeler: ReturnType<typeof queryMapItems>) =>
  ogeler.filter((o) => o.kind === 'cluster').length;

// Aşağıdaki testler kapanış zoom'una (`CLUSTER_OFF_ZOOM`) göre yazıldı: sabit değişince
// (ör. 15 → 16) sayıya gömülü kalıp yanlış geçmesin.
test('kesir zoom YUKARI yuvarlanır: kapanıştan 0,5 önce 70 pt arayla iki istasyon ayrı kalır', () => {
  // Eskiden aşağı yuvarlanıyordu (kademe = zoom'un tam kısmı → eşik fiilen ~79 pt):
  // bu çift birleşiyordu.
  const z = KAPANIS - 0.5;
  const ogeler = queryMapItems(buildStationIndex(ciftIstasyon(70, z)), cerceve(z));
  expect(kumeSayisi(ogeler)).toBe(0);
  expect(ogeler).toHaveLength(2);
});

test('kesir zoom: kapanıştan 0,5 önce 30 pt arayla iki istasyon (pinler değer) birleşir', () => {
  const z = KAPANIS - 0.5;
  const ogeler = queryMapItems(buildStationIndex(ciftIstasyon(30, z)), cerceve(z));
  expect(kumeSayisi(ogeler)).toBe(1);
});

test("kümedeki istasyonlar ekranda hiçbir kesir zoom'da 56 pt'den uzak değil", () => {
  for (const ek of [0.01, 0.25, 0.5, 0.75, 0.99]) {
    const zoom = KAPANIS - 1 + ek;
    // 60 pt: eşiğin üstünde → her kesir zoom'da ayrı olmalı.
    const ayri = queryMapItems(buildStationIndex(ciftIstasyon(60, zoom)), cerceve(zoom));
    expect(kumeSayisi(ayri), `zoom ${zoom}`).toBe(0);
  }
});

test("kümeleme CLUSTER_OFF_ZOOM'da tam kapanır: 5 pt arayla iki istasyon bile ayrı", () => {
  for (const zoom of [KAPANIS, KAPANIS + 0.5, KAPANIS + 2]) {
    const ogeler = queryMapItems(buildStationIndex(ciftIstasyon(5, zoom)), cerceve(zoom));
    expect(kumeSayisi(ogeler), `zoom ${zoom}`).toBe(0);
    expect(ogeler).toHaveLength(2);
  }
});

test('kapanıştan hemen önce (−0,01): 5 pt arayla iki istasyon hâlâ kümede', () => {
  const z = KAPANIS - 0.01;
  const ogeler = queryMapItems(buildStationIndex(ciftIstasyon(5, z)), cerceve(z));
  expect(kumeSayisi(ogeler)).toBe(1);
});

test("küme dokununca yakınlaşılacak zoom kapanış zoom'unun tavanını aşmaz", () => {
  // İki istasyon 2 m arayla: supercluster bunları kapanıştan önce ayıramaz.
  const cokYakin = [ist('p', 40.76, 30.34), ist('q', 40.76, 30.340002)];
  const [kume] = queryMapItems(buildStationIndex(cokYakin), cerceve(10));
  expect(kume.kind).toBe('cluster');
  if (kume.kind === 'cluster') expect(kume.expansionZoom).toBeLessThanOrEqual(Math.ceil(KAPANIS));
});

test("kumele=false: düşük zoom'da supercluster kümesi YOK; yakın üçlü TEK rozet (sayı 3), uzak olan tekil kalır", () => {
  // Zoom 10'da normalde yakın üçlü supercluster kümesine girer (yukarıdaki test). Koridorda
  // kademeli küme yok, ama üçü de birbirine 1 pt'den yakın: tek rozette toplanır, SAYISI yazılır.
  const idx = buildStationIndex(istasyonlar);
  const cerc = cerceve(10, 40.76, 30.14);
  const ogeler = queryMapItems(idx, cerc, undefined, false);
  expect(ogeler).toHaveLength(2);
  const rozet = ogeler.find((o) => o.kind === 'cluster');
  expect(rozet && rozet.kind === 'cluster' && rozet.count).toBe(3);
  expect(rozet?.id.startsWith('cluster:koridor:')).toBe(true);
  expect(ogeler.some((o) => o.kind === 'station' && o.id === 'uzak')).toBe(true);
});

test('kumele=false: limit yine merkeze en yakın N ile sınırlar', () => {
  const idx = buildStationIndex(istasyonlar);
  const ogeler = queryMapItems(idx, cerceve(17, 40.76, 30.34), 2, false);
  expect(ogeler).toHaveLength(2);
  expect(ogeler.every((o) => o.kind === 'station')).toBe(true);
});

// Gruplama testleri: iki istasyon aralıkPt ekran noktası arayla, öncelik = maxPowerKw.
const ciftGuc = (
  aralikPt: number,
  zoom: number,
  g1: number | null,
  g2: number | null,
  id1 = 'x',
  id2 = 'y',
) => {
  const [x, y] = ciftIstasyon(aralikPt, zoom);
  return [
    { ...x, id: id1, maxPowerKw: g1 },
    { ...y, id: id2, maxPowerKw: g2 },
  ] as unknown as Station[];
};
const GRUPLAMA_ZOOMU = 12;
const koridor = (liste: Station[], z: number) =>
  queryMapItems(buildStationIndex(liste), cerceve(z), undefined, false);

test('koridor gruplama: üst üste binen çift TEK rozet olur — sayı 2, en güçlünün kimliği, ortada, bounds yok', () => {
  const ogeler = koridor(ciftGuc(10, GRUPLAMA_ZOOMU, 22, 150, 'zayif', 'guclu'), GRUPLAMA_ZOOMU);
  expect(ogeler).toHaveLength(1);
  const [rozet] = ogeler;
  expect(rozet.kind).toBe('cluster');
  if (rozet.kind !== 'cluster') return;
  expect(rozet.count).toBe(2);
  expect(rozet.id).toBe('cluster:koridor:guclu');
  expect(rozet.bounds).toBeNull();
  const dBoylam = (10 * 360) / (256 * 2 ** GRUPLAMA_ZOOMU);
  expect(rozet.coords.latitude).toBeCloseTo(40.76, 9);
  expect(rozet.coords.longitude).toBeCloseTo(30.34 + dBoylam / 2, 9);
});

test('koridor gruplama: gücü bilinmeyen en sona kalır; eşitlikte kimlik belirler (kararlı)', () => {
  expect(koridor(ciftGuc(10, GRUPLAMA_ZOOMU, null, 7, 'b', 'a'), GRUPLAMA_ZOOMU)[0].id).toBe(
    'cluster:koridor:a',
  );
  expect(koridor(ciftGuc(10, GRUPLAMA_ZOOMU, 50, 50, 'z', 'm'), GRUPLAMA_ZOOMU)[0].id).toBe(
    'cluster:koridor:m',
  );
});

test('koridor gruplama: aralık eşiğinin dışındaki çift ikisi de ayrı pin', () => {
  const ogeler = koridor(
    ciftGuc(KORIDOR_PIN_ARALIGI_PT + 14, GRUPLAMA_ZOOMU, 22, 150),
    GRUPLAMA_ZOOMU,
  );
  expect(ogeler).toHaveLength(2);
  expect(ogeler.every((o) => o.kind === 'station')).toBe(true);
});

test("koridor gruplama zoom'a bağlı kapanmaz: 10 pt arayla çift z15'te, z17'de, z18,5'te de rozet", () => {
  // Eskiden ≥ z15'te ayıklama kapanıp ikisi üst üste çiziliyordu (tek pin gibi görünüyordu).
  for (const z of [15, 17, 18.5]) {
    const ogeler = koridor(ciftGuc(10, z, 22, 150), z);
    expect(ogeler, `zoom ${z}`).toHaveLength(1);
    expect(ogeler[0].kind).toBe('cluster');
  }
});

test('yakınlaşınca rozet ayrılır: aynı çift z12de tek rozet, z17de iki ayrı pin', () => {
  const liste = ciftGuc(10, GRUPLAMA_ZOOMU, 22, 150);
  expect(koridor(liste, GRUPLAMA_ZOOMU)).toHaveLength(1);
  // Çift ~290 m arayla; z17 çerçevesi (~360 m) ikisini de görsün diye ortalarına konuyor.
  const dBoylam = (10 * 360) / (256 * 2 ** GRUPLAMA_ZOOMU);
  const yakin = queryMapItems(
    buildStationIndex(liste),
    cerceve(17, 40.76, 30.34 + dBoylam / 2),
    undefined,
    false,
  );
  expect(yakin).toHaveLength(2);
  expect(yakin.every((o) => o.kind === 'station')).toBe(true);
});

test("rozetin expansionZoom'u: +0,5 payla o zoom'da çift ayrılır, 0,5 gerisinde hâlâ rozet", () => {
  const liste = ciftGuc(10, GRUPLAMA_ZOOMU, 22, 150);
  const [rozet] = koridor(liste, GRUPLAMA_ZOOMU);
  expect(rozet.kind).toBe('cluster');
  if (rozet.kind !== 'cluster') return;
  // 10 pt → 36 pt: log2(3,6) ≈ 1,85 zoom.
  expect(rozet.expansionZoom).toBeCloseTo(
    GRUPLAMA_ZOOMU + Math.log2(KORIDOR_PIN_ARALIGI_PT / 10),
    2,
  );
  expect(koridor(liste, rozet.expansionZoom + 0.5)).toHaveLength(2);
  expect(koridor(liste, rozet.expansionZoom - 0.5)).toHaveLength(1);
});

test('aynı koordinattaki istasyonlar: expansionZoom sonsuza gitmez, Google tavanı içinde kalır', () => {
  const ayni = [ist('p', 40.76, 30.34), ist('q', 40.76, 30.34)];
  const [rozet] = koridor(ayni, GRUPLAMA_ZOOMU);
  expect(rozet.kind).toBe('cluster');
  if (rozet.kind === 'cluster') expect(rozet.expansionZoom).toBeLessThanOrEqual(21);
});

test('koridor gruplama: zincirde her üye temsilcisinin aralığı içinde (A–B 30 pt, B–C 30 pt, A–C 60 pt)', () => {
  const dBoylam = (30 * 360) / (256 * 2 ** GRUPLAMA_ZOOMU);
  const zincir = [
    { ...ist('a', 40.76, 30.34), maxPowerKw: 150 },
    { ...ist('b', 40.76, 30.34 + dBoylam), maxPowerKw: 50 },
    { ...ist('c', 40.76, 30.34 + 2 * dBoylam), maxPowerKw: 22 },
  ] as unknown as Station[];
  const ogeler = koridor(zincir, GRUPLAMA_ZOOMU);
  // C, A'ya 60 pt uzakta; B temsilci değil, A'nın üyesi → C kendi pini olarak kalır.
  expect(ogeler).toHaveLength(2);
  const rozet = ogeler.find((o) => o.kind === 'cluster');
  expect(rozet && rozet.kind === 'cluster' && rozet.count).toBe(2);
  expect(ogeler.some((o) => o.kind === 'station' && o.id === 'c')).toBe(true);
});

test('eğimli kamera: viewport.zoom verilince çerçeveden türetilen zoom yerine o kullanılır', () => {
  // Çerçeve z16 genişliğinde (eğimli kamerada sınır kutusu şişiyor), gerçek kamera z17.
  // Çift z17'de 50 pt arayla: gerçek zoom'la ayrı; türetilen z16'yla 25 pt → eskiden gereksiz rozet.
  const idx = buildStationIndex(ciftIstasyon(50, 17));
  const genis = cerceve(16);
  expect(queryMapItems(idx, genis, undefined, false)).toHaveLength(1);
  const ogeler = queryMapItems(idx, { ...genis, zoom: 17 }, undefined, false);
  expect(ogeler).toHaveLength(2);
  expect(ogeler.every((o) => o.kind === 'station')).toBe(true);
});

test('zoomForViewport: zoom verilirse o (0–21 arasına kırpılı), verilmezse çerçeveden', () => {
  const v = cerceve(14);
  expect(zoomForViewport(v)).toBeCloseTo(14, 6);
  expect(zoomForViewport({ ...v, zoom: 17.3 })).toBe(17.3);
  expect(zoomForViewport({ ...v, zoom: 99 })).toBe(21);
  expect(zoomForViewport({ ...v, zoom: Number.NaN })).toBeCloseTo(14, 6);
});

test('kümeli modda (kumele=true) supercluster kümesi olur, koridor rozeti değil', () => {
  const z = KAPANIS - 1;
  const ogeler = queryMapItems(buildStationIndex(ciftGuc(10, z, 22, 150)), cerceve(z));
  const kume = ogeler.find((o) => o.kind === 'cluster');
  expect(kume).toBeDefined();
  expect(kume?.id.startsWith('cluster:koridor:')).toBe(false);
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
