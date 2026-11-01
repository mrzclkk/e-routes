import { distanceMeters } from '@/utils/geo';
import type { Coords, NavPhase } from '@/types';

/** Bundan yakın sapma GPS gürültüsü: çizgi çizilmez (ok zaten rotanın üstünde). */
export const BAGLANTI_MIN_M = 8;
/**
 * Bundan uzakta çizgi anlamsız: başka şehirden planlanmış rotada ya da yoldan
 * kilometrelerce uzakta ekranı kesen uzun bir çizgi olurdu (`useNavGuide`
 * `TO_ROUTE_MAX_M` ile aynı sınır).
 */
export const BAGLANTI_MAX_M = 300;

/**
 * Canlı konum rotadan ayrıyken, konumdan rotanın devam ettiği noktaya giden kısa
 * bağlantı çizgisi — sürücü "rotaya şuradan bağlan" görsün.
 *
 * Neden gerekli: OSRM rotayı en yakın SÜRÜLEBİLİR yola oturtuyor, sürücü ise
 * otoparkta, bahçede ya da yol kenarında olabilir. Çizgi olmadan ok ile rota
 * başlangıcı arasında açıklanamayan bir boşluk kalıyordu (kullanıcı bildirdi).
 *
 * Yalnız rotaya henüz oturmamış (`toRoute`) ya da rotadan çıkmış (`offRoute`)
 * aşamalarda: rotadayken (`guiding`) ok zaten rotaya oturmuş noktada duruyor.
 *
 * @returns `[konum, rotadakiNokta]` ya da çizilmeyecekse `null`.
 */
export function konumBaglantisi(
  asama: NavPhase,
  konum: Coords | null,
  rotadakiNokta: Coords,
): [Coords, Coords] | null {
  if (asama !== 'toRoute' && asama !== 'offRoute') return null;
  if (!konum) return null;
  const metre = distanceMeters(konum, rotadakiNokta);
  if (metre < BAGLANTI_MIN_M || metre > BAGLANTI_MAX_M) return null;
  return [konum, rotadakiNokta];
}
