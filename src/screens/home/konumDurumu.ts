import type { UseLocationResult } from '@/hooks/useLocation';

/**
 * İzin var ama konum henüz gelmedi mi? (N16 araştırması, kararlar.md)
 *
 * Son bilinen konum yoksa liste ve haritanın ilk odaklanması canlı GPS
 * sabitini bekliyor; Android'de sürekli dinleme yalnız GPS olduğu için
 * (N1 düzeltmesi) iç mekânda bu uzayabilir (N13). O sırada ana sayfa
 * "Konumun bekleniyor…" satırı gösteriyor — boş kalmıyor.
 *
 * İzin durumu okunurken (`checking`, ilk <1 sn) `false`: satır yanıp
 * sönmesin. İzin yoksa `false`: "Konum izni gerekli" bölümü o durumu anlatıyor.
 */
export function konumBekleniyorMu(location: Pick<UseLocationResult, 'status' | 'coords'>): boolean {
  return location.status === 'granted' && location.coords === null;
}
