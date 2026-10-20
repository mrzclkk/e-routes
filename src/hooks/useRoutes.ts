import { useCallback, useMemo, useRef, useState } from 'react';
import { toUserMessage } from '@/services/errors';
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
  /** Kullanıcının seçtiği alternatif; hesaplandığında ana yol önerisi (yoksa en hızlı) otomatik seçili. */
  selected: Route | null;
  loading: boolean;
  error: string | null;

  /** Rotaları hesaplar. Başarılıysa `true`. `waypoints`: sırayla uğranacak ara duraklar. */
  search: (origin: Coords, destination: Coords, waypoints?: Coords[]) => Promise<boolean>;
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

  /**
   * Kuşak sayacı: kullanıcı bir varış seçip hemen başka birini seçerse iki
   * istek üst üste biner. İlk istek yavaş dönerse cevabı, kullanıcının asıl
   * seçtiği ikinci rotanın üstüne yazardı — haritada seçilmeyen bir rota
   * görünürdü. Yalnızca en son isteğin cevabı duruma yazılıyor.
   */
  const kusakRef = useRef(0);

  const search = useCallback(
    async (origin: Coords, destination: Coords, waypoints: Coords[] = []) => {
      const kusak = ++kusakRef.current;
      setLoading(true);
      setError(null);
      try {
        const bulunan = await computeRoutes(origin, destination, waypoints);
        if (kusak !== kusakRef.current) return false;
        setRoutes(bulunan);
        // Varsayılan seçim: ana yol önerisi varsa o (en hızlı rota arayol
        // ağırlıklıysa, bkz. `@/services/anaYol`), yoksa en hızlı. Kullanıcı
        // hiçbir şey yapmadan haritada bir rota görsün; öteki alternatif tek
        // dokunuşla seçilebiliyor.
        setSelectedId((bulunan.find((r) => r.anaYolOnerisi) ?? bulunan[0])?.id ?? null);
        return true;
      } catch (hata) {
        if (kusak !== kusakRef.current) return false;
        setError(toUserMessage(hata));
        setRoutes(NO_ROUTES);
        setSelectedId(null);
        return false;
      } finally {
        if (kusak === kusakRef.current) setLoading(false);
      }
    },
    [],
  );

  const select = useCallback((routeId: string) => setSelectedId(routeId), []);

  const clear = useCallback(() => {
    kusakRef.current += 1;
    setLoading(false);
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
