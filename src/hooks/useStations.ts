import { useEffect, useState } from 'react';
import { MAX_SEARCH_RADIUS_M, searchStations } from '@/services/chargingStations';
import { toUserMessage } from '@/services/errors';
import type { Coords, Station } from '@/types';

const DEBOUNCE_MS = 600;
const NO_STATIONS: Station[] = [];

export interface UseStationsResult {
  stations: Station[];
  loading: boolean;
  error: string | null;
  tooWide: boolean;
}

export function useStations(center: Coords | null, radiusMeters: number | null): UseStationsResult {
  const lat = center?.latitude ?? null;
  const lon = center?.longitude ?? null;
  const tooWide = radiusMeters !== null && radiusMeters > MAX_SEARCH_RADIUS_M;
  const key =
    lat !== null && lon !== null && radiusMeters !== null && !tooWide
      ? `${lat},${lon},${radiusMeters}`
      : null;
  const [snapshot, setSnapshot] = useState<{
    key: string;
    stations: Station[];
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (!key || lat === null || lon === null || radiusMeters === null) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const stations = await searchStations({ latitude: lat, longitude: lon }, radiusMeters);
        if (active) setSnapshot({ key, stations, error: null });
      } catch (error) {
        if (active) setSnapshot({ key, stations: [], error: toUserMessage(error) });
      }
    }, DEBOUNCE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [key, lat, lon, radiusMeters]);

  const current = key && snapshot?.key === key ? snapshot : null;
  return {
    stations: current?.stations ?? NO_STATIONS,
    loading: key !== null && current === null,
    error: current?.error ?? null,
    tooWide,
  };
}
