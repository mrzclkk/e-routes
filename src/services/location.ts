import { Platform } from 'react-native';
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
 *
 * `mayShowUserSettingsDialog: false` (yalnız Android): varsayılan `true` iken,
 * cihazda Google "Konum Doğruluğu" kapalıysa HER istek Google'ın ayar
 * penceresini açıyor. Kullanıcı "No thanks" deyince uygulama öne dönüyor,
 * `useLocation` `AppState` ile aboneliği yeniden kuruyor ve pencere tekrar
 * açılıyor — "Turn on" demeden çıkılamayan bir döngü (2026-09-25, emülatörde
 * logcat ile doğrulandı). Pencere olmadan konum yalnız GPS'ten geliyor — iç
 * mekânda ilk sabit gecikebilir ya da hiç gelmeyebilir; açma yolu aşağıdaki
 * `CURRENT_OPTIONS` ("beni bul"). iOS'ta bu seçeneğin karşılığı yok.
 */
const WATCH_OPTIONS: Location.LocationOptions = {
  accuracy: Location.Accuracy.High,
  distanceInterval: 10,
  mayShowUserSettingsDialog: false,
};

/**
 * "Beni bul" (tek seferlik okuma) için: pencereye İZİN var. Kullanıcının kendi
 * dokunuşu olduğu için Konum Doğruluğu kapalı cihazda ona açma yolu bırakıyoruz.
 * Döngü yapmaz — `AppState` yeniden aboneliği yalnız `watchCoords`'u çağırıyor;
 * reddedilirse bu tek okuma hata verir, çağıran mesajı gösterir.
 */
const CURRENT_OPTIONS: Location.LocationOptions = {
  accuracy: Location.Accuracy.High,
  mayShowUserSettingsDialog: true,
};

/**
 * Hızlı, kaba ilk okuma için: `Balanced` (~100 m) Wi-Fi/baz ağından beslenir, GPS'in
 * soğuk sabitini (iç mekânda dakikalar) beklemez. Yalnız liste ve harita ilk açılışta
 * boş kalmasın diye — doğruluk gerektiren hiçbir yer buna dayanmaz; gerçek GPS sabiti
 * (`WATCH_OPTIONS`) gelince üstüne yazılır. `mayShowUserSettingsDialog: false`:
 * kullanıcıya hiçbir pencere açmaz (bkz. `WATCH_OPTIONS`'taki döngü notu).
 */
const QUICK_OPTIONS: Location.LocationOptions = {
  accuracy: Location.Accuracy.Balanced,
  mayShowUserSettingsDialog: false,
};

/**
 * Hassasiyet platforma göre ayrı alanda geliyor: Android `fine` / `coarse`,
 * iOS 14+ `full` / `reduced`. İkisi de yoksa (iOS 14 öncesi) konum hep tam.
 *
 * Android'de `canAskAgain` YAKLAŞIK izne göre hesaplanıyor: kullanıcı
 * "hassasa yükselt" penceresini iki kez reddedince sistem bir daha açmıyor ama
 * `canAskAgain` `true` kalıyor. Pencerenin açılıp açılmayacağı önceden
 * bilinemez; çağıran önce ister, sonuç hâlâ yaklaşıksa Ayarlar'a yönlendirir.
 */
function toPermission(response: Location.LocationPermissionResponse): LocationPermission {
  const precise = response.android
    ? response.android.accuracy === 'fine'
    : response.ios?.accuracy !== 'reduced';
  return {
    state: response.status,
    granted: response.granted,
    canAskAgain: response.canAskAgain,
    precise: response.granted && precise,
  };
}

/** `coords` + Spec 2B (NavScreen) rehberliğinin ihtiyaç duyduğu yön/hız. */
export type LiveFix = Coords & { heading?: number; speed?: number };

function toFix(position: Location.LocationObject): LiveFix {
  const { latitude, longitude, heading, speed } = position.coords;
  return {
    latitude,
    longitude,
    // expo-location: geçersizse `heading` `-1` (iOS) ya da `null`; `speed` de aynı.
    heading: typeof heading === 'number' && heading >= 0 ? heading : undefined,
    speed: typeof speed === 'number' && speed >= 0 ? speed : undefined,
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
export async function getLastKnownCoords(): Promise<LiveFix | null> {
  const position = await Location.getLastKnownPositionAsync();
  return position ? toFix(position) : null;
}

/** Taze, tek seferlik konum okuması — "beni bul" butonu için. */
export async function getCurrentCoords(): Promise<LiveFix> {
  return toFix(await Location.getCurrentPositionAsync(CURRENT_OPTIONS));
}

/**
 * Kaba ama hızlı tek seferlik okuma (bkz. `QUICK_OPTIONS`) — cihazın önbelleğinde
 * son bilinen konum YOKKEN (yeni kurulum, ilk açılış) listeyi GPS'ten önce doldurmak için.
 * Başarısız olabilir (ağ konumu kapalı, izin yok); çağıran hatayı yutmalı.
 */
export async function getQuickCoords(): Promise<LiveFix> {
  return toFix(await Location.getCurrentPositionAsync(QUICK_OPTIONS));
}

/**
 * Bir koordinatı kısa, gösterilebilir bir yer adına çevirir — haritaya uzun
 * basıp hedef seçme için.
 *
 * `Location.reverseGeocodeAsync` platform servisine gidiyor (ağ + gecikme).
 * Dönen alanlar bölgeye göre boş gelebiliyor; Türkiye'de `city` ≈ il,
 * `district`/`subregion` ≈ ilçe. Dolu olanları ilçe→il sırasıyla, en çok iki
 * parça birleştiriyoruz. Hiçbir şey gelmezse boş string — çağıran kendi
 * yedeğini ("Haritada seçilen nokta") koyuyor.
 */
export async function reverseGeocode(coords: Coords): Promise<string> {
  try {
    const [yer] = await Location.reverseGeocodeAsync({
      latitude: coords.latitude,
      longitude: coords.longitude,
    });
    if (!yer) return '';
    const parcalar = [yer.district ?? yer.subregion, yer.city ?? yer.region].filter(
      (p): p is string => !!p && p.trim().length > 0,
    );
    const benzersiz = [...new Set(parcalar)];
    return benzersiz.join(', ') || yer.name || yer.street || '';
  } catch {
    return '';
  }
}

/**
 * Konumu dinlemeye başlar; aboneliği kapatan fonksiyonu döndürür.
 *
 * Dönen fonksiyon MUTLAKA çağrılmalı — çağrılmazsa GPS ekran kapandıktan
 * sonra da çalışmaya ve pil harcamaya devam eder.
 */
export async function watchCoords(
  onChange: (fix: LiveFix) => void,
  onError?: (error: Error) => void,
): Promise<() => void> {
  const subscription = await Location.watchPositionAsync(
    WATCH_OPTIONS,
    (position) => onChange(toFix(position)),
    // Üçüncü parametre hata geri çağrısı. Verilmezse konum akışı sessizce
    // ölür ve ekran boşuna bekler. `expo-location` buraya bir `Error` değil düz
    // metin veriyor; diğer servislerle aynı biçimde taşınsın diye sarıyoruz.
    (reason) => onError?.(new Error(reason)),
  );
  return () => subscription.remove();
}

/**
 * PUSULAYI dinlemeye başlar; aboneliği kapatan fonksiyonu döndürür.
 *
 * `watchCoords`'un verdiği `heading` GPS'in "gidiş yönü"dür (course over
 * ground) — yalnız HAREKET HÂLİNDEYKEN geçerli, dururken `-1`/`null`. Sürüş
 * ekranında haritayı "baktığın yöne" çevirmek için pusula (magnetometre)
 * gerekiyor; Google/Apple da dururken pusulaya, sürerken GPS yönüne bakıyor.
 *
 * `trueHeading` konum izni ister ve izin yoksa `-1` döner; o durumda manyetik
 * kuzeye düşüyoruz. Magnetometresi olmayan cihazlarda (ve iOS Simulator'da)
 * hiç güncelleme gelmeyebilir — çağıran taraf `null` ile yaşayabilmeli.
 *
 * Dönen fonksiyon MUTLAKA çağrılmalı, yoksa magnetometre arkada çalışmaya
 * devam eder.
 */
export async function watchHeading(
  onChange: (derece: number) => void,
  onError?: (error: Error) => void,
): Promise<() => void> {
  const subscription = await Location.watchHeadingAsync(
    ({ trueHeading, magHeading }) => {
      const derece = trueHeading >= 0 ? trueHeading : magHeading;
      if (typeof derece === 'number' && derece >= 0) onChange(derece);
    },
    // `watchCoords`taki gibi: `expo-location` buraya düz metin veriyor,
    // diğer servislerle aynı biçimde taşınsın diye sarıyoruz.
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

/**
 * Cihazın konumu tamamen kapalıyken gösterilen cümle. Açma yolu platforma
 * göre farklı: iOS'ta Gizlilik altında, Android'de doğrudan Ayarlar → Konum
 * (ya da hızlı ayarlar). Tek yerde ki `useLocation` ile hata eşlemesi aynı
 * şeyi söylesin.
 */
export function servicesOffMessage(): string {
  return Platform.OS === 'android'
    ? 'Cihazının konumu kapalı. Hızlı ayarlardan ya da Ayarlar → Konum’dan aç.'
    : 'Cihazının konum servisi kapalı. Ayarlar → Gizlilik ve Güvenlik → Konum Servisleri’nden aç.';
}

export function locationErrorMessage(error: unknown): string {
  // Kod bazen `error.code` alanında, bazen de metnin içinde geliyor:
  // `watchPositionAsync` hata geri çağrısı düz metin veriyor, tek seferlik
  // okumalar ise kodlu bir nesne fırlatıyor. İkisine de bakıyoruz.
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const code = (error as { code?: string })?.code ?? KNOWN_CODES.find((c) => raw.includes(c));

  switch (code) {
    case 'E_LOCATION_SERVICES_DISABLED':
      return servicesOffMessage();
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
