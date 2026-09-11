import { useCallback, useEffect, useMemo, useState } from 'react';
import { toUserMessage } from '@/services/errors';
import {
  deleteRating as deleteRatingDoc,
  submitRating as submitRatingDoc,
  subscribeToRatings,
} from '@/services/ratings';
import { blockUser, reportRatingAndBlock, subscribeToBlockedUsers } from '@/services/contentSafety';
import { useAuthStore } from '@/store/authStore';
import { summarize, type StationRating, type StationRatingSummary } from '@/types';

/**
 * Bir istasyonun puanları.
 *
 * Dinleyici istasyon başına kuruluyor (araç listesinde olduğu gibi mağazaya
 * taşımadık): detay ekranı aynı anda tek istasyon gösteriyor ve ekran
 * kapanınca abonelik de kapanmalı. Uygulama ömrü boyunca açık kalması gereken
 * bir veri değil.
 */
export interface UseStationRatingsResult {
  summary: StationRatingSummary;
  /** Yorumu olan puanlar, en yeniden eskiye. Yorumsuz puanlar ortalamaya girer ama listede görünmez. */
  ratings: StationRating[];
  /** Kullanıcının kendi puanı; henüz vermemişse `null`. */
  myRating: StationRating | null;
  loading: boolean;
  error: string | null;
  /** Bir gönderme/silme sürüyor: butonu kilitle. */
  busy: boolean;
  /** Şikâyet/engelleme yapılan yorumun yazarı; işlem yoksa `null`. */
  safetyBusyUserId: string | null;
  safetyError: string | null;

  submitRating: (score: number, comment: string | null) => Promise<boolean>;
  removeRating: () => Promise<boolean>;
  reportRating: (rating: StationRating) => Promise<boolean>;
  blockRatingAuthor: (rating: StationRating) => Promise<boolean>;
  clearError: () => void;
}

const NO_RATINGS: StationRating[] = [];
const EMPTY_SUMMARY: StationRatingSummary = { average: null, count: 0 };
const NO_BLOCKED_USERS = new Set<string>();

export function useStationRatings(stationId: string): UseStationRatingsResult {
  const uid = useAuthStore((state) => state.user?.uid ?? null);
  const isGuest = useAuthStore((state) => state.user?.isAnonymous === true);
  const profileName = useAuthStore((state) => state.profile?.displayName ?? null);
  const authName = useAuthStore((state) => state.user?.displayName ?? null);

  /**
   * Liste, ait olduğu istasyonla birlikte saklanıyor. Kullanıcı başka bir
   * istasyona geçtiğinde effect içinde `setState` ile temizlemek React'i
   * fazladan bir tur render'a zorluyordu (`react-hooks/set-state-in-effect`).
   * Onun yerine okurken kimlik karşılaştırıyoruz.
   */
  const [snapshot, setSnapshot] = useState<{ stationId: string; list: StationRating[] } | null>(
    null,
  );
  const [fault, setFault] = useState<{ stationId: string; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [blockedSnapshot, setBlockedSnapshot] = useState<{
    uid: string;
    userIds: Set<string>;
  } | null>(null);
  const [safetyBusyUserId, setSafetyBusyUserId] = useState<string | null>(null);
  const [safetyFault, setSafetyFault] = useState<{ stationId: string; message: string } | null>(
    null,
  );

  useEffect(() => {
    if (!stationId) return;

    const unsubscribe = subscribeToRatings(
      stationId,
      (list) => {
        setSnapshot({ stationId, list });
        setFault(null);
      },
      (hata) => {
        setFault({ stationId, message: toUserMessage(hata) });
        // `loading` aşağıda "bu istasyonun listesi geldi mi" diye türetiliyor;
        // dinleyici hata verdiğinde boş bir sonuç yazmazsak ekran hem hatayı
        // gösterip hem de sonsuza kadar yükleniyor kalır.
        setSnapshot({ stationId, list: [] });
      },
    );
    return unsubscribe;
  }, [stationId]);

  useEffect(() => {
    if (!uid) return;
    return subscribeToBlockedUsers(
      uid,
      (userIds) => setBlockedSnapshot({ uid, userIds }),
      (hata) => {
        // Yeni kurallar henüz yayına alınmadıysa puan ekranını sonsuz yükleme
        // durumunda bırakma; yorumları göster ama engelleme hatasını bildir.
        setBlockedSnapshot({ uid, userIds: new Set() });
        setSafetyFault({ stationId, message: toUserMessage(hata) });
      },
    );
  }, [stationId, uid]);

  const all = snapshot?.stationId === stationId ? snapshot.list : NO_RATINGS;
  const blockedUserIds = blockedSnapshot?.uid === uid ? blockedSnapshot.userIds : NO_BLOCKED_USERS;
  const safetyLoading = Boolean(uid && blockedSnapshot?.uid !== uid);
  const loading = Boolean(stationId) && (snapshot?.stationId !== stationId || safetyLoading);

  // Engelleme yalnız yorum kartını değil, o kullanıcının puanını ve dolayısıyla
  // kişisel ortalamayı da gizler. Bu, "kullanıcıyı engelle" sözünün ekrandaki
  // tüm kullanıcı içeriği için geçerli olmasını sağlar.
  const visible = useMemo(
    () => all.filter((rating) => !blockedUserIds.has(rating.userId)),
    [all, blockedUserIds],
  );

  const summary = useMemo(() => (visible.length ? summarize(visible) : EMPTY_SUMMARY), [visible]);

  // Ortalama TÜM puanlardan, liste ise yalnızca yorumu olanlardan: yıldız
  // verip yorum yazmayan kullanıcı sayıya katılmalı ama boş bir kart
  // üretmemeli.
  const ratings = useMemo(() => visible.filter((r) => r.comment !== null), [visible]);

  const myRating = useMemo(
    () => (uid ? (all.find((r) => r.userId === uid) ?? null) : null),
    [all, uid],
  );

  const run = useCallback(
    async (operation: (currentUid: string) => Promise<void>): Promise<boolean> => {
      const currentUid = useAuthStore.getState().user?.uid;
      if (!currentUid) {
        setFault({ stationId, message: 'Bu işlem için giriş yapmış olman gerekiyor.' });
        return false;
      }
      if (isGuest) {
        setFault({
          stationId,
          message: 'Misafir olarak puan veremezsin. Hesap oluşturman gerekiyor.',
        });
        return false;
      }

      setBusy(true);
      setFault(null);
      try {
        await operation(currentUid);
        return true;
      } catch (hata) {
        setFault({ stationId, message: toUserMessage(hata) });
        return false;
      } finally {
        setBusy(false);
      }
    },
    [isGuest, stationId],
  );

  const submitRating = useCallback(
    (score: number, comment: string | null) =>
      run(async (currentUid) => {
        await submitRatingDoc({
          stationId,
          userId: currentUid,
          score,
          comment,
          // Ad öncelikle Firestore profilinden; o gelmediyse Auth kaydından.
          authorName: profileName ?? authName,
        });
      }),
    [run, stationId, profileName, authName],
  );

  const removeRating = useCallback(
    () => run(async (currentUid) => deleteRatingDoc(stationId, currentUid)),
    [run, stationId],
  );

  const runSafety = useCallback(
    async (
      rating: StationRating,
      operation: (currentUid: string) => Promise<void>,
    ): Promise<boolean> => {
      const currentUid = useAuthStore.getState().user?.uid;
      if (!currentUid || rating.userId === currentUid) return false;

      setSafetyBusyUserId(rating.userId);
      setSafetyFault(null);
      try {
        await operation(currentUid);
        // Firestore dinleyicisini beklemeden içeriği gizle; ağ cevabı geldiyse
        // rapor/engel yazması tamamlanmıştır.
        setBlockedSnapshot((current) => {
          const userIds = new Set(current?.uid === currentUid ? current.userIds : []);
          userIds.add(rating.userId);
          return { uid: currentUid, userIds };
        });
        return true;
      } catch (hata) {
        setSafetyFault({ stationId, message: toUserMessage(hata) });
        return false;
      } finally {
        setSafetyBusyUserId(null);
      }
    },
    [stationId],
  );

  const reportRating = useCallback(
    (rating: StationRating) =>
      runSafety(rating, (currentUid) =>
        reportRatingAndBlock({
          reporterId: currentUid,
          reportedUserId: rating.userId,
          stationId,
          ratingId: rating.id,
          reason: 'inappropriate',
        }),
      ),
    [runSafety, stationId],
  );

  const blockRatingAuthor = useCallback(
    (rating: StationRating) =>
      runSafety(rating, (currentUid) => blockUser(currentUid, rating.userId)),
    [runSafety],
  );

  const clearError = useCallback(() => setFault(null), []);

  return {
    summary,
    ratings,
    myRating,
    loading,
    error: fault?.stationId === stationId ? fault.message : null,
    busy,
    safetyBusyUserId,
    safetyError: safetyFault?.stationId === stationId ? safetyFault.message : null,
    submitRating,
    removeRating,
    reportRating,
    blockRatingAuthor,
    clearError,
  };
}
