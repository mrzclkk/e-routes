import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toUserMessage } from '@/services/errors';
import { provinceForPoint } from '@/data/turkeyProvinces';
import {
  ensureProvince,
  getStations,
  provinceErrorMessage,
  useStationStore,
} from '@/store/stationStore';
import { passesAccessFilter, useStationFilters } from '@/store/stationFilters';
import { distanceMeters } from '@/utils/geo';
import type { Coords, Station } from '@/types';

/**
 * Kullanıcı hareket ettikçe yakınındaki istasyonlar (Faz 9).
 *
 * `useLocation`, konumu `distanceInterval: 10` ile güncelliyor
 * (`services/location.ts`) — yani her 10 metrede bir yeni `coords` gelir. Her
 * gelişte yeniden hesaplamak gereksiz iş. Bu yüzden yeni hesap iki koşuldan
 * biri sağlanmadan tetiklenmiyor: kullanıcı belirli bir mesafeden fazla
 * uzaklaşmış (şehir içi hareket) YA DA üstünden belirli bir süre geçmiş.
 *
 * Veri kaynağı `stationStore` — kullanıcının bulunduğu ilin belgesi bir kez
 * yükleniyor (`provinceForPoint` → `ensureProvince`), sonra 5 km içine
 * istemcide süzülüyor. Canlı TomTom aramasına gidilmiyor.
 *
 * "En yakın 5 istasyon" gibi bir sayıya indirmek arayüzün işi; bu hook,
 * yarıçaptaki istasyonları uzaklığa göre sıralı döndürür.
 */

/** Bu mesafeden fazla hareket edilince yeniden aranıyor. */
const RECOMPUTE_DISTANCE_M = 300;

/** Yerinde durulsa bile bu süre geçince yeniden aranıyor. */
const RECOMPUTE_INTERVAL_MS = 2 * 60 * 1000;

/** Arama yarıçapı. Şehir içi kullanım için düşünüldü; rota koridorundan (Faz 8) ayrı bir sabit. */
const SEARCH_RADIUS_M = 5_000;

/**
 * İl yüklemesi hata verince bu kadar sonra kendiliğinden yeniden dene
 * (uygulama denetimi 2026-09-28, D1/#2). `stationStore` da kendi başına
 * artan aralıkla (3→10→30 sn) deniyor; bu, kullanıcının BAKTIĞI konumun
 * daha çabuk toparlanması için — ikisi aynı `ensureProvince`'i çağırdığı
 * için uçuştaki istek tekilleşiyor (`inFlight`), fazladan ağ isteği olmaz.
 */
const RETRY_SOON_MS = 5_000;

export interface NearbyStation {
  station: Station;
  distanceMeters: number;
}

export interface UseLiveLocationResult {
  /** Kuş uçuşu uzaklığa göre sıralı istasyonlar. */
  nearestStations: NearbyStation[];
  /** İlk arama sonucu henüz gelmedi. */
  loading: boolean;
  error: string | null;
  /** Elle yeniden dene (D2, "Bağlantı bekleniyor…" satırı). Eşiği sıfırlar. */
  retry: () => void;
}

const NO_NEAREST: NearbyStation[] = [];
const NO_STATIONS: Station[] = [];

export function useLiveLocation(coords: Coords | null): UseLiveLocationResult {
  const [snapshot, setSnapshot] = useState<{ center: Coords; list: Station[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), RECOMPUTE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  const canlıRef = useRef(true);
  const kusakRef = useRef(0);
  /** Son aramanın merkezi ve zamanı — eşik hesaplarken karşılaştırılıyor. */
  const sonAramaRef = useRef<{ coords: Coords; zaman: number } | null>(null);
  /** Hata sonrası kısa-süre-sonra-tekrar-dene zamanlayıcısı (`RETRY_SOON_MS`). */
  const tekrarZamanlayiciRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // `coords` her render'da yeni nesne olabildiği için bağımlılığa sayıları
  // veriyoruz; nesne kimliği değişse de değerler aynıysa yeniden çalışmıyor.
  const lat = coords?.latitude ?? null;
  const lon = coords?.longitude ?? null;

  useEffect(() => {
    canlıRef.current = true;

    if (lat === null || lon === null) {
      kusakRef.current += 1;
      sonAramaRef.current = null;
      return () => {
        canlıRef.current = false;
      };
    }

    const merkez: Coords = { latitude: lat, longitude: lon };
    const son = sonAramaRef.current;
    const gecenSure = son ? Date.now() - son.zaman : Number.POSITIVE_INFINITY;
    const hareket = son ? distanceMeters(son.coords, merkez) : Number.POSITIVE_INFINITY;

    if (hareket < RECOMPUTE_DISTANCE_M && gecenSure < RECOMPUTE_INTERVAL_MS) {
      return () => {
        canlıRef.current = false;
      };
    }

    sonAramaRef.current = { coords: merkez, zaman: Date.now() };
    const kusak = ++kusakRef.current;

    void (async () => {
      try {
        const il = provinceForPoint(merkez);
        if (!il) {
          if (canlıRef.current && kusak === kusakRef.current) {
            setSnapshot({ center: merkez, list: [] });
            setError(null);
          }
          return;
        }
        const durum = await ensureProvince(il);
        if (durum === 'error') {
          // `ensureProvince` hatayı yutup 'error' döner — `getStations` de
          // boş dizi verir, yani bunu KONTROL ETMEZSEK bağlantı yokken bile
          // "sonuç bu, başarılı" sayılıp eşik geri alınmazdı (uygulama
          // denetimi 2026-09-28, D1/#2 — N16'nın olası kök nedeni).
          if (canlıRef.current && kusak === kusakRef.current) {
            hataYaGecKalanEsikGeriAl(provinceErrorMessage(il));
          }
          return;
        }
        const bulunan = getStations([il]).filter(
          (s) => distanceMeters(merkez, s.coords) <= SEARCH_RADIUS_M,
        );
        if (canlıRef.current && kusak === kusakRef.current) {
          setSnapshot({ center: merkez, list: bulunan });
          setError(null);
        }
      } catch (hata) {
        if (canlıRef.current && kusak === kusakRef.current) {
          hataYaGecKalanEsikGeriAl(toUserMessage(hata));
        }
      }
    })();

    // Eşiği geri alıp kısa süre sonra yeniden deneyen ortak yol — hem
    // `ensureProvince` 'error' döndüğünde hem beklenmedik istisnada.
    function hataYaGecKalanEsikGeriAl(mesaj: string | null) {
      setError(mesaj ?? 'Bir şeyler ters gitti. Tekrar dene.');

      // Eşiği geri alıyoruz. Aksi hâlde başarısız bir arama da "az önce
      // arandı" sayılıyor ve kullanıcı 300 m yürüyene ya da 2 dakika
      // geçene kadar bir daha denenmiyordu — bağlantı saniyeler içinde
      // geri gelse bile liste boş kalırdı.
      sonAramaRef.current = null;

      // İlk deneme buysa boş bir sonuç yazıyoruz: `loading` aşağıda
      // "hiç sonuç var mı" diye türetildiği için, yazmazsak ekran hem
      // hatayı gösterip hem sonsuza kadar yükleniyor kalır. Elde eski bir
      // liste varsa ona dokunmuyoruz — bayat veri, boş ekrandan iyi.
      setSnapshot((önceki) => önceki ?? { center: merkez, list: [] });

      // `RETRY_SOON_MS` sonra kendiliğinden bir deneme daha (kullanıcı
      // hareket etmese ya da 2 dk beklemese bile).
      tekrarZamanlayiciRef.current = setTimeout(() => {
        if (canlıRef.current) setTick((v) => v + 1);
      }, RETRY_SOON_MS);
    }

    return () => {
      canlıRef.current = false;
      if (tekrarZamanlayiciRef.current) {
        clearTimeout(tekrarZamanlayiciRef.current);
        tekrarZamanlayiciRef.current = null;
      }
    };
  }, [lat, lon, tick]);

  /** Elle yeniden dene (D2, "Bağlantı bekleniyor…" satırı onPress'i). */
  const retry = useCallback(() => {
    sonAramaRef.current = null;
    setTick((v) => v + 1);
  }, []);

  const showRestricted = useStationFilters((s) => s.showRestricted);

  // Arama anındaki liste (`snapshot.list`) bir kopya: depo o ilin verisini
  // sonradan değiştirirse (canlı yedek → Firestore yükseltmesi, bkz.
  // `stationStore`) kopya bayatlar ve kullanıcı hareket edene / 2 dk geçene
  // kadar eksik liste görürdü (emülatör testi 2026-09-29). Bu yüzden ilin
  // depo kaydına abone oluyoruz; hazırsa listeyi ondan türetiyoruz. Kaydın
  // kimliği yalnız o il yeniden yazılınca değişir.
  const merkezIli = useMemo(
    () => (snapshot ? provinceForPoint(snapshot.center) : null),
    [snapshot],
  );
  const ilKaydi = useStationStore((s) => (merkezIli ? s.provinces[merkezIli] : undefined));

  // İl geneli süzme AYRI memo: `coords` her GPS okumasında (10 m) değişiyor,
  // ama bu liste yalnız arama merkezi ya da depo kaydı değişince değişmeli
  // (İstanbul ~2.700 istasyon). Kimliğe göre tekilleştiriyoruz: canlı yol
  // zaten tekilleştiriyor, Firestore parçaları (`readParts`) ise yalnızca
  // birleştiriyor; eskiden `getStations` bunu yapıyordu.
  const yakinda = useMemo(() => {
    if (!snapshot) return NO_STATIONS;
    if (ilKaydi?.status !== 'ready') return snapshot.list;
    const kimlikle = new Map<string, Station>();
    for (const s of ilKaydi.stations) {
      if (distanceMeters(snapshot.center, s.coords) <= SEARCH_RADIUS_M) kimlikle.set(s.id, s);
    }
    return [...kimlikle.values()];
  }, [snapshot, ilKaydi]);

  const nearestStations = useMemo(() => {
    if (!coords || !snapshot) return NO_NEAREST;
    return yakinda
      .filter((station) => passesAccessFilter(station, showRestricted))
      .map((station) => ({ station, distanceMeters: distanceMeters(coords, station.coords) }))
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
  }, [yakinda, coords, snapshot, showRestricted]);

  return {
    nearestStations,
    loading: coords !== null && snapshot === null,
    error,
    retry,
  };
}
