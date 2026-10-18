import { expect, test } from 'vitest';
import {
  ANA_YOL_AZAMI_EK_MESAFE_M,
  ANA_YOL_AZAMI_MESAFE_CARPANI,
  ANA_YOL_AZAMI_SURE_CARPANI,
  anaYolIndeksi,
  arayolMetresi,
} from '@/services/anaYol';

const adim = (distanceMeters: number, durationSeconds: number) => ({
  distanceMeters,
  durationSeconds,
});

// 25 km/s = 6,94 m/s (konut sokağı profil hızı), 55 km/s = 15,3 m/s (ikincil yol).
const SOKAK = (m: number) => adim(m, m / 6.94);
const ANA_YOL = (m: number) => adim(m, m / 15.3);

test('arayolMetresi: yalnız ortalama hızı ≤ 30 km/s olan adımların uzunluğunu toplar', () => {
  expect(arayolMetresi([SOKAK(400), ANA_YOL(1200), SOKAK(100)])).toBeCloseTo(500, 0);
  expect(arayolMetresi([ANA_YOL(1000)])).toBe(0);
  expect(arayolMetresi([])).toBe(0);
});

test('arayolMetresi: varış/başlangıç gibi 0 m ve 0 sn adımlar sayıyı bozmaz', () => {
  expect(arayolMetresi([adim(0, 0), SOKAK(300), adim(0, 0)])).toBeCloseTo(300, 0);
  // Süresi 0 ama uzunluğu olan adım (geometri hatası): sonsuz hız sayılmaz, arayol DEĞİL.
  expect(arayolMetresi([adim(50, 0)])).toBe(0);
});

test('arayolMetresi: trafik ışığı/dönüş cezası alan ana yol adımı (≥ 40 km/s) arayol sayılmaz', () => {
  // 500 m'lik ikincil yol, ışık + dönüş cezasıyla 41 sn: 12,2 m/s ≈ 44 km/s.
  expect(arayolMetresi([adim(500, 41)])).toBe(0);
});

const rota = (sureSn: number, mesafeM: number, arayolMetre?: number) => ({
  durationSeconds: sureSn,
  distanceMeters: mesafeM,
  arayolMetre,
});

test('anaYolIndeksi: tek rota ya da boş liste → 0 (en hızlı)', () => {
  expect(anaYolIndeksi([])).toBe(0);
  expect(anaYolIndeksi([rota(600, 5000, 3000)])).toBe(0);
});

test('anaYolIndeksi: hızlı rota arayol ağırlıklı, alternatif bir ana yol rotasıysa onu seçer', () => {
  // 7 dk / 2,6 km, 1,9 km arayol  vs  8 dk / 3,3 km, 400 m arayol.
  const secim = anaYolIndeksi([rota(420, 2600, 1900), rota(480, 3300, 400)]);
  expect(secim).toBe(1);
});

test('anaYolIndeksi: kazanç küçükse (< 250 m) en hızlı kalır — gereksiz değişiklik yok', () => {
  expect(anaYolIndeksi([rota(420, 2600, 600), rota(450, 2900, 420)])).toBe(0);
});

test('anaYolIndeksi: kazanç rotanın kendi arayolunun < %30 ise en hızlı kalır', () => {
  // 3000 → 2300: 700 m kazanç ama %23 (< %30): ikisi de zaten arayol ağırlıklı.
  expect(anaYolIndeksi([rota(900, 7000, 3000), rota(960, 7600, 2300)])).toBe(0);
  // 3000 → 2000: %33 → seçilir.
  expect(anaYolIndeksi([rota(900, 7000, 3000), rota(960, 7600, 2000)])).toBe(1);
});

test('anaYolIndeksi: süre sınırını aşan alternatif seçilmez', () => {
  const hizli = rota(600, 5000, 2000);
  const cokYavas = rota(600 * (ANA_YOL_AZAMI_SURE_CARPANI + 0.05), 6000, 0);
  expect(anaYolIndeksi([hizli, cokYavas])).toBe(0);
  const sinirda = rota(600 * ANA_YOL_AZAMI_SURE_CARPANI, 6000, 0);
  expect(anaYolIndeksi([hizli, sinirda])).toBe(1);
});

test('anaYolIndeksi: mesafe sınırını aşan dolambaç seçilmez', () => {
  const hizli = rota(600, 5000, 2000);
  const dolambac = rota(620, 5000 * (ANA_YOL_AZAMI_MESAFE_CARPANI + 0.1), 0);
  expect(anaYolIndeksi([hizli, dolambac])).toBe(0);
});

test('anaYolIndeksi: birkaç aday arasında EN AZ arayollu olanı seçer', () => {
  const secim = anaYolIndeksi([
    rota(600, 5000, 2500),
    rota(640, 6000, 1200),
    rota(660, 7000, 300),
    rota(650, 6500, 900),
  ]);
  expect(secim).toBe(2);
});

test('anaYolIndeksi: arayol bilgisi olmayan rota (eski/eksik veri) hiç aday olmaz', () => {
  expect(anaYolIndeksi([rota(600, 5000, undefined), rota(640, 6000, 0)])).toBe(0);
  expect(anaYolIndeksi([rota(600, 5000, 2000), rota(640, 6000, undefined)])).toBe(0);
});

test('anaYolIndeksi: ek mesafe sınırını aşan dolambaç seçilmez (oran sınırın içinde olsa da)', () => {
  // ×1,5 (< ×1,6) ama +5 km: uzun rotada oran küçük görünse de kilometrelerce dolambaç.
  const hizli = rota(1800, 10000, 4000);
  const uzun = rota(1900, 10000 + ANA_YOL_AZAMI_EK_MESAFE_M + 3000, 300);
  expect(uzun.distanceMeters / hizli.distanceMeters).toBeLessThan(ANA_YOL_AZAMI_MESAFE_CARPANI);
  expect(anaYolIndeksi([hizli, uzun])).toBe(0);
});

test('anaYolIndeksi: 2026-10-16 kullanıcı örneği — 2,6 km yolculuğa 5,3 km dolambaç seçilmez', () => {
  // Loca → Oncharge (Serdivan): en hızlı 6,5 dk / 2565 m / arayol 2437 m;
  // OSRM'in tek alternatifi 7,0 dk / 5278 m / arayol 432 m (×2,06). Telefonda "saçma" bulundu.
  expect(anaYolIndeksi([rota(390, 2565, 2437), rota(420, 5278, 432)])).toBe(0);
});
