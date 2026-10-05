import { Fragment, useEffect, useMemo } from 'react';
import { Polyline } from 'react-native-maps';
import HaritaPini from '@/components/HaritaPini';
import RouteEndPin from '@/components/RouteEndPin';
import RouteLabelMarker from '@/components/RouteLabelMarker';
import RouteStartDot from '@/components/RouteStartDot';
import RouteStopPin from '@/components/RouteStopPin';
import { useHome } from '@/screens/home/HomeContext';
import { koridorPinleriniSuz } from '@/screens/home/map/koridorPinleri';
import StationLayer from '@/screens/home/map/StationLayer';
import { sureBalonuAnahtari } from '@/screens/home/map/sureBalonuAnahtari';
import type { UseRoutePlannerResult } from '@/screens/home/useRoutePlanner';
import {
  progressOnRoute,
  routeMetrics,
  splitRouteAtProgress,
  VARIS_YAKINLIK_ESIGI_M,
} from '@/utils/navGuide';
import type { Coords, Route, Station } from '@/types';
import { colors } from '@/theme';

/** Balonun rota üstündeki konumu — seçili ~%40, alternatif ~%60 (çakışmasınlar). */
function noktaYuzdede(route: Route, oran: number): Coords {
  const i = Math.min(route.points.length - 1, Math.max(0, Math.round(route.points.length * oran)));
  return route.points[i];
}

type Props = {
  planner: UseRoutePlannerResult;
  onSelectStation: (station: Station) => void;
  selectedStationId: string | null;
  /** DirectionsPanel'in "Rota üstü istasyonlar" çipi — kapalıyken pinler gizlenir. */
  showCorridorStations?: boolean;
  /**
   * Değişince çizgi ve işaretçiler baştan kurulur (kamera efekti DOKUNULMAZ).
   * Android'de sürüş ekranından dönünce bu katmanın overlay'leri kayboluyor
   * (kararlar.md, "2026-10-05 — Android turu"); `HomeScreen` ana ekran geçişi bitince (`transitionEnd`) artırır.
   * Katmanın kendisine `key` verilseydi kamera sığdırma efekti de yeniden çalışıp
   * kullanıcının harita konumunu ezerdi.
   */
  katmanSurumu?: number;
};

/**
 * Rota katmanı (V2, spec "directions" haritası) — `MapView` çocuğu. Seçili
 * rota kalın marka yeşili (konum varsa geçilen/kalan ayrımıyla), alternatifler
 * soluk gri ve dokunulabilir, süre balonları, başlangıç/varış işaretleri,
 * koridor istasyonları aynı kümeleme katmanıyla (`StationLayer`, `source`).
 *
 * Kamera yalnızca rota DEĞİŞİNCE tüm rotaya sığdırılır — sürekli takip yok
 * (bkz. `useRoutePlanner` üstteki not: Apple'ın "Yol Tarifi" önizlemesi de
 * canlı takip etmiyor, o `NavScreen`'in işi).
 */
export default function RouteLayer({
  planner,
  onSelectStation,
  selectedStationId,
  showCorridorStations = true,
  katmanSurumu = 0,
}: Props) {
  const { location, fitCoordinates } = useHome();
  const { routes, selected, select, routeStations } = planner;

  // Rota NESNESİ değişince (yeni hesap ya da başka alternatif seçimi). Kimliğe
  // (`selected.id`) bağlanamaz: kimlikler her hesapta `route-0`'dan yeniden
  // veriliyor (`computeRoutes`), yani varış/başlangıç değişince ya da takasta
  // yeni rota AYNI kimliği alıyor ve kamera eski bölgede kalıyordu. `selected`
  // `useRoutes`'ta memo'lu — her render'da değişmez.
  useEffect(() => {
    if (selected && selected.points.length > 0) fitCoordinates(selected.points);
  }, [selected, fitCoordinates]);

  const bolumler = useMemo(() => {
    if (!selected || !location.coords) return null;
    const metrikler = routeMetrics(selected);
    const ilerleme = progressOnRoute(selected, location.coords, metrikler);
    return splitRouteAtProgress(
      selected.points,
      metrikler.cumulative,
      ilerleme.progressMeters,
      ilerleme.snapped,
    );
  }, [selected, location.coords]);

  const hedefLat = planner.destination?.coords.latitude;
  const hedefLon = planner.destination?.coords.longitude;
  const duraklar = planner.stops;
  const koridorIstasyonlari = useMemo(
    () =>
      koridorPinleriniSuz(
        routeStations.map((r) => r.station),
        hedefLat === undefined || hedefLon === undefined
          ? null
          : { latitude: hedefLat, longitude: hedefLon },
        VARIS_YAKINLIK_ESIGI_M,
        duraklar.map((d) => d.coords),
      ),
    [routeStations, hedefLat, hedefLon, duraklar],
  );
  const baslangicNoktasi = planner.origin?.coords ?? location.coords ?? null;

  return (
    <Fragment key={katmanSurumu}>
      {routes
        .filter((r) => r.id !== selected?.id)
        .map((r) => (
          <Polyline
            key={r.id}
            coordinates={r.points}
            strokeColor={colors.inkMuted}
            strokeWidth={4}
            tappable
            onPress={() => select(r.id)}
          />
        ))}

      {selected && bolumler ? (
        <>
          {bolumler.gecilen.length >= 2 ? (
            <Polyline
              coordinates={bolumler.gecilen}
              strokeColor={colors.routeTraveled}
              strokeWidth={6}
            />
          ) : null}
          {bolumler.kalan.length >= 2 ? (
            <Polyline coordinates={bolumler.kalan} strokeColor={colors.brand} strokeWidth={6} />
          ) : null}
        </>
      ) : selected ? (
        <Polyline coordinates={selected.points} strokeColor={colors.brand} strokeWidth={6} />
      ) : null}

      {routes.map((r) => {
        const secili = r.id === selected?.id;
        const enHizli = r.id === routes[0]?.id;
        return (
          <HaritaPini
            key={sureBalonuAnahtari(r, secili, enHizli)}
            coordinate={noktaYuzdede(r, secili ? 0.4 : 0.6)}
            anchor={{ x: 0.5, y: 1 }}
            zIndex={secili ? 2 : 1}
            onPress={(olay) => {
              olay.stopPropagation();
              select(r.id);
            }}
          >
            <RouteLabelMarker
              seconds={r.durationSeconds}
              selected={secili}
              label={enHizli ? 'En hızlı' : 'Alternatif'}
            />
          </HaritaPini>
        );
      })}

      {selected && baslangicNoktasi ? (
        <HaritaPini coordinate={baslangicNoktasi} anchor={{ x: 0.5, y: 0.5 }}>
          <RouteStartDot />
        </HaritaPini>
      ) : null}
      {/* Eklenen duraklar: sıra numaralı pin. Anahtarda sıra var — pin bitmap'i bir kez
          alınıyor, sıralama değişince numara yenilenmeli (marker bitmap tuzağı). */}
      {planner.stops.map((durak, i) => (
        <HaritaPini
          key={`durak:${durak.id}:${i + 1}`}
          coordinate={durak.coords}
          anchor={{ x: 0.5, y: 1 }}
          zIndex={2}
        >
          <RouteStopPin sira={i + 1} />
        </HaritaPini>
      ))}
      {planner.destination ? (
        <HaritaPini coordinate={planner.destination.coords} anchor={{ x: 0.5, y: 1 }} zIndex={3}>
          <RouteEndPin />
        </HaritaPini>
      ) : null}

      {showCorridorStations ? (
        <StationLayer
          source={koridorIstasyonlari}
          selectedStationId={selectedStationId}
          onSelectStation={onSelectStation}
        />
      ) : null}
    </Fragment>
  );
}
