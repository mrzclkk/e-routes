import * as Location from 'expo-location';
import type { Coords, LocationPermission } from '@/types';

/**
 * Cihaz konumu — `expo-location` ile konuşan tek dosya.
 *
 * Ekranlar ve hook'lar bu kütüphaneyi doğrudan çağırmıyor; Firebase'de olduğu
 * gibi araya bir katman koyuyoruz. Faydası somut: `LocationObject` yerine kendi
 * `Coords` tipimizi döndürdüğümüz için ekranlar hız/irtifa/yön gibi hiç
 * kullanmadığımız alanları görmüyor, ve ileride kütüphane değişirse değişen
 * yer burası oluyor.
 */

/**
 * Haritadaki mavi nokta için `High` (~10 m).
 *
 * `Balanced` (~100 m) pili daha az yorar ama şehir içinde noktayı bir sokak
 * öteye koyabiliyor — "en yakın istasyon" iddiasında bulunan bir uygulamada
 * bu yanlış görünüyor. Uygulama konumu yalnızca ön planda ve harita açıkken
 * dinlediği için maliyeti kabul edilebilir.
 *
 * `distanceInterval: 10` → 10 metreden az hareket varsa geri çağrı
 * tetiklenmiyor. Olmasaydı GPS'in doğal gürültüsü yüzünden kullanıcı hiç
 * kımıldamazken bile saniyede birkaç güncelleme gelirdi.
 * (Faz 9'daki throttle/debounce mantığı bunun ÜSTÜNE binecek.)
 */
const WATCH_OPTIONS: Location.LocationOptions = {
  accuracy: Location.Accuracy.High,
  distanceInterval: 10,
};

function toPermission(response: Location.LocationPermissionResponse): LocationPermission {
  return {
    state: response.status,
    granted: response.granted,
    canAskAgain: response.canAskAgain,
  };
}

function toCoords(position: Location.LocationObject): Coords {
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
  };
}

/** Mevcut izin durumunu okur. Pencere AÇMAZ. */
export async function getPermission(): Promise<LocationPermission> {
  return toPermission(await Location.getForegroundPermissionsAsync());
}

/**
 * İzin ister. Sistem penceresini açan tek çağrı bu.
 *
 * Kullanıcı daha önce reddettiyse (`canAskAgain === false`) pencere açılmaz ve
 * çağrı sessizce reddedilmiş sonucu döndürür — çağıran tarafın bunu bilmesi
 * gerekiyor, yoksa hiçbir şey olmuyormuş gibi görünür.
 */
export async function requestPermission(): Promise<LocationPermission> {
  return toPermission(await Location.requestForegroundPermissionsAsync());
}

/**
 * Cihazın konum servisi açık mı?
 *
 * İzinden ayrı bir şey: kullanıcı uygulamaya izin vermiş olabilir ama cihazın
 * konum servisi tamamen kapalıysa hiçbir sabit gelmez. Bu ayrım olmadan ekran
 * sonsuza kadar "konum bekleniyor" durumunda kalır.
 */
export async function servicesEnabled(): Promise<boolean> {
  return Location.hasServicesEnabledAsync();
}

/**
 * Cihazın önbelleğindeki son konum. Anında döner, taze olmayabilir.
 *
 * İlk sabiti beklemek birkaç saniye sürüyor; o sürede harita Türkiye
 * genelinde duruyor. Bu değer varsa haritayı hemen doğru yere alıp, gerçek
 * sabit gelince üstüne yazıyoruz.
 */
export async function getLastKnownCoords(): Promise<Coords | null> {
  const position = await Location.getLastKnownPositionAsync();
  return position ? toCoords(position) : null;
}

/** Taze, tek seferlik konum okuması — "beni bul" butonu için. */
export async function getCurrentCoords(): Promise<Coords> {
  return toCoords(await Location.getCurrentPositionAsync(WATCH_OPTIONS));
}

/**
 * Konumu dinlemeye başlar; aboneliği kapatan fonksiyonu döndürür.
 *
 * Dönen fonksiyon MUTLAKA çağrılmalı — çağrılmazsa GPS ekran kapandıktan
 * sonra da çalışmaya ve pil harcamaya devam eder.
 */
export async function watchCoords(
  onChange: (coords: Coords) => void,
  onError?: (error: Error) => void,
): Promise<() => void> {
  const subscription = await Location.watchPositionAsync(
    WATCH_OPTIONS,
    (position) => onChange(toCoords(position)),
    // Üçüncü parametre hata geri çağrısı. Verilmezse konum akışı sessizce
    // ölür ve ekran boşuna bekler. `expo-location` buraya bir `Error` değil düz
    // metin veriyor; diğer servislerle aynı biçimde taşınsın diye sarıyoruz.
    (reason) => onError?.(new Error(reason)),
  );
  return () => subscription.remove();
}

/**
 * Yakalanan bir konum hatasını gösterilebilir Türkçe cümleye çevirir.
 *
 * `expo-location`ın hata kodları platforma göre değişiyor ve hepsi
 * belgelenmiş değil; bu yüzden tanıdıklarımızı eşleyip gerisini genel bir
 * mesaja düşürüyoruz. Kullanıcıya ham kod göstermek işe yaramaz.
 */
const KNOWN_CODES = [
  'E_LOCATION_SERVICES_DISABLED',
  'E_LOCATION_UNAVAILABLE',
  'E_LOCATION_TIMEOUT',
  'E_NO_PERMISSIONS',
] as const;

export function locationErrorMessage(error: unknown): string {
  // Kod bazen `error.code` alanında, bazen de metnin içinde geliyor:
  // `watchPositionAsync` hata geri çağrısı düz metin veriyor, tek seferlik
  // okumalar ise kodlu bir nesne fırlatıyor. İkisine de bakıyoruz.
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const code = (error as { code?: string })?.code ?? KNOWN_CODES.find((c) => raw.includes(c));

  switch (code) {
    case 'E_LOCATION_SERVICES_DISABLED':
      return 'Cihazının konum servisi kapalı. Ayarlar → Gizlilik ve Güvenlik → Konum Servisleri’nden aç.';
    case 'E_LOCATION_UNAVAILABLE':
      return 'Konum şu an alınamıyor. Açık bir alana çıkıp tekrar dene.';
    case 'E_LOCATION_TIMEOUT':
      return 'Konum alınamadı, sinyal zayıf olabilir. Tekrar dene.';
    case 'E_NO_PERMISSIONS':
      return 'Konum izni verilmemiş.';
    default:
      return 'Konum alınamadı. Cihazının konum servisi açık mı?';
  }
}
