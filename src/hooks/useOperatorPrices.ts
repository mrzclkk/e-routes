import { useCallback, useEffect, useState } from 'react';
import {
  fetchOperatorPrices,
  priceForStation,
  type OperatorPrice,
  type StationPrice,
} from '@/services/operatorPrices';
import type { Station } from '@/types';

export interface UseOperatorPricesResult {
  /** İstasyona uyan tarife; yoksa `null` (fiyat gösterilmez). */
  priceFor: (station: Station) => StationPrice | null;
  loading: boolean;
}

/**
 * Operatör tarifeleri — oturum başına tek okuma.
 *
 * Katalogla aynı desen: tablo küçük ve nadiren değişiyor, her istasyon
 * kartında yeniden çekmek gereksiz istek olurdu.
 *
 * Hata durumunda sessizce boş kalıyor: fiyat bir EK bilgi, olmayınca ekran
 * eskisi gibi "Bilinmiyor" diyor. Kullanıcıyı hata mesajıyla durdurmak
 * yanlış olurdu.
 */
let oturumSozu: Promise<OperatorPrice[]> | null = null;

function tarifeleriGetir(): Promise<OperatorPrice[]> {
  oturumSozu ??= fetchOperatorPrices().catch((hata) => {
    oturumSozu = null;
    throw hata;
  });
  return oturumSozu;
}

export function useOperatorPrices(): UseOperatorPricesResult {
  const [tarifeler, setTarifeler] = useState<OperatorPrice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let iptal = false;
    tarifeleriGetir()
      .then((gelen) => {
        if (!iptal) setTarifeler(gelen);
      })
      .catch(() => {
        if (!iptal) setTarifeler([]);
      })
      .finally(() => {
        if (!iptal) setLoading(false);
      });
    return () => {
      iptal = true;
    };
  }, []);

  const priceFor = useCallback(
    (station: Station) => priceForStation(station, tarifeler),
    [tarifeler],
  );

  return { priceFor, loading };
}
