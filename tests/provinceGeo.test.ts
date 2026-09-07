import { expect, test } from 'vitest';
import { provinceForPoint, provincesForBounds, provincesForPolyline } from '@/data/turkeyProvinces';

test('provinceForPoint Ankara merkezini Ankara döndürür', () => {
  expect(provinceForPoint({ latitude: 39.92077, longitude: 32.85411 })).toBe('Ankara');
});

test('provinceForPoint Türkiye dışını (Rodos) null döndürür', () => {
  expect(provinceForPoint({ latitude: 36.16, longitude: 27.92 })).toBeNull();
});

test('provincesForBounds tek ili içine alan küçük çerçeve o ili döndürür', () => {
  const list = provincesForBounds({
    minLat: 39.85,
    maxLat: 39.99,
    minLon: 32.78,
    maxLon: 32.92,
  });
  expect(list).toContain('Ankara');
});

test('provincesForBounds il sınırına oturan çerçeve birden çok il döndürür', () => {
  // İstanbul / Kocaeli sınırı civarı
  const list = provincesForBounds({
    minLat: 40.9,
    maxLat: 41.1,
    minLon: 29.3,
    maxLon: 29.9,
  });
  expect(list).toContain('İstanbul');
  expect(list).toContain('Kocaeli');
});

test('provincesForPolyline rota kutusunu kapsayan illeri döndürür', () => {
  // Serdivan (Sakarya) -> Kadıköy (İstanbul) kaba iki nokta
  const list = provincesForPolyline([
    { latitude: 40.7594, longitude: 30.3444 },
    { latitude: 40.99, longitude: 29.03 },
  ]);
  expect(list).toContain('Sakarya');
  expect(list).toContain('İstanbul');
  expect(list).toContain('Kocaeli');
});

test('provincesForBounds boş/ters çerçevede boş dizi döndürür', () => {
  expect(provincesForBounds({ minLat: 10, maxLat: 11, minLon: 10, maxLon: 11 })).toEqual([]);
});
