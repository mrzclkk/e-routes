import { distanceMeters } from '@/utils/geo';
import type { Coords, Station } from '@/types';

/**
 * Bir DURAĞIN üstündeki istasyon pini bu kadar yakınsa gizlenir. Durak zaten
 * numaralı kendi pinini çiziyor; altında istasyonun kendi pini kalınca ikisi
 * üst üste biniyordu (Android emülatörde görüldü). Kimliğe (`id`) bakmak yetmiyor:
 * veri kaynağında aynı yer için iki ayrı kayıt (farklı kimlik, aynı konum)
 * bulunabiliyor. Yalnız çakışmayı kapatacak kadar küçük (komşu istasyonu gizlemesin).
 */
export const DURAK_YAKINLIK_ESIGI_M = 30;

/**
 * Rota üstü istasyon pinlerinden, varışın (`VARIS_YAKINLIK_ESIGI_M`, ayrı eşik) ve
 * eklenen durakların altında kalanları ayıklar. Saf: `RouteLayer` kullanır.
 *
 * Listeyi (`RouteStationsPanel`) etkilemez — yalnız HARİTADAKİ pinler.
 */
export function koridorPinleriniSuz(
  istasyonlar: readonly Station[],
  varis: Coords | null,
  varisEsigiM: number,
  duraklar: readonly Coords[],
): Station[] {
  if (varis === null && duraklar.length === 0) return [...istasyonlar];
  return istasyonlar.filter(
    (s) =>
      (varis === null || distanceMeters(s.coords, varis) > varisEsigiM) &&
      duraklar.every((d) => distanceMeters(s.coords, d) > DURAK_YAKINLIK_ESIGI_M),
  );
}
