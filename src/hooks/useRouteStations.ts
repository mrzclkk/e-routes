import { useEffect, useRef, useState } from 'react';
import { toUserMessage } from '@/services/errors';
import { DEFAULT_CORRIDOR_M, findStationsAlongRoute } from '@/services/routeStations';
import type { Route, RouteStation } from '@/types';

/**
 * Seçilen rotanın koridorundaki istasyonlar.
 *
 * Rota `null` iken hiçbir istek atılmıyor: koridor taraması tek çağrıda
 * onlarca arama demek, ekran açılışında kendiliğinden tetiklenmemeli.
 */
export interface UseRouteStationsResult {
  stations: RouteStation[];
  loading: boolean;
  error: string | null;
}

const NO_STATIONS: RouteStation[] = [];

export function useRouteStations(
  route: Route | null,
  corridorMeters: number = DEFAULT_CORRIDOR_M,
): UseRouteStationsResult {
  /**
   * Sonuç, ait olduğu rotanın kimliğiyle birlikte saklanıyor. Kullanıcı başka
   * bir alternatife geçtiğinde eskisini effect içinde `setState` ile
   * temizlemek gerekmesin diye — okurken kimlik karşılaştırıyoruz.
   */
  const [snapshot, setSnapshot] = useState<{ routeId: string; list: RouteStation[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canlıRef = useRef(true);
  const kusakRef = useRef(0);
  const routeId = route?.id ?? null;

  useEffect(() => {
    canlıRef.current = true;
    if (!route) {
      return () => {
        canlıRef.current = false;
      };
    }

    const kusak = ++kusakRef.current;
    void (async () => {
      try {
        const bulunan = await findStationsAlongRoute(route, corridorMeters);
        if (canlıRef.current && kusak === kusakRef.current) {
          setSnapshot({ routeId: route.id, list: bulunan });
          setError(null);
        }
      } catch (hata) {
        if (canlıRef.current && kusak === kusakRef.current) {
          setError(toUserMessage(hata));
          // Boş da olsa bu rotanın sonucunu yazmak ZORUNDAYIZ: `loading`
          // aşağıda "bu rotaya ait sonuç geldi mi" diye türetiliyor. Yazmazsak
          // arama bitmiş olmasına rağmen ekran sonsuza kadar yükleniyor
          // görünür — üstelik hata mesajıyla aynı anda.
          setSnapshot({ routeId: route.id, list: [] });
        }
      }
    })();

    return () => {
      canlıRef.current = false;
    };
    // `route` nesnesi her render'da yeni olabildiği için kimliğe bağlıyoruz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeId, corridorMeters]);

  const stations = snapshot?.routeId === routeId ? snapshot.list : NO_STATIONS;
  const loading = route !== null && snapshot?.routeId !== routeId;

  return { stations, loading, error };
}
