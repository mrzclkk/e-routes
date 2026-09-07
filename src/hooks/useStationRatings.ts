import { useCallback, useEffect, useMemo, useState } from 'react';
import { toUserMessage } from '@/services/errors';
import {
  deleteRating as deleteRatingDoc,
  submitRating as submitRatingDoc,
  subscribeToRatings,
} from '@/services/ratings';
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

  submitRating: (score: number, comment: string | null) => Promise<boolean>;
  removeRating: () => Promise<boolean>;
  clearError: () => void;
}

const NO_RATINGS: StationRating[] = [];
const EMPTY_SUMMARY: StationRatingSummary = { average: null, count: 0 };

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

  const all = snapshot?.stationId === stationId ? snapshot.list : NO_RATINGS;
  const loading = Boolean(stationId) && snapshot?.stationId !== stationId;

  const summary = useMemo(() => (all.length ? summarize(all) : EMPTY_SUMMARY), [all]);

  // Ortalama TÜM puanlardan, liste ise yalnızca yorumu olanlardan: yıldız
  // verip yorum yazmayan kullanıcı sayıya katılmalı ama boş bir kart
  // üretmemeli.
  const ratings = useMemo(() => all.filter((r) => r.comment !== null), [all]);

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

  const clearError = useCallback(() => setFault(null), []);

  return {
    summary,
    ratings,
    myRating,
    loading,
    error: fault?.stationId === stationId ? fault.message : null,
    busy,
    submitRating,
    removeRating,
    clearError,
  };
}
