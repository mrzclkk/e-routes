import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { getDb } from '@/services/firebase';
import { USERS_COLLECTION } from '@/services/users';

/** Kullanıcının kendi hesabı altında tuttuğu kalıcı engel listesi. */
export const BLOCKED_USERS_COLLECTION = 'blockedUsers';
/** Yalnız raporu gönderenin oluşturup silebildiği moderasyon kuyruğu. */
export const CONTENT_REPORTS_COLLECTION = 'contentReports';

export type ContentReportReason = 'inappropriate';

function blockedUsersRef(ownerId: string) {
  return collection(getDb(), USERS_COLLECTION, ownerId, BLOCKED_USERS_COLLECTION);
}

function blockedUserRef(ownerId: string, blockedUserId: string) {
  return doc(getDb(), USERS_COLLECTION, ownerId, BLOCKED_USERS_COLLECTION, blockedUserId);
}

/** Engellenen kullanıcılar değiştiğinde yorum listesi de anında güncellenir. */
export function subscribeToBlockedUsers(
  ownerId: string,
  onChange: (userIds: Set<string>) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    blockedUsersRef(ownerId),
    (snapshot) => onChange(new Set(snapshot.docs.map((item) => item.id))),
    (error) => onError?.(error),
  );
}

/** Bir kullanıcının tüm puan ve yorumlarını mevcut kullanıcıdan gizler. */
export async function blockUser(ownerId: string, blockedUserId: string): Promise<void> {
  if (!ownerId || !blockedUserId || ownerId === blockedUserId) {
    throw new Error('Geçersiz kullanıcı engelleme isteği.');
  }
  await setDoc(blockedUserRef(ownerId, blockedUserId), {
    blockedUserId,
    createdAt: serverTimestamp(),
  });
}

/**
 * Yorumu moderasyon kuyruğuna ekler ve yazarını aynı atomik yazmada engeller.
 * Böylece kullanıcı şikâyet ettiği içeriği yeniden görmek zorunda kalmaz.
 */
export async function reportRatingAndBlock(params: {
  reporterId: string;
  reportedUserId: string;
  stationId: string;
  ratingId: string;
  reason: ContentReportReason;
}): Promise<void> {
  const { reporterId, reportedUserId, stationId, ratingId, reason } = params;
  if (!reporterId || !reportedUserId || reporterId === reportedUserId) {
    throw new Error('Geçersiz içerik şikâyeti.');
  }

  const db = getDb();
  const reportRef = doc(collection(db, CONTENT_REPORTS_COLLECTION));
  const batch = writeBatch(db);
  batch.set(reportRef, {
    reporterId,
    reportedUserId,
    stationId,
    ratingId,
    reason,
    status: 'open',
    createdAt: serverTimestamp(),
  });
  batch.set(blockedUserRef(reporterId, reportedUserId), {
    blockedUserId: reportedUserId,
    createdAt: serverTimestamp(),
  });
  await batch.commit();
}
