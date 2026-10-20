import { useState } from 'react';
import { ActivityIndicator, ScrollView, Switch, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Chip, ListRow, ListSection, SectionHeader, SheetHeader } from '@/components';
import { useLocation, useStationFilters, useVehicles, useYakinIstasyonlar } from '@/hooks';
import SearchResultRow from '@/screens/home/panels/SearchResultRow';
import { aktifFiltreSayisi } from '@/store/stationFilters';
import type { ChargeTier, Station } from '@/types';
import { spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

const TIP_ETIKETI: Record<ChargeTier, string> = { hpc: 'HPC', dc: 'DC', ac: 'AC' };
const TIPLER: ChargeTier[] = ['hpc', 'dc', 'ac'];
const GUC_SECENEKLERI = [22, 50, 100, 150, 250];
/** "Yakındaki istasyon filtreleme" yarıçapları (km) — şehir içinden il çapına. */
const MESAFE_SECENEKLERI = [1, 3, 5, 10, 25, 50];
/** Mesafe listesinde ilk görünen satır sayısı ve "Daha fazla göster"in eklediği. */
const LISTE_ILK = 8;
const LISTE_ADIM = 20;

/**
 * Filtreler (V2, spec "Modal sayfalar → StationFilters") — Apple gruplu liste.
 * Değişiklikler anında ortak `useStationFilters` mağazasına yazılır; harita,
 * listeler, yol tarifi ve sürüş aynı kaynağı okuduğu için arkada anında güncellenir.
 *
 * En altta "Filtreleri temizle" (2026-10-18, kullanıcı istedi: "filtreleri
 * temizle kısmı yok"): yalnız DARALTAN filtreleri kaldırır (`clearFilters`),
 * "Özel istasyonları göster" tercihine dokunmaz. Eskiden sol üstteki küçük
 * "Sıfırla" bu tercihi de sıfırlıyordu ve gözden kaçıyordu; kaldırıldı.
 */
export default function StationFiltersScreen() {
  const styles = useStyles();
  const colors = useColors();
  const navigation = useNavigation();
  const { defaultVehicle } = useVehicles();
  const {
    tiers,
    minPowerKw,
    showRestricted,
    onlyCompatible,
    maxDistanceKm,
    toggleTier,
    setMinPowerKw,
    setMaxDistanceKm,
    setShowRestricted,
    setOnlyCompatible,
    clearFilters,
  } = useStationFilters();
  const filtreSayisi = aktifFiltreSayisi({ tiers, minPowerKw, onlyCompatible, maxDistanceKm });

  return (
    <SafeAreaView style={styles.dolu} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.icerik}>
        <SheetHeader layout="large" title="Filtreler" onClose={() => navigation.goBack()} />

        <ListSection footer="Hiçbiri seçili değilken tüm şarj tipleri gösterilir.">
          {TIPLER.map((tip, i) => (
            <ListRow
              key={tip}
              first={i === 0}
              title={TIP_ETIKETI[tip]}
              checked={tiers.has(tip)}
              onPress={() => toggleTier(tip)}
              accessibilityLabel={`${TIP_ETIKETI[tip]} soketi olan istasyonları göster`}
            />
          ))}
        </ListSection>

        <SectionHeader title="En düşük güç" />
        <ChipRow
          secenekler={GUC_SECENEKLERI}
          birim="kW"
          secili={minPowerKw}
          onSelect={setMinPowerKw}
        />

        {/* Kullanıcı istedi (2026-10-18): istasyonları yakınlığa göre de seçebilsin.
            Harita ve listelerde konuma kuş uçuşu uzaklık; yol tarifi ve sürüşte rota
            boyunca (`passesRouteStationFilters`). */}
        <View>
          <SectionHeader title="Yakındaki istasyon filtreleme (km)" />
          <ChipRow
            secenekler={MESAFE_SECENEKLERI}
            birim="km"
            secili={maxDistanceKm}
            onSelect={setMaxDistanceKm}
          />
          <Text style={styles.dipnot}>
            Konumuna en fazla bu kadar uzaktaki istasyonlar. Yol tarifinde rotanın ilk bu kadar
            km&apos;si, sürüşte önündeki bu kadar km. Seçince liste en altta.
          </Text>
        </View>

        <ListSection>
          <ListRow
            first
            title="Özel istasyonları göster"
            trailing={
              <Switch
                value={showRestricted}
                onValueChange={setShowRestricted}
                trackColor={{ true: colors.brand }}
              />
            }
          />
          <ListRow
            title="Yalnız aracıma uygun"
            subtitle={defaultVehicle ? undefined : 'Araç eklemedin'}
            trailing={
              <Switch
                value={onlyCompatible}
                disabled={!defaultVehicle}
                onValueChange={setOnlyCompatible}
                trackColor={{ true: colors.brand }}
              />
            }
          />
        </ListSection>

        <Button
          label={filtreSayisi > 0 ? `Filtreleri temizle (${filtreSayisi})` : 'Filtreleri temizle'}
          variant="destructive"
          disabled={filtreSayisi === 0}
          onPress={clearFilters}
          style={styles.temizle}
        />

        {/* Kullanıcı istedi (2026-10-18): seçtiği km'de hangi istasyonların olduğunu
            görebilsin. Haritada/listelerde görünenle aynı küme (tüm filtrelerden geçmiş),
            yakından uzağa. SAYFANIN EN ALTINDA: araya girince anahtarlar ve "Filtreleri
            temizle" aşağı itiliyor, orta boy sayfada (0,85) kesilip erişilemiyordu. */}
        {maxDistanceKm !== null ? (
          <YakinListe
            km={maxDistanceKm}
            onSec={(station) => navigation.navigate('StationDetail', { station })}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * "Bu mesafedeki istasyonlar" — seçili yarıçapta (km) hangi istasyonların olduğunu
 * gösterir. Konum yoksa nedenini söyler; yüklenirken gösterge; boşsa filtreler
 * yüzünden eşleşen olmadığını söyler. Satıra dokununca istasyon kartı açılır.
 */
function YakinListe({ km, onSec }: { km: number; onSec: (station: Station) => void }) {
  const styles = useStyles();
  const colors = useColors();
  const { coords } = useLocation();
  const { defaultVehicle } = useVehicles();
  const { items, loading } = useYakinIstasyonlar(coords, defaultVehicle?.connectorTypes);
  const [gorunen, setGorunen] = useState(LISTE_ILK);

  if (!coords) {
    return (
      <View>
        <SectionHeader title={`${km} km içindeki istasyonlar`} />
        <Text style={styles.dipnot}>
          Konumun alınamadı. Listeyi görmek için konum iznini açık tut.
        </Text>
      </View>
    );
  }
  if (loading) {
    return (
      <View>
        <SectionHeader title={`${km} km içindeki istasyonlar`} />
        <View style={styles.yukleniyor}>
          <ActivityIndicator color={colors.inkSoft} />
        </View>
      </View>
    );
  }
  if (items.length === 0) {
    return (
      <View>
        <SectionHeader title={`${km} km içindeki istasyonlar`} />
        <Text style={styles.dipnot}>
          Bu mesafede, seçili filtrelerle eşleşen istasyon yok. Mesafeyi artırmayı ya da diğer
          filtreleri temizlemeyi dene.
        </Text>
      </View>
    );
  }
  const kalan = items.length - gorunen;
  return (
    <View>
      <SectionHeader title={`${km} km içinde ${items.length} istasyon`} />
      <ListSection>
        {items.slice(0, gorunen).map(({ station, distanceM }, i) => (
          <SearchResultRow
            key={station.id}
            first={i === 0}
            result={{ kind: 'station', id: station.id, station, distanceM }}
            onPress={() => onSec(station)}
          />
        ))}
      </ListSection>
      {kalan > 0 ? (
        <Button
          label={`Daha fazla göster (${kalan})`}
          variant="secondary"
          onPress={() => setGorunen((g) => g + LISTE_ADIM)}
          style={styles.dahaFazla}
        />
      ) : null}
    </View>
  );
}

/**
 * Yatay kaydırılan sayı çipleri — tek satır, tek seçim; seçili çipe yeniden
 * dokununca seçim kalkar (`null`). Güç (kW) ve mesafe (km) aynı bileşen.
 */
function ChipRow({
  secenekler,
  birim,
  secili,
  onSelect,
}: {
  secenekler: number[];
  birim: string;
  secili: number | null;
  onSelect: (deger: number | null) => void;
}) {
  const styles = useStyles();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.cipSatiri}>
        {secenekler.map((deger) => (
          <Chip
            key={deger}
            label={`${deger} ${birim}`}
            selected={secili === deger}
            onPress={() => onSelect(secili === deger ? null : deger)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((c, t) => ({
  dolu: { flex: 1, backgroundColor: c.groupedBackground },
  icerik: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  // `Button` kendi `alignSelf: 'flex-start'`ını getiriyor (StationListPanel ile aynı).
  temizle: { alignSelf: 'stretch' },
  dahaFazla: { alignSelf: 'center', marginTop: spacing.md },
  yukleniyor: { paddingVertical: spacing.xl, alignItems: 'center' },
  cipSatiri: { flexDirection: 'row', gap: spacing.sm },
  // `ListSection` dipnotuyla aynı görünüm.
  dipnot: {
    ...t.footnote,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
}));
