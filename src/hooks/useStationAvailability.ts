import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchAvailability } from '@/services/chargingStations';
import type { Station, StationAvailabilitySummary } from '@/types';

/**
 * Bir istasyonun canlı doluluğu.
 *
 * TomTom veriyi **3 dakikada bir** tazeliyor; daha sık sormanın hiçbir
 * faydası yok, sadece kota harcar. Bu yüzden ekran açıkken o aralıkla
 * yenileniyor ve ekran kapanınca duruyor.
 *
 * Her istasyonda bulunmuyor: sağlayıcı ayrı bir kimlik veriyor
 * (`availabilityId`) ve yoksa `supported` false dönüyor — ekran o zaman
 * "Bilinmiyor" demeye devam ediyor, boş bir gösterge çizmiyor.
 */

/** TomTom'un tazeleme aralığı. Daha sık sormak boşuna. */
const REFRESH_MS = 3 * 60 * 1000;

export interface UseStationAvailabilityResult {
  /** Doluluk özeti; veri gelene kadar ya da desteklenmiyorsa `null`. */
  summary: StationAvailabilitySummary | null;
  /** Bu istasyon için canlı doluluk verisi var mı? */
  supported: boolean;
  refresh: () => Promise<void>;
}

export function useStationAvailability(station: Station | null): UseStationAvailabilityResult {
  const supported = Boolean(station?.availabilityId);
  const [summary, setSummary] = useState<StationAvailabilitySummary | null>(null);

  const canlıRef = useRef(true);
  const stationId = station?.id ?? null;

  /**
   * Ayrı bir `loading` durumu tutmuyoruz: ilk cevap gelene kadar `summary`
   * zaten `null` ve ekran "Bilinmiyor" gösteriyor. Bayrak eklemek, effect
   * gövdesinde senkron `setState` çağırmak anlamına geliyordu — React'i
   * gereksiz bir tur render'a zorlayan ve ESLint'in de uyardığı bir desen.
   */
  const oku = useCallback(async () => {
    if (!station?.availabilityId) return;
    const sonuc = await fetchAvailability(station).catch(() => null);
    if (canlıRef.current) setSummary(sonuc);
    // `station` nesnesi her render'da yeni olabildiği için kimliğe bağlıyoruz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stationId, station?.availabilityId]);

  useEffect(() => {
    canlıRef.current = true;
    if (!supported) return;

    // İlk okuma asenkron başlıyor; durum ancak cevap gelince değişiyor.
    void oku();
    const zamanlayıcı = setInterval(() => void oku(), REFRESH_MS);

    return () => {
      canlıRef.current = false;
      clearInterval(zamanlayıcı);
    };
  }, [supported, oku]);

  return { summary, supported, refresh: oku };
}
