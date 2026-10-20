import { Platform, Switch, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Icon,
  ListRow,
  ListSection,
  PressableScale,
  SheetHeader,
  type IconName,
} from '@/components';
import { useMapPreferences } from '@/hooks';
import type { MapType } from '@/types';
import { colors as acikRenkler, radius, spacing } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';

const KAROLAR: { mode: MapType; label: string; icon: IconName; zemin: string | null }[] = [
  // `null`: tema zemini (`paper`) — bileşende çözülür.
  { mode: 'standard', label: 'Standart', icon: 'map', zemin: null },
  { mode: 'satellite', label: 'Uydu', icon: 'globe', zemin: '#DCE7D2' },
  { mode: 'hybrid', label: 'Hibrit', icon: 'layers', zemin: '#C9D9BE' },
];

/**
 * Harita Modları (V2, spec "Modal sayfalar → MapModes") — Apple'ın kompakt
 * karo sayfası. Plan elle hazırlanmış önizleme PNG'leri öngörüyordu; bu turda
 * (asset üretimi kapsam dışı) ikon + renkli zemin karosu kullanıldı — görsel
 * eşdeğer bir sonraki cilalama turunda gerçek önizlemeyle değiştirilebilir.
 */
export default function MapModesScreen() {
  const styles = useStyles();
  const { colors, type: typeScale } = useTheme();
  const navigation = useNavigation();
  const mapType = useMapPreferences((s) => s.mapType);
  const setMapType = useMapPreferences((s) => s.setMapType);
  const showsTraffic = useMapPreferences((s) => s.showsTraffic);
  const setShowsTraffic = useMapPreferences((s) => s.setShowsTraffic);
  // Alt güvenli alan `edges`te yok (sayfa içeriğe göre boyutlanıyor); Android'de
  // "Harita verileri © Google" dipnotu hareketli gezinmede jest çubuğuna biniyordu
  // (fark listesi N17). iOS'ta form sayfası bunu kendisi karşılıyor, değişmedi.
  const altBosluk = useSafeAreaInsets().bottom;

  return (
    <SafeAreaView style={styles.dolu} edges={['top', 'left', 'right']}>
      <View style={[styles.icerik, Platform.OS === 'android' && { paddingBottom: altBosluk }]}>
        <SheetHeader layout="centered" title="Harita Modları" onClose={() => navigation.goBack()} />
        <View style={styles.karoSatiri}>
          {KAROLAR.map((karo) => {
            const secili = karo.mode === mapType;
            return (
              <PressableScale
                key={karo.mode}
                feedback="toggle"
                accessibilityRole="radio"
                accessibilityState={{ checked: secili }}
                accessibilityLabel={karo.label}
                onPress={() => setMapType(karo.mode)}
                style={styles.karoKap}
              >
                <View
                  style={[
                    styles.karo,
                    { backgroundColor: karo.zemin ?? colors.paper },
                    secili && styles.karoSecili,
                  ]}
                >
                  {/* Uydu/Hibrit karoları HER temada açık yeşil: ikon koyu temada da koyu kalmalı. */}
                  <Icon
                    name={karo.icon}
                    size={28}
                    color={karo.zemin ? acikRenkler.ink : colors.ink}
                  />
                </View>
                <Text style={typeScale.footnote}>{karo.label}</Text>
              </PressableScale>
            );
          })}
        </View>
        <ListSection>
          <ListRow
            first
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
        <Text style={styles.dipnot}>Harita verileri © Google</Text>
      </View>
    </SafeAreaView>
  );
}

const KARO_BOYUT = 88;

const useStyles = makeStyles((c, t) => ({
  dolu: { flex: 1, backgroundColor: c.groupedBackground },
  icerik: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.lg },
  karoSatiri: { flexDirection: 'row', gap: spacing.lg, justifyContent: 'center' },
  // Yarıçap: Android ripple'ı kutucuk + etiket alanına yuvarlak kırpılsın
  // (`rippleKirpma`); zemini olmadığı için iOS'ta görünür fark yok.
  karoKap: { alignItems: 'center', gap: spacing.xs, borderRadius: radius.md },
  karo: {
    width: KARO_BOYUT,
    height: KARO_BOYUT,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  karoSecili: { borderColor: c.brand },
  dipnot: { ...t.footnote, textAlign: 'center' },
}));
