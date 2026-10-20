import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDb } from '@/services/firebase';
import { UserError } from '@/services/errors';
import { toMillis } from '@/services/timestamps';
import { withWriteTimeout } from '@/services/writeTimeout';
import { validateDisplayName, validateRating, type StationRating } from '@/types';

/**
 * İstasyon puanları — `stations/{stationId}/ratings/{userId}`.
 *
 * Belge kimliği kullanıcının uid'si. Bunun iki faydası var:
 *
 * 1. **Kişi başı tek puan** kuralı yapıyla garanti — ikinci puan yeni belge
 *    açmıyor, üstüne yazıyor. Sorguyla denetlemeye ya da "önce ara, sonra
 *    yaz" gibi yarışa açık bir akışa gerek kalmıyor.
 * 2. Güvenlik kuralı tek satır: yol zaten kimin yazdığını söylüyor.
 *
 * `stations/{stationId}` üst belgesi YOK ve olması da gerekmiyor; Firestore
 * var olmayan bir belgenin altında alt koleksiyona izin veriyor. İstasyon
 * verisi bizde değil, TomTom/OCM'de — burada tuttuğumuz tek şey kullanıcının
 * ürettiği puanlar.
 */

export const STATIONS_COLLECTION = 'stations';
export const RATINGS_COLLECTION = 'ratings';

/**
 * Firestore belge kimliğinde `/` olamaz. İstasyon kimliklerimiz
 * `"tomtom:abc"` biçiminde ve bugün eğik çizgi içermiyor, ama sağlayıcı
 * değişirse sessizce bozulmasın diye kontrol ediyoruz.
 */
function assertUsableStationId(stationId: string): void {
  if (!stationId || stationId.includes('/')) {
    throw new Error(`Geçersiz istasyon kimliği: "${stationId}"`);
  }
}

function ratingsRef(stationId: string) {
  assertUsableStationId(stationId);
  return collection(getDb(), STATIONS_COLLECTION, stationId, RATINGS_COLLECTION);
}

function ratingRef(stationId: string, userId: string) {
  assertUsableStationId(stationId);
  return doc(getDb(), STATIONS_COLLECTION, stationId, RATINGS_COLLECTION, userId);
}

/** Firestore belgesi → `StationRating` (bkz. `users.ts`/`fromDoc`). */
function fromDoc(
  snapshot: QueryDocumentSnapshot<DocumentData>,
  stationId: string,
): StationRating | null {
  const data = snapshot.data();
  const score = typeof data.score === 'number' ? data.score : 0;
  // Bozuk bir belge listeyi ve ortalamayı kirletmesin.
  if (score < 1 || score > 5) return null;

  return {
    id: snapshot.id,
    stationId: typeof data.stationId === 'string' ? data.stationId : stationId,
    userId: typeof data.userId === 'string' ? data.userId : snapshot.id,
    score,
    comment: typeof data.comment === 'string' && data.comment.length > 0 ? data.comment : null,
    updatedAt: toMillis(data.updatedAt),
    authorName:
      typeof data.authorName === 'string' && data.authorName.length > 0 ? data.authorName : null,
  };
}

/**
 * Bir istasyonun puanlarını canlı dinler; abonelik kapatma fonksiyonu döner.
 *
 * Ortalamayı sunucuda değil, gelen listeden hesaplıyoruz. Firestore'un
 * toplama sorgusu (`average()`) var ama tek seferlik; yorumları zaten
 * okuduğumuz için ikinci bir çağrıya değmiyor. Bir istasyon binlerce puana
 * ulaşırsa bu karar gözden geçirilmeli — o zaman istasyon başına bir özet
 * belgesi (toplam + sayı) tutmak gerekir.
 */
export function subscribeToRatings(
  stationId: string,
  onChange: (ratings: StationRating[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(ratingsRef(stationId), orderBy('updatedAt', 'desc')),
    (snapshot) => {
      const list = snapshot.docs
        .map((item) => fromDoc(item, stationId))
        .filter((r): r is StationRating => r !== null);
      onChange(list);
    },
    (error) => onError?.(error),
  );
}

/**
 * Puanı ekler ya da günceller.
 *
 * `setDoc` kullanıyoruz, `addDoc` değil: belge kimliği kullanıcının uid'si
 * olduğu için aynı çağrı hem ilk puanı yazıyor hem de sonrakileri
 * güncelliyor. "Var mı, yok mu" diye önce okumaya gerek yok.
 */
export async function submitRating(params: {
  stationId: string;
  userId: string;
  score: number;
  comment: string | null;
  authorName: string | null;
}): Promise<void> {
  const { stationId, userId, score, authorName } = params;
  const comment = params.comment?.trim() || null;

  // Doğrulama serviste de yapılıyor: forma tek savunma hattı olarak güvenmek
  // yanlış, aynı servisi başka bir ekran ya da betik de çağırabilir.
  const hata = validateRating(score, comment);
  if (hata) throw new UserError(hata);
  if (authorName !== null) {
    const authorNameError = validateDisplayName(authorName);
    if (authorNameError) throw new UserError(authorNameError);
  }

  // Çevrimdışıyken `setDoc` hiç çözülmüyordu → düğme sonsuza dek dönüyordu.
  await withWriteTimeout(
    setDoc(ratingRef(stationId, userId), {
      stationId,
      userId,
      score,
      comment,
      authorName: authorName?.trim() || null,
      updatedAt: serverTimestamp(),
    }),
  );
}

export async function deleteRating(stationId: string, userId: string): Promise<void> {
  await withWriteTimeout(deleteDoc(ratingRef(stationId, userId)));
}
