import { searchStations } from '@/services/chargingStations';
import { distanceMeters, distanceToPolylineMeters, progressAlongPolyline } from '@/utils/geo';
import type { Coords, Route, RouteStation, Station } from '@/types';

/**
 * Seçilen rotanın çevresindeki şarj istasyonları (Faz 8).
 *
 * İki aşamalı: önce rota boyunca örnek noktalarda istasyon aranıyor, sonra
 * gelenler rotaya olan GERÇEK mesafelerine göre eleniyor. Tek aşamada
 * olmuyor çünkü arama servisi "şu noktanın N km çevresi" diye çalışıyor;
 * "şu çizginin N km çevresi" diye bir sorgu yok.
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

/**
 * Arama noktaları arasındaki hedef aralık.
 *
 * Arama yarıçapı bunun üstünde seçiliyor ki daireler örtüşsün ve iki nokta
 * arasında taranmamış boşluk kalmasın.
 */
const SAMPLE_SPACING_M = 15_000;
const SEARCH_RADIUS_M = 10_000;

/**
 * Bir rota için atılacak en fazla arama sayısı.
 *
 * İstanbul–Ankara gibi 450 km'lik bir rotada 15 km aralık 30 arama demek;
 * her biri sonuç tavanına çarparsa dörde bölünüyor ve tek rota planlaması
 * 150 isteğe çıkabiliyor. Günlük kota 2500 olduğu için bu bile ölümcül değil
 * ama sınırsız bırakmak yanlış: uzun rotalarda aralık otomatik büyüyor,
 * yani koridor biraz daha seyrek taranıyor.
 */
const MAX_SAMPLE_POINTS = 20;

/** Rota noktalarının kümülatif mesafeleri — ilerleme hesabı için. */
function cumulativeDistances(points: Coords[]): number[] {
  const toplam: number[] = [0];
  for (let i = 1; i < points.length; i += 1) {
    toplam.push(toplam[i - 1] + distanceMeters(points[i - 1], points[i]));
  }
  return toplam;
}

/**
 * Rota boyunca, aralarında kabaca eşit mesafe olan arama noktaları seçer.
 *
 * Ham polyline noktalarını kullanmıyoruz: 1000+ nokta var ve şehir içinde
 * metrelerce aralıklarla dizilmişler; her biri için arama yapmak kotayı
 * saniyeler içinde bitirirdi.
 */
export function sampleAlongRoute(points: Coords[], cumulative: number[]): Coords[] {
  const toplamUzunluk = cumulative[cumulative.length - 1] ?? 0;
  if (toplamUzunluk === 0) return points.slice(0, 1);

  const istenen = Math.ceil(toplamUzunluk / SAMPLE_SPACING_M) + 1;
  const adet = Math.max(2, Math.min(MAX_SAMPLE_POINTS, istenen));
  const aralik = toplamUzunluk / (adet - 1);

  const ornekler: Coords[] = [];
  let segment = 1;
  for (let i = 0; i < adet; i += 1) {
    const target = i * aralik;
    while (segment < points.length - 1 && cumulative[segment] < target) segment += 1;
    const length = cumulative[segment] - cumulative[segment - 1];
    const fraction = length > 0 ? (target - cumulative[segment - 1]) / length : 0;
    const a = points[segment - 1];
    const b = points[segment];
    ornekler.push({
      latitude: a.latitude + (b.latitude - a.latitude) * fraction,
      longitude: a.longitude + (b.longitude - a.longitude) * fraction,
    });
  }
  return ornekler;
}

/**
 * Rotanın koridorundaki istasyonları bulur, yol boyunca sıralı döndürür.
 *
 * Aramalar paralel yapılıyor ve biri patlarsa diğerleri kaybolmuyor: eksik
 * bir liste, boş listeden iyi. Hepsi birden patlarsa hata yukarı gidiyor —
 * o durumda elimizde sonuç yok, "istasyon yok" demek yanlış olur.
 */
export async function findStationsAlongRoute(
  route: Route,
  corridorMeters: number = DEFAULT_CORRIDOR_M,
): Promise<RouteStation[]> {
  if (route.points.length === 0) return [];

  const cumulative = cumulativeDistances(route.points);
  const ornekler = sampleAlongRoute(route.points, cumulative);

  const sonuclar = await Promise.all(
    ornekler.map((nokta) =>
      searchStations(nokta, SEARCH_RADIUS_M).then(
        (liste): { liste: Station[]; hata?: unknown } => ({ liste }),
        (hata: unknown) => ({ liste: [] as Station[], hata }),
      ),
    ),
  );

  // Tek tük arama patlarsa devam ediyoruz (eksik liste, boş listeden iyi) ama
  // HEPSİ patladıysa elimizde bilgi yok demektir. Bunu boş liste diye geçmek
  // kullanıcıya "rota üzerinde istasyon yok" dedirtirdi — oysa sorun bağlantı.
  const basarisiz = sonuclar.filter((s) => s.hata !== undefined);
  if (basarisiz.length === sonuclar.length && sonuclar.length > 0) {
    throw basarisiz[0].hata;
  }

  // Örnek daireleri örtüştüğü için aynı istasyon birden çok kez geliyor.
  const benzersiz = new Map<string, Station>();
  for (const sonuc of sonuclar) {
    for (const istasyon of sonuc.liste) benzersiz.set(istasyon.id, istasyon);
  }

  const koridorda: RouteStation[] = [];
  for (const istasyon of benzersiz.values()) {
    const sapma = distanceToPolylineMeters(istasyon.coords, route.points);
    if (sapma > corridorMeters) continue;

    koridorda.push({
      station: istasyon,
      detourMeters: Math.round(sapma),
      progressMeters: Math.round(progressAlongPolyline(istasyon.coords, route.points, cumulative)),
    });
  }

  return koridorda.sort((a, b) => a.progressMeters - b.progressMeters);
}
