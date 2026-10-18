import { expect, test } from 'vitest';
import { haritaCamiKoyu } from '@/utils/haritaCami';

test('uydu ve hibritte yüzen cam koyu, standartta açık (iOS ve Android aynı)', () => {
  expect(haritaCamiKoyu('satellite')).toBe(true);
  expect(haritaCamiKoyu('hybrid')).toBe(true);
  expect(haritaCamiKoyu('standard')).toBe(false);
});
