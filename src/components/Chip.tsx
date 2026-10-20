import { useEffect } from 'react';
import { Platform, Text, type ViewStyle } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Icon, { type IconName } from '@/components/Icon';
import PressableScale from '@/components/PressableScale';
import { DOKUNMA_MIN, dokunmaPayi, motion, radius, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

type Tone = 'brand' | 'dc' | 'ac';

type Props = {
  label: string;
  onPress: () => void;
  selected?: boolean;
  icon?: IconName;
  /** Sağda ⌄ — dokununca menü/sayfa açıldığını söyler. */
  menu?: boolean;
  /** Seçili zemin rengi. `dc`/`ac` yalnız şarj tipi çiplerinde (renk anlam taşır). */
  tone?: Tone;
  accessibilityLabel?: string;
  /** Dış kap için ek stil — örn. uzun etiketli çipin satırda daralması (`flexShrink: 1`). */
  style?: ViewStyle;
};

/**
 * Filtre hapı (V2) — Apple Haritalar kategori aramasındaki "Şu An Açık",
 * "Bütün zincirler ⌄". Seçim değişince zemin 150 ms'de renk değiştirir.
 */
export default function Chip({
  label,
  onPress,
  selected = false,
  icon,
  menu = false,
  tone = 'brand',
  accessibilityLabel,
  style,
}: Props) {
  const styles = useStyles();
  const colors = useColors();
  const secili = useSharedValue(selected ? 1 : 0);
  const tonRengi = { brand: colors.brandFill, dc: colors.dc, ac: colors.ac }[tone];

  // Seçim prop'u değişince animasyonu başlat. Paylaşılan değere yazmak React
  // state'i değil — effect içi senkron setState kuralına girmiyor.
  useEffect(() => {
    secili.set(withTiming(selected ? 1 : 0, { duration: motion.duration.fast }));
  }, [selected, secili]);

  const zemin = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(secili.get(), [0, 1], [colors.fill, tonRengi]),
  }));

  const metinRengi = selected ? colors.onInk : colors.ink;

  return (
    <PressableScale
      feedback="toggle"
      accessibilityRole={menu ? 'button' : 'checkbox'}
      accessibilityState={menu ? undefined : { checked: selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      hitSlop={{ top: IOS_DOKUNMA_PAYI, bottom: IOS_DOKUNMA_PAYI }}
      style={[styles.dokunma, ANDROID && styles.dokunmaAndroid, style]}
    >
      <Animated.View style={[styles.hap, zemin]}>
        {icon ? <Icon name={icon} size={14} color={metinRengi} /> : null}
        {/* Hap sabit yükseklikte (36); bkz. QuickFindBar çipi (denetim D10). */}
        <Text
          style={[styles.etiket, { color: metinRengi }]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
        >
          {label}
        </Text>
        {menu ? <Icon name="chevronDown" size={11} color={metinRengi} weight="bold" /> : null}
      </Animated.View>
    </PressableScale>
  );
}

/** Hapın yüksekliği; dokunma alanı platform alt sınırına (Android 48dp) tamamlanır, görünüm aynı. */
const HAP_YUKSEKLIK = 36;
const ANDROID = Platform.OS === 'android';
/**
 * Android'de dokunma alanı GERÇEK kutu (48dp, düzende): `hitSlop` üst öğenin
 * sınırını aşamaz ve çipin üst öğeleri çoğunlukla dar (yatay `ScrollView`,
 * `cipSatiri`) — emülatörde çipin payının içine dokunmak çipi açmadı (denetim
 * D8). iOS yapısı aynen, oradaki pay (44pt) hitSlop'la.
 */
const IOS_DOKUNMA_PAYI = ANDROID ? 0 : dokunmaPayi(HAP_YUKSEKLIK);
const ANDROID_KUTU = Math.max(HAP_YUKSEKLIK, DOKUNMA_MIN);

const useStyles = makeStyles((_c, t) => ({
  // Dokunulan alan da hap kadar yuvarlak: Android ripple'ı buna kırpılıyor
  // (`rippleKirpma`). Zemini olmadığı için iOS'ta görünür fark yok.
  dokunma: { borderRadius: radius.pill },
  dokunmaAndroid: { height: ANDROID_KUTU, justifyContent: 'center' },
  hap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    height: HAP_YUKSEKLIK,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  // `flexShrink`: dar bir kapta (daralan çip) `numberOfLines={1}` yazıyı `…` ile keser; kısıt yoksa etkisiz.
  etiket: { ...t.subheadline, fontWeight: '500', flexShrink: 1 },
}));
