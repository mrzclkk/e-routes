import { useCallback, useMemo, useState } from 'react';
import { toAuthError } from '@/services/auth';
import { computeRoutes } from '@/services/routing';
import type { Coords, Route } from '@/types';

/**
 * Rota hesaplama ve alternatifler arasından seçim.
 *
 * Diğer hook'larla aynı düzen: hata fırlatmıyor, `error` alanına yazıyor,
 * eylemler `Promise<boolean>` döndürüyor.
 *
 * Rota isteği kullanıcı bir eylemle (varış seçip "rotayı bul") tetikliyor,
 * ekran açılınca kendiliğinden değil. Ücretli bir çağrı olduğu için otomatik
 * tetiklenmesini istemiyoruz.
 */
export interface UseRoutesResult {
  routes: Route[];
  /** Kullanıcının seçtiği alternatif; hesaplandığında ilki otomatik seçili. */
  selected: Route | null;
  loading: boolean;
  error: string | null;

  /** Rotaları hesaplar. Başarılıysa `true`. */
  search: (origin: Coords, destination: Coords) => Promise<boolean>;
  select: (routeId: string) => void;
  clear: () => void;
  clearError: () => void;
}

const NO_ROUTES: Route[] = [];

export function useRoutes(): UseRoutesResult {
  const [routes, setRoutes] = useState<Route[]>(NO_ROUTES);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (origin: Coords, destination: Coords) => {
    setLoading(true);
    setError(null);
    try {
      const bulunan = await computeRoutes(origin, destination);
      setRoutes(bulunan);
      // En hızlı alternatif (Google'ın ilk döndürdüğü) kendiliğinden seçili
      // geliyor: kullanıcı hiçbir şey yapmadan haritada bir rota görsün.
      setSelectedId(bulunan[0]?.id ?? null);
      return true;
    } catch (hata) {
      setError(toAuthError(hata).message);
      setRoutes(NO_ROUTES);
      setSelectedId(null);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const select = useCallback((routeId: string) => setSelectedId(routeId), []);

  const clear = useCallback(() => {
    setRoutes(NO_ROUTES);
    setSelectedId(null);
    setError(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const selected = useMemo(
    () => routes.find((r) => r.id === selectedId) ?? null,
    [routes, selectedId],
  );

  return { routes, selected, loading, error, search, select, clear, clearError };
}
