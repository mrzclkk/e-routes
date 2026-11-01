/**
 * Harita çizgilerinin iki platformda AYNI görünmesi için küçük düzeltmeler — saf, Vitest'te çalışır.
 *
 * `react-native-maps` 1.27.2: `strokeWidth` iki platformda NOKTA (pt) cinsinden
 * (Android kütüphanede `density` ile çarpıyor, "iOS ile eşit olsun diye"), ama
 * `lineDashPattern` Android'de PİKSEL cinsinden uygulanıyor: aynı `[8, 7]` iOS'ta 8 pt
 * kesik + 7 pt boşluk, Android'de 8 px + 7 px, yani yoğunluğu 2,6 olan bir ekranda
 * 2,6 kat küçük (`kesikliDesen` bunu düzeltir).
 *
 * İkinci fark: kütüphane `lineCap`'i VARSAYILAN `'round'` geçiyor. Android yuvarlak uçta
 * her kesiği tek NOKTAYA (`Dot`) çeviriyor, kesik uzunluğunu yok sayıyor (iOS gerçek kesik
 * çiziyor). Kesikli çizgide `lineCap="butt"` AÇIKÇA verilmeli (`KESIKLI_UC`); yoksa Android'de
 * desen ne olursa olsun nokta nokta çıkar (yan yana testte bulundu, 2026-11-01).
 */

/** Kesikli çizgide uç biçimi: Android'de nokta yerine gerçek kesik için `butt` şart. */
export const KESIKLI_UC = 'butt' as const;

/** Kesikli çizgi deseni (pt cinsinden) → platformun beklediği birim. */
export function kesikliDesen(
  desen: readonly number[],
  platform: string,
  pikselOrani: number,
): number[] {
  if (platform !== 'android') return [...desen];
  return desen.map((n) => n * pikselOrani);
}
