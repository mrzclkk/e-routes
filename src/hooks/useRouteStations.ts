import { useEffect, useState } from 'react';
import { toUserMessage } from '@/services/errors';
import { useStationFilters } from '@/store/stationFilters';
import { findStationsAlongRoute } from '@/services/routeStations';
import type { ConnectorType, Route, RouteStation } from '@/types';

export interface UseRouteStationsResult {
  stations: RouteStation[];
  loading: boolean;
  error: string | null;
}

const NO_STATIONS: RouteStation[] = [];

/**
 * Seçili rotanın koridorundaki istasyonlar (Spec 1 — akıllı sürüm).
 *
 * Özel istasyon süzmesi artık SERVİSTE (`findStationsAlongRoute`,
 * `useStationFilters.getState()` okuyor). Hook, tercih değişince aramanın
 * yeniden koşması için `showRestricted`'ı effect bağımlılığında tutuyor.
 *
 * `corridorMeters` parametresi kaldırıldı — hiç kullanılmıyordu. Yerine
 * `connectorTypes`: seçili aracın soketleri, sonuçta `connectorMatch` için.
 */
export function useRouteStations(
  route: Route | null,
  connectorTypes?: ConnectorType[],
): UseRouteStationsResult {
  // route-0 kimliği her hesapta tekrar kullanılır; gerçek rotayı eşleştir.
  const [snapshot, setSnapshot] = useState<{
    route: Route;
    list: RouteStation[];
    error: string | null;
  } | null>(null);

  const showRestricted = useStationFilters((s) => s.showRestricted);
  // Araç soketleri obje kimliği her render değişebilir; sabit bir anahtarla
  // effect bağımlılığına giriyor.
  const connKey = connectorTypes ? [...connectorTypes].sort().join(',') : '';

  useEffect(() => {
    if (!route) return;
    let active = true;
    void findStationsAlongRoute(route, { connectorTypes }).then(
      (list) => {
        if (active) setSnapshot({ route, list, error: null });
      },
      (error) => {
        if (active) setSnapshot({ route, list: [], error: toUserMessage(error) });
      },
    );
    return () => {
      active = false;
    };
    // connectorTypes yerine connKey; showRestricted servis tarafında okunuyor,
    // burada yalnız yeniden tetiklemek için.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, connKey, showRestricted]);

  const current = route && snapshot?.route === route ? snapshot : null;

  return {
    stations: current?.list ?? NO_STATIONS,
    loading: route !== null && current === null,
    error: current?.error ?? null,
  };
}
