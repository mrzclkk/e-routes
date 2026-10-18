import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { reverseGeocode, stationToPlace, type PlaceResult } from '@/services';
import { useRouteStations, useRoutes, useStationFilters, useVehicles } from '@/hooks';
import { passesRouteStationFilters } from '@/store/stationFilters';
import { useHome } from '@/screens/home/HomeContext';
import type { Coords, Route, RouteStation, Station, Vehicle } from '@/types';
import { reorderRouteChain } from '@/utils/routeOrder';

/**
 * V2 yol tarifi durumu — v1 `RouteScreen`'in olay-işleyicisi mantığı
 * (`rotayiHesapla` bir effect DEĞİL, konum her değiştiğinde yeniden
 * hesaplamayı önlemek için).
 *
 * Kamera: rota seçilince/değişince tüm rotaya sığdırılır (`RouteLayer` →
 * `HomeContext.fitCoordinates`). Sürekli takip YOK — yerinde duran kullanıcı
 * rotayı bütün hâliyle görsün. Kullanıcı rota boyunca ilerlemeye başlayınca
 * takip bir kez kendiliğinden açılır (`useRotaOnizlemeTakibi`, kararlar.md
 * 2026-10-08); sürüş kamerası ise "Başlat"tan sonra `NavScreen`'in işi.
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
   * Duraklar + varış zincirinde `from` sıradaki noktayı `to` sırasına taşır
   * (sürükle-bırak); sıra 0 = ilk durak, `stops.length` = varış. En alta
   * bırakılan durak varış olur. Rotayı yeniden hesaplar.
   */
  moveWaypoint: (from: number, to: number) => void;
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

  // Rota isteği durum güncelleyicisinin (`setStops(onceki => …)`) İÇİNDE
  // atılmıyor: güncelleyici saf olmalı — React onu render sırasında ve
  // StrictMode'da iki kez çalıştırabiliyor, her seferinde yeni bir OSRM isteği.
  const addStop = useCallback(
    (place: PlaceResult) => {
      if (stops.some((d) => d.id === place.id)) return;
      const yeni = [...stops, place];
      setStops(yeni);
      void recompute(originCoords, destination, yeni);
    },
    [stops, recompute, originCoords, destination],
  );

  const removeStop = useCallback(
    (id: string) => {
      const yeni = stops.filter((d) => d.id !== id);
      setStops(yeni);
      void recompute(originCoords, destination, yeni);
    },
    [stops, recompute, originCoords, destination],
  );

  const moveWaypoint = useCallback(
    (from: number, to: number) => {
      if (!destination) return;
      const yeni = reorderRouteChain({ stops, destination }, from, to);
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
    // Başlangıç "Konumunuz" ama konum henüz yok (izin reddedilmiş, ilk GPS
    // sabiti gelmemiş): takas edilecek bir nokta yok. Eskiden `coords: null`
    // olan bir varış üretiliyor, harita katmanı onu okurken çöküyordu.
    const yeniVaris: PlaceResult | null =
      origin ??
      (location.coords
        ? { id: 'konum', name: 'Konumunuz', address: '', coords: location.coords }
        : null);
    if (!yeniVaris) return;
    // Yolculuk tersine dönünce duraklar da ters sırayla uğranır (A→1→2→B
    // takas edilince B→2→1→A); eskiden sıra korunuyor, rota zikzak çiziyordu.
    const yeniDuraklar = [...stops].reverse();
    setOriginState(yeniBaslangic);
    destinationIdRef.current = yeniVaris.id;
    setDestinationState(yeniVaris);
    setStops(yeniDuraklar);
    void recompute(yeniBaslangic.coords, yeniVaris, yeniDuraklar);
  }, [origin, destination, stops, location.coords, recompute]);

  // Varış seçilirken başlangıç koordinatı yoktuysa (`origin` "Konumunuz" ve
  // ilk GPS sabiti henüz gelmemiş) `recompute` sessizce dönüyor, konum
  // gelince de kimse yeniden denemiyordu: panel rotasız, yükleme göstergesiz
  // ve hatasız kalıyordu. Konum geldiği anda BİR kez hesaplıyoruz. Koşul
  // yükleme/hata/sonuç varken kapalı, yani sürekli konum akışı yeni istek
  // üretmiyor. `setTimeout`: effect gövdesinde senkron setState yok
  // (`search` içeride `setLoading` çağırıyor — kararlar.md, React Compiler).
  const rotaBekliyor =
    destination !== null && originCoords !== null && routes.length === 0 && !loading && !error;
  useEffect(() => {
    if (!rotaBekliyor) return undefined;
    const id = setTimeout(() => void recompute(originCoords, destination), 0);
    return () => clearTimeout(id);
  }, [rotaBekliyor, recompute, originCoords, destination]);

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

  // Kullanıcının filtreleri rotada da geçerli (2026-10-18, kullanıcı istedi):
  // liste, önizleme ve haritadaki rota pinleri aynı süzülmüş listeyi okuyor.
  // Mesafe filtresi rota boyunca, rotanın başından ölçülür ("ilk X km").
  const tiers = useStationFilters((s) => s.tiers);
  const minPowerKw = useStationFilters((s) => s.minPowerKw);
  const showRestricted = useStationFilters((s) => s.showRestricted);
  const onlyCompatible = useStationFilters((s) => s.onlyCompatible);
  const maxDistanceKm = useStationFilters((s) => s.maxDistanceKm);
  const aracSoketleri = effectiveVehicle?.connectorTypes;

  // Rotanın zaten uğradığı istasyonlar (başlangıç, varış, eklenmiş duraklar)
  // "rota üstü aday" değil: varış istasyonu listede "+27 m sapma · durağa
  // ekle" diye çıkıyor, haritada da varış iğnesinin altında ikinci pin oluyordu.
  const routeStations = useMemo(() => {
    const haric = new Set([origin?.id, destination?.id, ...stops.map((d) => d.id)]);
    const degerler = { tiers, minPowerKw, showRestricted, onlyCompatible, maxDistanceKm };
    return koridorIstasyonlari.filter(
      (r) => !haric.has(r.station.id) && passesRouteStationFilters(r, degerler, aracSoketleri),
    );
  }, [
    koridorIstasyonlari,
    origin,
    destination,
    stops,
    tiers,
    minPowerKw,
    showRestricted,
    onlyCompatible,
    maxDistanceKm,
    aracSoketleri,
  ]);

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
