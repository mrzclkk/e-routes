import { describe, expect, it } from 'vitest';
import { yumusakAraDeger } from '@/utils/gecis';

describe('yumusakAraDeger', () => {
  it('uçlarda tam değerleri verir', () => {
    expect(yumusakAraDeger(110, 437, 0)).toBe(110);
    expect(yumusakAraDeger(110, 437, 1)).toBe(437);
  });

  it('oran sınır dışındaysa kırpar', () => {
    expect(yumusakAraDeger(110, 437, -0.5)).toBe(110);
    expect(yumusakAraDeger(110, 437, 1.7)).toBe(437);
  });

  it('tekdüze ilerler ve ortada tam yarıdadır (yavaş başla, yavaş bitir)', () => {
    let onceki = 110;
    for (let k = 0.05; k <= 1; k += 0.05) {
      const v = yumusakAraDeger(110, 437, k);
      expect(v).toBeGreaterThanOrEqual(onceki);
      onceki = v;
    }
    expect(yumusakAraDeger(0, 100, 0.5)).toBeCloseTo(50, 6);
    // Başta doğrusaldan yavaş, sonda doğrusaldan ileride.
    expect(yumusakAraDeger(0, 100, 0.1)).toBeLessThan(10);
    expect(yumusakAraDeger(0, 100, 0.9)).toBeGreaterThan(90);
  });

  it('azalan yönde de çalışır', () => {
    expect(yumusakAraDeger(437, 110, 1)).toBe(110);
    expect(yumusakAraDeger(437, 110, 0.5)).toBeCloseTo(273.5, 6);
  });
});
