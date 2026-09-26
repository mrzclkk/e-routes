const KIRP = { overflow: 'hidden' } as const;

/**
 * Android ripple'ının düğmenin kendi yuvarlak köşesine kırpılması
 * (spec 2026-09-25, alt iş A — risk tablosu; son gözden geçirme 2026-09-26).
 *
 * `android_ripple` `foreground: true` iken maskesi dikdörtgen; görünüm kendi
 * şekline ancak `overflow` görünür değilse kırpılıyor. Kırpan bir üst kap
 * yoksa (pill düğme, arama kapsülü, "Vazgeç") köşelerden gri kare taşıyordu.
 * Yalnız Android'de ve düğmenin KENDİ stilinde sayısal `borderRadius` varken
 * kırpıyor; iOS'ta hiçbir şey eklemiyor (görünüm aynen kalsın).
 *
 * `react-native` içe aktarmıyor ki Vitest'te doğrudan sınanabilsin.
 */
export function rippleKirpmasi(
  duzStil: { borderRadius?: unknown } | null | undefined,
  android: boolean,
): typeof KIRP | null {
  return android && typeof duzStil?.borderRadius === 'number' ? KIRP : null;
}
