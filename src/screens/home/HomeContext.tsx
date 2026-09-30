import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { RefObject, ReactNode } from 'react';
import type MapView from 'react-native-maps';
import { MAP_CONTROL_WIDTH } from '@/components';
import { useLocation, type ProvinceSelection, type UseLocationResult } from '@/hooks';
import type { Coords, GeoBounds, MapRegion, MapViewport } from '@/types';
import { motion, spacing } from '@/theme';

/**
 * `fitToCoordinates`'e verilen SALT GÖRSEL kenar payı — çizgi/kutu ekranın
 * kenarına yapışmasın. UI'ın kapattığı alanı `mapPadding` söylüyor; ikisi
 * aynı değer olursa Google SDK payı iki kez düşüp haritayı ~9 kat
 * uzaklaştırıyordu (v1 RouteScreen, kararlar.md → "HARITA_KENARI").
 */
export const HARITA_KENARI = {
  top: spacing.xxl,
  // Sağ pay harita kontrol kapsülünü de kapsıyor (denetim D11): 32 pt yetmiyordu,
  // sağ kenara yakın bir varış bayrağı kapsülün altında kalıyordu. Kapsül kenardan
  // `spacing.lg` içeride ve `MAP_CONTROL_WIDTH` geniş; yanına küçük bir nefes payı.
  right: spacing.lg + MAP_CONTROL_WIDTH + spacing.sm,
  bottom: spacing.xxl,
  left: spacing.xxl,
};

/** "Bir yere odaklan" varsayılan yakınlığı — mahalle ölçeği (v1 ODAK_ZOOM). */
export const ODAK_ZOOM = 15;

/**
 * Konum tuşunun döngüsü (Apple Haritalar): kapalı → konumu takip et → pusula
 * yönüyle takip et → takip. Kullanıcı haritayı elle kaydırınca kapanır.
 */
export type TrackingMode = 'none' | 'follow' | 'heading';

export interface HomeContextValue {
  mapRef: RefObject<MapView | null>;
  /**
   * Konum TEK yerden: `useLocation` her çağrıda kendi izleme aboneliğini
   * açıyor; paneller bunu bağlamdan okur, kendileri çağırmaz.
   */
  location: UseLocationResult;
  /** `onMapReady` geldi mi — öncesinde imperatif kamera çağrıları sessizce düşüyor. */
  mapReady: boolean;
  trackingMode: TrackingMode;
  setTrackingMode: (mode: TrackingMode) => void;
  /**
   * İl/ilçe istasyon süzgeci — yüzen "İl/İlçe" tuşu (`QuickFindBar`) ve
   * `StationListPanel`'in kendi "Konum" çipi AYNI seçimi paylaşır: biri
   * değiştirince öbürü de günceli gösterir, panel yeniden açıldığında
   * seçim unutulmaz.
   */
  provinceFilter: ProvinceSelection;
  setProvinceFilter: (next: ProvinceSelection) => void;
  focusCoords: (coords: Coords, zoom?: number) => void;
  fitBounds: (bounds: GeoBounds) => void;
  fitCoordinates: (points: Coords[]) => void;
  /** Yalnız `HomeMap` çağırır. */
  onRegionChange: (region: MapRegion) => void;
  onMapLayout: (widthPt: number) => void;
  onMapReady: () => void;
}

const HomeContext = createContext<HomeContextValue | null>(null);

/**
 * Haritanın şu an görünen çerçevesi + genişliği — AYRI bağlam. Her kaydırma
 * bitişinde değişiyor; `HomeContext`'te dururken bütün `useHome()`
 * tüketicileri (ana ekran, harita, sayfa, açık panel) her kaydırmada yeniden
 * çiziliyordu. Yalnız çerçeveye gerçekten bakanlar (`StationLayer`, durum
 * çipi) buna abone. İlk kaydırma bitene kadar `null`.
 */
const HomeViewportContext = createContext<MapViewport | null>(null);

export function HomeProvider({ children }: { children: ReactNode }) {
  const mapRef = useRef<MapView | null>(null);
  const location = useLocation();
  const [region, setRegion] = useState<MapRegion | null>(null);
  const [widthPt, setWidthPt] = useState(0);
  const [mapReady, setMapReady] = useState(false);
  const [trackingMode, setTrackingMode] = useState<TrackingMode>('none');
  const [provinceFilter, setProvinceFilter] = useState<ProvinceSelection>(null);

  const viewport = useMemo<MapViewport | null>(
    () => (region && widthPt > 0 ? { region, widthPt } : null),
    [region, widthPt],
  );

  const focusCoords = useCallback((coords: Coords, zoom = ODAK_ZOOM) => {
    mapRef.current?.animateCamera({ center: coords, zoom }, { duration: motion.duration.slow });
  }, []);

  const fitCoordinates = useCallback((points: Coords[]) => {
    if (points.length === 0) return;
    mapRef.current?.fitToCoordinates(points, { edgePadding: HARITA_KENARI, animated: true });
  }, []);

  const fitBounds = useCallback(
    (b: GeoBounds) =>
      fitCoordinates([
        { latitude: b.north, longitude: b.east },
        { latitude: b.south, longitude: b.west },
      ]),
    [fitCoordinates],
  );

  const onMapLayout = useCallback((genislik: number) => setWidthPt(Math.round(genislik)), []);
  const onMapReady = useCallback(() => setMapReady(true), []);

  const value = useMemo<HomeContextValue>(
    () => ({
      mapRef,
      location,
      mapReady,
      trackingMode,
      setTrackingMode,
      provinceFilter,
      setProvinceFilter,
      focusCoords,
      fitBounds,
      fitCoordinates,
      onRegionChange: setRegion,
      onMapLayout,
      onMapReady,
    }),
    [
      location,
      mapReady,
      trackingMode,
      provinceFilter,
      focusCoords,
      fitBounds,
      fitCoordinates,
      onMapLayout,
      onMapReady,
    ],
  );

  return (
    <HomeContext.Provider value={value}>
      <HomeViewportContext.Provider value={viewport}>{children}</HomeViewportContext.Provider>
    </HomeContext.Provider>
  );
}

/** Görünen harita çerçevesi — yalnız çerçeveye bağlı çizim yapanlar çağırsın. */
export function useHomeViewport(): MapViewport | null {
  return useContext(HomeViewportContext);
}

export function useHome(): HomeContextValue {
  const deger = useContext(HomeContext);
  if (!deger) throw new Error('useHome, HomeProvider içinde kullanılmalı');
  return deger;
}
