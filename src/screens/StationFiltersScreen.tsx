import { ScrollView, Switch, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Chip,
  ListRow,
  ListSection,
  PressableScale,
  SectionHeader,
  SheetHeader,
} from '@/components';
import { useStationFilters, useVehicles } from '@/hooks';
import type { ChargeTier } from '@/types';
import { spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

const TIP_ETIKETI: Record<ChargeTier, string> = { hpc: 'HPC', dc: 'DC', ac: 'AC' };
const TIPLER: ChargeTier[] = ['hpc', 'dc', 'ac'];
const GUC_SECENEKLERI = [22, 50, 100, 150, 250];

/**
 * Filtreler (V2, spec "Modal sayfalar → StationFilters") — Apple gruplu liste.
 * Değişiklikler anında ortak `useStationFilters` mağazasına yazılır; harita
 * ve listeler aynı kaynağı okuduğu için arkada anında güncellenir.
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
    toggleTier,
    setMinPowerKw,
    setShowRestricted,
    setOnlyCompatible,
    reset,
  } = useStationFilters();

  return (
    <SafeAreaView style={styles.dolu} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.icerik}>
        <SheetHeader
          layout="large"
          title="Filtreler"
          onClose={() => navigation.goBack()}
          leading={
            <PressableScale feedback="row" haptic={false} onPress={reset}>
              <Text style={styles.sifirla}>Sıfırla</Text>
            </PressableScale>
          }
        />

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
        <ChipRow secenekler={GUC_SECENEKLERI} secili={minPowerKw} onSelect={setMinPowerKw} />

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
      </ScrollView>
    </SafeAreaView>
  );
}

/** Yatay kaydırılan güç çipleri — tek satır, seçili olan `minPowerKw`. */
function ChipRow({
  secenekler,
  secili,
  onSelect,
}: {
  secenekler: number[];
  secili: number | null;
  onSelect: (kw: number | null) => void;
}) {
  const styles = useStyles();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.cipSatiri}>
        {secenekler.map((kw) => (
          <Chip
            key={kw}
            label={`${kw} kW`}
            selected={secili === kw}
            onPress={() => onSelect(secili === kw ? null : kw)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles((c, t) => ({
  dolu: { flex: 1, backgroundColor: c.groupedBackground },
  icerik: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.lg },
  sifirla: { ...t.body, color: c.brand },
  cipSatiri: { flexDirection: 'row', gap: spacing.sm },
}));
