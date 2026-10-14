import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { radius, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

const CAP = 44;
const UC_YUKSEKLIK = 9;
const UC_ORTUSME = 2;
/** Dairenin üstündeki beyaz kenar dahil, pinin ucuna kadar olan yükseklik. */
const BALON_YUKSEKLIGI = CAP + UC_YUKSEKLIK - UC_ORTUSME;
const ETIKET_YUKSEKLIGI = 20;
const ETIKET_UST_BOSLUK = 2;
/**
 * Etiketin altındaki görünmez boşluk. Amaç: pinin UCU kabın tam ORTASINA düşsün
 * (üst yarı = balon, alt yarı = etiket + bu boşluk), böylece `HaritaPini`'ne
 * `anchor={{ x: 0.5, y: 0.5 }}` verilince uç tam koordinatı gösteriyor. İstasyonun
 * seçili pininde (`StationMarker`) çapa `y: 1` ve etiket altta olduğu için uç,
 * koordinattan etiket yüksekliği kadar yukarıda kalıyor; arama sonucu gibi konumun
 * kendisi önemli bir işarette bu kayma yanıltıcı.
 */
const ALT_BOSLUK = BALON_YUKSEKLIGI - ETIKET_UST_BOSLUK - ETIKET_YUKSEKLIGI;

/**
 * Seçilen YER'in haritadaki işareti (spec 2026-09-17 → "place": "büyük gri yer
 * pini"): gri daire + beyaz kenar + alt uç + altında ad. Gri = "istasyon değil,
 * gidilecek yer" (`IconCircle` `place` tonu, spec K6); varış bayrağı (`RouteEndPin`,
 * koyu) ve istasyon pinlerinden (turuncu/teal) ayrışır.
 *
 * `HaritaPini`'ne `anchor={{ x: 0.5, y: 0.5 }}` verilmeli (bkz. `ALT_BOSLUK`).
 * Marker bitmap'e çevrildiği için ölçüler sabit: yazı ölçeği kapalı, etiket
 * yüksekliği sabit. Gölge YOK (bitmap'te saydam kare olarak çıkıyor, bkz. `RouteEndPin`).
 * Görünüm (ad) değişince `Marker`'ın `key`'i değişmeli.
 */
export default function YerPini({ ad }: { ad: string }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.kap}>
      <View style={styles.daire}>
        <MaterialCommunityIcons name="map-marker" size={24} color={colors.onInk} />
      </View>
      <View style={styles.uc} />
      <Text style={styles.etiket} numberOfLines={1} allowFontScaling={false}>
        {ad}
      </Text>
      <View style={styles.altBosluk} />
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  kap: { alignItems: 'center' },
  daire: {
    width: CAP,
    height: CAP,
    borderRadius: CAP / 2,
    backgroundColor: c.placeIcon,
    borderWidth: 2,
    borderColor: c.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uc: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: UC_YUKSEKLIK,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: c.placeIcon,
    marginTop: -UC_ORTUSME,
  },
  // Kapsül zemin: altta duran harita kendi etiketlerini çiziyor, metin metnin
  // içinden geçip okunmaz oluyordu (bkz. `StationMarker.etiket`).
  etiket: {
    ...t.footnote,
    fontWeight: '700',
    color: c.ink,
    marginTop: ETIKET_UST_BOSLUK,
    height: ETIKET_YUKSEKLIGI,
    lineHeight: ETIKET_YUKSEKLIGI - 2,
    maxWidth: 200,
    backgroundColor: c.surface,
    paddingHorizontal: spacing.xs + 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  altBosluk: { height: ALT_BOSLUK },
}));
