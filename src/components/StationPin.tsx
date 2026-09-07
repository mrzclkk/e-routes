import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@/theme';
import type { Station } from '@/types';

/** İstasyon pin'i (damla ikonu) boyutu. */
export const PIN_BOYUTU = 36;

/**
 * Haritadaki istasyon pin'i: damla + içinde beyaz daireye oturan şimşek.
 *
 * Hem Harita hem Rota ekranı kullanıyor; ikisinde de aynı görünmesi için tek
 * yerde duruyor. Renk kodu uygulamanın geri kalanıyla aynı: turuncu DC,
 * teal AC (bkz. `src/theme/index.ts` — turuncu "yüksek gerilim" demek).
 *
 * `Marker`'a çapa olarak `{ x: 0.5, y: 1 }` verilmeli: damlanın ucu koordinatı
 * göstermeli, merkezi değil.
 */
export default function StationPin({ currentType }: { currentType: Station['currentType'] }) {
  const renk = currentType === 'dc' ? colors.dc : colors.ac;
  return (
    <View style={styles.damla}>
      <MaterialCommunityIcons name="map-marker" size={PIN_BOYUTU} color={renk} />
      <View style={styles.icDaire}>
        <MaterialCommunityIcons name="lightning-bolt" size={11} color={renk} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  damla: {
    width: PIN_BOYUTU,
    height: PIN_BOYUTU,
    alignItems: 'center',
  },
  // `map-marker` ikonunun yuvarlak gövdesi (damlanın sivri ucu hariç) üst
  // ~%55'inde oturuyor -- iç daire onun ortasına, oranla hizalanmış.
  icDaire: {
    position: 'absolute',
    top: PIN_BOYUTU * 0.16,
    width: PIN_BOYUTU * 0.5,
    height: PIN_BOYUTU * 0.5,
    borderRadius: PIN_BOYUTU * 0.25,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
