/**
 * ══════════════════════════════════════════════════════════════════════════
 *  GEÇİCİ — Faz 6 puanlama sözleşmesi önerisi. Bu klasör silinecek.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Faz 6'da Selim detay ekranını ve puan verme arayüzünü, Mirza da Firestore
 * `ratings` koleksiyonunu yazıyor. Ekranın beklemeden yazılabilmesi için
 * beklenen şekil burada tanımlandı; Faz 2'de aynı yöntem işe yaramıştı.
 *
 * İmza, Mirza'nın kendi hook düzenine göre yazıldı: hata FIRLATMIYOR, `error`
 * alanına yazıyor ve eylemler `Promise<boolean>` dönüyor (bkz. `useVehicles`).
 *
 * MİRZA İÇİN:
 *   1. `StationRating` ve `StationRatingSummary` tiplerini `src/types/`
 *      altına taşı (orası senin).
 *   2. `useStationRatings` hook'unu `src/hooks/` altına aşağıdaki imzayla yaz.
 *   3. Ekrandaki `@/gecici/...` import'unu `@/hooks` yap, bu klasörü sil.
 *
 * Ayrıntı ve tartışma: kararlar.md → "Faz 6 puanlama sözleşmesi".
 */

export interface StationRating {
  /** Firestore belge kimliği. */
  id: string;
  /** Bizim istasyon kimliğimiz (`"tomtom:abc123"`), sağlayıcınınki değil. */
  stationId: string;
  userId: string;
  /** 1–5 arası tam sayı. */
  score: number;
  /** Kullanıcı yorum yazmadıysa `null`. */
  comment: string | null;
  /** Son güncelleme, milisaniye. Sıralama için. */
  updatedAt: number;
  /**
   * Puanı verenin görünen adı.
   *
   * Firestore'da JOIN yok; yorumun yanında ad göstermek için bu alanın puan
   * belgesine KOPYALANMASI gerekiyor. Kullanıcı adını sonradan değiştirirse
   * eski yorumlarda eski ad kalır — kabul edilebilir bir taviz, alternatifi
   * her yorum için ayrı bir profil okuması.
   */
  authorName: string | null;
}

export interface StationRatingSummary {
  /** Ortalama puan (1–5). Hiç puan yoksa `null`. */
  average: number | null;
  /** Toplam puan sayısı. */
  count: number;
}

export interface UseStationRatingsResult {
  summary: StationRatingSummary;
  /** Yorumu olan puanlar, en yeniden eskiye. */
  ratings: StationRating[];
  /** Kullanıcının kendi puanı; henüz vermemişse `null`. */
  myRating: StationRating | null;
  /** İlk okuma henüz gelmedi. */
  loading: boolean;
  error: string | null;
  /** Bir gönderme/silme sürüyor: butonu kilitle. */
  busy: boolean;

  /** Puanı ekler ya da günceller. Kullanıcı başına istasyon başına tek puan. */
  submitRating: (score: number, comment: string | null) => Promise<boolean>;
  removeRating: () => Promise<boolean>;
  clearError: () => void;
}
