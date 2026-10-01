import type { PlaceResult } from '@/services/providers/placeSearch';
import { distanceMeters } from '@/utils/geo';
import { normalizeSearch } from '@/utils/text';
import {
  PLACE_QUERY_MIN,
  STATION_QUERY_MIN,
  type Coords,
  type SearchSections,
  type Station,
} from '@/types';

const VARSAYILAN_LIMIT = 8;

/**
 * İstasyon adının/operatörünün normalleştirilmiş hâli — istasyon nesnesi
 * başına BİR KEZ (performans, 2026-09-30). `normalizeSearch` (Türkçe küçük
 * harf + NFD + Unicode regex) Hermes'te pahalı; eskiden her tuş vuruşunda
 * yüklü illerdeki her istasyon için baştan çalışıyordu (İstanbul yüklüyken
 * binlerce kez). İstasyon nesneleri değişmez, `WeakMap` onlarla birlikte
 * temizlenir.
 */
type Normal = { ad: string; kelimeler: string[]; operator: string | null };
const NORMAL = new WeakMap<Station, Normal>();

function normal(station: Station): Normal {
  let n = NORMAL.get(station);
  if (!n) {
    const ad = normalizeSearch(station.name);
    n = {
      ad,
      kelimeler: ad.split(/\s+/),
      operator: station.operator ? normalizeSearch(station.operator) : null,
    };
    NORMAL.set(station, n);
  }
  return n;
}

/** Küçük skor önce: 0 ad başı, 1 kelime başı, 2 adın içinde, 3 operatörde. */
function skor(station: Station, anahtar: string): number | null {
  const { ad, kelimeler, operator } = normal(station);
  if (ad.startsWith(anahtar)) return 0;
  if (kelimeler.some((k) => k.startsWith(anahtar))) return 1;
  if (ad.includes(anahtar)) return 2;
  if (operator?.includes(anahtar)) return 3;
  return null;
}

/**
 * Birleşik arama sonuçlarını kurar — saf. `charging` türündeki TomTom yer
 * sonuçları Yerler'e girmez: istasyonlar kendi verimizden geliyor, ikisi yan
 * yana kafa karıştırır (spec K6).
 */
export function mergeSearchResults(input: {
  query: string;
  stations: readonly Station[];
  places: readonly PlaceResult[];
  near: Coords | null;
  limit?: number;
}): SearchSections {
  const { query, near, limit = VARSAYILAN_LIMIT } = input;
  const metin = query.trim();
  const anahtar = normalizeSearch(metin);
  const mesafe = (c: Coords) => (near ? distanceMeters(near, c) : null);

  const stations =
    metin.length < STATION_QUERY_MIN
      ? []
      : input.stations
          .map((station) => ({ station, s: skor(station, anahtar), d: mesafe(station.coords) }))
          .filter((x): x is { station: Station; s: number; d: number | null } => x.s !== null)
          .sort((a, b) => a.s - b.s || (a.d ?? Infinity) - (b.d ?? Infinity))
          .slice(0, limit)
          .map(({ station, d }) => ({
            kind: 'station' as const,
            id: `station:${station.id}`,
            station,
            distanceM: d,
          }));

  const places =
    metin.length < PLACE_QUERY_MIN
      ? []
      : input.places
          .filter((p) => p.kind !== 'charging')
          .slice(0, limit)
          .map((place) => ({
            kind: 'place' as const,
            id: `place:${place.id}`,
            place,
            distanceM: mesafe(place.coords),
          }));

  return { stations, places };
}
