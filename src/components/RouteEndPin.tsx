import { View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { makeStyles, useColors } from '@/theme/useTheme';

const CAP = 36;

/**
 * Rotanın VARIŞ işareti: koyu balon + beyaz bayrak — `RouteStartDot`'un
 * karşılığı, Rota ve Sürüş ekranlarında aynı. Google'ın varsayılan kırmızı
 * damlası marka diline uymuyordu.
 *
 * `Marker`'a çapa `{ x: 0.5, y: 1 }` verilmeli: balonun ucu koordinatı gösterir.
 * Harita işaretçisi bitmap'e çevrildiği için SF Symbol değil vektör ikon
 * (bkz. `Icon.tsx` notu).
 */
export default function RouteEndPin() {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.kap}>
      <View style={styles.daire}>
        <MaterialCommunityIcons name="flag-checkered" size={18} color={colors.onInk} />
      </View>
      <View style={styles.uc} />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  kap: { alignItems: 'center' },
  // Gölge YOK: `shadow*`, harita marker'ı bitmap'e çevrilirken dairenin
  // sınırlarını aşıp haritada saydam köşeli bir kare gibi görünüyordu
  // (kullanıcı gerçek cihazda bildirdi, `StationMarker`le aynı sebep).
  daire: {
    width: CAP,
    height: CAP,
    borderRadius: CAP / 2,
    backgroundColor: c.inkSurface,
    borderWidth: 2,
    borderColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uc: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: c.ink,
    marginTop: -2,
  },
}));
