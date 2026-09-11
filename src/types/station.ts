import type { ConnectorType } from '@/types/vehicle';
import type { Coords } from '@/types/location';

/**
 * Şarj istasyonu — sağlayıcıdan bağımsız.
 *
 * TomTom ve Open Charge Map çok farklı şekillerde veri döndürüyor; ikisi de
 * sınırda bu tipe çevriliyor (`src/services/providers/`). Ekranlar hangi
 * kaynaktan geldiğini bilmek zorunda değil.
 */

/**
 * Veriyi hangi sağlayıcı verdi. Kimlikte ve hata ayıklamada kullanılıyor.
 *
 * `google`, daha önce bakım script'iyle yazılmış eski Firestore belgelerini
 * okuyabilmek için tipte tutuluyor. Google Places toplu ön-tarama politikalara
 * uygun olmadığı için bu kayıtlar `provinceStationsCache` tarafından yayın
 * veri yolundan çıkarılır; yeni kayıt üretilmez.
 */
export type StationSource = 'tomtom' | 'ocm' | 'google';

/** Akım tipi. Turuncu (DC) / teal (AC) renk kodu buna bakıyor. */
export type CurrentType = 'ac' | 'dc' | 'unknown';

/**
 * Erişim türü — EPDK'nın "Hizmet Şekli"nden geliyor.
 *
 * `public` (Halka Açık) / `restricted` (Özel: şirket filosu, şantiye, bazı
 * otel-AVM otoparkları). TomTom/Google bu ayrımı vermiyor; `scripts/matchEpdk.ts`
 * EPDK listesini geocode edip konumdan eşleştirerek `provinceStations`
 * belgelerine işliyor (bkz. kararlar.md → "EPDK geocode-eşleştirme").
 *
 * `unknown`: EPDK'da karşılığı bulunamadı (eşleşemedi ya da henüz taranmadı).
 * Alan hiç yoksa da `unknown` gibi davranılıyor — uygulama yalnızca
 * `restricted` olanları gizliyor, gerisini gösteriyor.
 */
export type StationAccess = 'public' | 'restricted' | 'unknown';

/**
 * Müsaitlik. Roadmap bunu ileri bir faza bırakıyordu ama TomTom ücretsiz
 * katmanda veriyor, o yüzden alan şimdiden burada. Arama sonucunda daima
 * `unknown` geliyor; ayrı bir çağrıyla doldurulacak (bkz. `stationAvailability`).
 */
export type StationAvailability = 'available' | 'occupied' | 'unknown';

export interface StationConnector {
  /** Aracın soket tipiyle eşleşen değer; tanınmayanlar `other`. */
  type: ConnectorType | 'other';
  /** Anma gücü, kW. Bilinmiyorsa `null`. */
  powerKw: number | null;
  count: number;
}

export interface Station {
  /**
   * Bizim kimliğimiz: `"tomtom:abc123"` gibi.
   *
   * Sağlayıcının ham kimliğini doğrudan kullanmıyoruz çünkü Faz 6'daki
   * puanlamalar bu kimliğe bağlanacak. Kaynak değişirse ya da ikinci bir
   * kaynak eklenirse, ham kimlikler çakışmasın ve eski puanlar hangi
   * istasyona ait olduğunu kaybetmesin.
   */
  id: string;
  source: StationSource;
  /**
   * Open Charge Map kayıtlarında asıl veri sağlayıcısı ve lisansı. OCM
   * şartları bu bilginin son kullanıcıya görünür olmasını istiyor. Eski
   * önbellek kayıtlarında bulunmayabileceği için opsiyonel.
   */
  attribution?: {
    provider: string;
    providerUrl: string | null;
    license: string | null;
  };
  /** Sağlayıcının kendi kimliği — canlı müsaitlik sorgusu bunu istiyor. */
  sourceId: string;

  name: string;
  coords: Coords;

  connectors: StationConnector[];
  /** Toplam soket sayısı. */
  connectorCount: number;
  /** En yüksek anma gücü, kW. Hiçbir sokette bilgi yoksa `null`. */
  maxPowerKw: number | null;
  /** Soketlerden herhangi biri DC ise `dc`; hepsi AC ise `ac`; bilgi yoksa `unknown`. */
  currentType: CurrentType;

  operator: string | null;
  /**
   * Fiyat. İki sağlayıcı da bunu güvenilir vermiyor; roadmap "varsa göster,
   * yoksa bilinmiyor de" diyor, o yüzden serbest metin ve çoğunlukla `null`.
   */
  price: string | null;

  /**
   * Halka açık mı, özel mi (EPDK). Yoksa `unknown` gibi ele alınıyor.
   * Yalnızca `restricted` olanlar varsayılan görünümde gizleniyor.
   */
  access?: StationAccess;

  /**
   * Açık adres (sokak/mahalle dahil). Detay ekranı bunu gösteriyor.
   *
   * `town`/`province` ayrı duruyor çünkü Faz 5'teki il/ilçe filtresi onlara
   * göre çalışıyor; adres serbest metin ve filtrelemeye uygun değil.
   */
  address: string | null;
  town: string | null;
  province: string | null;

  availability: StationAvailability;
  /**
   * Canlı müsaitlik sorgusu için sağlayıcının ayrı kimliği.
   *
   * TomTom'da istasyon kimliğinden FARKLI bir alan (`chargingAvailability.id`)
   * ve her istasyonda bulunmuyor. Sağlayıcıya özgü bir ayrıntı ama burada
   * duruyor: alternatifi, hangi istasyonun hangi kimliğe karşılık geldiğini
   * servis içinde ayrı bir sözlükte tutmaktı — o da kaynak listesi
   * yenilendiğinde bayatlardı.
   */
  availabilityId: string | null;
}

/** Canlı müsaitlik sorgusunun sonucu (soket tipi bazında). */
export interface StationAvailabilitySummary {
  available: number;
  occupied: number;
  unknown: number;
  total: number;
}
