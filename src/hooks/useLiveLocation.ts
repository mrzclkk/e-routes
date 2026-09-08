import { useEffect, useMemo, useRef, useState } from 'react';
import { toUserMessage } from '@/services/errors';
import { provinceForPoint } from '@/data/turkeyProvinces';
import { ensureProvince, getStations } from '@/store/stationStore';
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
}

const NO_NEAREST: NearbyStation[] = [];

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
        await ensureProvince(il);
        const bulunan = getStations([il]).filter(
          (s) => distanceMeters(merkez, s.coords) <= SEARCH_RADIUS_M,
        );
        if (canlıRef.current && kusak === kusakRef.current) {
          setSnapshot({ center: merkez, list: bulunan });
          setError(null);
        }
      } catch (hata) {
        if (canlıRef.current && kusak === kusakRef.current) {
          setError(toUserMessage(hata));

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
        }
      }
    })();

    return () => {
      canlıRef.current = false;
    };
  }, [lat, lon, tick]);

  const showRestricted = useStationFilters((s) => s.showRestricted);

  const nearestStations = useMemo(() => {
    if (!coords || !snapshot) return NO_NEAREST;
    return snapshot.list
      .filter((station) => passesAccessFilter(station, showRestricted))
      .map((station) => ({ station, distanceMeters: distanceMeters(coords, station.coords) }))
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
  }, [snapshot, coords, showRestricted]);

  return {
    nearestStations,
    loading: coords !== null && snapshot === null,
    error,
  };
}
