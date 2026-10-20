import { useEffect, useMemo } from 'react';
import { buildStationIndex, mergeProvinceItems, queryMapItems } from '@/services/stationClusters';
import { provincesForBounds, TURKEY_PROVINCES } from '@/data/turkeyProvinces';
import { ensureProvince, ensureProvinceCounts, useStationStore } from '@/store/stationStore';
import {
  categoryPredicate,
  mesafeFiltresiKonumu,
  passesStationFilters,
  useStationFilters,
} from '@/store/stationFilters';
import {
  MAX_PROVINCES_FOR_STATIONS,
  zoomForViewport,
  type ConnectorType,
  type Coords,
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
  /**
   * Verilirse il yüklemesi yerine bu liste çizilir (rota koridoru). Zoom kademeli
   * supercluster kümesi YOK; ama ekranda birbirine ~36 pt'den yakın pinler her
   * yakınlıkta tek sayı rozetine toplanır, yakınlaşınca ayrılır (2026-10-18; önceden
   * sayısız gizleniyordu). Sınır: çerçevedeki merkeze en yakın 250 öğe. STABİL geç.
   *
   * Liste SÜZÜLMÜŞ gelir, burada filtre UYGULANMAZ: iki çağıran da (ana ekran
   * planlayıcısı, sürüş ekranı) kullanıcının filtrelerini rota istasyonlarına
   * kendisi uygular (`passesRouteStationFilters`; mesafe rota boyunca) — sürüşte
   * eklenmiş duraklar filtreye takılsa da çizilsin diye (2026-10-18).
   */
  source?: readonly Station[];
  /**
   * Yalnız `loading`/`error`/`scope` gerekiyor (ana ekranın durum çipi):
   * havuz ve supercluster indeksi KURULMAZ, `items` boş. Pinleri çizen
   * `StationLayer` aynı hook'u zaten tam çağırıyor; çip de tam çağırınca
   * kategori/il değişiminde indeks iki kez kuruluyordu (telefonda ~100 ms).
   */
  statusOnly?: boolean;
  /**
   * Mesafe filtresinin ("Yakındaki istasyon filtreleme") ölçtüğü nokta —
   * kullanıcının konumu. Verilmezse ya da `source` (rota koridoru) varsa mesafe
   * filtresi uygulanmaz.
   */
  distanceOrigin?: Coords | null;
}

export interface UseMapStationsResult {
  items: MapItem[];
  loading: boolean;
  error: string | null;
  zoom: number;
  /** `'provinces'`: çerçeve çok geniş, il balonları gösteriliyor. */
  scope: 'provinces' | 'stations';
}

const BOS_HAVUZ: Station[] = [];

const PROVINCE_BY_NAME = new Map(TURKEY_PROVINCES.map((p) => [p.name, p] as const));

function boundsOf(region: MapViewport['region']) {
  const yariLat = region.latitudeDelta / 2;
  const yariLon = region.longitudeDelta / 2;
  return {
    minLat: region.latitude - yariLat,
    maxLat: region.latitude + yariLat,
    minLon: region.longitude - yariLon,
    maxLon: region.longitude + yariLon,
  };
}

/**
 * Haritada çizilecek öğeler: tek istasyon, supercluster kümesi ya da il balonu.
 *
 * Çerçeveyle kesişen iller `ensureProvince` ile yüklenir (zaten yüklüyse ağ
 * yok), sonra depodaki istasyonlar `supercluster` ile kümelenir — kaydırma
 * aynı iller içindeyse indeks yeniden kurulmaz. Çerçeve `MAX_PROVINCES_FOR_STATIONS`
 * ilden fazlasını kesiyorsa istasyon yerine (şimdilik yüklü illerden) il
 * balonu öğeleri döner; gerçek sayılar A2'nin `meta/provinceStationCounts`
 * önbelleğiyle gelecek.
 */
export function useMapStations(
  viewport: MapViewport | null,
  options: UseMapStationsOptions = {},
): UseMapStationsResult {
  const {
    category = 'all',
    vehicleConnectors,
    source,
    statusOnly = false,
    distanceOrigin,
  } = options;
  const showRestricted = useStationFilters((s) => s.showRestricted);
  const tiers = useStationFilters((s) => s.tiers);
  const minPowerKw = useStationFilters((s) => s.minPowerKw);
  const onlyCompatible = useStationFilters((s) => s.onlyCompatible);
  const maxDistanceKm = useStationFilters((s) => s.maxDistanceKm);

  // Mesafe filtresi koridorda uygulanmaz; konum ~100 m'ye yuvarlı (her GPS
  // okumasında havuz + supercluster indeksi yeniden kurulmasın) ve filtre
  // kapalıyken hiç bağlanılmaz. Bağımlılık yuvarlı SAYILARDA, nesnede değil.
  const mesafeKonumu = source ? null : mesafeFiltresiKonumu(maxDistanceKm, distanceOrigin);
  const mesafeLat = mesafeKonumu?.latitude;
  const mesafeLon = mesafeKonumu?.longitude;

  const yuklem = useMemo(() => {
    const kategori = categoryPredicate(category, vehicleConnectors);
    const degerler = { showRestricted, tiers, minPowerKw, onlyCompatible, maxDistanceKm };
    const konum =
      mesafeLat === undefined || mesafeLon === undefined
        ? null
        : { latitude: mesafeLat, longitude: mesafeLon };
    return (s: Station) =>
      kategori(s) && passesStationFilters(s, degerler, vehicleConnectors, konum);
  }, [
    category,
    vehicleConnectors,
    showRestricted,
    tiers,
    minPowerKw,
    onlyCompatible,
    maxDistanceKm,
    mesafeLat,
    mesafeLon,
  ]);

  const region = viewport?.region ?? null;

  // İl listesi METİN anahtarla önbellekli: `region` her kaydırmada yeni nesne,
  // `provincesForBounds` de her çağrıda yeni dizi döndürüyor — dizi kimliği
  // değişince aşağıdaki havuz + supercluster indeksi AYNI iller için her
  // kaydırmada baştan kuruluyordu (İstanbul ~3.300 nokta; Hermes'te JIT yok,
  // hook iki yerde çağrılıyor → her kaydırma sonunda JS takılması).
  const illerAnahtari = region ? provincesForBounds(boundsOf(region)).join('|') : '';
  const iller = useMemo(
    () => (illerAnahtari ? illerAnahtari.split('|') : ([] as string[])),
    [illerAnahtari],
  );

  const cokGenis = !source && iller.length > MAX_PROVINCES_FOR_STATIONS;

  useEffect(() => {
    if (source || cokGenis) return;
    for (const il of iller) void ensureProvince(il);
  }, [source, cokGenis, iller]);

  useEffect(() => {
    if (cokGenis) void ensureProvinceCounts();
  }, [cokGenis]);

  const provinces = useStationStore((s) => s.provinces);
  const provinceCounts = useStationStore((s) => s.provinceCounts);

  const havuz = useMemo(() => {
    if (statusOnly) return BOS_HAVUZ;
    if (source) return source;
    if (cokGenis) return BOS_HAVUZ;
    const byId = new Map<string, Station>();
    for (const name of iller) {
      const entry = provinces[name];
      if (entry?.status === 'ready') {
        for (const station of entry.stations) byId.set(station.id, station);
      }
    }
    return [...byId.values()].filter(yuklem);
  }, [statusOnly, source, cokGenis, iller, yuklem, provinces]);

  const indeks = useMemo(() => buildStationIndex(havuz), [havuz]);

  return useMemo((): UseMapStationsResult => {
    const zoom = viewport ? zoomForViewport(viewport) : 0;

    if (cokGenis) {
      const items: Extract<MapItem, { kind: 'province' }>[] = [];
      for (const name of iller) {
        const il = PROVINCE_BY_NAME.get(name);
        if (!il) continue;
        // Önce A2'nin önbelleklenmiş il sayısı; henüz gelmediyse A1'deki
        // yüklü-il yedeği (bu il başka bir sebeple depodaysa).
        const sayi = provinceCounts?.[name];
        let count: number;
        if (sayi) {
          count = showRestricted ? sayi.all : sayi.public;
        } else {
          const entry = provinces[name];
          if (entry?.status !== 'ready') continue;
          count = entry.stations.filter(yuklem).length;
        }
        if (count <= 0) continue;
        const { boundingBox } = il;
        items.push({
          kind: 'province',
          id: `province:${name}`,
          coords: {
            latitude: (boundingBox.north + boundingBox.south) / 2,
            longitude: (boundingBox.east + boundingBox.west) / 2,
          },
          count,
          province: name,
          bounds: boundingBox,
        });
      }
      return {
        items: viewport ? mergeProvinceItems(items, viewport) : items,
        loading: false,
        error: null,
        zoom,
        scope: 'provinces',
      };
    }

    if (!viewport) {
      return { items: [], loading: false, error: null, zoom, scope: 'stations' };
    }

    const items = queryMapItems(indeks, viewport, undefined, !source);

    if (source) {
      return { items, loading: false, error: null, zoom, scope: 'stations' };
    }

    const entries = iller.map((n) => provinces[n]);
    const anyLoading = entries.some((e) => !e || e.status === 'loading');
    const anyReady = entries.some((e) => e?.status === 'ready');
    const firstError = entries.find((e) => e?.status === 'error');

    return {
      items,
      loading: anyLoading && !anyReady,
      error: !anyReady && firstError?.status === 'error' ? firstError.message : null,
      zoom,
      scope: 'stations',
    };
  }, [
    viewport,
    cokGenis,
    iller,
    provinces,
    provinceCounts,
    showRestricted,
    yuklem,
    indeks,
    source,
  ]);
}
