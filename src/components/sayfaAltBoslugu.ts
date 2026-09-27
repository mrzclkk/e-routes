import { spacing } from '@/theme';

/**
 * Küçük basamakta kapsülün ekranın altından yüksekliği (`collapsedBottomGap`,
 * `SheetBackground`). Saf — test edilebilsin diye işletim sistemi parametre.
 *
 * iOS: Apple'da kapsül ev çubuğunun hemen üstünde yüzüyor; ince çubuğun 6pt
 * içine inmesi sorun değil.
 *
 * Android: kapsül sistem gezinme çubuğunun TAMAMEN üstünde, arada küçük boşluk
 * (fark listesi S3). 3 tuşlu gezinmede çubuk 48dp ve opak — iOS formülü kartı
 * çubuğun 6dp içine sokuyor, "Bitir"in altı ve kartın köşeleri kesiliyordu.
 * Hareketli gezinmede (24dp jest alanı) de aynı kural: tek kural, eşik yok
 * (2026-09-27 kararı).
 */
export function sayfaAltBoslugu(bottomInset: number, os: string): number {
  if (os === 'android') return Math.max(bottomInset + spacing.sm, spacing.md);
  return Math.max(bottomInset - 6, spacing.md);
}
