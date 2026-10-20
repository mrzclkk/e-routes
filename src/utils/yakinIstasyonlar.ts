import { passesStationFilters, type StationFilterValues } from '@/store/stationFilters';
import type { ConnectorType, Coords, Station } from '@/types';
import { distanceMeters } from '@/utils/geo';

export interface YakinIstasyon {
  station: Station;
  /** Kullanıcının konumuna kuş uçuşu mesafe, metre. */
  distanceM: number;
}

/**
 * Filtre sayfasındaki "Bu mesafedeki istasyonlar" listesi — saf, Vitest'te çalışır.
 *
 * Havuzdan, kullanıcının TÜM filtrelerinden (şarj tipi, güç, aracıma uygun,
 * özel istasyonlar ve `maxDistanceKm` yarıçapı) geçenleri alır, konuma
 * yakından uzağa sıralar. Harita ve listelerin gösterdiği kümenin birebir
 * aynısı: kullanıcı "5 km seçtim, orada ne var?" diye bakınca haritada
 * gördüğüyle eşleşir.
 *
 * `filtreKonumu` (süzme) ile `konum` (gösterilen mesafe) ayrı: süzme ~100 m'ye
 * yuvarlı konumla yapılır ki pahalı kısım her GPS okumasında koşmasın; mesafe
 * ve sıra ise gerçek konumdan hesaplanır (az sayıda kayıt, ucuz) — yoksa
 * yakın istasyonlarda sıra bozulurdu (`CategoryPanel` ile aynı gerekçe).
 */
export function yakinIstasyonlar(
  havuz: readonly Station[],
  filtreKonumu: Coords,
  konum: Coords,
  filtre: StationFilterValues,
  aracSoketleri?: readonly ConnectorType[],
): YakinIstasyon[] {
  return havuz
    .filter((s) => passesStationFilters(s, filtre, aracSoketleri, filtreKonumu))
    .map((station) => ({ station, distanceM: distanceMeters(konum, station.coords) }))
    .sort((a, b) => a.distanceM - b.distanceM);
}
