import { provincesForPolyline } from '@/data/turkeyProvinces';
import { UserError } from '@/services/errors';
import { routeMatrixLegs } from '@/services/routeMatrix';
import { ensureProvince, getStations } from '@/store/stationStore';
import { passesAccessFilter, useStationFilters } from '@/store/stationFilters';
import {
  boundingBox,
  cumulativeAlong,
  decimateIndices,
  decimatePolyline,
  koridorIzdusumcusu,
  withinBoundingBox,
} from '@/utils/geo';
import type { ConnectorType, Coords, Route, RouteStation, Station } from '@/types';

/**
 * Rotanın koridorundaki şarj istasyonları — akıllı sürüm (Spec 1).
 *
 * AŞAMA 1 (istemci): rotaya dik mesafesi ≤ `corridorMeters` (varsayılan 600 m)
 * olan istasyonlar aday, yol boyunca (`progressMeters`) sıralı.
 * AŞAMA 2: `< CLEAR_ROADSIDE_M` olanlar apaçık yol kenarı → sapma = 2×dik
 * kaba tahmini. `CLEAR_ROADSIDE_M`–`corridorMeters` arası "belirsiz bölge" →
 * OSRM `/table` ile GERÇEK sürüş süresi ölçülür; snap mesafesi çok büyük ya
 * da yol yoksa yine kaba tahmine düşülür. Gidiş-dönüş sapma
 * `> MAX_DETOUR_SECONDS` olan istasyonlar listeden düşer — Google/Apple'ın
 * "uzak istasyonu yakın gösterme" hatasını temizleyen adım budur.
 *
 * OSRM erişilemezse liste yine gelir; sapmalar `approximate: true` işaretli.
 * `docs/superpowers/specs/2026-09-08-akilli-rota-uzeri-istasyon-tasarim.md`.
 */

/** Aşama-1 dik geçidi (`useRouteStations` varsayılanı). */
export const DEFAULT_CORRIDOR_M = 600;
/** Bunun altındaki dik mesafe apaçık yol kenarı — OSRM'e sormuyoruz. */
const CLEAR_ROADSIDE_M = 150;
/** Yol-kenarı kaba sapma hızı (~29 km/s manevra). */
const MANEUVER_MPS = 8;
/** Gidiş-dönüş sapma bunu aşarsa istasyon listeden düşer. */
const MAX_DETOUR_SECONDS = 600;
/** OSRM istasyona bundan uzak bir yola snap ettiyse ölçüm güvenilmez. */
const OSRM_SNAP_MAX_M = 500;
/**
 * Aşama-1'in pahalı `projectOntoPolyline` taramasını hızlandıran iki önlem
 * (`docs/perf-rota-olusturma-2026-09-09.md`): şehirlerarası bir rotada
 * `havuz × route.points` çarpımı telefonda saniyelerce JS thread'i kilitliyordu.
 *
 * - `TARAMA_NOKTA_HEDEFI`: tarama SADECE bu kadar noktaya seyreltilmiş bir
 *   kopya üzerinden yapılır (çizim/OSRM sorguları hâlâ tam çözünürlük).
 * - `BBOX_PAYI_M`: pahalı taramadan önce ucuz bir sınır-kutusu ön-eleme —
 *   `perpGate`'den (Aşama-1 dik geçidi) küçük OLAMAZ, yoksa sınırdaki gerçek
 *   adaylar yanlışlıkla elenir; üstüne güvenlik payı.
 */
const TARAMA_NOKTA_HEDEFI = 400;
const BBOX_GUVENLIK_PAYI_M = 1000;

export interface FindRouteStationsOptions {
  /** Aşama-1 dik geçidi (m). Varsayılan `DEFAULT_CORRIDOR_M`. */
  corridorMeters?: number;
  /** Seçili aracın soket tipleri. Yoksa `connectorMatch` hep `'unknown'`. */
  connectorTypes?: ConnectorType[];
}

function connectorMatchOf(
  station: Station,
  vehicle: ConnectorType[] | undefined,
): RouteStation['connectorMatch'] {
  if (!vehicle || vehicle.length === 0) return 'unknown';
  if (station.connectors.length === 0) return 'unknown';
  const set = new Set<string>(vehicle);
  return station.connectors.some((c) => set.has(c.type)) ? 'match' : 'mismatch';
}

/** Yol kenarı için kaba sapma: 2×dik mesafe, manevra hızına bölünmüş. */
function roadsideDetour(perpMeters: number): RouteStation['detour'] {
  return {
    addedMeters: Math.round(perpMeters * 2),
    addedSeconds: Math.round((perpMeters * 2) / MANEUVER_MPS),
    approximate: true,
  };
}

interface Aday {
  station: Station;
  progressMeters: number;
  perpendicularMeters: number;
}

/**
 * Rotada `progress` metredeki nokta (köşeler arasında doğrusal) — istasyonun
 * rotadaki izdüşümü, OSRM ölçümünün başlangıcı. Eskiden 15 km'lik dilimin
 * ortası kullanılıyordu: kısa rotada o nokta rota SONUNA kırpılıyor (1,9 km'lik
 * rotada "+5,3 km sapma"), uzun rotada dilim kenarındaki istasyon 7 km öteden
 * ölçülüp şişiyor ya da 10 dk sınırına takılıp düşüyordu.
 */
function pointAtProgress(route: Route, cumulative: number[], progress: number): Coords {
  const noktalar = route.points;
  let i = 0;
  while (i + 2 < noktalar.length && cumulative[i + 1] < progress) i += 1;
  const a = noktalar[i];
  const b = noktalar[i + 1] ?? a;
  const uzunluk = cumulative[i + 1] - cumulative[i];
  const t = uzunluk > 0 ? Math.min(1, Math.max(0, (progress - cumulative[i]) / uzunluk)) : 0;
  return {
    latitude: a.latitude + (b.latitude - a.latitude) * t,
    longitude: a.longitude + (b.longitude - a.longitude) * t,
  };
}

export async function findStationsAlongRoute(
  route: Route,
  opts: FindRouteStationsOptions = {},
): Promise<RouteStation[]> {
  if (route.points.length < 2) return [];

  const perpGate = opts.corridorMeters ?? DEFAULT_CORRIDOR_M;
  // Aşama 2 (OSRM dilim origin'i) tam çözünürlüğe ihtiyaç duyuyor; Aşama 1'in
  // taraması ise seyreltilmiş bir kopya üzerinden koşuyor — aşağıya bak.
  const cumulative = cumulativeAlong(route.points);
  const taramaNoktalari = decimatePolyline(route.points, TARAMA_NOKTA_HEDEFI);
  // Seyreltilmiş köşelerin kümülatifi ÖZGÜN rotadan okunuyor, kopyanın kendi
  // (virajları kestiği için daha kısa) uzunluğundan değil. Aksi hâlde
  // `progressMeters` uzun rotada kilometrelerce geride kalıyordu: aşağıdaki
  // `pointAtProgress` OSRM ölçümünü istasyonun gerisinden başlatıp sapmayı
  // şişiriyor, sürüşte de (`aheadStations`, tam çözünürlüklü ilerlemeyle
  // karşılaştırır) istasyon yanına varmadan listeden düşüyordu.
  const taramaCumulative =
    taramaNoktalari === route.points
      ? cumulative
      : decimateIndices(route.points.length, TARAMA_NOKTA_HEDEFI).map((i) => cumulative[i]);
  const kutu = boundingBox(route.points, perpGate + BBOX_GUVENLIK_PAYI_M);
  const showRestricted = useStationFilters.getState().showRestricted;

  // --- Aşama 1: adaylar ---
  const iller = provincesForPolyline(route.points);
  const durumlar = await Promise.all(iller.map((il) => ensureProvince(il)));
  const havuz = getStations(iller).filter((s) => passesAccessFilter(s, showRestricted));

  if (havuz.length === 0 && durumlar.length > 0 && durumlar.every((d) => d === 'error')) {
    throw new UserError('Rota üzerindeki istasyonlar alınamadı. Bağlantını kontrol et.');
  }

  const adaylar: Aday[] = [];
  // Izgaralı izdüşüm: istasyon yalnız kendi hücresindeki segmentlere bakar —
  // koridor içi sonuç `projectOntoPolyline` ile birebir aynı (bkz.
  // `koridorIzdusumcusu`). Eskiden her istasyon TÜM segmentlere izdüşürülüyordu.
  const izdusur = koridorIzdusumcusu(taramaNoktalari, taramaCumulative, perpGate);
  for (const station of havuz) {
    // Ucuz ön-eleme: kutu dışındaki istasyon `perpGate`'e giremez, pahalı
    // taramaya hiç girmesin (bkz. `BBOX_GUVENLIK_PAYI_M` yorumu).
    if (!withinBoundingBox(station.coords, kutu)) continue;
    const iz = izdusur(station.coords);
    if (!iz) continue;
    const { progressMeters, perpendicularMeters } = iz;
    if (perpendicularMeters <= perpGate) {
      adaylar.push({ station, progressMeters, perpendicularMeters });
    }
  }
  adaylar.sort((a, b) => a.progressMeters - b.progressMeters);

  // --- Aşama 2: gerçek sapma (yalnız belirsiz bölge OSRM'e gider) ---
  const belirsiz = adaylar.filter((a) => a.perpendicularMeters >= CLEAR_ROADSIDE_M);
  const legByStation = new Map<string, MatrixLegFor>();

  if (belirsiz.length > 0) {
    const pairs = belirsiz.map((a) => ({
      from: pointAtProgress(route, cumulative, a.progressMeters),
      to: a.station.coords,
      id: a.station.id,
    }));
    try {
      const legs = await routeMatrixLegs(pairs.map(({ from, to }) => ({ from, to })));
      pairs.forEach((p, i) => legByStation.set(p.id, legs[i]));
    } catch {
      // OSRM tümden erişilemez → belirsizlerin hepsi aşağıda heuristic'e düşer.
    }
  }

  const vehicle = opts.connectorTypes;
  const sonuc: RouteStation[] = [];
  for (const a of adaylar) {
    let detour: RouteStation['detour'];
    if (a.perpendicularMeters < CLEAR_ROADSIDE_M) {
      detour = roadsideDetour(a.perpendicularMeters);
    } else {
      const leg = legByStation.get(a.station.id) ?? null;
      detour =
        leg && leg.snapMeters <= OSRM_SNAP_MAX_M
          ? {
              addedSeconds: Math.round(2 * leg.seconds),
              addedMeters: Math.round(2 * leg.meters),
              approximate: false,
            }
          : roadsideDetour(a.perpendicularMeters);
    }

    if (detour.addedSeconds > MAX_DETOUR_SECONDS) continue;

    sonuc.push({
      station: a.station,
      progressMeters: Math.round(a.progressMeters),
      perpendicularMeters: Math.round(a.perpendicularMeters),
      detour,
      connectorMatch: connectorMatchOf(a.station, vehicle),
    });
  }
  return sonuc;
}

type MatrixLegFor = Awaited<ReturnType<typeof routeMatrixLegs>>[number];
