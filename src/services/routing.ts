import { env } from '@/config/env';
import { anaYolIndeksi, arayolMetresi } from '@/services/anaYol';
import { UserError } from '@/services/errors';
import { decodePolyline } from '@/services/polyline';
import { fetchJson } from '@/services/http';
import { yolEtiketleri } from '@/services/routeVia';
import type { Coords, Route, RouteStep, Station } from '@/types';
import type { PlaceResult } from '@/services/providers/tomtom';

/**
 * Rota hesabı — self-host OSRM `/route` (OpenStreetMap yol verisi).
 *
 * **Neden Google değil:** Google Directions/Routes istek başına ücretli
 * (10k/ay sonrası) VE ToS'u çıktının Google OLMAYAN bir routing motoruyla
 * karışık kullanımını kısıtlıyordu; proje başında (kararlar.md → S2) tam bu
 * yüzden Google yığını seçilmişti. OSRM $0/istek, ODbL (atıf yeter) ve Spec
 * 1'de `/table` zaten OSRM'ye taşındı — `/route` de aynı sunucu.
 *
 * **Atıf yükümlülüğü:** rota bilgisiyle birlikte "© OpenStreetMap katkıcıları
 * · OSRM" gösterilmeli (arayüzde `RoutePlanSheet`).
 *
 * **Geometri:** `geometries=polyline` (precision 5) istiyoruz ki mevcut
 * `decodePolyline` değişmeden çalışsın. `polyline6` KULLANMA.
 *
 * **Alternatifler:** `alternatives=3` — OSRM en çok 3 aday döndürür, garanti
 * etmez. Kısa mesafede çoğu zaman tek rota; çağıran taraf buna hazır. Ara
 * durak (`waypoints`) verilince alternatifler İSTENMİYOR — OSRM'in
 * `/route` alternatif araması yalnız iki uçlu istekte çalışıyor, üç+ noktalı
 * istekte parametreyi ya yok sayıyor ya hata veriyor; güvenli olan onu hiç
 * göndermemek.
 *
 * **`steps`:** manevra listesi Spec 2B (NavScreen) için alınıyor; 2A
 * kullanmıyor ama `Route.steps` sözleşmesi sabit kalsın diye burada
 * dolduruluyor.
 */

interface OsrmStep {
  maneuver?: { type?: string; modifier?: string; location?: [number, number] };
  name?: string;
  ref?: string;
  distance?: number;
  duration?: number;
}

interface OsrmRoute {
  geometry?: string;
  distance?: number;
  duration?: number;
  legs?: { steps?: OsrmStep[] }[];
}

interface OsrmRouteResponse {
  code?: string;
  message?: string;
  routes?: OsrmRoute[];
}

/** OSRM `lon,lat` istiyor; `Coords` `{latitude, longitude}`. */
const toLonLat = (c: Coords) => `${c.longitude},${c.latitude}`;

/**
 * OSRM `code` ve HTTP durumunu gösterilebilir Türkçe cümleye çevirir.
 */
function routingErrorMessage(status: number, body: OsrmRouteResponse): string {
  const code = body.code ?? '';
  if (code === 'NoRoute') {
    return 'Bu iki nokta arasında sürülebilir bir rota bulunamadı.';
  }
  if (code === 'NoSegment' || code === 'NoTrip') {
    return 'Başlangıç veya varış noktası bir yola oturmuyor. Haritadan yola daha yakın bir nokta seç.';
  }
  if (code === 'InvalidInput' || code === 'InvalidValue') {
    return 'Rota isteği geçersiz. Noktaları kontrol et.';
  }
  if (status === 429) {
    return 'Rota isteği sınırı aşıldı. Biraz bekleyip tekrar dene.';
  }
  return 'Rota hesaplanamadı. İnternet bağlantını kontrol edip tekrar dene.';
}

function toStep(raw: OsrmStep): RouteStep {
  const loc = raw.maneuver?.location;
  return {
    maneuver: {
      type: raw.maneuver?.type ?? 'continue',
      modifier: raw.maneuver?.modifier,
      location: loc ? { latitude: loc[1], longitude: loc[0] } : { latitude: 0, longitude: 0 },
    },
    name: raw.name ?? '',
    ref: raw.ref || undefined,
    distanceMeters: raw.distance ?? 0,
    durationSeconds: raw.duration ?? 0,
  };
}

/** Rota isteğinin ilk denemesi için süre; asılı bağlantıda 15 sn beklemeden yeniden denenir. */
const ILK_DENEME_MS = 6_000;

/**
 * İki nokta arasında alternatifli rota hesaplar (OSRM `/route`).
 */
export async function computeRoutes(
  origin: Coords,
  destination: Coords,
  /** Sırayla uğranacak ara duraklar (rota koridorundan "durağa ekle"). */
  waypoints: Coords[] = [],
): Promise<Route[]> {
  const base = env.osrmUrl;
  if (!base) {
    throw new UserError('Rota servisi yapılandırılmamış (EXPO_PUBLIC_OSRM_URL).');
  }

  const tumNoktalar = [origin, ...waypoints, destination];
  const coords = tumNoktalar.map(toLonLat).join(';');
  const alternatifIzinli = waypoints.length === 0;
  const url =
    `${base}/route/v1/driving/${coords}` +
    `?alternatives=${alternatifIzinli ? 3 : 'false'}&overview=full&geometries=polyline&steps=true`;

  // Kendi OSRM sunucumuz arada bağlantıyı asılı bırakabiliyor (2026-10-07: aynı
  // adrese art arda 12 istekten biri 15 sn'de zaman aşımına düştü, ilk rota
  // isteği "İnternete ulaşılamıyor" verdi, "Tekrar dene" çalıştı). Kısa bir ilk
  // deneme + tek otomatik yeniden deneme, kullanıcıyı elle dokunmaktan kurtarıyor.
  // Yalnız AĞ hatasında (fetch fırlatır); OSRM'in kendi cevabı (NoRoute vb.) tekrarlanmaz.
  let response: Awaited<ReturnType<typeof fetchJson<OsrmRouteResponse>>>;
  try {
    response = await fetchJson<OsrmRouteResponse>(url, undefined, ILK_DENEME_MS);
  } catch {
    response = await fetchJson<OsrmRouteResponse>(url);
  }
  const body = response.body ?? {};

  // OSRM `NoRoute`'u HTTP 200 ile döndürebilir; koda `response.ok`'tan ÖNCE bak.
  if (body.code && body.code !== 'Ok') {
    throw new UserError(routingErrorMessage(response.status, body));
  }
  if (!response.ok) {
    throw new UserError(routingErrorMessage(response.status, body));
  }

  const rotalar = (body.routes ?? [])
    .map((item): Route | null => {
      const encoded = item.geometry;
      if (!encoded) return null;
      const durationSeconds = item.duration;
      const distanceMeters = item.distance;
      if (
        typeof durationSeconds !== 'number' ||
        !Number.isFinite(durationSeconds) ||
        typeof distanceMeters !== 'number' ||
        !Number.isFinite(distanceMeters) ||
        distanceMeters < 0
      ) {
        return null;
      }
      let points: Coords[];
      try {
        points = decodePolyline(encoded);
      } catch {
        return null;
      }
      if (points.length < 2) return null;
      const steps = (item.legs ?? []).flatMap((leg) => leg.steps ?? []).map(toStep);
      return {
        // Geçici id; asıl id sıralamadan SONRA aşağıda veriliyor. Girdi
        // index'i burada yalnızca `map` imzasının gerektirdiği parametre.
        id: '',
        distanceMeters,
        durationSeconds,
        points,
        encodedPolyline: encoded,
        steps,
        arayolMetre: arayolMetresi(steps),
      };
    })
    .filter((r): r is Route => r !== null)
    .sort((a, b) => a.durationSeconds - b.durationSeconds);

  if (rotalar.length === 0) {
    throw new UserError('Bu iki nokta arasında sürülebilir bir rota bulunamadı.');
  }
  // id'ler sıralama SONRASI veriliyor: "en hızlı = route-0" sözleşmesi
  // (kararlar.md → Faz 7) yalnız böyle korunur — OSRM alternatifleri hangi
  // sırada döndürürse döndürsün.
  // Etiketler SIRALAMADAN sonra: "bu rotayı ötekilerden ayıran yol" tüm
  // alternatiflere bakılarak seçiliyor (kararlar.md → 2026-10-08, alternatif adları).
  const etiketler = yolEtiketleri(rotalar);
  // Ana yol önceliği: en hızlı rota arayol ağırlıklıysa ve makul bir ana yol
  // alternatifi varsa o varsayılan seçilir (`useRoutes`). "En hızlı = route-0"
  // sözleşmesi bozulmuyor; yalnız `anaYolOnerisi` işareti ekleniyor.
  const oneri = anaYolIndeksi(rotalar);
  return rotalar.map((r, i) => ({
    ...r,
    id: `route-${i}`,
    via: etiketler[i],
    ...(i === oneri && oneri > 0 ? { anaYolOnerisi: true } : {}),
  }));
}

/**
 * İstasyonu rota varış noktası şekline çevirir.
 *
 * Üç ekran da (harita kartı, istasyon listesi, istasyon detayı) "rota
 * oluştur" derken aynı dönüşümü yapıyordu; tek yerde duruyor. Saf bir
 * eşleme, ağ/veritabanı işi yok -- ekranların servis çağırmama kuralı
 * I/O için, bu fonksiyon onun kapsamında değil.
 */
export function stationToPlace(station: Station): PlaceResult {
  return {
    id: station.id,
    name: station.name,
    address: [station.province, station.town].filter(Boolean).join(' · ') || station.operator || '',
    coords: station.coords,
  };
}
