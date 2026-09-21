import { expect, test } from 'vitest';
import { geceMi, gunesYuksekligi } from '@/utils/gunes';

const serdivan = { latitude: 40.7594, longitude: 30.3444 };
const sydney = { latitude: -33.87, longitude: 151.21 };

// Tarihler UTC verilyor; Serdivan yazın UTC+3, kışın UTC+3 (Türkiye sabit).
const utc = (iso: string) => new Date(iso);

test('Serdivan: yaz öğleni gündüz, gece yarısı gece', () => {
  expect(geceMi(utc('2026-06-21T09:00:00Z'), serdivan)).toBe(false); // 12:00 yerel
  expect(geceMi(utc('2026-06-21T21:00:00Z'), serdivan)).toBe(true); // 00:00 yerel
});

test('Serdivan: kış öğleni gündüz, gece yarısı gece', () => {
  expect(geceMi(utc('2026-12-21T09:00:00Z'), serdivan)).toBe(false);
  expect(geceMi(utc('2026-12-21T21:00:00Z'), serdivan)).toBe(true);
});

test('mevsim farkı: 18:00 yerelde kışın gece, yazın gündüz', () => {
  // Sabit saat eşiği kullansaydık bu ikisi aynı sonucu verirdi — asıl mesele bu.
  const kis = utc('2026-12-21T15:00:00Z'); // 18:00 yerel
  const yaz = utc('2026-06-21T15:00:00Z'); // 18:00 yerel
  expect(geceMi(kis, serdivan)).toBe(true);
  expect(geceMi(yaz, serdivan)).toBe(false);
});

test('güney yarıküre mevsimi ters çevirir', () => {
  // Aralık Sydney'de yaz: yerel 19:00'da (08:00Z) hâlâ gündüz.
  expect(geceMi(utc('2026-12-21T08:00:00Z'), sydney)).toBe(false);
  // Haziran Sydney'de kış: aynı yerel saatte karanlık.
  expect(geceMi(utc('2026-06-21T08:00:00Z'), sydney)).toBe(true);
});

test('güneş yüksekliği öğlen tepede, gece yarısı en altta', () => {
  const oglen = gunesYuksekligi(utc('2026-06-21T09:00:00Z'), serdivan);
  const geceYarisi = gunesYuksekligi(utc('2026-06-21T21:00:00Z'), serdivan);
  expect(oglen).toBeGreaterThan(60); // 21 Haziran, 40° enlem → ~73°
  expect(geceYarisi).toBeLessThan(-10);
});
