/**
 * Konum tipleri.
 *
 * `expo-location`ın kendi `LocationObject` tipini ekranlara sızdırmıyoruz:
 * içinde hız, yön, irtifa gibi kullanmadığımız alanlar var ve kütüphaneye
 * bağımlılık yaratıyor. Sınırda kendi tipimize çeviriyoruz (bkz.
 * `src/services/location.ts`), tıpkı Firestore belgelerinde yaptığımız gibi.
 */

/** Enlem/boylam çifti. Harita, mesafe hesabı ve istasyon sorguları bunu kullanıyor. */
export interface Coords {
  latitude: number;
  longitude: number;
}

/**
 * Konum izninin üç hâli.
 *
 * `denied` ile `undetermined` arasındaki fark ekranda görünür bir şeye
 * karşılık geliyor: hiç sorulmadıysa "İzin ver" butonu göstermek doğru,
 * reddedilmişse o buton çalışmaz (iOS aynı pencereyi bir daha açmıyor) ve
 * kullanıcıyı Ayarlar'a yönlendirmek gerekir. Tek bir `denied` durumu bu
 * ayrımı kaybediyordu.
 */
export type LocationPermissionState = 'undetermined' | 'granted' | 'denied';

export interface LocationPermission {
  state: LocationPermissionState;
  granted: boolean;
  /**
   * Sistem izin penceresi bir daha açılabilir mi?
   *
   * iOS'ta kullanıcı bir kez reddettiyse `false` olur ve
   * `requestForegroundPermissionsAsync()` çağrısı pencere açmadan sessizce
   * geri döner. Ekran bunu bilmezse kullanıcıya hiçbir şey yapmayan bir
   * buton göstermiş olur.
   */
  canAskAgain: boolean;
  /**
   * Konum hassas mı, yoksa yaklaşık mı?
   *
   * Android 12+ ve iOS 14+ kullanıcıya "yaklaşık konum" seçeneği sunuyor; o
   * zaman konum ~1–3 km kayıyor. Yakındaki istasyon mesafeleri yanlış çıkıyor,
   * sürüşte "rotadan çıktın" sürekli tetikleniyor (Android fark listesi S6).
   * İzin yokken `false`; platform bilgi vermiyorsa `true`.
   */
  precise: boolean;
}
