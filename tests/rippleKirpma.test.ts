import { describe, expect, it } from 'vitest';
import { rippleKirpmasi } from '@/components/rippleKirpma';

// Android'de `foreground` ripple'ın maskesi dikdörtgen; görünüm kendi yuvarlak
// şekline ancak `overflow` görünür değilse kırpılıyor. Kırpan bir üst kap
// yoksa (pill düğme, arama kapsülü, "Vazgeç") köşelerden gri kare taşıyordu
// (son gözden geçirme bulgusu, 2026-09-26).
describe('rippleKirpmasi', () => {
  it("Android'de sayısal köşe yarıçapı varsa kırpar", () => {
    expect(rippleKirpmasi({ borderRadius: 999 }, true)).toEqual({ overflow: 'hidden' });
  });

  it("Android'de köşe yarıçapı yoksa kırpmaz (üst kap kırpıyor olabilir)", () => {
    const yaricapsiz: { borderRadius?: unknown; padding: number } = { padding: 8 };
    expect(rippleKirpmasi(yaricapsiz, true)).toBeNull();
    expect(rippleKirpmasi(undefined, true)).toBeNull();
  });

  it("iOS'ta hiçbir zaman kırpmaz (görünüm aynen kalsın)", () => {
    expect(rippleKirpmasi({ borderRadius: 999 }, false)).toBeNull();
  });
});
