import { expect, test } from 'vitest';
import {
  approachHeading,
  guidingHeading,
  aheadStations,
  followingManeuver,
  isOffRoute,
  nextManeuver,
  OFFROUTE_ENTER_M,
  progressOnRoute,
  remaining,
  remainingWaypoints,
  routeMetrics,
  splitRouteAtProgress,
  routeHeadingAhead,
  travelHeading,
} from '@/utils/navGuide';
import { cumulativeAlong } from '@/utils/geo';
import type { Route, RouteStation, RouteStep } from '@/types';

const step = (name: string, distanceMeters: number, durationSeconds: number): RouteStep => ({
  maneuver: { type: 'turn', modifier: 'right', location: { latitude: 0, longitude: 0 } },
  name,
  distanceMeters,
  durationSeconds,
});

const arriveStep: RouteStep = {
  maneuver: { type: 'arrive', location: { latitude: 40, longitude: 31 } },
  name: '',
  distanceMeters: 0,
  durationSeconds: 0,
};

// 40. enlemde batı→doğu düz rota (~85 km). 3 "adım": her biri geometrinin bir dilimi.
const rota: Route = {
  id: 'r',
  points: [
    { latitude: 40, longitude: 30.0 },
    { latitude: 40, longitude: 30.5 },
    { latitude: 40, longitude: 31.0 },
  ],
  encodedPolyline: 'x',
  distanceMeters: 85000,
  durationSeconds: 3600,
  steps: [step('Başlangıç Cd.', 42000, 1800), step('Orta Blv.', 43000, 1800), arriveStep],
};

test('routeMetrics: stepEndMeters artan, sonuncu geometriye yakın (%2 içinde)', () => {
  const m = routeMetrics(rota);
  expect(m.stepEndMeters[0]).toBeGreaterThan(0);
  expect(m.stepEndMeters[1]).toBeGreaterThan(m.stepEndMeters[0]);
  const son = m.stepEndMeters[m.stepEndMeters.length - 1];
  expect(Math.abs(son - m.totalMeters) / m.totalMeters).toBeLessThan(0.02);
});

test('progressOnRoute: rota başındaki konum → ilerleme ~0, snap rota üzerinde', () => {
  const m = routeMetrics(rota);
  const r = progressOnRoute(rota, { latitude: 40, longitude: 30.01 }, m);
  expect(r.progressMeters).toBeLessThan(2000);
  expect(r.snapped.latitude).toBeCloseTo(40, 3);
  expect(r.perpendicularMeters).toBeLessThan(50);
});

test('nextManeuver: ilk dilimde → 2. adımın manevrası, kalan mesafe azalıyor', () => {
  const m = routeMetrics(rota);
  const yakin = nextManeuver(rota, 1000, m);
  const ileri = nextManeuver(rota, 40000, m);
  expect(yakin?.streetName).toBe('Orta Blv.');
  expect(ileri?.streetName).toBe('Orta Blv.');
  expect(ileri!.distanceMeters).toBeLessThan(yakin!.distanceMeters);
});

test('nextManeuver: steps boş → null', () => {
  const bos = { ...rota, steps: [] };
  const m = routeMetrics(bos);
  expect(nextManeuver(bos, 1000, m)).toBeNull();
});

test('nextManeuver: son adıma girince → null (arrive)', () => {
  const m = routeMetrics(rota);
  expect(nextManeuver(rota, 84999, m)).toBeNull();
});

// Ara duraklı rota (OSRM her durak için bir `arrive` + yeni bacağın `depart`'ını verir).
// `arrive` adımları 0 m uzunlukta; geometri 85 km, bacak sınırı 42 km civarı.
const departStep = (name: string): RouteStep => ({
  maneuver: { type: 'depart', modifier: 'left', location: { latitude: 40, longitude: 30.5 } },
  name,
  distanceMeters: 0,
  durationSeconds: 0,
});
const durakArrive: RouteStep = {
  maneuver: { type: 'arrive', modifier: 'right', location: { latitude: 40, longitude: 30.5 } },
  name: 'Durak Sk.',
  distanceMeters: 0,
  durationSeconds: 0,
};
const durakliRota: Route = {
  ...rota,
  steps: [
    step('Başlangıç Cd.', 20000, 900),
    step('Durağa Giden Yol', 22000, 900),
    durakArrive,
    departStep('Durak Çıkışı'),
    step('Orta Blv.', 20000, 900),
    step('Son Sk.', 23000, 900),
    arriveStep,
  ],
};

test('nextManeuver: ara durağa yaklaşırken banner boş kalmaz — durak adımı döner', () => {
  const m = routeMetrics(durakliRota);
  // İlerleme: 'Durağa Giden Yol' adımının içinde, durağa yaklaşıyoruz.
  const yakin = nextManeuver(durakliRota, 38000, m);
  expect(yakin?.type).toBe('arrive');
  expect(yakin?.streetName).toBe('Durak Sk.');
  expect(yakin!.distanceMeters).toBeGreaterThan(0);
  expect(yakin!.distanceMeters).toBeLessThan(5000);
});

test('nextManeuver: durak geçilince sıradaki gerçek manevra döner, `depart` gösterilmez', () => {
  const m = routeMetrics(durakliRota);
  const gecildi = nextManeuver(durakliRota, 43000, m);
  expect(gecildi?.type).toBe('turn');
  expect(gecildi?.streetName).toBe('Son Sk.');
});

test('nextManeuver: rotanın SON adımındaki varış hâlâ null (phase: arrived gösterir)', () => {
  const m = routeMetrics(durakliRota);
  expect(nextManeuver(durakliRota, m.totalMeters - 100, m)).toBeNull();
});

test("followingManeuver: ara durağın ardındaki `depart` 'sonra ...' satırına yön uydurmaz", () => {
  const m = routeMetrics(durakliRota);
  // Sıradaki 'Durağa Giden Yol'un sonundaki durak değil, ondan bir önceki adımdayız:
  // sıradaki = durak (arrive), ardındaki = depart → null.
  expect(nextManeuver(durakliRota, 38000, m)?.type).toBe('arrive');
  expect(followingManeuver(durakliRota, 38000, m)).toBeNull();
});

// Dört adım: sıradakinin ARDINDA gerçek bir manevra olsun (üç adımlı `rota`da
// ardındaki hep `arrive`).
const dortAdim: Route = {
  ...rota,
  steps: [
    step('Başlangıç Cd.', 20000, 900),
    step('Orta Blv.', 22000, 900),
    step('Son Sk.', 43000, 1800),
    arriveStep,
  ],
};

test('followingManeuver: sıradakinin ardındaki adım, daha uzakta', () => {
  const m = routeMetrics(dortAdim);
  const sonraki = nextManeuver(dortAdim, 1000, m);
  const ardindaki = followingManeuver(dortAdim, 1000, m);
  expect(sonraki?.streetName).toBe('Orta Blv.');
  expect(ardindaki?.streetName).toBe('Son Sk.');
  expect(ardindaki!.distanceMeters).toBeGreaterThan(sonraki!.distanceMeters);
});

test('followingManeuver: ardındaki varış adımıysa → null', () => {
  const m = routeMetrics(rota);
  // Üç adımlı rotada sıradaki 'Orta Blv.', ardındaki `arrive`.
  expect(nextManeuver(rota, 1000, m)?.streetName).toBe('Orta Blv.');
  expect(followingManeuver(rota, 1000, m)).toBeNull();
});

test('remaining: başta ≈ tüm rota, ortada ≈ yarısı', () => {
  const m = routeMetrics(rota);
  const bas = remaining(rota, 0, m);
  const orta = remaining(rota, m.totalMeters / 2, m);
  expect(bas.meters).toBeCloseTo(m.totalMeters, -2);
  expect(orta.meters).toBeCloseTo(m.totalMeters / 2, -2);
  expect(orta.seconds).toBeLessThan(bas.seconds);
});

test('remaining: steps boş → durationSeconds orantısal', () => {
  const bos = { ...rota, steps: [] };
  const m = routeMetrics(bos);
  expect(remaining(bos, m.totalMeters / 2, m).seconds).toBeCloseTo(1800, -2);
});

test('isOffRoute: histerezis', () => {
  expect(isOffRoute(45, false)).toBe(false);
  expect(isOffRoute(OFFROUTE_ENTER_M + 5, false)).toBe(true);
  expect(isOffRoute(40, true)).toBe(true); // girdikten sonra 30-50 arası hâlâ off
  expect(isOffRoute(25, true)).toBe(false);
});

test('aheadStations: progressMeters altındakiler düşer, kalan sıralı', () => {
  const s = (id: string, p: number): RouteStation =>
    ({
      station: { id },
      progressMeters: p,
      perpendicularMeters: 0,
      detour: { addedSeconds: 0, addedMeters: 0, approximate: true },
      connectorMatch: 'unknown',
    }) as RouteStation;
  const out = aheadStations([s('a', 1000), s('b', 5000), s('c', 3000)], 2000);
  expect(out.map((r) => r.station.id)).toEqual(['c', 'b']);
});

test('splitRouteAtProgress: rota ortasında bölünüyor, ikisi de kesim noktasında buluşuyor', () => {
  const cumulative = cumulativeAlong(rota.points);
  const kesim = { latitude: 40, longitude: 30.5 };
  const { gecilen, kalan } = splitRouteAtProgress(rota.points, cumulative, cumulative[1], kesim);
  // Geçilen: başlangıç köşesi + kesim. Kalan: kesim + son köşe.
  expect(gecilen[0]).toEqual(rota.points[0]);
  expect(gecilen[gecilen.length - 1]).toEqual(kesim);
  expect(kalan[0]).toEqual(kesim);
  expect(kalan[kalan.length - 1]).toEqual(rota.points[rota.points.length - 1]);
});

test('splitRouteAtProgress: ilerleme 0 → geçilen neredeyse boş, kalan tüm rota', () => {
  const cumulative = cumulativeAlong(rota.points);
  const { gecilen, kalan } = splitRouteAtProgress(rota.points, cumulative, 0, rota.points[0]);
  expect(gecilen).toHaveLength(2); // [başlangıç, başlangıç] -- görünmez sıfır uzunluk
  expect(kalan).toHaveLength(rota.points.length);
});

test('travelHeading: yeterince hızlıyken (≥1,5 m/s) GPS gidiş yönü kullanılıyor', () => {
  expect(travelHeading(90, 5, 200)).toBe(90);
});

test('travelHeading: yavaşken (yürüme hızının altı) pusulaya düşülüyor', () => {
  expect(travelHeading(90, 0.5, 200)).toBe(200);
});

test('travelHeading: hız null iken pusulaya düşülüyor', () => {
  expect(travelHeading(90, null, 200)).toBe(200);
});

test('travelHeading: hızlı ama GPS yönü yokken pusulaya düşülüyor', () => {
  expect(travelHeading(null, 5, 200)).toBe(200);
});

test('travelHeading: pusula da yokken GPS gidiş yönüne düşülüyor', () => {
  expect(travelHeading(90, 0.5, null)).toBe(90);
});

test('travelHeading: ikisi de yokken kuzey (0)', () => {
  expect(travelHeading(null, null, null)).toBe(0);
});

// `rota` 30.0→31.0 boylamında düz; 30.2 ≈ 17 km, 30.4 ≈ 34 km, 30.8 ≈ 68 km.
const durakA = { latitude: 40, longitude: 30.2 };
const durakB = { latitude: 40, longitude: 30.4 };
const durakC = { latitude: 40.001, longitude: 30.8 };

test('remainingWaypoints: geçilen duraklar düşer, kalanlar korunur', () => {
  const m = routeMetrics(rota);
  // 25 km'deyiz: A (17 km) geride, B (34 km) ve C (68 km) önde.
  expect(remainingWaypoints(rota, m, 25_000, [durakA, durakB, durakC])).toEqual([durakB, durakC]);
});

test('remainingWaypoints: sonradan eklenen durak rota sırasına yerleşir', () => {
  const m = routeMetrics(rota);
  // Sürüşte eklenen C listenin sonunda değil, B'den önce geliyorsa öne alınır.
  expect(remainingWaypoints(rota, m, 0, [durakC, durakB])).toEqual([durakB, durakC]);
});

test('remainingWaypoints: durak yoksa boş', () => {
  expect(remainingWaypoints(rota, routeMetrics(rota), 10_000, [])).toEqual([]);
});

test('routeMetrics: adım sonları polyline ölçüsüne ölçeklenir — son adım tam rota uzunluğunda biter', () => {
  // Adımların toplamı (85.000) polyline'ın haversine uzunluğundan (~85,2 km)
  // farklı: OSRM ile aynı yol iki ayrı ölçüyle geliyor. Ölçeklemeden son
  // manevranın mesafesi aradaki fark kadar şaşardı.
  const m = routeMetrics(rota);
  expect(m.stepEndMeters[m.stepEndMeters.length - 1]).toBeCloseTo(m.totalMeters, 6);
  expect(m.stepEndMeters[0]).toBeCloseTo((42000 / 85000) * m.totalMeters, 6);
});

// --- routeHeadingAhead: sürüş kamerası gidilecek yöne baksın ---
// 40. enlemde batı→doğu düz rota: yön ~doğu (90°).
test('routeHeadingAhead: doğuya giden düz rotada ~90°, ilerlemeden bağımsız', () => {
  const m = routeMetrics(rota);
  expect(routeHeadingAhead(rota, 0, m)).toBeCloseTo(90, 0);
  expect(routeHeadingAhead(rota, 30_000, m)).toBeCloseTo(90, 0);
});

// L biçimli kısa rota: önce ~200 m KUZEY, sonra ~200 m DOĞU.
const lRota: Route = {
  ...rota,
  points: [
    { latitude: 40.0, longitude: 30.0 },
    { latitude: 40.0018, longitude: 30.0 },
    { latitude: 40.0018, longitude: 30.0023 },
  ],
};

test('routeHeadingAhead: virajdan uzakken yolun yönüne (kuzey) bakar', () => {
  const m = routeMetrics(lRota);
  expect(routeHeadingAhead(lRota, 0, m)).toBeCloseTo(0, 0);
});

test('routeHeadingAhead: viraja yaklaşırken dönüşü önceden gösterir (kuzey ile doğu arası)', () => {
  const m = routeMetrics(lRota);
  const virajOncesi = routeHeadingAhead(lRota, 180, m) as number;
  expect(virajOncesi).toBeGreaterThan(15);
  expect(virajOncesi).toBeLessThan(85);
});

test('routeHeadingAhead: virajı geçince yeni yöne (doğu) bakar', () => {
  const m = routeMetrics(lRota);
  expect(routeHeadingAhead(lRota, 260, m)).toBeCloseTo(90, 0);
});

test('routeHeadingAhead: rotanın sonunda son kesitin yönünde kalır (rastgele sapmaz)', () => {
  const m = routeMetrics(lRota);
  expect(routeHeadingAhead(lRota, m.totalMeters, m)).toBeCloseTo(90, 0);
  expect(routeHeadingAhead(lRota, m.totalMeters - 2, m)).toBeCloseTo(90, 0);
});

test('routeHeadingAhead: ilerleme aralık dışındaysa kırpılır', () => {
  const m = routeMetrics(lRota);
  expect(routeHeadingAhead(lRota, -50, m)).toBeCloseTo(0, 0);
  expect(routeHeadingAhead(lRota, 9e9, m)).toBeCloseTo(90, 0);
});

test('routeHeadingAhead: tek noktalı ya da sıfır uzunluklu rota → null (çağıran GPS/pusulaya düşer)', () => {
  const tek: Route = { ...rota, points: [{ latitude: 40, longitude: 30 }] };
  expect(routeHeadingAhead(tek, 0, routeMetrics(tek))).toBeNull();
  const ayni: Route = {
    ...rota,
    points: [
      { latitude: 40, longitude: 30 },
      { latitude: 40, longitude: 30 },
    ],
  };
  expect(routeHeadingAhead(ayni, 0, routeMetrics(ayni))).toBeNull();
});

// --- approachHeading: "Rotaya git" aşamasında gidilecek yön ---
const konum = { latitude: 40, longitude: 30 };
const kuzey100 = { latitude: 40.0009, longitude: 30 }; // ~100 m kuzey

test('approachHeading: dururken rotadaki en yakın noktaya (kuzey) döner, pusulaya/kuzeye değil', () => {
  expect(approachHeading(konum, kuzey100, null, null, 200)).toBeCloseTo(0, 0);
  expect(approachHeading(konum, { latitude: 40, longitude: 30.001 }, null, 0.2, 200)).toBeCloseTo(
    90,
    0,
  );
});

test('approachHeading: hareket ediyorsa (≥1,5 m/s) GPS gidiş yönü kazanır', () => {
  expect(approachHeading(konum, kuzey100, 135, 8, 200)).toBe(135);
});

test("approachHeading: hedef 10 m'den yakınsa eski davranış (pusula)", () => {
  const yakin = { latitude: 40.00003, longitude: 30 };
  expect(approachHeading(konum, yakin, null, null, 200)).toBe(200);
});

// --- guidingHeading: rotadayken yön rotadan; hareketliyken ters GPS yönü kazanır ---
test('guidingHeading: dururken ya da yön yokken rota yönü', () => {
  expect(guidingHeading(90, null, null)).toBe(90);
  expect(guidingHeading(90, 270, 0.5)).toBe(90); // yavaş: GPS yönü gürültü
});

test('guidingHeading: hareketliyken GPS yönü rotayla uyumluysa (≤90°) rota yönü', () => {
  expect(guidingHeading(90, 130, 10)).toBe(90);
  expect(guidingHeading(350, 10, 10)).toBe(350); // 0° sarmalı: fark 20°
});

test('guidingHeading: hareketliyken GPS yönü rotaya ters (>90°) ise GPS kazanır (yanlış kola oturma)', () => {
  expect(guidingHeading(90, 270, 10)).toBe(270);
  expect(guidingHeading(10, 200, 10)).toBe(200);
});
