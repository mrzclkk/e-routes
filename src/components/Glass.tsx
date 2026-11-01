import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { elevation, glassBlur, radius as radiusOlcegi } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';

/**
 * Modül yüklenirken bir kez: iOS 26+ ve derleyici Liquid Glass'ı destekliyor
 * mu. Çalışma sırasında değişmiyor; her render'da sormaya gerek yok.
 */
const YEREL_CAM = Platform.OS === 'ios' && isLiquidGlassAvailable();

type Props = ViewProps & {
  /** Köşe yarıçapı. Cam bu yarıçapa kırpılır. */
  radius?: number;
  /** Yoğun harita üstünde okunabilirlik için daha opak yıkama (yalnız yedek yol). */
  strong?: boolean;
  /** Yerel camda dokunuşa tepki veren parıltı — yuvarlak tuşlarda Apple'ın davranışı. */
  interactive?: boolean;
  /**
   * Gece sürüşü: koyu cam. Koyu haritanın üstünde açık yıkama sırıtıyor ve
   * üstündeki koyu metin okunmuyor. Yalnız `NavScreen` kullanıyor.
   */
  koyu?: boolean;
};

/**
 * Liquid Glass yüzeyi.
 *
 * iOS 26+'da YEREL `GlassView` — Apple'ın gerçek camı, Apple Haritalar'daki
 * kapsül ve sayfalarla birebir (V2, spec K3). Eski iOS'ta v1 yolu:
 * `BlurView` + beyaz yıkama + üst parlaklık şeridi. Çağrı yerleri iki yolda da
 * aynı: yalnız yerleşim stili verir. Android bu dosyayı hiç yüklemiyor —
 * Metro `Glass.android.tsx`'i seçiyor (opak Material yüzey, spec 2026-09-25).
 *
 * SADECE canlı içeriğin (harita) üstünde YÜZEN katmanlar için. İçeriği tamamen
 * devralan yüzeyler düz kalır (`colors.surface`) — kaydırılan listede her
 * satırın arkasında cam hem kontrastı hem kare hızını düşürür.
 *
 * TUZAK: `GlassView`'ın ya da bir atasının opaklığı 0 olursa cam hiç
 * çizilmiyor (expo-glass-effect bilinen sorunu). Solan yüzeylerde en az 0.01.
 */
export default function GlassSurface({
  radius = radiusOlcegi.lg,
  strong = false,
  interactive = false,
  koyu: koyuIstek = false,
  style,
  children,
  ...rest
}: Props) {
  const styles = useStyles();
  const { colors, dark } = useTheme();
  // Koyu tema (Tercihler) ya da gece sürüşü (`koyu` prop'u): ikisi de koyu cam.
  const koyu = koyuIstek || dark;
  if (YEREL_CAM) {
    return (
      <GlassView
        // Renk şeması DEĞİŞİNCE yeniden kurulur: yerel cam, `colorScheme` prop'unun
        // çalışma sırasında değişmesini uygulamıyordu. Tercihler'den koyu temayı açınca
        // alt sayfanın camı açık kalıyor, üstündeki metin koyu palete geçtiği için
        // okunmuyordu (yalnız iOS; uygulama yeniden açılınca düzeliyordu).
        key={koyu ? 'koyu' : 'acik'}
        {...rest}
        glassEffectStyle="regular"
        isInteractive={interactive}
        colorScheme={koyu ? 'dark' : 'light'}
        style={[styles.yerel, { borderRadius: radius }, style]}
      >
        {children}
      </GlassView>
    );
  }

  const yikama = koyu
    ? strong
      ? colors.glassDarkStrong
      : colors.glassDark
    : strong
      ? colors.glassStrong
      : colors.glass;

  return (
    <View {...rest} style={[styles.dis, koyu && styles.disKoyu, { borderRadius: radius }, style]}>
      {/* Arka plan yığını: dokunuşları yutmaz, yuvarlak köşeye kırpılır.
          Gölge DIŞ katmanda çünkü iOS `overflow:'hidden'` olan bir View'in
          gölgesini de kırpıyor. */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.kirp, { borderRadius: radius }]}
      >
        <BlurView
          intensity={glassBlur.intensity}
          tint={koyu ? 'systemThinMaterialDark' : glassBlur.tint}
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: yikama }]} />
        {/* Işığın yüzeyin üstünden geçtiği hissini veren 1px şerit.
            Köşelerden taşmasın diye yarıçapın yarısı kadar içeriden başlar. */}
        <View
          style={[styles.parlaklik, koyu && styles.parlaklikKoyu, { marginHorizontal: radius / 2 }]}
        />
      </View>
      {children}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  yerel: { borderCurve: 'continuous', overflow: 'hidden' },
  dis: {
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.glassBorder,
    ...elevation.floating,
  },
  disKoyu: { borderColor: c.glassDarkBorder },
  kirp: { overflow: 'hidden', borderCurve: 'continuous' },
  parlaklik: { height: 1, backgroundColor: c.glassEdge },
  parlaklikKoyu: { backgroundColor: c.glassDarkEdge },
}));
