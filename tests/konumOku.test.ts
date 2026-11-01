import { describe, expect, it } from 'vitest';
import { okAyni, okEkranYonu, okuAra, yonuAra, yumusat, type OkDurumu } from '@/utils/konumOku';

describe('yumusat', () => {
  it('uçlarda 0 ve 1, ortada 0,5', () => {
    expect(yumusat(0)).toBe(0);
    expect(yumusat(1)).toBe(1);
    expect(yumusat(0.5)).toBeCloseTo(0.5);
  });

  it('aralığın dışını kırpar', () => {
    expect(yumusat(-3)).toBe(0);
    expect(yumusat(7)).toBe(1);
  });

  it('başta yavaş, sonda yavaş: ilk çeyrekte yarıdan az yol alır', () => {
    expect(yumusat(0.25)).toBeLessThan(0.25);
    expect(yumusat(0.75)).toBeGreaterThan(0.75);
  });
});

describe('yonuAra', () => {
  it('uçlarda başlangıç ve bitişi verir', () => {
    expect(yonuAra(90, 180, 0)).toBeCloseTo(90);
    expect(yonuAra(90, 180, 1)).toBeCloseTo(180);
  });

  it('kuzeyden geçerken EN KISA yolu izler: 350° → 10° yarıda 0°', () => {
    expect(yonuAra(350, 10, 0.5)).toBeCloseTo(0);
    expect(yonuAra(10, 350, 0.5)).toBeCloseTo(0);
  });

  it('sonuç hep 0–360 aralığında', () => {
    for (const t of [0, 0.1, 0.5, 0.9, 1]) {
      const yon = yonuAra(355, 5, t);
      expect(yon).toBeGreaterThanOrEqual(0);
      expect(yon).toBeLessThan(360);
    }
  });

  it('tam ters yönde (180° fark) iki yol da eşit kısa: biri seçilir, bitiş doğru', () => {
    const orta = yonuAra(0, 180, 0.5);
    expect([90, 270].some((beklenen) => Math.abs(orta - beklenen) < 0.001)).toBe(true);
    expect(yonuAra(0, 180, 1)).toBeCloseTo(180);
  });
});

describe('okuAra', () => {
  const A: OkDurumu = { latitude: 40, longitude: 30, yon: 0 };
  const B: OkDurumu = { latitude: 41, longitude: 32, yon: 90 };

  it('konumu doğrusal, yönü en kısa yoldan ara değer alır', () => {
    expect(okuAra(A, B, 0.5)).toEqual({ latitude: 40.5, longitude: 31, yon: 45 });
  });

  it('t=0 başlangıcı, t=1 hedefi verir', () => {
    expect(okuAra(A, B, 0)).toEqual(A);
    expect(okuAra(A, B, 1)).toEqual(B);
  });
});

describe('okAyni', () => {
  it('aynı durumda true, herhangi bir alan farklıysa false', () => {
    const a: OkDurumu = { latitude: 40, longitude: 30, yon: 10 };
    expect(okAyni(a, { ...a })).toBe(true);
    expect(okAyni(a, { ...a, latitude: 40.0001 })).toBe(false);
    expect(okAyni(a, { ...a, longitude: 30.0001 })).toBe(false);
    expect(okAyni(a, { ...a, yon: 11 })).toBe(false);
  });
});

describe('okEkranYonu', () => {
  it('harita gidiş yönüne dönükken ok hep yukarı (0), yön ne olursa olsun', () => {
    for (const yon of [0, 45, 90, 271, 359]) expect(okEkranYonu('heading', yon, 123)).toBe(0);
  });

  it('kuzeye kilitli kipte ok gidiş yönüne döner', () => {
    expect(okEkranYonu('follow', 90, 0)).toBe(90);
    expect(okEkranYonu('follow', 359, 0)).toBe(359);
  });

  it('takip kapalıyken ok = gidiş yönü − kamera yönü (0–360 aralığında)', () => {
    expect(okEkranYonu('none', 90, 90)).toBe(0);
    expect(okEkranYonu('none', 90, 0)).toBe(90);
    expect(okEkranYonu('none', 10, 350)).toBe(20);
    expect(okEkranYonu('none', 350, 10)).toBe(340);
  });

  it('takip kapalı ve kamera yönü henüz ölçülmediyse harita kuzeye dönük sayılır', () => {
    expect(okEkranYonu('none', 120, undefined)).toBe(120);
  });
});
