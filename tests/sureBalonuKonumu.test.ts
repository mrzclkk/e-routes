import { expect, test } from 'vitest';
import { BALON_ENGEL_ORANI, sureBalonuNoktasi } from '@/screens/home/map/sureBalonuKonumu';
import { distanceMeters } from '@/utils/geo';
import type { Coords } from '@/types';

/** Kuzeye düz giden rota: `n` nokta, toplam `enlemFarki` derece. */
function duzRota(n: number, enlemFarki: number): { points: Coords[] } {
  return {
    points: Array.from({ length: n }, (_, i) => ({
      latitude: 40 + (enlemFarki * i) / (n - 1),
      longitude: 30,
    })),
  };
}

/** Düz kuzey rotasının uzunluğu (kapsam). */
const kapsam = (rota: { points: Coords[] }) =>
  distanceMeters(rota.points[0], rota.points[rota.points.length - 1]);

test('engel yoksa eski davranış: noktaların oran-ıncı dilimi', () => {
  const rota = duzRota(101, 0.1);
  expect(sureBalonuNoktasi(rota, 0.4, [])).toBe(rota.points[40]);
  expect(sureBalonuNoktasi(rota, 0.6, [])).toBe(rota.points[61]);
});

test('hedef dilim engelden uzaksa yerinde kalır', () => {
  const rota = duzRota(101, 0.1);
  expect(sureBalonuNoktasi(rota, 0.4, [rota.points[100]])).toBe(rota.points[40]);
});

test('durak balonun tam altındaysa balon, eşik kadar uzaktaki en yakın rota noktasına kayar', () => {
  // 111 nokta: eşik 19,8 adım — adım sayısına tam denk gelmez (eşitlikte kayan nokta kararsız).
  const rota = duzRota(111, 0.11); // ~12,2 km, nokta aralığı ~111 m
  const hedef = 44; // round(111 × 0,4)
  const durak = rota.points[hedef];
  const sonuc = sureBalonuNoktasi(rota, 0.4, [durak]) as Coords;
  const esik = kapsam(rota) * BALON_ENGEL_ORANI;
  expect(distanceMeters(sonuc, durak)).toBeGreaterThanOrEqual(esik);
  // En yakın temiz nokta: hedefe bir adım daha yakın nokta hâlâ eşiğin içinde.
  const i = rota.points.indexOf(sonuc);
  const birAdimYakin = rota.points[i > hedef ? i - 1 : i + 1];
  expect(distanceMeters(birAdimYakin, durak)).toBeLessThan(esik);
});

test('durağa 30 m yakın ama eşiğin içindeki balon da kayar (eski 30 m eşiği yetmiyordu)', () => {
  const rota = duzRota(101, 0.1);
  // ~330 m yanda: 30 m'den uzak, ekranda hâlâ üst üste (eşik ~2 km).
  const durak = rota.points[43];
  const sonuc = sureBalonuNoktasi(rota, 0.4, [durak]);
  expect(sonuc).not.toBe(rota.points[40]);
});

test('aynı geometri farklı ölçekte aynı indeksi seçer (eşik rotanın kapsamına oranlı)', () => {
  const kucuk = duzRota(111, 0.011); // ~1,2 km
  const buyuk = duzRota(111, 1.1); // ~122 km
  const kucukSonuc = sureBalonuNoktasi(kucuk, 0.4, [kucuk.points[44]]) as Coords;
  const buyukSonuc = sureBalonuNoktasi(buyuk, 0.4, [buyuk.points[44]]) as Coords;
  expect(kucuk.points.indexOf(kucukSonuc)).toBe(buyuk.points.indexOf(buyukSonuc));
});

test('birden çok engel: başlangıç, durak ve varış birlikte atlanır', () => {
  const rota = duzRota(101, 0.1);
  const engeller = [rota.points[0], rota.points[40], rota.points[100]];
  const sonuc = sureBalonuNoktasi(rota, 0.4, engeller) as Coords;
  const esik = kapsam(rota) * BALON_ENGEL_ORANI;
  for (const e of engeller) expect(distanceMeters(sonuc, e)).toBeGreaterThanOrEqual(esik);
});

test('hiçbir nokta temiz değilse en uzak kalan nokta seçilir, hata atmaz', () => {
  const rota = duzRota(11, 0.001); // ~111 m, eşik ~20 m
  // Her ~11 m'de bir engel: her nokta eşiğin içinde.
  const engeller = rota.points;
  const sonuc = sureBalonuNoktasi(rota, 0.4, engeller);
  expect(sonuc).not.toBeNull();
  expect(rota.points).toContain(sonuc);
});

test('rota noktası yoksa null', () => {
  expect(sureBalonuNoktasi({ points: [] }, 0.4, [{ latitude: 40, longitude: 30 }])).toBeNull();
});

test('tek noktalı rota çökmez', () => {
  const tek = { points: [{ latitude: 40, longitude: 30 }] };
  expect(sureBalonuNoktasi(tek, 0.4, [{ latitude: 40, longitude: 30 }])).toBe(tek.points[0]);
});
