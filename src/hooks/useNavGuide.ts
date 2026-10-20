import { useCallback, useEffect, useMemo, useState } from 'react';
import { useCompassHeading } from '@/hooks/useCompassHeading';
import { useLocation } from '@/hooks/useLocation';
import { findStationsAlongRoute } from '@/services/routeStations';
import {
  aheadStations,
  approachHeading,
  guidingHeading,
  followingManeuver,
  isOffRoute,
  nextManeuver,
  progressOnRoute,
  remaining,
  routeHeadingAhead,
  routeMetrics,
  travelHeading,
} from '@/utils/navGuide';
import { distanceMeters } from '@/utils/geo';
import type { ConnectorType, NavGuide, NavPhase, Route, RouteStation } from '@/types';

const OFFROUTE_DEBOUNCE_MS = 5000;
/**
 * Rotaya hiç oturmamış sürücü bundan yakınsa "Rotaya git"; daha uzaksa
 * (başka bir başlangıçtan planlanmış rota) sapma sayılır ve güncel konumdan
 * yeniden hesaplanır.
 */
const TO_ROUTE_MAX_M = 300;
const ARRIVE_M = 40;
const STATIONS_REFRESH_MS = 30_000;
/** Sabit boş dizi — her render'da yenisi dönerse tüketen memo'lar boşa döner. */
const NO_STATIONS: RouteStation[] = [];

/**
 * Seçili rotayı sürerken canlı rehber verisi (Spec 2B).
 *
 * Konum akışını (`useLocation`, heading'li) `navGuide.ts` matematiğiyle
 * birleştirir; rota-üstü istasyonlar sürüş başlar başlamaz bir kez yüklenir,
 * liste açıkken 30 sn'de bir tazelenir. Yeniden hesaplama (reroute) YOK —
 * o Spec 2C.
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
  /**
   * İstasyon listesi görünür mü (NavScreen'de çekmece açık mı). Listeyi
   * GİZLEMİYOR — yalnızca 30 sn'lik tazelemeyi açıyor. İstasyonlar her
   * durumda bir kez yükleniyor: haritadaki pin'ler ve çekmece tutamacındaki
   * "N istasyon önünde" ipucu çekmece kapalıyken de doğru olmalı.
   */
  stationsVisible: boolean,
  /**
   * Rota kullanıcının KENDİ konumundan mı başlıyor ("Konumunuz")? `false`
   * (Yol Tarifi'nde başlangıç elle seçildi, ör. Avcılar → İzmit): kullanıcı
   * rotadan ne kadar uzakta olursa olsun, rotaya İLK kez oturana kadar
   * `toRoute` ("Rotaya git") kalır — sapma sayılmaz, seçilen rota kullanıcının
   * konumundan yeniden hesaplanıp EZİLMEZ (2026-10-08, kullanıcı: "konumdan
   * başlatmadığım rota için bile rotadan çıkıp yeni rota oluşturuyor").
   * `true`: eski davranış (300 m'den uzaktaysa sapma → yeniden hesap).
   */
  rotaKonumdanBaslar = true,
): NavGuide {
  const { coords, heading: gpsYonu, speed, status } = useLocation();
  // Pusula sürüş boyunca açık. Kamera yönü rotadayken ROTADAN gelir (`guidingHeading`);
  // pusula yalnız rota dışı aşamalarda (`toRoute`/`offRoute`) devreye giriyor.
  const pusula = useCompassHeading();
  const metrics = useMemo(() => routeMetrics(route), [route]);
  const son = route.points[route.points.length - 1];

  // SON bilinen ilerleme — rota aynı yolu iki kez kullanıyorsa (çıkmaz yan yoldaki
  // ara durak: girip AYNI yoldan çıkış) konum iki ilerlemeye de uyar; hangisinin
  // doğru olduğunu süreklilik söyler (`projectOntoPolylineNear`). Render sırasında
  // `ref` okumak/yazmak yasak, o yüzden durumda tutuluyor; varış/oturma mandalları
  // gibi koşullu `setState` ile güncelleniyor. Kararlı: ipucu = sonucun kendisi
  // olunca aynı aday yine seçilir (maliyet 0), bir ek render'dan fazlası olmaz.
  // Rota değişirse (`route` başka nesne) ipucu yok sayılır.
  const [ilerlemeIzi, setIlerlemeIzi] = useState<{ route: Route; progress: number } | null>(null);
  const ipucu = ilerlemeIzi?.route === route ? ilerlemeIzi.progress : null;

  const p = useMemo(
    () =>
      coords
        ? progressOnRoute(route, coords, metrics, ipucu)
        : { progressMeters: 0, perpendicularMeters: 0, snapped: route.points[0] },
    [route, coords, metrics, ipucu],
  );
  if (coords && (ilerlemeIzi?.route !== route || ilerlemeIzi.progress !== p.progressMeters)) {
    setIlerlemeIzi({ route, progress: p.progressMeters });
  }

  const [offRoute, setOffRoute] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // "Rotaya oturdu" bir MANDAL (varış mandalıyla aynı desen). Oturmadan önce
  // rotaya yakınsa `toRoute`: sapma sayılmaz, yeniden hesaplama tetiklenmez —
  // simülatörde görüldü: ormanda başlayan sürüş hemen "Rotadan çıktın" deyip
  // aynı yoldan başlayan rotayı üç kez boşuna yeniden hesaplıyordu.
  const [rotayaOturdu, setRotayaOturdu] = useState(false);
  const rotada = coords !== null && !isOffRoute(p.perpendicularMeters, false);
  if (rotada && !rotayaOturdu) setRotayaOturdu(true);
  const oturdu = rotayaOturdu || rotada;
  const rotayaGit =
    !oturdu && coords !== null && (!rotaKonumdanBaslar || p.perpendicularMeters <= TO_ROUTE_MAX_M);

  // Ham okuma histerezisten (isOffRoute) geçer; yalnız GİRİŞ ertelenir.
  const rawOff = !rotayaGit && isOffRoute(p.perpendicularMeters, offRoute);
  useEffect(() => {
    const id = setTimeout(() => setOffRoute(rawOff), rawOff ? OFFROUTE_DEBOUNCE_MS : 0);
    return () => clearTimeout(id);
  }, [rawOff]);

  // ETA'nın "şimdi"si — her yeni ilerleme okumasında tazelenir; saat render'da OKUNMAZ.
  useEffect(() => {
    const id = setTimeout(() => setNowMs(Date.now()), 0);
    return () => clearTimeout(id);
  }, [p.progressMeters]);

  // --- Rota-üstü istasyonlar: bir kez yükle, liste açıkken 30 sn'de bir tazele ---
  //
  // İSTEK ve TAZELEME ayrı iki effect. Tek effect'te toplansaydı
  // `stationsVisible` bir bağımlılık olacağı için çekmeceyi her açıp kapatmak
  // effect'i baştan kurar ve yeni bir `findStationsAlongRoute` (yani yeni bir
  // OSRM `/table`) çağırırdı — hem boşuna istek hem tutamaçta "aranıyor…"
  // titremesi.
  //
  // "Yükleniyor" bir state DEĞİL, anlık görüntüden türetiliyor
  // (`useRouteStations` deseni): tazeleme sırasında eski liste ekranda kalıyor,
  // yenisi gelince yerini alıyor. Böylece 30 sn'de bir liste boşalmıyor.
  const connectorAnahtari = (connectorTypes ?? []).join(',');
  const [snapshot, setSnapshot] = useState<{
    route: Route;
    conn: string;
    list: RouteStation[];
  } | null>(null);

  const yukle = useCallback(
    (canli: () => boolean) =>
      findStationsAlongRoute(route, { connectorTypes }).then(
        (list) => {
          if (canli()) setSnapshot({ route, conn: connectorAnahtari, list });
        },
        () => {
          // İstasyon listesi rehberi bloklamaz — hata boş listeye düşüyor.
          if (canli()) setSnapshot({ route, conn: connectorAnahtari, list: [] });
        },
      ),
    // connectorTypes referansı yerine sabit anahtar — Spec 1 useRouteStations deseni.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [route, connectorAnahtari],
  );

  // İlk yükleme — çekmece kapalı olsa da. Pin'ler ve peek etiketi buna bağlı.
  useEffect(() => {
    let active = true;
    void yukle(() => active);
    return () => {
      active = false;
    };
  }, [yukle]);

  // 30 sn tazeleme yalnız liste görünürken. Kurulumda istek YOK — yukarıdaki
  // effect zaten taze bir liste bıraktı.
  useEffect(() => {
    if (!stationsVisible) return;
    let active = true;
    const id = setInterval(() => void yukle(() => active), STATIONS_REFRESH_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [stationsVisible, yukle]);

  // Rota ya da soket seti değişmişse eldeki liste artık bu sürüşe ait değil.
  const guncel = snapshot?.route === route && snapshot.conn === connectorAnahtari ? snapshot : null;

  // Varış bir MANDAL: hedefe ~ARRIVE_M kadar yaklaşılınca `true` olur ve öyle
  // kalır. Kilitlemezsek GPS gürültüsü sınırda "Vardınız" ekranı ile banner
  // arasında titretiyordu (Spec 2B §4.3). Koşul aynı render'da hemen geçerli
  // olmalı (off-route gibi ertelenmez); mandalı render sırasında setState ile
  // kuruyoruz — React bunu destekliyor (anında yeniden render, döngü yok).
  // Yeni rota = NavScreen yeniden mount, o yüzden sıfırlamaya gerek yok.
  const [arrivedLatch, setArrivedLatch] = useState(false);
  // İlerleme tabanlı koşul YALNIZ rotaya yakınken: rotadan uzaktaki konum rotanın
  // SON noktasına oturunca (ör. başka şehirde duran kullanıcı) ilerleme rota
  // uzunluğuna eşitleniyor ve "Vardınız" çıkıyordu. Hedefe fiilen yaklaşmak
  // (`ARRIVE_M`) her durumda varıştır.
  const varisaUlasildi =
    (coords ? distanceMeters(coords, son) < ARRIVE_M : false) ||
    (coords !== null &&
      p.perpendicularMeters <= TO_ROUTE_MAX_M &&
      p.progressMeters >= metrics.totalMeters - ARRIVE_M);
  if (varisaUlasildi && !arrivedLatch) setArrivedLatch(true);
  const arrived = arrivedLatch || varisaUlasildi;

  const phase: NavPhase = arrived
    ? 'arrived'
    : rotayaGit
      ? 'toRoute'
      : offRoute
        ? 'offRoute'
        : 'guiding';
  // Rotadan UZAKTAKİ ve henüz oturmamış konum (`toRoute`, rota konumdan başlamıyor:
  // başka şehirde duran kullanıcı) rotadaki rastgele bir noktaya — çoğu zaman SON
  // noktaya — oturuyor: "kalan 0 m", geçilen yol tamamen soluk, ilerleme %100.
  // Rotaya gelene kadar referans rotanın BAŞI: yolun tamamı kalan.
  const rotadanUzak = phase === 'toRoute' && p.perpendicularMeters > TO_ROUTE_MAX_M;
  const ilerleme = rotadanUzak ? 0 : p.progressMeters;
  const oturan = rotadanUzak ? route.points[0] : p.snapped;
  const nm = phase === 'guiding' ? nextManeuver(route, ilerleme, metrics) : null;
  const nm2 = phase === 'guiding' ? followingManeuver(route, ilerleme, metrics) : null;
  const rem = remaining(route, ilerleme, metrics);

  // Haritanın döneceği yön — saf hesap `travelHeading`'de (RouteScreen'in
  // canlı takibiyle paylaşılıyor, bkz. o fonksiyonun doc-comment'i).
  // Rotadayken (`guiding`) ve varışta (`arrived`, rotanın son 40 m'si) kamera GİDİLECEK yöne
  // bakar: rotanın önündeki ~40 m'nin azimutu. Dururken/simülatörde GPS-pusula yönü yok ya da
  // ilgisiz (telefonun baktığı yön), harita kuzeye bakıyordu; varışta da kamera pusulaya
  // sallanmasın. Araç hareket ediyor ve gerçek gidiş yönü rotaya TERS ise GPS kazanır
  // (`guidingHeading`). "Rotaya git" aşamasında GİDİLECEK yer rotadaki en yakın nokta:
  // duruyorsak oraya dön. Rotadan çıkınca rota sürücünün gittiği yeri temsil etmez: eski
  // GPS/pusula yönü.
  const rotaYonu =
    phase === 'guiding' || phase === 'arrived' ? routeHeadingAhead(route, ilerleme, metrics) : null;
  const yon =
    rotaYonu !== null
      ? guidingHeading(rotaYonu, gpsYonu, speed)
      : phase === 'toRoute' && coords
        ? approachHeading(coords, oturan, gpsYonu, speed, pusula)
        : travelHeading(gpsYonu, speed, pusula);

  return {
    phase,
    snapped: oturan,
    progressMeters: ilerleme,
    offsetMeters: Math.round(p.perpendicularMeters),
    heading: yon,
    nextManeuver: nm,
    followingManeuver: nm2,
    remainingMeters: Math.round(rem.meters),
    remainingSeconds: Math.round(rem.seconds),
    eta: new Date(nowMs + rem.seconds * 1000),
    stationsAhead: aheadStations(guncel?.list ?? NO_STATIONS, ilerleme),
    locationStatus: status,
    hasFix: coords !== null,
    coords,
    stationsLoading: guncel === null,
  };
}
