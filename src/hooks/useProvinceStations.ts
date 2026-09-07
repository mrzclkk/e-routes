import { useEffect, useMemo } from 'react';
import { ensureProvince, getStations, useStationStore } from '@/store/stationStore';
import { TURKEY_PROVINCES } from '@/data/turkeyProvinces';
import type { Station } from '@/types';

/** Bir il seçimi. Boş `districts` = ilin tamamı. */
export type ProvinceSelection = { province: string; districts: string[] } | null;

const NO_STATIONS: Station[] = [];

/**
 * Seçilen ilin istasyonları — artık `stationStore`'dan (Firestore önbelleği,
 * yoksa canlı ızgara). İl/ilçe süzmesi ve sıralama ÇAĞIRAN EKRANDA
 * (`StationsScreen`) kalıyor; bu hook yalnızca "o ilin tüm istasyonları"nı
 * veriyor.
 */
export function useProvinceStations(selection: ProvinceSelection): {
  stations: Station[];
  loading: boolean;
  error: string | null;
} {
  const provinceName = selection?.province ?? null;
  const known = provinceName !== null && TURKEY_PROVINCES.some((p) => p.name === provinceName);

  useEffect(() => {
    if (provinceName && known) void ensureProvince(provinceName);
  }, [provinceName, known]);

  // Store değişince yeniden render olmak için abone ol.
  const entry = useStationStore((s) => (provinceName ? s.provinces[provinceName] : undefined));

  // `getStations` her çağrıda yeni dizi döndürüyor; `entry` değişmedikçe aynı
  // referansı vermek için memoluyoruz — yoksa `StationsScreen`'in
  // filtre/sıralama zinciri (`mesafeli` → `gosterilen`) her render'da baştan
  // çalışıyor (İstanbul'da ~1400 istasyonluk map + sort).
  const stations = useMemo(
    () =>
      provinceName && known && entry?.status === 'ready'
        ? getStations([provinceName])
        : NO_STATIONS,
    [provinceName, known, entry],
  );

  if (!provinceName || !known) {
    return { stations: NO_STATIONS, loading: false, error: null };
  }
  return {
    stations,
    loading: !entry || entry.status === 'loading',
    error: entry?.status === 'error' ? entry.message : null,
  };
}
