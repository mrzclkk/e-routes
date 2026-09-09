import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from '@/hooks/useLocation';
import { findStationsAlongRoute } from '@/services/routeStations';
import {
  aheadStations,
  isOffRoute,
  nextManeuver,
  progressOnRoute,
  remaining,
  routeMetrics,
} from '@/utils/navGuide';
import { distanceMeters } from '@/utils/geo';
import type { ConnectorType, NavGuide, NavPhase, Route, RouteStation } from '@/types';

const OFFROUTE_DEBOUNCE_MS = 5000;
const ARRIVE_M = 40;
const STATIONS_REFRESH_MS = 30_000;

/**
 * Seçili rotayı sürerken canlı rehber verisi (Spec 2B).
 *
 * Konum akışını (`useLocation`, heading'li) `navGuide.ts` matematiğiyle
 * birleştirir; çekmece açıkken 30 sn'de bir rota-üstü istasyonları tazeler.
 * Yeniden hesaplama (reroute) YOK — o Spec 2C.
 *
 * **Off-route sönümleme:** tek bir sapmalı okuma banner'ı tetiklemesin diye
 * `offRoute` GİRİŞ'i `OFFROUTE_DEBOUNCE_MS` kadar zamanlayıcıyla ertelenir —
 * bu, saate (`Date.now`) bağlı olduğu için render sırasında SAF değil, o
 * yüzden bir `useEffect` + `setTimeout` (harici saate abone) ile yapılır; her
 * yeni ham okuma bir öncekini iptal edip yeniden kurar. Çıkış anında (histerezis
 * `isOffRoute` içinde) — sönümleme yalnız girişte.
 */
export function useNavGuide(
  route: Route,
  connectorTypes: ConnectorType[] | undefined,
  stationsActive: boolean,
): NavGuide {
  const { coords, heading, status } = useLocation();
  const metrics = useMemo(() => routeMetrics(route), [route]);
  const son = route.points[route.points.length - 1];

  const p = useMemo(
    () =>
      coords
        ? progressOnRoute(route, coords, metrics)
        : { progressMeters: 0, perpendicularMeters: 0, snapped: route.points[0] },
    [route, coords, metrics],
  );

  const [offRoute, setOffRoute] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [stationsAhead, setStationsAhead] = useState<RouteStation[]>([]);
  const [stationsLoading, setStationsLoading] = useState(false);
  const progressRef = useRef(0);

  useEffect(() => {
    progressRef.current = p.progressMeters;
  }, [p.progressMeters]);

  // Ham okuma histerezisten (isOffRoute) geçer; yalnız GİRİŞ ertelenir.
  const rawOff = isOffRoute(p.perpendicularMeters, offRoute);
  useEffect(() => {
    const id = setTimeout(() => setOffRoute(rawOff), rawOff ? OFFROUTE_DEBOUNCE_MS : 0);
    return () => clearTimeout(id);
  }, [rawOff]);

  // ETA'nın "şimdi"si — her yeni ilerleme okumasında tazelenir; saat render'da OKUNMAZ.
  useEffect(() => {
    const id = setTimeout(() => setNowMs(Date.now()), 0);
    return () => clearTimeout(id);
  }, [p.progressMeters]);

  // --- 30 sn istasyon tazeleme (yalnız çekmece açıkken) ---
  useEffect(() => {
    if (!stationsActive) return;
    let active = true;
    const tazele = () => {
      setStationsLoading(true);
      void findStationsAlongRoute(route, { connectorTypes }).then(
        (list) => {
          if (active) {
            setStationsAhead(aheadStations(list, progressRef.current));
            setStationsLoading(false);
          }
        },
        () => {
          // İstasyon listesi rehberi bloklamaz — sessizce düş, yükleniyor biter.
          if (active) setStationsLoading(false);
        },
      );
    };
    tazele();
    const id = setInterval(tazele, STATIONS_REFRESH_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
    // connectorTypes referansı yerine sabit anahtar — Spec 1 useRouteStations deseni.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, stationsActive, (connectorTypes ?? []).join(',')]);

  // Varış bir MANDAL: hedefe ~ARRIVE_M kadar yaklaşılınca `true` olur ve öyle
  // kalır. Kilitlemezsek GPS gürültüsü sınırda "Vardınız" ekranı ile banner
  // arasında titretiyordu (Spec 2B §4.3). Koşul aynı render'da hemen geçerli
  // olmalı (off-route gibi ertelenmez); mandalı render sırasında setState ile
  // kuruyoruz — React bunu destekliyor (anında yeniden render, döngü yok).
  // Yeni rota = NavScreen yeniden mount, o yüzden sıfırlamaya gerek yok.
  const [arrivedLatch, setArrivedLatch] = useState(false);
  const varisaUlasildi =
    (coords ? distanceMeters(coords, son) < ARRIVE_M : false) ||
    p.progressMeters >= metrics.totalMeters - ARRIVE_M;
  if (varisaUlasildi && !arrivedLatch) setArrivedLatch(true);
  const arrived = arrivedLatch || varisaUlasildi;

  const phase: NavPhase = arrived ? 'arrived' : offRoute ? 'offRoute' : 'guiding';
  const nm = phase === 'guiding' ? nextManeuver(route, p.progressMeters, metrics) : null;
  const rem = remaining(route, p.progressMeters, metrics);

  return {
    phase,
    snapped: p.snapped,
    heading: typeof heading === 'number' ? heading : 0,
    nextManeuver: nm,
    remainingMeters: Math.round(rem.meters),
    remainingSeconds: Math.round(rem.seconds),
    eta: new Date(nowMs + rem.seconds * 1000),
    stationsAhead: stationsActive ? aheadStations(stationsAhead, p.progressMeters) : [],
    locationStatus: status,
    hasFix: coords !== null,
    stationsLoading: stationsActive && stationsLoading,
  };
}
