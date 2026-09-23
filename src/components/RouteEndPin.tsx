import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@/theme';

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
  return (
    <View style={styles.kap}>
      <View style={styles.daire}>
        <MaterialCommunityIcons name="flag-checkered" size={18} color={colors.onInk} />
      </View>
      <View style={styles.uc} />
    </View>
  );
}

const styles = StyleSheet.create({
  kap: { alignItems: 'center' },
  daire: {
    width: CAP,
    height: CAP,
    borderRadius: CAP / 2,
    backgroundColor: colors.ink,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.ink,
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  uc: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.ink,
    marginTop: -2,
  },
});
