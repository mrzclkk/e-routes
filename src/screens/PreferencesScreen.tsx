import { Switch, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconCircle, ListRow, ListSection, SheetHeader } from '@/components';
import { useAuth, useMapPreferences, useStationFilters, useVehicles } from '@/hooks';
import { useThemeMode } from '@/store/themeMode';
import { spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

const HARITA_MODU_ADI = { standard: 'Standart', satellite: 'Uydu', hybrid: 'Hibrit' } as const;

/**
 * Tercihler (V2, spec "Modal sayfalar → Preferences") — Harita, İstasyonlar,
 * Araç bölümleri. Harita/istasyon tercihleri kalıcı mağazalardan
 * (`useMapPreferences`, `useStationFilters`); araç bölümü yalnız hesaplı
 * kullanıcıda görünür.
 */
export default function PreferencesScreen() {
  const styles = useStyles();
  const colors = useColors();
  const navigation = useNavigation();
  const { isGuest } = useAuth();
  const { defaultVehicle } = useVehicles();
  const mapType = useMapPreferences((s) => s.mapType);
  const showsTraffic = useMapPreferences((s) => s.showsTraffic);
  const setShowsTraffic = useMapPreferences((s) => s.setShowsTraffic);
  const koyuTema = useThemeMode((s) => s.mode === 'dark');
  const setTemaModu = useThemeMode((s) => s.setMode);
  const showRestricted = useStationFilters((s) => s.showRestricted);
  const setShowRestricted = useStationFilters((s) => s.setShowRestricted);

  return (
    <SafeAreaView style={styles.dolu} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.icerik}>
        <SheetHeader layout="large" title="Tercihler" onClose={() => navigation.goBack()} />

        <ListSection footer="Varsayılan açık temadır; telefonun temasını izlemez.">
          <ListRow
            first
            leading={<IconCircle icon="moon" tone="neutral" />}
            title="Koyu tema"
            trailing={
              <Switch
                value={koyuTema}
                onValueChange={(v) => setTemaModu(v ? 'dark' : 'light')}
                trackColor={{ true: colors.brand }}
              />
            }
          />
        </ListSection>

        <ListSection>
          <ListRow
            first
            leading={<IconCircle icon="layers" tone="neutral" />}
            title="Harita modu"
            value={HARITA_MODU_ADI[mapType]}
            chevron
            onPress={() => navigation.navigate('MapModes')}
          />
          <ListRow
            leading={<IconCircle icon="traffic" tone="neutral" />}
            title="Trafik"
            trailing={
              <Switch
                value={showsTraffic}
                onValueChange={setShowsTraffic}
                trackColor={{ true: colors.brand }}
              />
            }
          />
        </ListSection>

        <ListSection>
          <ListRow
            first
            leading={<IconCircle icon="pin" tone="neutral" />}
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
            leading={<IconCircle icon="filter" tone="neutral" />}
            title="Filtreler"
            chevron
            onPress={() => navigation.navigate('StationFilters')}
          />
        </ListSection>

        {!isGuest ? (
          <ListSection>
            <ListRow
              first
              leading={<IconCircle icon="car" tone="brand" />}
              title="Varsayılan araç"
              value={defaultVehicle ? `${defaultVehicle.make} ${defaultVehicle.model}` : 'Yok'}
              chevron
              onPress={() => navigation.navigate('Vehicles')}
            />
          </ListSection>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  dolu: { flex: 1, backgroundColor: c.groupedBackground },
  icerik: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.lg },
}));
