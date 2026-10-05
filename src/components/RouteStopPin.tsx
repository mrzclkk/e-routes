import { StyleSheet, Text, View } from 'react-native';
import { colors, type as typeScale } from '@/theme';

const CAP = 30;

/**
 * Rotanın ARA DURAĞI işareti: koyu balon, içinde beyaz uğrama sırası (1, 2, …).
 * `RouteEndPin` (koyu balon + bayrak) ve `RouteStartDot` (yeşil halka) ile aynı
 * rota-işareti ailesi; numara "hangi sırayla uğranacak"ı gösteriyor (durak
 * sıralanabiliyor). KOYU olmalı: istasyon kümeleri (`ClusterMarker`) de numaralı
 * ama YEŞİL dolgulu — beyaz/yeşil bir durak pini kümeyle karışıyordu (simülatörde görüldü).
 *
 * `Marker`'a çapa `{ x: 0.5, y: 1 }` verilmeli: balonun ucu koordinatı gösterir.
 * Harita işaretçisi bitmap'e çevrilir ve bir kez alınır (`HaritaPini`): görünüşü
 * değiştiren girdi (`sira`) `Marker` `key`'inde olmalı. Gölge YOK (bkz.
 * `RouteEndPin`: bitmap'te saydam köşeli kare olarak görünüyordu).
 */
export default function RouteStopPin({ sira }: { sira: number }) {
  return (
    <View style={styles.kap}>
      <View style={styles.daire}>
        <Text style={styles.sira} allowFontScaling={false}>
          {sira}
        </Text>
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
  },
  sira: { ...typeScale.data, fontSize: 14, lineHeight: 17, color: colors.onInk },
  uc: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.ink,
    marginTop: -2,
  },
});
