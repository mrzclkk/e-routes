import { useMemo, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import {
  Chip,
  ListSection,
  ProvincePicker,
  SheetHeader,
  secimSor,
  type ProvinceSelection,
} from '@/components';
import { useProvinceStations, useTomTomAttribution, useVehicles } from '@/hooks';
import { provinceForPoint } from '@/data/turkeyProvinces';
import { useHome } from '@/screens/home/HomeContext';
import { useSheet } from '@/screens/home/SheetContext';
import SearchResultRow from '@/screens/home/panels/SearchResultRow';
import { categoryPredicate, passesStationFilters, useStationFilters } from '@/store/stationFilters';
import { distanceMeters } from '@/utils/geo';
import { colors, spacing, type as typeScale } from '@/theme';
import type { SortPreference, Station } from '@/types';

type Siralama = { anahtar: SortPreference; yon: 'asc' | 'desc' };

const SIRALAMA_SECENEKLERI: { siralama: Siralama; etiket: string }[] = [
  { siralama: { anahtar: 'distance', yon: 'asc' }, etiket: 'Mesafe: yakından uzağa' },
  { siralama: { anahtar: 'distance', yon: 'desc' }, etiket: 'Mesafe: uzaktan yakına' },
  { siralama: { anahtar: 'price', yon: 'asc' }, etiket: 'Fiyat: düşükten yükseğe' },
  { siralama: { anahtar: 'price', yon: 'desc' }, etiket: 'Fiyat: yüksekten düşüğe' },
  { siralama: { anahtar: 'power', yon: 'desc' }, etiket: 'Güç: yüksekten düşüğe' },
  { siralama: { anahtar: 'power', yon: 'asc' }, etiket: 'Güç: düşükten yükseğe' },
];

function fiyatDegeri(price: string | null): number | null {
  if (!price) return null;
  const eslesme = price.replace(',', '.').match(/\d+(\.\d+)?/);
  return eslesme ? Number(eslesme[0]) : null;
}

/**
 * İstasyonlar listesi (V2, spec "stationList") — v1 `StationsScreen`'in
 * il/ilçe + sıralama mantığı, Apple liste diliyle. Konum seçilmemişse
 * kullanıcının bulunduğu il varsayılan.
 */
export default function StationListPanel({
  onSelectStation,
}: {
  onSelectStation: (station: Station) => void;
}) {
  const navigation = useNavigation();
  const { dispatch } = useSheet();
  // `provinceFilter` artık `HomeContext`'te — yüzen "İl/İlçe" tuşuyla
  // (`QuickFindBar`) PAYLAŞILAN seçim, panel kendi kopyasını tutmuyor.
  const { location, provinceFilter: bolge, setProvinceFilter: setBolge } = useHome();
  const { defaultVehicle } = useVehicles();
  const [ilPickerAcik, setIlPickerAcik] = useState(false);
  const [siralama, setSiralama] = useState<Siralama>({ anahtar: 'distance', yon: 'asc' });
  const tomtomAtfi = useTomTomAttribution();
  const tiers = useStationFilters((s) => s.tiers);
  const minPowerKw = useStationFilters((s) => s.minPowerKw);
  const showRestricted = useStationFilters((s) => s.showRestricted);
  const onlyCompatible = useStationFilters((s) => s.onlyCompatible);

  const yakinIl = location.coords ? provinceForPoint(location.coords) : null;
  const etkinBolge = useMemo<ProvinceSelection>(
    () => bolge ?? (yakinIl ? { province: yakinIl, districts: [] } : null),
    [bolge, yakinIl],
  );
  const { stations, loading, error } = useProvinceStations(etkinBolge);

  const siraliListe = useMemo(() => {
    const yuklem = categoryPredicate('all');
    const degerler = { tiers, minPowerKw, showRestricted, onlyCompatible };
    const suzulmus = stations.filter(
      (s) => yuklem(s) && passesStationFilters(s, degerler, defaultVehicle?.connectorTypes),
    );
    const kucukOnce = siralama.yon === 'asc';
    const karsilastir = (a: number | null, b: number | null) => {
      if (a === null && b === null) return 0;
      if (a === null) return 1;
      if (b === null) return -1;
      return kucukOnce ? a - b : b - a;
    };
    return [...suzulmus].sort((a, b) => {
      if (siralama.anahtar === 'distance') {
        const da = location.coords ? distanceMeters(location.coords, a.coords) : null;
        const db = location.coords ? distanceMeters(location.coords, b.coords) : null;
        return karsilastir(da, db);
      }
      if (siralama.anahtar === 'power') return karsilastir(a.maxPowerKw, b.maxPowerKw);
      return karsilastir(fiyatDegeri(a.price), fiyatDegeri(b.price));
    });
  }, [
    stations,
    siralama,
    tiers,
    minPowerKw,
    showRestricted,
    onlyCompatible,
    defaultVehicle,
    location.coords,
  ]);

  const siraSec = () =>
    secimSor(
      'Sırala',
      SIRALAMA_SECENEKLERI.map(({ siralama: s, etiket }) => ({
        label: etiket,
        onPress: () => setSiralama(s),
      })),
    );

  const konumEtiketi = bolge
    ? [bolge.province, ...bolge.districts].join(' · ')
    : yakinIl
      ? `${yakinIl} (yakınım)`
      : 'İl seç';

  // Kapalı çekmecede başlık özeti; "İl seç" bir eylem etiketi, özete girmesin.
  const ozetEtiketi =
    bolge || yakinIl
      ? `${siraliListe.length} istasyon · ${konumEtiketi}`
      : `${siraliListe.length} istasyon`;

  return (
    <View style={styles.kap}>
      <SheetHeader
        layout="large"
        title="İstasyonlar"
        compactSubtitle={loading ? '' : ozetEtiketi}
        onClose={() => dispatch({ type: 'pop' })}
      />
      <View style={styles.cipSatiri}>
        <Chip
          label="Filtrele"
          icon="filter"
          menu
          onPress={() => navigation.navigate('StationFilters')}
        />
        <Chip label={konumEtiketi} menu onPress={() => setIlPickerAcik(true)} />
        <Chip label="Sırala" menu onPress={siraSec} />
      </View>

      <BottomSheetScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.govde}
      >
        {loading ? (
          <View style={styles.durum}>
            <ActivityIndicator color={colors.inkSoft} />
          </View>
        ) : error ? (
          <Text style={styles.hata}>{error}</Text>
        ) : siraliListe.length === 0 ? (
          <Text style={styles.bos}>Bu bölgede istasyon bulunamadı.</Text>
        ) : (
          <ListSection>
            {siraliListe.map((station, i) => (
              <SearchResultRow
                key={station.id}
                result={{
                  kind: 'station',
                  id: station.id,
                  station,
                  distanceM: location.coords
                    ? distanceMeters(location.coords, station.coords)
                    : null,
                }}
                onPress={() => onSelectStation(station)}
              />
            ))}
          </ListSection>
        )}
        {siraliListe.some((s) => s.source === 'tomtom') ? (
          <Text style={styles.atif}>{tomtomAtfi}</Text>
        ) : null}
      </BottomSheetScrollView>

      <ProvincePicker
        visible={ilPickerAcik}
        onClose={() => setIlPickerAcik(false)}
        value={bolge}
        onChange={setBolge}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  kap: { flex: 1 },
  cipSatiri: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  govde: { paddingTop: spacing.md, paddingBottom: spacing.xxxl * 2 },
  durum: { paddingVertical: spacing.xl, alignItems: 'center' },
  hata: {
    ...typeScale.subheadline,
    color: colors.danger,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  bos: { ...typeScale.subheadline, textAlign: 'center', paddingVertical: spacing.xl },
  atif: { ...typeScale.footnote, textAlign: 'center', marginTop: spacing.md },
});
