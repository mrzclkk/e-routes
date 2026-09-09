import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors, elevation, glassBlur, radius as radiusOlcegi } from '@/theme';

type Props = ViewProps & {
  /** Köşe yarıçapı. Blur bu yarıçapa kırpılır. */
  radius?: number;
  /** Yoğun harita üstünde okunabilirlik için daha opak yıkama. */
  strong?: boolean;
};

/**
 * Liquid Glass yüzeyi — buzlu cam arka plan + beyaz yıkama + üst parlaklık.
 *
 * SADECE canlı içeriğin (harita, alttaki ekran) üstünde YÜZEN katmanlar için.
 * İçeriği tamamen devralan yüzeyler düz kalır (`colors.surface`); kaydırılan
 * bir listede her satırın arkasında blur olması hem metin kontrastını
 * düşürür hem kare hızını.
 *
 * Android'de blur yok: `expo-blur`'ün Android yolu her çağrı yerinin
 * `BlurTargetView` + ref tesisatı kurmasını istiyor. Onun yerine burada
 * sessizce yoğun yıkamaya düşüyoruz — ileride Android blur istenirse
 * değişiklik bu dosyanın İÇİNDE kalır, çağrı yerlerinde değil.
 */
export default function GlassSurface({
  radius = radiusOlcegi.lg,
  strong = false,
  style,
  children,
  ...rest
}: Props) {
  const yikama = strong || Platform.OS === 'android' ? colors.glassStrong : colors.glass;

  return (
    <View {...rest} style={[styles.dis, { borderRadius: radius }, style]}>
      {/* Arka plan yığını: dokunuşları yutmaz, yuvarlak köşeye kırpılır.
          Gölge DIŞ katmanda çünkü iOS `overflow:'hidden'` olan bir View'in
          gölgesini de kırpıyor. */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.kirp, { borderRadius: radius }]}
      >
        <BlurView
          intensity={glassBlur.intensity}
          tint={glassBlur.tint}
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: yikama }]} />
        {/* Işığın yüzeyin üstünden geçtiği hissini veren 1px şerit.
            Köşelerden taşmasın diye yarıçapın yarısı kadar içeriden başlar. */}
        <View style={[styles.parlaklik, { marginHorizontal: radius / 2 }]} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  dis: {
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.glassBorder,
    ...elevation.floating,
  },
  kirp: { overflow: 'hidden', borderCurve: 'continuous' },
  parlaklik: { height: 1, backgroundColor: colors.glassEdge },
});
