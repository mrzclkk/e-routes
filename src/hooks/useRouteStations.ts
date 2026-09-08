import { useEffect, useMemo, useState } from 'react';
import { toUserMessage } from '@/services/errors';
import { passesAccessFilter, useStationFilters } from '@/store/stationFilters';
import { DEFAULT_CORRIDOR_M, findStationsAlongRoute } from '@/services/routeStations';
import type { Route, RouteStation } from '@/types';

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
  // route-0 kimliği her hesapta tekrar kullanılır; gerçek rotayı eşleştir.
  const [snapshot, setSnapshot] = useState<{
    route: Route;
    corridorMeters: number;
    list: RouteStation[];
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (!route) return;
    let active = true;
    void findStationsAlongRoute(route, { corridorMeters }).then(
      (list) => {
        if (active) setSnapshot({ route, corridorMeters, list, error: null });
      },
      (error) => {
        if (active) setSnapshot({ route, corridorMeters, list: [], error: toUserMessage(error) });
      },
    );
    return () => {
      active = false;
    };
  }, [route, corridorMeters]);

  const current =
    route && snapshot?.route === route && snapshot.corridorMeters === corridorMeters
      ? snapshot
      : null;

  const showRestricted = useStationFilters((s) => s.showRestricted);
  const stations = useMemo(
    () =>
      current
        ? current.list.filter((r) => passesAccessFilter(r.station, showRestricted))
        : NO_STATIONS,
    [current, showRestricted],
  );

  return {
    stations,
    loading: route !== null && current === null,
    error: current?.error ?? null,
  };
}
