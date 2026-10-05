import { expect, test } from 'vitest';
import { bearingDegrees } from '@/utils/geo';

const o = { latitude: 40, longitude: 30 };

test('bearingDegrees: ana yönler (kuzey 0, doğu 90, güney 180, batı 270)', () => {
  expect(bearingDegrees(o, { latitude: 40.01, longitude: 30 })).toBeCloseTo(0, 1);
  expect(bearingDegrees(o, { latitude: 40, longitude: 30.01 })).toBeCloseTo(90, 0);
  expect(bearingDegrees(o, { latitude: 39.99, longitude: 30 })).toBeCloseTo(180, 1);
  expect(bearingDegrees(o, { latitude: 40, longitude: 29.99 })).toBeCloseTo(270, 0);
});

test('bearingDegrees: çapraz yönler 0–360 aralığında', () => {
  const kd = bearingDegrees(o, { latitude: 40.01, longitude: 30.0131 });
  expect(kd).toBeGreaterThan(40);
  expect(kd).toBeLessThan(50);
  const gb = bearingDegrees(o, { latitude: 39.99, longitude: 29.987 });
  expect(gb).toBeGreaterThan(180);
  expect(gb).toBeLessThan(360);
});

test('bearingDegrees: negatif sonuç çıkmaz (kuzeybatı 315 civarı)', () => {
  const kb = bearingDegrees(o, { latitude: 40.01, longitude: 29.987 });
  expect(kb).toBeGreaterThan(300);
  expect(kb).toBeLessThan(330);
});
