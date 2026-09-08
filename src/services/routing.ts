import { env, requireEnv } from '@/config/env';
import { UserError } from '@/services/errors';
import { decodePolyline } from '@/services/polyline';
import { fetchJson } from '@/services/http';
import type { Coords, Route, Station } from '@/types';
import type { PlaceResult } from '@/services/providers/tomtom';

/**
 * Rota hesabı — Google Routes API.
 *
 * Roadmap "Directions API" diyordu; **Routes API** kullanıyoruz çünkü eski
 * Directions API artık yeni projelere açılmıyor (Google onu eski sürüm ilan
 * etti). İkisi aynı işi yapıyor, fiyatlandırması da aynı katmanda.
 *
 * **Maliyet:** aylık 10.000 istek ücretsiz, sonrası 1000 istek başına 5 USD.
 * Rota isteği yalnızca kullanıcı rota planlarken atılıyor — oturum başına
 * birkaç tane. Bu ölçekte ücretsiz sınırın yanına yaklaşmıyoruz.
 *
 * **Neden Google, elimizde TomTom varken:** haritayı Google çiziyor ve
 * Google'ın şartları Directions/Routes çıktısının Google OLMAYAN bir haritada
 * gösterilmesini kısıtlıyor — projenin en başında (kararlar.md → S2) tam bu
 * gerekçeyle Google yığını seçilmişti. Rota geometrisi ile altındaki harita
 * aynı sağlayıcıdan olunca bu sorun hiç doğmuyor.
 *
 * TomTom'un kendi şartlarında verisinin başka bir sağlayıcının haritasında
 * gösterilmesine dair bir kısıt olup olmadığı **okunmadı**; istasyon pinleri
 * bugün Google haritası üstünde çiziliyor. Açık madde olarak kararlar.md'de.
 */

const ENDPOINT = 'https://routes.googleapis.com/directions/v2:computeRoutes';

/**
 * Yalnızca kullandığımız alanları istiyoruz.
 *
 * Routes API alan maskesi ZORUNLU tutuyor ve bunun bir sebebi var:
 * fiyatlandırma istediğin alanlara göre değişiyor. Sadece süre, mesafe ve
 * geometri istemek en ucuz katmanda (Essentials) kalmayı sağlıyor; adım adım
 * tarif ya da trafik detayı istemek üst katmana çıkarırdı.
 */
const FIELD_MASK = 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline';

interface RoutesApiResponse {
  routes?: {
    distanceMeters?: number;
    /** `"1234s"` biçiminde metin. */
    duration?: string;
    polyline?: { encodedPolyline?: string };
  }[];
  error?: { message?: string; status?: string };
}

/** `"1234s"` → 1234. Geçersiz süre rota doğrulamasında elenir. */
function parseDuration(value: string | undefined): number {
  if (!value || !/^\d+(\.\d+)?s$/.test(value)) return NaN;
  return Number(value.slice(0, -1));
}

/**
 * Google hata kodlarını gösterilebilir Türkçe cümleye çevirir.
 *
 * En sık karşılaşılacak olan `REQUEST_DENIED`: anahtar var ama Routes API o
 * projede açık değil. Mesaj bunu doğrudan söylüyor, yoksa "bir şeyler ters
 * gitti" deyip saatlerce aratırdık.
 */
function routingErrorMessage(status: number, body: RoutesApiResponse): string {
  const ham = body.error?.message ?? '';

  if (status === 403 || /API_KEY|not authorized|PERMISSION_DENIED/i.test(ham)) {
    return 'Rota servisi bu anahtarla açılamadı. Google Cloud Console’da Routes API etkin mi ve anahtar kısıtlaması bu API’ye izin veriyor mu, kontrol et.';
  }
  if (status === 429) {
    return 'Rota isteği sınırı aşıldı. Biraz bekleyip tekrar dene.';
  }
  if (/ZERO_RESULTS|not found/i.test(ham)) {
    return 'Bu iki nokta arasında sürülebilir bir rota bulunamadı.';
  }
  return 'Rota hesaplanamadı. İnternet bağlantını kontrol edip tekrar dene.';
}

/**
 * İki nokta arasında alternatifli rota hesaplar.
 *
 * `computeAlternativeRoutes` Google'dan birden fazla seçenek istiyor ama
 * garanti etmiyor — kısa mesafelerde çoğu zaman tek rota dönüyor. Roadmap
 * "en az 2 alternatif" diyor; bu bizim değil, yolun geometrisinin meselesi.
 * Çağıran taraf tek sonuç gelmesine hazır olmalı.
 */
export async function computeRoutes(origin: Coords, destination: Coords): Promise<Route[]> {
  const key = requireEnv(env.googleDirectionsApiKey, 'EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY');

  const response = await fetchJson<RoutesApiResponse>(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // Anahtar başlıkta, sorgu dizisinde değil: URL'ler günlüklere ve ara
      // belleklere düşüyor.
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': FIELD_MASK,
    },
    body: JSON.stringify({
      origin: { location: { latLng: { latitude: origin.latitude, longitude: origin.longitude } } },
      destination: {
        location: { latLng: { latitude: destination.latitude, longitude: destination.longitude } },
      },
      travelMode: 'DRIVE',
      computeAlternativeRoutes: true,
    }),
  });

  const body = response.body;
  if (!response.ok) {
    throw new UserError(routingErrorMessage(response.status, body));
  }

  const rotalar = (body.routes ?? [])
    .map((item, index): Route | null => {
      const encoded = item.polyline?.encodedPolyline;
      // Geometrisi olmayan bir rota haritada çizilemez; atlıyoruz.
      if (!encoded) return null;
      const durationSeconds = parseDuration(item.duration);
      if (
        !Number.isFinite(durationSeconds) ||
        !Number.isFinite(item.distanceMeters) ||
        item.distanceMeters! < 0
      )
        return null;
      let points: Coords[];
      try {
        points = decodePolyline(encoded);
      } catch {
        return null;
      }
      if (points.length < 2) return null;
      return {
        id: `route-${index}`,
        distanceMeters: item.distanceMeters ?? 0,
        durationSeconds,
        points,
        encodedPolyline: encoded,
        // Spec 2A Phase 0 stub — gövde A1'de OSRM `steps`'e bağlanacak.
        steps: [],
      };
    })
    .filter((r): r is Route => r !== null)
    .sort((a, b) => a.durationSeconds - b.durationSeconds);

  if (rotalar.length === 0) {
    throw new UserError('Bu iki nokta arasında sürülebilir bir rota bulunamadı.');
  }
  return rotalar;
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
