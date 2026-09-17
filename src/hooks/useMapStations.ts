import { useMemo } from 'react';
import { filterToViewport, useAreaStations } from '@/hooks/useAreaStations';
import { categoryPredicate, passesStationFilters, useStationFilters } from '@/store/stationFilters';
import {
  zoomForViewport,
  type ConnectorType,
  type MapItem,
  type MapViewport,
  type Station,
  type StationCategory,
} from '@/types';

export interface UseMapStationsOptions {
  /** Varsayılan `'all'`. */
  category?: StationCategory;
  /** `category: 'compatible'` ve `onlyCompatible` için. REFERANSI STABİL geç. */
  vehicleConnectors?: readonly ConnectorType[];
  /** Verilirse il yüklemesi yerine bu liste kümelenir (rota koridoru). STABİL geç. */
  source?: readonly Station[];
}

export interface UseMapStationsResult {
  items: MapItem[];
  loading: boolean;
  error: string | null;
  zoom: number;
  /** `'provinces'`: çerçeve çok geniş, il balonları gösteriliyor. */
  scope: 'provinces' | 'stations';
}

/** Phase 0 tavanı — A1'de kümeler sayıyı zaten düşürüyor. */
const EN_FAZLA_OGE = 250;

function istasyonOgesi(station: Station): MapItem {
  return { kind: 'station', id: station.id, coords: station.coords, station };
}

/**
 * Haritada çizilecek öğeler: tek istasyon, küme ya da il balonu.
 *
 * PHASE 0 GÖVDESİ: kümeleme YOK — `useAreaStations`'ın döndürdüğü istasyonlar
 * tek tek `station` öğesi olur; çerçeve çok genişse `scope: 'provinces'` ve
 * boş liste. Mirza A1'de supercluster'a, A2'de il balonlarına geçirir; imza
 * aynı kalır.
 */
export function useMapStations(
  viewport: MapViewport | null,
  options: UseMapStationsOptions = {},
): UseMapStationsResult {
  const { category = 'all', vehicleConnectors, source } = options;
  const showRestricted = useStationFilters((s) => s.showRestricted);
  const tiers = useStationFilters((s) => s.tiers);
  const minPowerKw = useStationFilters((s) => s.minPowerKw);
  const onlyCompatible = useStationFilters((s) => s.onlyCompatible);

  const yuklem = useMemo(() => {
    const kategori = categoryPredicate(category, vehicleConnectors);
    const degerler = { showRestricted, tiers, minPowerKw, onlyCompatible };
    return (s: Station) => kategori(s) && passesStationFilters(s, degerler, vehicleConnectors);
  }, [category, vehicleConnectors, showRestricted, tiers, minPowerKw, onlyCompatible]);

  const region = viewport?.region ?? null;
  const alan = useAreaStations(source ? null : region, yuklem);

  return useMemo((): UseMapStationsResult => {
    const zoom = viewport ? zoomForViewport(viewport) : 0;
    if (source) {
      const suzulmus = region ? filterToViewport(source.filter(yuklem), region, EN_FAZLA_OGE) : [];
      return {
        items: suzulmus.map(istasyonOgesi),
        loading: false,
        error: null,
        zoom,
        scope: 'stations',
      };
    }
    return {
      items: alan.stations.map(istasyonOgesi),
      loading: alan.loading,
      error: alan.error,
      zoom,
      scope: alan.tooWide ? 'provinces' : 'stations',
    };
  }, [viewport, region, source, yuklem, alan]);
}
