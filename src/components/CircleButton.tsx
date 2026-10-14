import { Platform, View, type ColorValue, type StyleProp, type ViewStyle } from 'react-native';
import GlassSurface from '@/components/Glass';
import Icon, { type IconName } from '@/components/Icon';
import PressableScale from '@/components/PressableScale';
import { dokunmaPayi, HIT_SLOP_MIN, radius } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';
import type { ReactNode } from 'react';

type Props = {
  icon?: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  /** `glass`: harita üstünde yüzen; `fill`: sayfa içinde tonlu dolgu. */
  variant?: 'glass' | 'fill';
  size?: number;
  iconColor?: ColorValue;
  /** İkon yerine içerik (ör. avatar baş harfleri). */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Yuvarlak tuş — Apple Haritalar'daki ✕, profil dairesi, paylaş (V2).
 * Dokunma alanı hiçbir zaman platform alt sınırının altına inmez: iOS 44pt,
 * Android 48dp (`hitSlop` ile tamamlanır, görünüm aynı kalır — bkz. `dokunmaPayi`).
 */
export default function CircleButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'fill',
  size = HIT_SLOP_MIN,
  iconColor,
  children,
  style,
}: Props) {
  const styles = useStyles();
  const colors = useColors();
  const ek = dokunmaPayi(size);
  const icerik =
    children ??
    (icon ? <Icon name={icon} size={size * 0.4} color={iconColor ?? colors.ink} /> : null);
  const olcu = { width: size, height: size, borderRadius: size / 2 };

  // Android cam düğmesi: yüzey DIŞARIDA, dokunulan alan İÇERİDE (`BackButton`
  // düzeni). Ripple yüzeyin yuvarlak kırpmasıyla sınırlanıyor; dokunulan alanı
  // kırpmak yüzeyin gölgesini de keserdi (son gözden geçirme 2026-09-26). iOS
  // yolu aşağıda aynen — basma animasyonu bütün düğmeyi küçültmeye devam ediyor.
  if (Platform.OS === 'android' && variant === 'glass') {
    return (
      <GlassSurface radius={radius.pill} strong style={[olcu, style]}>
        <PressableScale
          feedback="icon"
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          onPress={onPress}
          hitSlop={ek}
          style={[olcu, styles.orta]}
        >
          {icerik}
        </PressableScale>
      </GlassSurface>
    );
  }

  return (
    <PressableScale
      feedback="icon"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={ek}
      style={[olcu, style]}
    >
      {variant === 'glass' ? (
        <GlassSurface radius={radius.pill} interactive strong style={[olcu, styles.orta]}>
          {icerik}
        </GlassSurface>
      ) : (
        <View style={[olcu, styles.orta, styles.dolgu]}>{icerik}</View>
      )}
    </PressableScale>
  );
}

const useStyles = makeStyles((c) => ({
  orta: { alignItems: 'center', justifyContent: 'center' },
  dolgu: { backgroundColor: c.fill },
}));
