import type { TrackingMode } from '@/screens/home/HomeContext';
import type { Coords } from '@/types';

/**
 * Konum takibi sırasında kameraya ne söylenecek? `null`: dokunma.
 *
 * - Takip kapalı ya da konum yok → dokunma.
 * - Takip AZ ÖNCE açıldı (`none` → …) → dokunma: konum tuşu yakınlaştırmalı
 *   odaklanmayı zaten başlattı; ikinci bir `animateCamera` onu yarıda kesip
 *   zoom'u uygulatmıyordu (v1 kuralı, kararlar.md 2026-09-15). Takip bir
 *   SONRAKİ konum okumasında devam eder.
 * - Pusuladan takibe dönüş (`heading` → `follow`) → merkez + KUZEY. Pusula
 *   aboneliği kapanınca harita son açıda kalıyordu; kullanıcı elle
 *   döndürmek zorunda kalıyordu (2026-10-01, kullanıcı bildirdi).
 * - Diğer her durumda yalnız merkez kayar (zoom ve açı değişmez; pusula
 *   modunda açıyı `PusulaTakibi` veriyor).
 */
export function takipKamerasi(
  onceki: TrackingMode,
  simdi: TrackingMode,
  konum: Coords | null,
): { center: Coords; heading?: number } | null {
  if (simdi === 'none' || !konum) return null;
  if (onceki === 'none') return null;
  if (onceki === 'heading' && simdi === 'follow') return { center: konum, heading: 0 };
  return { center: konum };
}
