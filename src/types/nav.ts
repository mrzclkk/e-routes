import type { Coords } from '@/types/location';
import type { RouteStation } from '@/types/route';

/**
 * `toRoute`: sürüş rotanın dışında (otopark, orman yolu) başladı ve sürücü
 * henüz rotaya hiç oturmadı — "Rotadan çıktın" değil "Rotaya git"; yeniden
 * hesaplama da yok (yeni rota da aynı en yakın yoldan başlardı).
 */
export type NavPhase = 'guiding' | 'toRoute' | 'offRoute' | 'arrived';

/** Banner için sıradaki manevra. */
export interface NextManeuver {
  /** OSRM step.maneuver.type. */
  type: string;
  /** OSRM step.maneuver.modifier ("left" / "slight right" / "uturn" ...). */
  modifier?: string;
  /** Dönülecek yol/sokak adı. `""` olabilir. */
  streetName: string;
  /** Kullanıcının konumundan bu manevraya kalan mesafe, metre. */
  distanceMeters: number;
}

/** `useNavGuide` çıktısı — NavScreen'in tek veri kaynağı (Spec 2B). */
export interface NavGuide {
  phase: NavPhase;
  /** Rotaya oturtulmuş konum — kamera merkezi. */
  snapped: Coords;
  /**
   * Rota başından `snapped`'e kadar kümülatif mesafe, metre. NavScreen'in
   * rota çizgisini geçilen/kalan diye ikiye bölmesi (`splitRouteAtProgress`)
   * için — RouteLayer'ın aynı hesabı zaten kullanıyor.
   */
  progressMeters: number;
  /** Konumun rotaya dik uzaklığı, metre — "Rotaya git · 80 m" bandı için. */
  offsetMeters: number;
  /** Gidiş yönü, derece (0 = kuzey). Konum vermiyorsa son bilinen ya da 0. */
  heading: number;
  /**
   * Sıradaki manevra. `arrived` fazında ya da `steps` boşsa `null`. Ara durağa
   * yaklaşırken `type: 'arrive'` (banner "N m sonra durak" der); rotanın SON
   * adımındaki varış `null` döner.
   */
  nextManeuver: NextManeuver | null;
  /**
   * Sıradakinin ardındaki manevra — banner'daki "sonra ..." satırı. Ardında
   * manevra yoksa (varış adımı) `null`; banner o satırı gizler.
   */
  followingManeuver: NextManeuver | null;
  /** Hedefe kalan yol mesafesi, metre. */
  remainingMeters: number;
  /** Hedefe kalan süre, saniye. */
  remainingSeconds: number;
  /** Tahmini varış (cihaz saati + `remainingSeconds`). */
  eta: Date;
  /**
   * Önümüzdeki rota-üstü istasyonlar, yakın→uzak. Çekmece kapalıyken de dolu:
   * haritadaki pin'ler ve tutamaçtaki "N istasyon önünde" ipucu bunu okuyor.
   */
  stationsAhead: RouteStation[];
  /**
   * `useLocation()`'ın izin/servis durumu — NavScreen'in "konum gerekli"
   * kartı bunu okuyup `'denied'` iken tam ekran uyarı gösterir.
   */
  locationStatus: 'checking' | 'granted' | 'denied';
  /** En az bir gerçek GPS okuması geldi mi (`coords !== null`). */
  hasFix: boolean;
  /**
   * Ham konum okuması — rotaya oturtulmamış hâli, sabit yoksa `null`.
   * Rotadan çıkıldığında kamera buna bakmalı: `snapped` o an sürücünün
   * BULUNMADIĞI bir noktayı gösteriyor.
   */
  coords: Coords | null;
  /** Rota-üstü istasyon isteği sürüyor mu. */
  stationsLoading: boolean;
}
