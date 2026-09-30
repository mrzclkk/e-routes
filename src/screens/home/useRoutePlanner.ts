import { useCallback, useMemo, useRef, useState } from 'react';
import { reverseGeocode, stationToPlace, type PlaceResult } from '@/services';
import { useRouteStations, useRoutes, useVehicles } from '@/hooks';
import { useHome } from '@/screens/home/HomeContext';
import type { Coords, Route, RouteStation, Station, Vehicle } from '@/types';
import { moveInRouteChain } from '@/utils/routeOrder';

/**
 * V2 yol tarifi durumu — v1 `RouteScreen`'in olay-işleyicisi mantığı
 * (`rotayiHesapla` bir effect DEĞİL, konum her değiştiğinde yeniden
 * hesaplamayı önlemek için).
 *
 * Kamera: yalnızca rota seçilince/değişince tüm rotaya sığdırılır
 * (`RouteLayer` → `HomeContext.fitCoordinates`). v1'deki sürekli "rotaya
 * oturmuş noktayı takip et" kamerası burada YOK — Apple Haritalar'ın "Yol
 * Tarifi" önizlemesi de canlı takip etmiyor, o yalnızca "Başlat"tan sonra
 * (bizde `NavScreen`, Mirza A5) başlıyor. Bilinçli kapsam daraltması.
 */
export interface UseRoutePlannerResult {
  /** `null` = kullanıcının şu anki konumu ("Konumunuz"). */
  origin: PlaceResult | null;
  destination: PlaceResult | null;
  stops: PlaceResult[];
  routes: Route[];
  selected: Route | null;
  loading: boolean;
  error: string | null;
  routeStations: RouteStation[];
  routeStationsLoading: boolean;
  routeStationsError: string | null;
  originLabel: string;
  /** Bu oturumda seçilmiş araçlar. */
  vehicles: Vehicle[];
  /** Hesabın varsayılanı yerine bu rota için geçici seçim (`null` = hesap varsayılanı). */
  vehicleOverride: Vehicle | null;
  /** Rota istasyon eşleşmesinde kullanılan araç — override varsa o, yoksa hesap varsayılanı. */
  effectiveVehicle: Vehicle | null;
  setVehicleOverride: (vehicle: Vehicle | null) => void;
  setOrigin: (place: PlaceResult) => void;
  setDestination: (place: PlaceResult) => void;
  addStop: (place: PlaceResult) => void;
  removeStop: (id: string) => void;
  /**
   * Duraklar + varış zincirinde `index`'teki noktayı yukarı (-1) / aşağı (+1)
   * taşır; sıra 0 = ilk durak, `stops.length` = varış. En alttaki durak aşağı
   * inerse varış olur. Rotayı yeniden hesaplar.
   */
  moveWaypoint: (index: number, direction: -1 | 1) => void;
  swap: () => void;
  select: (routeId: string) => void;
  clear: () => void;
  /** Haritaya uzun basınca: nokta hemen hedef olur, ad arka planda gelir. */
  longPressDestination: (coords: Coords) => void;
  /** İstasyon seçimini `PlaceResult`'a çevirip varış/durak yapar. */
  addStopFromStation: (station: Station) => void;
  setDestinationFromStation: (station: Station) => void;
}

export function useRoutePlanner(): UseRoutePlannerResult {
  const { location } = useHome();
  const { vehicles, defaultVehicle } = useVehicles();
  const { routes, selected, loading, error, search, select, clear } = useRoutes();
  const [vehicleOverride, setVehicleOverride] = useState<Vehicle | null>(null);
  const effectiveVehicle = vehicleOverride ?? defaultVehicle;

  const [origin, setOriginState] = useState<PlaceResult | null>(null);
  const [destination, setDestinationState] = useState<PlaceResult | null>(null);
  const [stops, setStops] = useState<PlaceResult[]>([]);

  const originCoords: Coords | null = origin?.coords ?? location.coords ?? null;

  /**
   * `varis?.id`'nin en güncel hâli, bir ref'te. Haritaya uzun basınca başlayan
   * `reverseGeocode` isteği bitene kadar kullanıcı başka bir hedef seçebilir —
   * geç dönen sonuç hâlâ AYNI noktayı mı hedefliyoruz diye bunu kontrol
   * ediyor, yoksa geriye yazıp geçerli seçimi sessizce eziyordu (v1 kuralı).
   */
  const destinationIdRef = useRef<string | null>(null);

  const recompute = useCallback(
    async (
      bas: Coords | null,
      hedef: PlaceResult | null,
      duraklarListesi: PlaceResult[] = stops,
    ) => {
      if (!bas || !hedef) return;
      await search(
        bas,
        hedef.coords,
        duraklarListesi.map((d) => d.coords),
      );
    },
    [search, stops],
  );

  const setOrigin = useCallback(
    (place: PlaceResult) => {
      setOriginState(place);
      void recompute(place.coords, destination);
    },
    [recompute, destination],
  );

  const setDestination = useCallback(
    (place: PlaceResult) => {
      destinationIdRef.current = place.id;
      setDestinationState(place);
      void recompute(originCoords, place);
    },
    [recompute, originCoords],
  );

  const addStop = useCallback(
    (place: PlaceResult) => {
      setStops((onceki) => {
        if (onceki.some((d) => d.id === place.id)) return onceki;
        const yeni = [...onceki, place];
        void recompute(originCoords, destination, yeni);
        return yeni;
      });
    },
    [recompute, originCoords, destination],
  );

  const removeStop = useCallback(
    (id: string) => {
      setStops((onceki) => {
        const yeni = onceki.filter((d) => d.id !== id);
        void recompute(originCoords, destination, yeni);
        return yeni;
      });
    },
    [recompute, originCoords, destination],
  );

  const moveWaypoint = useCallback(
    (index: number, direction: -1 | 1) => {
      if (!destination) return;
      const yeni = moveInRouteChain({ stops, destination }, index, direction);
      if (!yeni) return;
      destinationIdRef.current = yeni.destination.id;
      setDestinationState(yeni.destination);
      setStops(yeni.stops);
      void recompute(originCoords, yeni.destination, yeni.stops);
    },
    [stops, destination, originCoords, recompute],
  );

  const swap = useCallback(() => {
    if (!destination) return;
    const yeniBaslangic = destination;
    const yeniVaris: PlaceResult = origin ?? {
      id: 'konum',
      name: 'Konumunuz',
      address: '',
      coords: location.coords as Coords,
    };
    // Yolculuk tersine dönünce duraklar da ters sırayla uğranır (A→1→2→B
    // takas edilince B→2→1→A); eskiden sıra korunuyor, rota zikzak çiziyordu.
    const yeniDuraklar = [...stops].reverse();
    setOriginState(yeniBaslangic);
    destinationIdRef.current = yeniVaris.id;
    setDestinationState(yeniVaris);
    setStops(yeniDuraklar);
    void recompute(yeniBaslangic.coords, yeniVaris, yeniDuraklar);
  }, [origin, destination, stops, location.coords, recompute]);

  const clearAll = useCallback(() => {
    clear();
    setOriginState(null);
    setDestinationState(null);
    setStops([]);
    destinationIdRef.current = null;
  }, [clear]);

  /** Haritaya uzun basınca: nokta hemen hedef, ters-geocode ad arkada gelir. */
  const longPressDestination = useCallback(
    (coords: Coords) => {
      const yer: PlaceResult = {
        id: `harita:${coords.latitude.toFixed(5)},${coords.longitude.toFixed(5)}`,
        name: 'Haritada seçilen nokta',
        address: '',
        coords,
      };
      destinationIdRef.current = yer.id;
      setDestinationState(yer);
      void recompute(originCoords, yer);
      void reverseGeocode(coords).then((ad) => {
        if (ad && destinationIdRef.current === yer.id) {
          setDestinationState((onceki) =>
            onceki?.id === yer.id ? { ...onceki, name: ad } : onceki,
          );
        }
      });
    },
    [recompute, originCoords],
  );

  const addStopFromStation = useCallback(
    (station: Station) => addStop(stationToPlace(station)),
    [addStop],
  );
  const setDestinationFromStation = useCallback(
    (station: Station) => setDestination(stationToPlace(station)),
    [setDestination],
  );

  const {
    stations: koridorIstasyonlari,
    loading: routeStationsLoading,
    error: routeStationsError,
  } = useRouteStations(selected, effectiveVehicle?.connectorTypes);

  // Rotanın zaten uğradığı istasyonlar (başlangıç, varış, eklenmiş duraklar)
  // "rota üstü aday" değil: varış istasyonu listede "+27 m sapma · durağa
  // ekle" diye çıkıyor, haritada da varış iğnesinin altında ikinci pin oluyordu.
  const routeStations = useMemo(() => {
    const haric = new Set([origin?.id, destination?.id, ...stops.map((d) => d.id)]);
    return koridorIstasyonlari.filter((r) => !haric.has(r.station.id));
  }, [koridorIstasyonlari, origin, destination, stops]);

  const originLabel = origin?.name ?? 'Konumunuz';

  return useMemo(
    () => ({
      origin,
      destination,
      stops,
      routes,
      selected,
      loading,
      error,
      routeStations,
      routeStationsLoading,
      routeStationsError,
      originLabel,
      vehicles,
      vehicleOverride,
      effectiveVehicle,
      setVehicleOverride,
      setOrigin,
      setDestination,
      addStop,
      removeStop,
      moveWaypoint,
      swap,
      select,
      clear: clearAll,
      longPressDestination,
      addStopFromStation,
      setDestinationFromStation,
    }),
    [
      origin,
      destination,
      stops,
      routes,
      selected,
      loading,
      error,
      routeStations,
      routeStationsLoading,
      routeStationsError,
      originLabel,
      vehicles,
      vehicleOverride,
      effectiveVehicle,
      setVehicleOverride,
      setOrigin,
      setDestination,
      addStop,
      removeStop,
      moveWaypoint,
      swap,
      select,
      clearAll,
      longPressDestination,
      addStopFromStation,
      setDestinationFromStation,
    ],
  );
}
