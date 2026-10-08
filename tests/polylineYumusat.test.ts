import { expect, test } from 'vitest';
import { yumusatPolyline, YUMUSATMA_YARICAPI_M } from '@/utils/polylineYumusat';
import { distanceMeters, distanceToPolylineMeters } from '@/utils/geo';
import type { Coords } from '@/types';

/** `metre` kadar doğuya/kuzeye giden bir nokta (40°N civarı). */
const noktaMetre = (orijin: Coords, doguM: number, kuzeyM: number): Coords => ({
  latitude: orijin.latitude + kuzeyM / 111_320,
  longitude: orijin.longitude + doguM / (111_320 * Math.cos((orijin.latitude * Math.PI) / 180)),
});

const O: Coords = { latitude: 40, longitude: 30 };

/** Uzunluk (metre). */
const uzunluk = (p: readonly Coords[]) =>
  p.slice(1).reduce((t, n, i) => t + distanceMeters(p[i], n), 0);

test('iki ya da daha az nokta olduğu gibi döner (kopya)', () => {
  const iki = [O, noktaMetre(O, 100, 0)];
  expect(yumusatPolyline(iki)).toEqual(iki);
  expect(yumusatPolyline([])).toEqual([]);
});

test('düz çizgi (köşe yok) değişmez', () => {
  const duz = [O, noktaMetre(O, 100, 0), noktaMetre(O, 200, 0), noktaMetre(O, 300, 0)];
  expect(yumusatPolyline(duz)).toEqual(duz);
});

test('hafif viraj (< 25°) dokunulmadan kalır — yol eğrisinin kendi noktaları', () => {
  const viraj = [O, noktaMetre(O, 100, 0), noktaMetre(O, 200, 20), noktaMetre(O, 300, 40)];
  expect(yumusatPolyline(viraj)).toEqual(viraj);
});

test('90° dönüş yayla yuvarlanır: köşe noktası kalkar, nokta sayısı artar, uçlar aynı', () => {
  const kose = noktaMetre(O, 200, 0);
  const rota = [O, kose, noktaMetre(O, 200, 200)];
  const s = yumusatPolyline(rota);
  expect(s.length).toBeGreaterThan(rota.length);
  expect(s[0]).toBe(rota[0]);
  expect(s[s.length - 1]).toBe(rota[2]);
  // Keskin köşenin kendisi artık çizgide yok: en yakın nokta köşeden uzak.
  const enYakin = Math.min(...s.map((n) => distanceMeters(n, kose)));
  expect(enYakin).toBeGreaterThan(4); // yay köşeyi içeriden keser
  expect(enYakin).toBeLessThan(YUMUSATMA_YARICAPI_M);
});

test('yuvarlanmış çizgi orijinalden en çok yarıçap kadar sapar, boyu biraz kısalır', () => {
  const rota = [O, noktaMetre(O, 200, 0), noktaMetre(O, 200, 200)];
  const s = yumusatPolyline(rota);
  for (const n of s) {
    expect(distanceToPolylineMeters(n, rota)).toBeLessThan(YUMUSATMA_YARICAPI_M);
  }
  expect(uzunluk(s)).toBeLessThan(uzunluk(rota));
  expect(uzunluk(s)).toBeGreaterThan(uzunluk(rota) - 2 * YUMUSATMA_YARICAPI_M);
});

test('kısa parçalarda kesim parçanın yarısını aşmaz: komşu yaylar üst üste binmez', () => {
  // 10 m'lik parçalar, 16 m yarıçap: kesim en çok 5 m.
  const merdiven = [
    O,
    noktaMetre(O, 100, 0),
    noktaMetre(O, 100, 10),
    noktaMetre(O, 110, 10),
    noktaMetre(O, 110, 20),
    noktaMetre(O, 300, 20),
  ];
  const s = yumusatPolyline(merdiven);
  // Çıktı sırası: başlangıçtan bitişe doğru ilerliyor (geri dönüş yok) — boylam azalmıyor.
  for (let i = 1; i < s.length; i++) {
    expect(s[i].longitude).toBeGreaterThanOrEqual(s[i - 1].longitude - 1e-9);
  }
  expect(uzunluk(s)).toBeLessThan(uzunluk(merdiven) + 1);
});

test('U dönüşü (geri dönüş) çökmeden bir yay üretir', () => {
  const u = [O, noktaMetre(O, 200, 0), noktaMetre(O, 5, 8)];
  const s = yumusatPolyline(u);
  expect(s.length).toBeGreaterThan(3);
  expect(s.every((n) => Number.isFinite(n.latitude) && Number.isFinite(n.longitude))).toBe(true);
});

test('çakışık (tekrarlı) noktalar sıfıra bölme üretmez', () => {
  const rota = [O, O, noktaMetre(O, 200, 0), noktaMetre(O, 200, 0), noktaMetre(O, 200, 200)];
  const s = yumusatPolyline(rota);
  expect(s.every((n) => Number.isFinite(n.latitude) && Number.isFinite(n.longitude))).toBe(true);
});

test('büyük rota (40 bin nokta) hızlı: bir seferde 200 ms altında', () => {
  const n = 40_000;
  const rota: Coords[] = Array.from({ length: n }, (_, i) =>
    noktaMetre(O, i * 10, (i % 2) * 12 * (i % 5 === 0 ? 3 : 1)),
  );
  const t0 = performance.now();
  const s = yumusatPolyline(rota);
  expect(performance.now() - t0).toBeLessThan(200);
  expect(s.length).toBeGreaterThanOrEqual(n);
});
