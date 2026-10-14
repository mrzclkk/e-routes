import { Text, View } from 'react-native';
import { makeStyles } from '@/theme/useTheme';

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
  const styles = useStyles();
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

const useStyles = makeStyles((c, t) => ({
  kap: { alignItems: 'center' },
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
  sira: { ...t.data, fontSize: 14, lineHeight: 17, color: c.onInk },
  uc: {
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: c.ink,
    marginTop: -2,
  },
}));
