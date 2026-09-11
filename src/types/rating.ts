import { containsObjectionableContent } from '@/utils/contentModeration';

/**
 * İstasyon puanlaması.
 *
 * Firestore'da `stations/{stationId}/ratings/{userId}` altında duruyor.
 * Belge kimliğinin kullanıcının kimliği olması bilinçli: "kişi başı istasyon
 * başına tek puan" kuralı sorguyla değil YOLUN KENDİSİYLE garanti ediliyor.
 * Aynı kullanıcı ikinci kez puan verdiğinde yeni belge açılmıyor, mevcut
 * belgenin üstüne yazılıyor.
 */

export interface StationRating {
  /** Firestore belge kimliği — aynı zamanda puanı veren kullanıcının uid'si. */
  id: string;
  /**
   * Bizim istasyon kimliğimiz (`"tomtom:abc123"`), sağlayıcınınki değil.
   *
   * Faz 4'te kimliği kendimiz üretmemizin sebebi tam olarak buydu: veri
   * kaynağı değişirse puanlar hangi istasyona ait olduğunu kaybetmesin.
   */
  stationId: string;
  userId: string;
  /** 1–5 arası tam sayı. */
  score: number;
  /** Kullanıcı yorum yazmadıysa `null`. */
  comment: string | null;
  /** Son güncelleme, epoch milisaniye. */
  updatedAt: number;
  /**
   * Puanı verenin görünen adı.
   *
   * Firestore'da JOIN yok; yorumun yanında ad göstermek için bu alan puan
   * belgesine KOPYALANIYOR. Kullanıcı adını sonradan değiştirirse eski
   * yorumlarda eski ad kalır — kabul edilebilir taviz, alternatifi her yorum
   * için ayrı bir profil okuması.
   */
  authorName: string | null;
}

export interface StationRatingSummary {
  /** Ortalama puan (1–5). Hiç puan yoksa `null`. */
  average: number | null;
  /** Toplam puan sayısı. */
  count: number;
}

/** Puan sınırları. Form ve servis aynı sayıya baksın diye burada. */
export const RATING_LIMITS = {
  minScore: 1,
  maxScore: 5,
  maxCommentLength: 500,
} as const;

export { containsObjectionableContent } from '@/utils/contentModeration';

/**
 * Puanı doğrular; hata yoksa `null` döner.
 *
 * Aynı fonksiyonu hem ekran hem servis çağırıyor — kuralın iki yerde iki
 * farklı hâli olmasın diye (Faz 2'deki `validateVehicle` ile aynı düzen).
 */
export function validateRating(score: number, comment: string | null): string | null {
  if (
    !Number.isInteger(score) ||
    score < RATING_LIMITS.minScore ||
    score > RATING_LIMITS.maxScore
  ) {
    return `Puan ${RATING_LIMITS.minScore}-${RATING_LIMITS.maxScore} arasında olmalı.`;
  }
  if (comment !== null && comment.length > RATING_LIMITS.maxCommentLength) {
    return `Yorum en fazla ${RATING_LIMITS.maxCommentLength} karakter olabilir.`;
  }
  if (comment !== null && containsObjectionableContent(comment)) {
    return 'Yorum, topluluk kurallarına aykırı olabilecek ifadeler içeriyor. Lütfen düzenle.';
  }
  return null;
}

/** Puan listesinden ortalama ve sayı çıkarır. */
export function summarize(ratings: StationRating[]): StationRatingSummary {
  if (ratings.length === 0) return { average: null, count: 0 };
  const total = ratings.reduce((sum, r) => sum + r.score, 0);
  return { average: total / ratings.length, count: ratings.length };
}
