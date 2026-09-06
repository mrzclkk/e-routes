import { useCallback, useMemo, useState } from 'react';
import { useAuth } from '@/hooks';
import type {
  StationRating,
  StationRatingSummary,
  UseStationRatingsResult,
} from '@/gecici/ratingsSozlesme';

/**
 * ══════════════════════════════════════════════════════════════════════════
 *  GEÇİCİ — Mirza'nın Firestore `ratings` servisi gelene kadar bellekte
 *  çalışan sahte puanlama katmanı. Bu dosya silinecek.
 * ══════════════════════════════════════════════════════════════════════════
 *
 * Neyi taklit ETMİYOR: kalıcılık. Uygulama kapanınca puanlar siliniyor.
 * Faz 2'deki sahte auth katmanında da böyle yapmıştık — kalıcı gibi
 * davransaydı, gerçek Firestore bağlanmadan "çalışıyor" sanıp eksik kalan
 * işi gözden kaçırabilirdik.
 */

/** İstasyon kimliği → puanlar. Modül seviyesinde: ekranlar arası korunuyor. */
const bellek = new Map<string, StationRating[]>();

function ozet(ratings: StationRating[]): StationRatingSummary {
  if (ratings.length === 0) return { average: null, count: 0 };
  const toplam = ratings.reduce((t, r) => t + r.score, 0);
  return { average: toplam / ratings.length, count: ratings.length };
}

function bekle(ms = 350) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export function useStationRatings(stationId: string): UseStationRatingsResult {
  const { user, profile } = useAuth();
  /**
   * Mağaza React'in dışında (modül seviyesinde bir Map) olduğu için değişimi
   * kendimiz duyuruyoruz. Sürüm sayacı hem yeniden çizimi tetikliyor hem de
   * aşağıdaki `useMemo`'nun bağımlılığı — yoksa liste ilk okumada donup
   * kalırdı.
   */
  const [surum, yenile] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // `?? []` her render'da yeni dizi üretiyor; useMemo ile sabitleniyor.
  // `surum` bağımlılığı ŞART: kural React dışındaki `bellek` Map'inden
  // okuduğumuzu göremiyor, çıkarıp attığımızda liste ilk okumada donuyor.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ratings = useMemo(() => bellek.get(stationId) ?? [], [stationId, surum]);

  const myRating = useMemo(
    () => (user ? (ratings.find((r) => r.userId === user.uid) ?? null) : null),
    [ratings, user],
  );

  const yaz = useCallback(
    (sonraki: StationRating[]) => {
      bellek.set(stationId, sonraki);
      yenile((n) => n + 1);
    },
    [stationId],
  );

  const submitRating = useCallback(
    async (score: number, comment: string | null) => {
      if (!user) {
        setError('Puan vermek için giriş yapmalısın.');
        return false;
      }
      setBusy(true);
      try {
        await bekle();
        const mevcut = bellek.get(stationId) ?? [];
        const digerleri = mevcut.filter((r) => r.userId !== user.uid);
        const yeni: StationRating = {
          id: `${stationId}:${user.uid}`,
          stationId,
          userId: user.uid,
          score,
          comment: comment?.trim() ? comment.trim() : null,
          updatedAt: Date.now(),
          authorName: profile?.displayName ?? user.displayName ?? null,
        };
        yaz([yeni, ...digerleri]);
        setError(null);
        return true;
      } finally {
        setBusy(false);
      }
    },
    [stationId, user, profile, yaz],
  );

  const removeRating = useCallback(async () => {
    if (!user) return false;
    setBusy(true);
    try {
      await bekle(200);
      yaz((bellek.get(stationId) ?? []).filter((r) => r.userId !== user.uid));
      return true;
    } finally {
      setBusy(false);
    }
  }, [stationId, user, yaz]);

  return {
    summary: ozet(ratings),
    // Yalnızca yorumu olanlar listeleniyor: yorumsuz puanlar ortalamaya
    // giriyor ama listede boş bir satır olarak görünmesinin anlamı yok.
    ratings: ratings.filter((r) => r.comment !== null).sort((a, b) => b.updatedAt - a.updatedAt),
    myRating,
    loading: false,
    error,
    busy,
    submitRating,
    removeRating,
    clearError: () => setError(null),
  };
}
