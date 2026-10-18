import { expect, test } from 'vitest';
import { haritaCamiKoyu } from '@/utils/haritaCami';

test('iOS: uydu ve hibritte yüzen cam koyu, standartta açık', () => {
  expect(haritaCamiKoyu('satellite', 'ios')).toBe(true);
  expect(haritaCamiKoyu('hybrid', 'ios')).toBe(true);
  expect(haritaCamiKoyu('standard', 'ios')).toBe(false);
});

test('Android: yüzey zaten opak, hiçbir harita tipinde koyulaşmaz', () => {
  for (const tip of ['standard', 'satellite', 'hybrid'] as const) {
    expect(haritaCamiKoyu(tip, 'android')).toBe(false);
  }
});
