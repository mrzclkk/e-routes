import { provincesForPolyline } from '@/data/turkeyProvinces';
import { UserError } from '@/services/errors';
import { ensureProvince, getStations } from '@/store/stationStore';
import { distanceMeters, distanceToPolylineMeters, progressAlongPolyline } from '@/utils/geo';
import type { Coords, Route, RouteStation } from '@/types';

/**
 * Seçilen rotanın çevresindeki şarj istasyonları (Faz 8).
 *
 * Rotanın geçtiği iller `stationStore`'dan (Firestore önbelleği) yükleniyor,
 * sonra koridora (rotaya `corridorMeters`'ten yakın) düşenler istemcide
 * süzülüp yol boyunca sıralanıyor. Canlı TomTom aramasına gidilmiyor —
 * eskiden rota boyunca örnek noktalarda arama yapılıyordu.
 */

/**
 * Rotaya bu mesafeden uzaktaki istasyonlar listeye girmiyor.
 *
 * 1 km bilinçli bir seçim. Sapma mesafesi **gidiş-dönüş** olarak ödeniyor:
 * 5 km'lik bir sapma, menzil kaygısıyla şarj arayan sürücüye 10 km'ye mal
 * oluyor — yani çözmeye çalıştığı sorunu büyütüyor.
 *
 * Ölçümle de doğrulandı (Serdivan–Kadıköy, 139 km):
 *
 *   0,5 km → 63 istasyon      2 km → 156
 *     1 km → 98 istasyon      5 km → 227
 *
 * 5 km'de liste taranamaz hâle geliyor. 1 km yol kenarı sayılabilecek
 * mesafeyi tutuyor ve 10 km'de ~7 seçenek bırakıyor.
 *
 * Bu bir varsayılan; çağıran taraf `corridorMeters` ile değiştirebiliyor.
 * Anadolu'da istasyon seyrek olduğu için orada geniş koridor mantıklı
 * olabilir — sabit bir sayı her yere uymuyor.
 */
export const DEFAULT_CORRIDOR_M = 1_000;

/** Rota noktalarının kümülatif mesafeleri — yol boyunca ilerleme hesabı için. */
function cumulativeDistances(points: Coords[]): number[] {
  const toplam: number[] = [0];
  for (let i = 1; i < points.length; i += 1) {
    toplam.push(toplam[i - 1] + distanceMeters(points[i - 1], points[i]));
  }
  return toplam;
}

/**
 * Rotanın koridorundaki istasyonları bulur, yol boyunca sıralı döndürür.
 *
 * Rotanın sınır kutusuyla kesişen illerin önbellekleri yükleniyor
 * (`stationStore`), sonra rotaya `corridorMeters`'ten yakın olanlar
 * istemcide süzülüyor. Örnek nokta / canlı arama yok.
 */
export async function findStationsAlongRoute(
  route: Route,
  corridorMeters: number = DEFAULT_CORRIDOR_M,
): Promise<RouteStation[]> {
  if (route.points.length === 0) return [];

  const cumulative = cumulativeDistances(route.points);

  const iller = provincesForPolyline(route.points);
  const durumlar = await Promise.all(iller.map((il) => ensureProvince(il)));
  const adaylar = getStations(iller);

  // Rotanın geçtiği illerin HEPSİ yüklenemediyse (çevrimdışı, ya da
  // taranmamış ilin canlı yedeği de patladı) elimizde bilgi yok. Boş liste
  // dönmek "rota üzerinde istasyon yok" dedirtir — oysa sorun bağlantı.
  if (adaylar.length === 0 && durumlar.length > 0 && durumlar.every((d) => d === 'error')) {
    throw new UserError('Rota üzerindeki istasyonlar alınamadı. Bağlantını kontrol et.');
  }

  const koridorda: RouteStation[] = [];
  for (const istasyon of adaylar) {
    const sapma = distanceToPolylineMeters(istasyon.coords, route.points);
    if (sapma > corridorMeters) continue;

    koridorda.push({
      station: istasyon,
      perpendicularMeters: Math.round(sapma),
      progressMeters: Math.round(progressAlongPolyline(istasyon.coords, route.points, cumulative)),
      detour: { addedSeconds: 0, addedMeters: 0, approximate: true },
      connectorMatch: 'unknown',
    });
  }

  return koridorda.sort((a, b) => a.progressMeters - b.progressMeters);
}
