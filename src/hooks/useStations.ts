import { useEffect, useRef, useState } from 'react';
import { MAX_SEARCH_RADIUS_M, searchStations } from '@/services/chargingStations';
import { locationErrorMessage } from '@/services/location';
import type { Coords, Station } from '@/types';

/**
 * Bir bölgedeki şarj istasyonları.
 *
 * Harita kaydırıldıkça `center`/`radius` sürekli değişiyor. Her değişimde
 * istek atmak hem kotayı yakar hem de kullanıcı parmağını kaldırmadan gelen
 * cevaplar birbirini ezer. Bu yüzden çağrı geciktiriliyor (debounce): hareket
 * durduktan sonra bir kez sorulyor.
 */

/** Hareket durduktan kaç ms sonra sorulacak. */
const DEBOUNCE_MS = 600;

/** Sabit boş liste: her render'da yeni dizi üretmek gereksiz render tetikler. */
const NO_STATIONS: Station[] = [];

export interface UseStationsResult {
  stations: Station[];
  loading: boolean;
  error: string | null;
  /** Alan çok geniş; arama yapılmadı, kullanıcı yakınlaşmalı. */
  tooWide: boolean;
}

export function useStations(center: Coords | null, radiusMeters: number | null): UseStationsResult {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canlıRef = useRef(true);
  /**
   * Kuşak sayacı: geciktirme yüzünden üst üste binen isteklerde, geç dönen
   * ESKİ cevabın yeni sonucun üstüne yazmasını engelliyor.
   */
  const kusakRef = useRef(0);

  const tooWide = radiusMeters !== null && radiusMeters > MAX_SEARCH_RADIUS_M;

  // `center` her render'da yeni nesne olabildiği için bağımlılığa sayıları
  // veriyoruz; nesne kimliği değişse de değerler aynıysa yeniden çalışmıyor.
  const lat = center?.latitude ?? null;
  const lon = center?.longitude ?? null;

  useEffect(() => {
    canlıRef.current = true;

    if (lat === null || lon === null || radiusMeters === null || tooWide) {
      return () => {
        canlıRef.current = false;
      };
    }

    const kusak = ++kusakRef.current;
    const zamanlayıcı = setTimeout(async () => {
      setLoading(true);
      try {
        const bulunan = await searchStations({ latitude: lat, longitude: lon }, radiusMeters);
        if (canlıRef.current && kusak === kusakRef.current) {
          setStations(bulunan);
          setError(null);
        }
      } catch (hata) {
        if (canlıRef.current && kusak === kusakRef.current) {
          setError(locationErrorMessage(hata));
        }
      } finally {
        if (canlıRef.current && kusak === kusakRef.current) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      canlıRef.current = false;
      clearTimeout(zamanlayıcı);
    };
  }, [lat, lon, radiusMeters, tooWide]);

  return {
    // Alan çok genişken eski sonuçları GÖSTERMİYORUZ. Bırakırsak ekranda
    // "yakınlaş ki istasyonları göresin" yazarken istasyonlar görünüyor —
    // kullanıcıya çelişkili bir şey söylemiş oluyoruz. Boş harita + neden,
    // dolu harita + yanlış açıklamadan iyi.
    stations: tooWide ? NO_STATIONS : stations,
    loading,
    error,
    tooWide,
  };
}
