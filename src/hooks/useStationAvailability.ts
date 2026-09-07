import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchAvailability } from '@/services/chargingStations';
import type { Station, StationAvailabilitySummary } from '@/types';

const REFRESH_MS = 3 * 60 * 1000;

export interface UseStationAvailabilityResult {
  summary: StationAvailabilitySummary | null;
  supported: boolean;
  refresh: () => Promise<void>;
}

export function useStationAvailability(station: Station | null): UseStationAvailabilityResult {
  const stationId = station?.id ?? null;
  const availabilityId = station?.availabilityId ?? null;
  const [snapshot, setSnapshot] = useState<{
    stationId: string;
    availabilityId: string;
    summary: StationAvailabilitySummary | null;
  } | null>(null);
  const generation = useRef(0);

  const refresh = useCallback(async () => {
    if (!stationId || !availabilityId) return;
    const request = ++generation.current;
    const summary = await fetchAvailability({ availabilityId }).catch(() => null);
    if (request === generation.current) setSnapshot({ stationId, availabilityId, summary });
  }, [stationId, availabilityId]);

  useEffect(() => {
    void refresh();
    const timer = availabilityId ? setInterval(() => void refresh(), REFRESH_MS) : null;
    return () => {
      generation.current += 1;
      if (timer) clearInterval(timer);
    };
  }, [refresh, availabilityId]);

  return {
    summary:
      snapshot?.stationId === stationId && snapshot?.availabilityId === availabilityId
        ? snapshot.summary
        : null,
    supported: Boolean(availabilityId),
    refresh,
  };
}
