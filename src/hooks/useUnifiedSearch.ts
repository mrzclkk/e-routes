import { useEffect, useMemo, useState } from 'react';
import { searchPlaces, type PlaceResult } from '@/services';
import { mergeSearchResults } from '@/services/unifiedSearch';
import { provinceForPoint } from '@/data/turkeyProvinces';
import { ensureProvince, getStations, useStationStore } from '@/store/stationStore';
import { passesAccessFilter, useStationFilters } from '@/store/stationFilters';
import { PLACE_QUERY_MIN, type Coords, type SearchSections } from '@/types';

export interface UseUnifiedSearchResult {
  sections: SearchSections;
  /** Yer araması sürüyor (istasyonlar yerel, anında). */
  loading: boolean;
  error: string | null;
}

const GECIKME_MS = 350;

/**
 * Tek kutudan istasyon + yer araması (V2).
 *
 * İstasyonlar yüklü illerde `mergeSearchResults` ile sıralanır (ad başı >
 * kelime başı > içerir > operatör, eşitte yakın önce); yerler TomTom
 * `searchPlaces` (350 ms gecikme), `charging` türü ayıklanır. `near`
 * verilince kullanıcının ili bir kez `ensureProvince` ile yüklenir — arama
 * açılır açılmaz kendi ilinin istasyonları hazır olsun.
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

  useEffect(() => {
    if (yakinLat === null || yakinLon === null) return;
    const il = provinceForPoint({ latitude: yakinLat, longitude: yakinLon });
    if (il) void ensureProvince(il);
  }, [yakinLat, yakinLon]);

  const havuz = useMemo(
    () => getStations(Object.keys(iller)).filter((s) => passesAccessFilter(s, showRestricted)),
    [iller, showRestricted],
  );

  const guncel = yer && yer.metin === metin ? yer : null;

  return useMemo((): UseUnifiedSearchResult => {
    const sections = mergeSearchResults({
      query: metin,
      stations: havuz,
      places: guncel?.places ?? [],
      near,
    });
    return {
      sections,
      loading: metin.length >= PLACE_QUERY_MIN && !guncel,
      error: guncel?.error ?? null,
    };
  }, [metin, havuz, guncel, near]);
}
