import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ExpoConfig } from 'expo/config';
import appConfig from '../app.config';
import {
  ACILIS,
  LOGO_PT,
  akiciKareSayaci,
  PIN_KUTUSU_PX,
  TUVAL_PX,
  pencereKaymasi,
  pinKutusuPt,
} from '@/components/acilisPlani';

/** PNG başlığından (IHDR) genişlik ve yükseklik. */
function pngBoyutu(yol: string): { w: number; h: number } {
  const b = readFileSync(resolve(__dirname, '..', yol));
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

describe('açılış animasyonu — varlıklar ve ölçüler', () => {
  it('pin katmanları sınır kutusu boyutunda, logo ve kaynak tuval kare', () => {
    expect(pngBoyutu('assets/acilis-pin-kontur.png')).toEqual({
      w: PIN_KUTUSU_PX.w,
      h: PIN_KUTUSU_PX.h,
    });
    expect(pngBoyutu('assets/acilis-pin-dolu.png')).toEqual({
      w: PIN_KUTUSU_PX.w,
      h: PIN_KUTUSU_PX.h,
    });
    expect(pngBoyutu('assets/acilis-logo.png')).toEqual({ w: TUVAL_PX, h: TUVAL_PX });
    expect(pngBoyutu('assets/splash-icon.png')).toEqual({ w: TUVAL_PX, h: TUVAL_PX });
  });

  it('pin kutusu logonun içinde kalır', () => {
    expect(PIN_KUTUSU_PX.x + PIN_KUTUSU_PX.w).toBeLessThanOrEqual(TUVAL_PX);
    expect(PIN_KUTUSU_PX.y + PIN_KUTUSU_PX.h).toBeLessThanOrEqual(TUVAL_PX);
  });

  it("pt'ye ölçekleme: 1200 px → LOGO_PT", () => {
    const k = pinKutusuPt();
    expect(k.left).toBeCloseTo((PIN_KUTUSU_PX.x * LOGO_PT) / TUVAL_PX);
    expect(k.height).toBeCloseTo((PIN_KUTUSU_PX.h * LOGO_PT) / TUVAL_PX);
  });

  it('native açılış ekranıyla aynı boyut: splash imageWidth === LOGO_PT', () => {
    const config = appConfig({
      config: { name: 'E-Route', slug: 'e-route' },
    } as Parameters<typeof appConfig>[0]) as ExpoConfig;
    const girdi = config.plugins?.find(
      (p): p is [string, Record<string, unknown>] =>
        Array.isArray(p) && p[0] === 'expo-splash-screen',
    );
    expect(girdi?.[1].imageWidth).toBe(LOGO_PT);
  });
});

describe('açılış animasyonu — dolum penceresi', () => {
  it('boşken pencere tam yükseklik kadar aşağıda, doluyken yerinde', () => {
    expect(pencereKaymasi(0, 100)).toBe(100);
    expect(pencereKaymasi(0.25, 100)).toBe(75);
    expect(pencereKaymasi(1, 100)).toBe(0);
  });

  it('aralık dışı ilerleme sınırlanır', () => {
    expect(pencereKaymasi(-1, 100)).toBe(100);
    expect(pencereKaymasi(2, 100)).toBe(0);
  });

  it('zaman çizelgesi tutarlı: bekleme hedefi < 1, zaman aşımı asgariden uzun', () => {
    expect(ACILIS.ilkHedef).toBeGreaterThan(0);
    expect(ACILIS.ilkHedef).toBeLessThan(1);
    expect(ACILIS.zamanAsimiMs).toBeGreaterThan(ACILIS.ilkAsamaMs + ACILIS.bitirMs);
    expect(ACILIS.yedekGostermeMs).toBeLessThan(ACILIS.zamanAsimiMs);
  });
});

describe('açılış animasyonu — sakinlik', () => {
  it('zamanında gelen kareler sayacı artırır, geç kare sıfırlar', () => {
    let sayac = 0;
    for (let i = 0; i < ACILIS.akiciKareAdedi; i++) sayac = akiciKareSayaci(sayac, 16.7);
    expect(sayac).toBe(ACILIS.akiciKareAdedi);
    expect(akiciKareSayaci(sayac, ACILIS.akiciKareMs + 1)).toBe(0);
  });

  it('sınır değerindeki kare (tam akiciKareMs) akıcı sayılır', () => {
    expect(akiciKareSayaci(2, ACILIS.akiciKareMs)).toBe(3);
  });

  it('sakinlik sınırı zaman aşımından kısa', () => {
    expect(ACILIS.sakinlikSiniriMs).toBeLessThan(ACILIS.zamanAsimiMs);
  });
});
