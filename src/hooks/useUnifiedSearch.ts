import { useEffect, useMemo, useState } from 'react';
import { searchPlaces, type PlaceResult } from '@/services';
import { getStations, useStationStore } from '@/store/stationStore';
import { passesAccessFilter, useStationFilters } from '@/store/stationFilters';
import { distanceMeters } from '@/utils/geo';
import { normalizeSearch } from '@/utils/text';
import {
  PLACE_QUERY_MIN,
  STATION_QUERY_MIN,
  type Coords,
  type PlaceSearchResult,
  type SearchSections,
  type StationSearchResult,
} from '@/types';

export interface UseUnifiedSearchResult {
  sections: SearchSections;
  /** Yer araması sürüyor (istasyonlar yerel, anında). */
  loading: boolean;
  error: string | null;
}

const GECIKME_MS = 350;
const EN_FAZLA = 8;

/**
 * Tek kutudan istasyon + yer araması (V2).
 *
 * PHASE 0 GÖVDESİ: istasyonlar yüklü illerde ada göre `includes`; yerler
 * TomTom `searchPlaces` (350 ms gecikme). Sıralama, `charging` türündeki yer
 * sonuçlarını ayıklama ve kullanıcının ilini garanti yükleme Mirza A3'te —
 * imza aynı kalır.
 *
 * Kısa sorguda sonuç temizliği effect'te DEĞİL render'da türetiliyor
 * (effect içinde senkron setState yasak — React Compiler). Geç dönen eski
 * cevap `metin` karşılaştırmasıyla yok sayılıyor.
 */
export function useUnifiedSearch(query: string, near: Coords | null): UseUnifiedSearchResult {
  const metin = query.trim();
  const iller = useStationStore((s) => s.provinces);
  const showRestricted = useStationFilters((s) => s.showRestricted);
  // `near` her GPS okumasında yeni nesne — aramayı ~1 km hassasiyetle anahtarla.
  const yakinLat = near ? Math.round(near.latitude * 100) / 100 : null;
  const yakinLon = near ? Math.round(near.longitude * 100) / 100 : null;

  const [yer, setYer] = useState<{
    metin: string;
    places: PlaceResult[];
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (metin.length < PLACE_QUERY_MIN) return;
    let iptal = false;
    const zamanlayici = setTimeout(() => {
      const merkez =
        yakinLat !== null && yakinLon !== null
          ? { latitude: yakinLat, longitude: yakinLon }
          : undefined;
      searchPlaces(metin, merkez)
        .then((places) => {
          if (!iptal) setYer({ metin, places, error: null });
        })
        .catch(() => {
          if (!iptal) {
            setYer({
              metin,
              places: [],
              error: 'Arama yapılamadı. İnternet bağlantını kontrol et.',
            });
          }
        });
    }, GECIKME_MS);
    return () => {
      iptal = true;
      clearTimeout(zamanlayici);
    };
  }, [metin, yakinLat, yakinLon]);

  return useMemo((): UseUnifiedSearchResult => {
    const anahtar = normalizeSearch(metin);
    const stations: StationSearchResult[] =
      metin.length < STATION_QUERY_MIN
        ? []
        : getStations(Object.keys(iller))
            .filter(
              (s) =>
                passesAccessFilter(s, showRestricted) && normalizeSearch(s.name).includes(anahtar),
            )
            .slice(0, EN_FAZLA)
            .map((station) => ({
              kind: 'station',
              id: `station:${station.id}`,
              station,
              distanceM: near ? distanceMeters(near, station.coords) : null,
            }));
    const guncel = yer && yer.metin === metin ? yer : null;
    const places: PlaceSearchResult[] =
      metin.length < PLACE_QUERY_MIN || !guncel
        ? []
        : guncel.places.slice(0, EN_FAZLA).map((place) => ({
            kind: 'place',
            id: `place:${place.id}`,
            place,
            distanceM: near ? distanceMeters(near, place.coords) : null,
          }));
    return {
      sections: { stations, places },
      loading: metin.length >= PLACE_QUERY_MIN && !guncel,
      error: guncel?.error ?? null,
    };
  }, [metin, iller, showRestricted, yer, near]);
}
