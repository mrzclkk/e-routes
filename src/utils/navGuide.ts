import { cumulativeAlong, projectOntoPolyline } from '@/utils/geo';
import type { Coords, Route, RouteStation } from '@/types';
import type { NextManeuver } from '@/types/nav';

/**
 * Sessiz canlı rehberin saf hesabı (Spec 2B).
 *
 * Ağ/GPS yok — hepsi `Route` + `Coords` üzerinden. `useNavGuide` bu
 * fonksiyonları konum akışıyla birleştirir. Spec 1'in `projectOntoPolyline`'ı
 * rotaya snap + ilerleme için yeniden kullanılıyor.
 */

/** Rotadan bu kadar uzaklaşınca "rotadan çıktın"; geri girmek için 30 m. */
export const OFFROUTE_ENTER_M = 50;
export const OFFROUTE_EXIT_M = 30;

/**
 * Varışa bu kadar yakın bir istasyon "Varış" pin'iyle aynı noktaya denk
 * gelip üst üste biniyordu (kullanıcı bildirdi, gerçek cihazda görüldü) —
 * hem rota önizlemesi (`RouteLayer`) hem canlı sürüş (`NavScreen`) aynı
 * eşikle koridor istasyonlarını haritadan (listeden DEĞİL) süzüyor.
 */
export const VARIS_YAKINLIK_ESIGI_M = 80;

export interface RouteMetrics {
  /** Rota köşelerinin kümülatif kuş uçuşu mesafeleri. */
  cumulative: number[];
  totalMeters: number;
  /** Her adımın rota başından BİTİŞİNE kadarki kümülatif mesafesi. */
  stepEndMeters: number[];
}

/** Bir kez hesapla (route sabit), her konum güncellemesinde yeniden kullan. */
export function routeMetrics(route: Route): RouteMetrics {
  const cumulative = cumulativeAlong(route.points);
  const totalMeters = cumulative[cumulative.length - 1] ?? 0;
  // Adım sonları, ilerlemenin ölçüldüğü cetvele (`cumulative`) ÖLÇEKLENİR.
  // OSRM'in adım mesafeleri ile bizim polyline kümülatifimiz aynı yolu iki ayrı
  // ölçüyle veriyor (OSRM kendi Dünya yarıçapını ve tam hassasiyetli geometriyi
  // kullanıyor; biz 1e-5'e yuvarlanmış polyline üzerinde haversine). Fark
  // binde birin altında ama yol boyunca birikiyor: yüzlerce km'lik rotanın
  // sonunda "300 m sonra sağa" yüz metreden fazla şaşabiliyordu. Ölçekleyince
  // son adımın sonu tam rota uzunluğuna denk geliyor.
  let adimToplami = 0;
  for (const s of route.steps) adimToplami += s.distanceMeters;
  const olcek = adimToplami > 0 && totalMeters > 0 ? totalMeters / adimToplami : 1;
  const stepEndMeters: number[] = [];
  let acc = 0;
  for (const s of route.steps) {
    acc += s.distanceMeters;
    stepEndMeters.push(acc * olcek);
  }
  return { cumulative, totalMeters, stepEndMeters };
}

export function progressOnRoute(
  route: Route,
  coords: Coords,
  m: RouteMetrics,
): { progressMeters: number; perpendicularMeters: number; snapped: Coords } {
  const p = projectOntoPolyline(coords, route.points, m.cumulative);
  return {
    progressMeters: p.progressMeters,
    perpendicularMeters: p.perpendicularMeters,
    snapped: p.snapped,
  };
}

/** İçinde bulunulan adımın indeksi: ilk `stepEndMeters[i] > progress`. */
function currentStepIndex(m: RouteMetrics, progressMeters: number): number {
  for (let i = 0; i < m.stepEndMeters.length; i += 1) {
    if (m.stepEndMeters[i] > progressMeters) return i;
  }
  return m.stepEndMeters.length - 1;
}

/**
 * Sıradaki manevra: içinde bulunulan adım `i` bitince `steps[i + 1]`'e
 * giriliyor; OSRM'de manevra adımın BAŞINDA. Kalan mesafe = adım `i`'nin
 * sonuna kalan. `steps` boş / `i + 1` yok / sıradaki `arrive` (varış, banner
 * yerine `phase: 'arrived'` gösterilir) → `null`.
 */
function manevra(
  route: Route,
  progressMeters: number,
  m: RouteMetrics,
  adimSonrasi: 1 | 2,
): NextManeuver | null {
  if (route.steps.length === 0) return null;
  const i = currentStepIndex(m, progressMeters);
  const hedef = route.steps[i + adimSonrasi];
  if (!hedef || hedef.maneuver.type === 'arrive') return null;
  return {
    type: hedef.maneuver.type,
    modifier: hedef.maneuver.modifier,
    streetName: hedef.name,
    // Manevra adımın BAŞINDA: `steps[i + n]`'e girerken, yani `i + n - 1`
    // bitince yapılıyor.
    distanceMeters: Math.max(0, m.stepEndMeters[i + adimSonrasi - 1] - progressMeters),
  };
}

export function nextManeuver(
  route: Route,
  progressMeters: number,
  m: RouteMetrics,
): NextManeuver | null {
  return manevra(route, progressMeters, m, 1);
}

/**
 * Sıradakinin ARDINDAKİ manevra — banner'daki "sonra ..." satırı.
 *
 * Arka arkaya gelen kavşaklarda (çıkıp hemen sola gibi) tek manevra
 * göstermek dönüşü kaçırtıyor: sürücü ilkini yaparken ikincisine şerit
 * tutmuş olması gerekiyor.
 */
export function followingManeuver(
  route: Route,
  progressMeters: number,
  m: RouteMetrics,
): NextManeuver | null {
  return manevra(route, progressMeters, m, 2);
}

/**
 * Kalan m = `totalMeters - progress` (0'a kırpılı). Kalan sn: `steps` varsa
 * `i`'den sonraki adımların süreleri + adım `i`'nin kalan oranı; yoksa
 * `route.durationSeconds` orantısal.
 */
export function remaining(
  route: Route,
  progressMeters: number,
  m: RouteMetrics,
): { meters: number; seconds: number } {
  const meters = Math.max(0, m.totalMeters - progressMeters);
  if (route.steps.length === 0 || m.totalMeters === 0) {
    return { meters, seconds: route.durationSeconds * (meters / (m.totalMeters || 1)) };
  }
  const i = currentStepIndex(m, progressMeters);
  const adimBasi = i === 0 ? 0 : m.stepEndMeters[i - 1];
  const adimUzunluk = m.stepEndMeters[i] - adimBasi || 1;
  const adimKalanOran = Math.max(
    0,
    Math.min(1, (m.stepEndMeters[i] - progressMeters) / adimUzunluk),
  );
  let seconds = route.steps[i].durationSeconds * adimKalanOran;
  for (let j = i + 1; j < route.steps.length; j += 1) seconds += route.steps[j].durationSeconds;
  return { meters, seconds };
}

/**
 * Yeniden hesaplamada rotanın hâlâ uğraması gereken ara duraklar: `route`
 * üzerindeki izdüşümü `progressMeters`'in gerisinde kalanlar (geçilmiş)
 * atılır, kalanlar rota boyunca sıralanır. `waypoints`, `route`'un zaten
 * geçtiği duraklar (+ koridordan yeni eklenen) olmalı — izdüşüm ancak o
 * zaman anlamlı.
 */
export function remainingWaypoints(
  route: Route,
  m: RouteMetrics,
  progressMeters: number,
  waypoints: Coords[],
): Coords[] {
  return waypoints
    .map((c) => ({ c, p: projectOntoPolyline(c, route.points, m.cumulative).progressMeters }))
    .filter((w) => w.p > progressMeters)
    .sort((a, b) => a.p - b.p)
    .map((w) => w.c);
}

/** Histerezis: `wasOff` ise çıkış eşiği, değilse giriş eşiği. */
export function isOffRoute(perpendicularMeters: number, wasOff: boolean): boolean {
  return wasOff ? perpendicularMeters > OFFROUTE_EXIT_M : perpendicularMeters > OFFROUTE_ENTER_M;
}

/** `findStationsAlongRoute` çıktısını ilerideye süz + rota boyunca sırala. */
export function aheadStations(all: RouteStation[], progressMeters: number): RouteStation[] {
  return all
    .filter((r) => r.progressMeters >= progressMeters)
    .sort((a, b) => a.progressMeters - b.progressMeters);
}

/**
 * Rota polyline'ını güncel ilerlemeye göre ikiye böler: GEÇİLEN (başlangıçtan
 * güncel konuma) ve KALAN (güncel konumdan varışa). RouteScreen'de "geçilen
 * yolu farklı/saydam göster" için — `useNavGuide`'ın `snapped`'ı zaten aynı
 * hesaptan geliyor, bu yalnız o kesim noktasında diziyi ikiye ayırıyor.
 *
 * İkisi de kesim noktasında (`snapped`) buluşuyor ki aradan boşluk görünmesin.
 * `cumulative[i] <= progressMeters` olan en büyük `i` bulunuyor (rota
 * köşelerinin kümülatif mesafesi, `cumulativeAlong`'dan); `snapped` gerçek
 * segment üzerindeki en yakın nokta olduğu için köşeden daha doğru bir kesim
 * veriyor.
 */
export function splitRouteAtProgress(
  points: Coords[],
  cumulative: number[],
  progressMeters: number,
  snapped: Coords,
): { gecilen: Coords[]; kalan: Coords[] } {
  if (points.length === 0) return { gecilen: [], kalan: [] };
  let i = 0;
  while (i + 1 < cumulative.length && cumulative[i + 1] <= progressMeters) i += 1;
  return {
    gecilen: [...points.slice(0, i + 1), snapped],
    kalan: [snapped, ...points.slice(i + 1)],
  };
}

/**
 * Bu hızın (m/s) üstünde GPS'in gidiş yönüne, altında pusulaya güveniyoruz.
 * 1,5 m/s ≈ 5,4 km/h — yürüme hızı. Altında GPS yönü gürültüden ibaret (art
 * arda gelen iki sabit arasındaki fark ölçüm hatası kadar), üstünde ise
 * pusuladan daha kararlı: manyetik alan araç içinde sapıyor.
 */
const GPS_YONU_MIN_HIZ_M_SN = 1.5;

/**
 * Haritanın döneceği yön — "baktığın taraf yukarıda" (Google/Apple deseni).
 *
 * Sürerken GPS'in GİDİŞ yönü (course over ground): araç içinde manyetik alan
 * saptığı için pusuladan kararlı. Dururken ya da yürürken GPS yönü yok
 * (`-1`/`null`) veya salt gürültü; orada pusula doğru cevabı veriyor —
 * kullanıcı telefonu çevirince harita da dönüyor. İkisi de yoksa kuzey.
 *
 * `useNavGuide` (sürüş rehberi) ve `RouteScreen` (rota önizlemesinde canlı
 * takip) aynı hesabı paylaşıyor — ikisi de "harita, gidiş yönüne dönsün"
 * istiyor, ikinci bir kopya yerine tek saf fonksiyon.
 */
export function travelHeading(
  gpsYonu: number | null,
  speedMs: number | null,
  pusulaYonu: number | null,
): number {
  return typeof speedMs === 'number' &&
    speedMs >= GPS_YONU_MIN_HIZ_M_SN &&
    typeof gpsYonu === 'number'
    ? gpsYonu
    : (pusulaYonu ?? gpsYonu ?? 0);
}
