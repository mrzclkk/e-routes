import { useEffect, useMemo } from 'react';
import { provincesForBounds } from '@/data/turkeyProvinces';
import { ensureProvince, getStations, useStationStore } from '@/store/stationStore';
import { passesAccessFilter, useStationFilters } from '@/store/stationFilters';
import { MAX_SEARCH_RADIUS_M } from '@/services/chargingStations';
import { distanceMeters } from '@/utils/geo';
import type { Station } from '@/types';

export type Region = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

/** Haritada aynı anda çizilecek en fazla pin — İstanbul 1400 istasyon, hepsi çizilemez. */
const MAX_PINS = 150;

/** 1 derece enlem ≈ 111 km; çerçevenin yarısı yaklaşık yarıçap. */
function isTooWide(region: Region): boolean {
  return (region.latitudeDelta * 111_000) / 2 > MAX_SEARCH_RADIUS_M;
}

function boundsOf(region: Region) {
  const halfLat = region.latitudeDelta / 2;
  const halfLon = region.longitudeDelta / 2;
  return {
    minLat: region.latitude - halfLat,
    maxLat: region.latitude + halfLat,
    minLon: region.longitude - halfLon,
    maxLon: region.longitude + halfLon,
  };
}

/**
 * Verilen istasyonlardan yalnızca çerçeveye düşenleri, merkeze uzaklığa göre
 * sıralı ve en fazla `limit` tane. Saf — test edilebilir.
 */
export function filterToViewport(stations: Station[], region: Region, limit: number): Station[] {
  const b = boundsOf(region);
  const center = { latitude: region.latitude, longitude: region.longitude };
  return stations
    .filter(
      (s) =>
        s.coords.latitude >= b.minLat &&
        s.coords.latitude <= b.maxLat &&
        s.coords.longitude >= b.minLon &&
        s.coords.longitude <= b.maxLon,
    )
    .map((s) => ({ s, d: distanceMeters(center, s.coords) }))
    .sort((a, b2) => a.d - b2.d)
    .slice(0, limit)
    .map((x) => x.s);
}

/**
 * Harita çerçevesindeki istasyonlar — `stationStore`'dan.
 *
 * `onRegionChangeComplete` yeni bir çerçeve verdiğinde: çerçeveyle kesişen
 * iller `ensureProvince` ile yüklenir (zaten yüklüyse ağ yok), sonra pin'ler
 * depodan istemcide süzülür. Aynı il içinde kaydırma = ağ yok, anlık.
 *
 * Dönüş şekli: `{ stations, loading, tooWide, error }`.
 *
 * `filter` verilirse (ör. MapScreen'in HPC/DC/AC soket çipleri): süzme
 * `MAX_PINS` sınırından ÖNCE uygulanır — yani "en yakın 150 eşleşen
 * istasyon", "en yakın 150 istasyonun eşleşenleri" değil.
 */
export function useAreaStations(
  region: Region | null,
  filter?: (station: Station) => boolean,
): {
  stations: Station[];
  loading: boolean;
  tooWide: boolean;
  error: string | null;
} {
  const tooWide = region !== null && isTooWide(region);

  const provinceNames = useMemo(() => {
    if (!region || tooWide) return [] as string[];
    return provincesForBounds(boundsOf(region));
  }, [region, tooWide]);

  useEffect(() => {
    for (const name of provinceNames) void ensureProvince(name);
  }, [provinceNames]);

  const provinces = useStationStore((s) => s.provinces);
  const showRestricted = useStationFilters((s) => s.showRestricted);

  return useMemo(() => {
    if (!region || tooWide) {
      return { stations: [], loading: false, tooWide, error: null };
    }
    const entries = provinceNames.map((n) => provinces[n]);
    const anyLoading = entries.some((e) => !e || e.status === 'loading');
    const anyReady = entries.some((e) => e?.status === 'ready');
    const firstError = entries.find((e) => e?.status === 'error');

    const havuz = getStations(provinceNames).filter((s) => passesAccessFilter(s, showRestricted));
    const suzulmus = filter ? havuz.filter(filter) : havuz;
    const stations = anyReady ? filterToViewport(suzulmus, region, MAX_PINS) : [];

    return {
      stations,
      loading: anyLoading && !anyReady,
      tooWide,
      error: !anyReady && firstError?.status === 'error' ? firstError.message : null,
    };
  }, [region, tooWide, provinceNames, provinces, filter, showRestricted]);
}
