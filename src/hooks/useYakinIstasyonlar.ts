import { useEffect, useMemo } from 'react';
import { provincesForBounds } from '@/data/turkeyProvinces';
import { ensureProvince, useStationStore } from '@/store/stationStore';
import { mesafeFiltresiKonumu, useStationFilters } from '@/store/stationFilters';
import type { ConnectorType, Coords, Station } from '@/types';
import { yakinIstasyonlar, type YakinIstasyon } from '@/utils/yakinIstasyonlar';

export interface UseYakinIstasyonlarResult {
  items: YakinIstasyon[];
  /** Yarıçaptaki illerden hiçbiri henüz hazır değil. */
  loading: boolean;
}

const BOS: YakinIstasyon[] = [];
/** 1° enlem ≈ 111 km. */
const KM_PER_DERECE = 111;

/**
 * Kullanıcının seçtiği yarıçaptaki (`maxDistanceKm`) istasyonlar — filtre
 * sayfasındaki "Bu mesafedeki istasyonlar" listesi. Filtre kapalıysa ya da
 * konum yoksa boş döner ve hiçbir il yüklenmez.
 *
 * Yarıçapın kapladığı iller (sınırda 2–4 il çıkabilir) `ensureProvince` ile
 * yüklenir — zaten yüklüyse ağ yok — sonra depodaki istasyonlar kullanıcının
 * TÜM filtrelerinden geçirilip yakından uzağa sıralanır (`yakinIstasyonlar`).
 *
 * Konum ~100 m'ye yuvarlanıp bağımlılığa SAYI olarak giriyor: `coords` her GPS
 * okumasında (≈10 m) yeni nesne, tüm havuzun yeniden süzülmesi her okumada
 * koşmasın (`CategoryPanel`/`useMapStations` ile aynı desen).
 */
export function useYakinIstasyonlar(
  konum: Coords | null,
  aracSoketleri?: readonly ConnectorType[],
): UseYakinIstasyonlarResult {
  const tiers = useStationFilters((s) => s.tiers);
  const minPowerKw = useStationFilters((s) => s.minPowerKw);
  const showRestricted = useStationFilters((s) => s.showRestricted);
  const onlyCompatible = useStationFilters((s) => s.onlyCompatible);
  const maxDistanceKm = useStationFilters((s) => s.maxDistanceKm);
  const provinces = useStationStore((s) => s.provinces);

  const yuvarlak = mesafeFiltresiKonumu(maxDistanceKm, konum);
  const lat = yuvarlak?.latitude;
  const lon = yuvarlak?.longitude;

  // İl listesi METİN anahtarla: `provincesForBounds` her çağrıda yeni dizi
  // döndürür; dizi kimliği değişince havuz boşuna yeniden kurulurdu.
  const illerAnahtari = useMemo(() => {
    if (maxDistanceKm === null || lat === undefined || lon === undefined) return '';
    const dLat = maxDistanceKm / KM_PER_DERECE;
    const dLon = maxDistanceKm / (KM_PER_DERECE * Math.cos((lat * Math.PI) / 180));
    return provincesForBounds({
      minLat: lat - dLat,
      maxLat: lat + dLat,
      minLon: lon - dLon,
      maxLon: lon + dLon,
    }).join('|');
  }, [maxDistanceKm, lat, lon]);
  const iller = useMemo(() => (illerAnahtari ? illerAnahtari.split('|') : []), [illerAnahtari]);

  useEffect(() => {
    for (const il of iller) void ensureProvince(il);
  }, [iller]);

  const havuz = useMemo(() => {
    const byId = new Map<string, Station>();
    for (const il of iller) {
      const kayit = provinces[il];
      if (kayit?.status === 'ready') for (const s of kayit.stations) byId.set(s.id, s);
    }
    return [...byId.values()];
  }, [iller, provinces]);

  const suzulmus = useMemo(() => {
    if (maxDistanceKm === null || lat === undefined || lon === undefined || !konum) return BOS;
    return yakinIstasyonlar(
      havuz,
      { latitude: lat, longitude: lon },
      konum,
      { tiers, minPowerKw, showRestricted, onlyCompatible, maxDistanceKm },
      aracSoketleri,
    );
  }, [
    havuz,
    lat,
    lon,
    konum,
    tiers,
    minPowerKw,
    showRestricted,
    onlyCompatible,
    maxDistanceKm,
    aracSoketleri,
  ]);

  const loading =
    iller.length > 0 &&
    iller.every((il) => provinces[il]?.status !== 'ready') &&
    havuz.length === 0;

  return { items: suzulmus, loading };
}
