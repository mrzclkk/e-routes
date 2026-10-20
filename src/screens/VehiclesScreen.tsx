import { useNavigation } from '@react-navigation/native';
import { ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, IconCircle, ListRow, ListSection, SheetHeader } from '@/components';
import { useVehicles } from '@/hooks';
import type { Vehicle } from '@/types';
import { spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

/** "75 kWh · 150 kW · CCS2, Type 2" — satır alt başlığı. */
function aracOzeti(v: Vehicle): string {
  return `${v.batteryCapacityKwh} kWh · ${v.maxChargePowerKw} kW · ${v.connectorTypes.join(', ')}`;
}

/**
 * Araçlarım (V2, A6) — Hesap sayfasından açılan formSheet. Her araç bir
 * satır, dokununca düzenleme; en altta "Araç ekle". Misafir buraya gelmez
 * (Account satırı gizler), o yüzden `useVehicles` koşulsuz.
 *
 * Rota kaydı (`Vehicles`) Selim'in B8'inde; bu dosya yalnız ekran.
 */
export default function VehiclesScreen() {
  const styles = useStyles();
  const colors = useColors();
  const navigation = useNavigation();
  const { vehicles, loading, error } = useVehicles();

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={styles.icerik}>
        <SheetHeader layout="large" title="Araçlarım" onClose={() => navigation.goBack()} />

        {loading ? (
          <ActivityIndicator color={colors.inkSoft} style={styles.yukleniyor} />
        ) : (
          <ListSection
            footer={
              error ??
              'Aracın, hangi istasyonların sana uyduğunu ve şarjın ne kadar süreceğini belirler.'
            }
          >
            {vehicles.length === 0 ? <ListRow title="Henüz araç eklemedin." /> : null}
            {vehicles.map((v) => (
              <ListRow
                key={v.id}
                title={`${v.make} ${v.model}`}
                subtitle={aracOzeti(v)}
                leading={<IconCircle icon="car" tone="brand" />}
                chevron
                accessibilityLabel={`${v.make} ${v.model}, düzenle`}
                onPress={() => navigation.navigate('VehicleForm', { vehicleId: v.id })}
              />
            ))}
            <ListRow
              title="Araç ekle"
              tint
              leading={<Icon name="plusCircle" size={22} color={colors.brand} />}
              onPress={() => navigation.navigate('VehicleForm', {})}
            />
          </ListSection>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  safe: { flex: 1, backgroundColor: c.groupedBackground },
  icerik: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  yukleniyor: { marginTop: spacing.xxl },
}));
