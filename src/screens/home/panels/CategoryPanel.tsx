import { useEffect, useMemo } from 'react';
import { Text, View } from 'react-native';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { ListSection, SheetHeader } from '@/components';
import { useVehicles } from '@/hooks';
import { provinceForPoint } from '@/data/turkeyProvinces';
import { ensureProvince, getStations, useStationStore } from '@/store/stationStore';
import {
  categoryPredicate,
  mesafeFiltresiKonumu,
  passesStationFilters,
  useStationFilters,
} from '@/store/stationFilters';
import { useHome } from '@/screens/home/HomeContext';
import { useSheet } from '@/screens/home/SheetContext';
import SearchResultRow from '@/screens/home/panels/SearchResultRow';
import type { Coords, Station, StationCategory } from '@/types';
import { distanceMeters } from '@/utils/geo';
import { spacing } from '@/theme';
import { makeStyles } from '@/theme/useTheme';

const BASLIK: Record<StationCategory, string> = {
  hpc: 'Ultra hızlı (HPC)',
  dc: 'Hızlı şarj (DC)',
  ac: 'AC şarj',
  compatible: 'Aracıma uygun',
  all: 'Tüm istasyonlar',
};

const EN_FAZLA = 50;

/**
 * Kategori paneli (V2, spec "category") — Hızlı Bul dairelerinden açılır.
 * En yakın (ya da `center` verilmişse ona en yakın) N istasyon; harita
 * katmanı aynı kategoriye ayrıca kendi kümelemesiyle süzülüyor (`StationLayer`).
 */
export default function CategoryPanel({
  category,
  center,
  onSelectStation,
}: {
  category: StationCategory;
  center: Coords | null;
  onSelectStation: (station: Station) => void;
}) {
  const styles = useStyles();
  const { dispatch } = useSheet();
  const { location } = useHome();
  const { defaultVehicle } = useVehicles();
  const iller = useStationStore((s) => s.provinces);
  const tiers = useStationFilters((s) => s.tiers);
  const minPowerKw = useStationFilters((s) => s.minPowerKw);
  const showRestricted = useStationFilters((s) => s.showRestricted);
  const onlyCompatible = useStationFilters((s) => s.onlyCompatible);
  const maxDistanceKm = useStationFilters((s) => s.maxDistanceKm);
  // Mesafe filtresi KULLANICININ konumundan (panel merkezinden değil: filtre
  // "konumuna X km"), ~100 m'ye yuvarlı — her GPS okumasında il havuzu yeniden süzülmesin.
  const mesafeKonumu = mesafeFiltresiKonumu(maxDistanceKm, location.coords);
  const mesafeLat = mesafeKonumu?.latitude;
  const mesafeLon = mesafeKonumu?.longitude;

  const merkez = center ?? location.coords;

  // Panel `merkez`e (verilmişse `center`, yoksa GPS) en yakın istasyonları
  // gösteriyor ama yalnız ZATEN YÜKLENMİŞ illerden (`iller` — bkz. aşağı).
  // Kullanıcı haritayı hiç o bölgeye kaydırmadıysa (ör. uygulamayı yeni açtı,
  // harita hâlâ Türkiye geneli il balonlarında) ilgili il boş kalır ve
  // "yakında istasyon bulunamadı" yanlış görünür. `useUnifiedSearch`'teki
  // (A3) aynı desen: merkezin ilini bir kez `ensureProvince` ile yükle.
  //
  // `merkezLat`/`merkezLon` ~1 km'ye yuvarlanmış: `location.coords` GPS her
  // okumada (yaklaşık her 10 m'de bir) yeni nesne — yuvarlanmamış olsaydı
  // aşağıdaki `liste` her okumada TÜM ilin istasyonlarını yeniden sıralardı
  // (`useUnifiedSearch`'teki `yakinLat`/`yakinLon` ile aynı desen).
  const merkezLat = merkez ? Math.round(merkez.latitude * 100) / 100 : undefined;
  const merkezLon = merkez ? Math.round(merkez.longitude * 100) / 100 : undefined;
  useEffect(() => {
    if (merkezLat === undefined || merkezLon === undefined) return;
    const il = provinceForPoint({ latitude: merkezLat, longitude: merkezLon });
    if (il) void ensureProvince(il);
  }, [merkezLat, merkezLon]);

  const liste = useMemo(() => {
    const kategoriYuklemi = categoryPredicate(category, defaultVehicle?.connectorTypes);
    const degerler = { tiers, minPowerKw, showRestricted, onlyCompatible, maxDistanceKm };
    const konum =
      mesafeLat === undefined || mesafeLon === undefined
        ? null
        : { latitude: mesafeLat, longitude: mesafeLon };
    const havuz = getStations(Object.keys(iller)).filter(
      (s) =>
        kategoriYuklemi(s) &&
        passesStationFilters(s, degerler, defaultVehicle?.connectorTypes, konum),
    );
    if (merkezLat === undefined || merkezLon === undefined) return havuz.slice(0, EN_FAZLA);
    const merkezYakin = { latitude: merkezLat, longitude: merkezLon };
    return havuz
      .map((s) => ({ s, d: distanceMeters(merkezYakin, s.coords) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, EN_FAZLA)
      .map((x) => x.s);
  }, [
    category,
    defaultVehicle,
    tiers,
    minPowerKw,
    showRestricted,
    onlyCompatible,
    maxDistanceKm,
    mesafeLat,
    mesafeLon,
    iller,
    merkezLat,
    merkezLon,
  ]);

  // `liste` ~1 km'ye yuvarlanmış merkezle seçildi (pahalı kısım: tüm ilin süzülmesi
  // ve sıralanması). Ekranda gösterilen mesafe ise GERÇEK konumdan; ikisi arasındaki
  // fark yakın istasyonlarda sırayı bozuyordu ("2,1 km", "2,0 km"den önce çıkıyordu —
  // emülatör, 2026-10-07). Seçilmiş en fazla `EN_FAZLA` kaydı gerçek konuma göre
  // yeniden sıralamak ucuz; her GPS okumasında yapılması sorun değil.
  const gosterilen = useMemo(() => {
    if (!merkez) return liste;
    return liste
      .map((s) => ({ s, d: distanceMeters(merkez, s.coords) }))
      .sort((a, b) => a.d - b.d)
      .map((x) => x.s);
  }, [liste, merkez]);

  return (
    <View style={styles.kap}>
      <SheetHeader
        layout="large"
        title={BASLIK[category]}
        compactSubtitle={`${liste.length} istasyon`}
        onClose={() => dispatch({ type: 'pop' })}
      />
      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.govde}
      >
        {gosterilen.length === 0 ? (
          <Text style={styles.bos}>Yakında istasyon bulunamadı.</Text>
        ) : (
          <ListSection>
            {gosterilen.map((station) => (
              <SearchResultRow
                key={station.id}
                result={{
                  kind: 'station',
                  id: station.id,
                  station,
                  distanceM: merkez ? distanceMeters(merkez, station.coords) : null,
                }}
                onPress={() => onSelectStation(station)}
              />
            ))}
          </ListSection>
        )}
      </BottomSheetScrollView>
    </View>
  );
}

const useStyles = makeStyles((_c, t) => ({
  kap: { flex: 1 },
  govde: { paddingTop: spacing.md, paddingBottom: spacing.xxxl * 2 },
  bos: { ...t.subheadline, textAlign: 'center', paddingVertical: spacing.xl },
}));
