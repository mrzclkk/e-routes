import {
  progressOnRoute,
  routeMetrics,
  splitRouteAtProgress,
  type RouteMetrics,
} from '@/utils/navGuide';
import type { Coords, Route } from '@/types';

/**
 * Konum rotanın bu kadar yakınındaysa "rotanın üstünde" sayılır. `OFFROUTE_ENTER_M`
 * (sürüşte sapma eşiği, 50 m) iki katı: önizlemede GPS ve yol genişliği payı.
 */
export const ROTA_UZERINDE_M = 100;

/**
 * Önizlemede rotanın "geçilen" (soluk) ve "kalan" (yeşil) bölümleri; `null` →
 * rotanın tamamı kalan (yeşil) çizilir. Ayrım YALNIZ rota kullanıcının kendi
 * konumundan başlıyorsa (`konumdan`: "Konumunuz") VE konum rotanın üstündeyse
 * yapılır: ilerledikçe geçilen yolun grileşmesi o iş için. Başlangıç elle
 * seçilmişse (ör. Avcılar) rota henüz sürülmüyor, "geçilen" diye bir şey yok.
 *
 * Eskiden konum nerede olursa olsun en yakın rota noktasına oturtulup oraya
 * kadarı "geçilmiş" sayılıyordu: Avcılar → İzmit rotasını Sakarya'dan kurunca
 * konum rotanın İZMİT ucuna en yakındı, rotanın tamamı soluk griye boyanıyordu
 * (2026-10-08, kullanıcı: "yeşil göstermedi"). Rota kullanıcının bulunduğu
 * yerden geçmiyorsa geçilen yol diye bir şey yok.
 *
 * `metrikler`: çağıranın önbelleğinden (`routeMetrics`, rota sabitken bir kez).
 */
export function onizlemeBolumleri(
  rota: Route,
  konum: Coords | null,
  konumdan: boolean,
  metrikler: RouteMetrics = routeMetrics(rota),
): { gecilen: Coords[]; kalan: Coords[] } | null {
  if (!konum || !konumdan) return null;
  const ilerleme = progressOnRoute(rota, konum, metrikler);
  if (ilerleme.perpendicularMeters > ROTA_UZERINDE_M) return null;
  return splitRouteAtProgress(
    rota.points,
    metrikler.cumulative,
    ilerleme.progressMeters,
    ilerleme.snapped,
  );
}
