import {
  Platform,
  StyleSheet,
  View,
  type ColorValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import GlassSurface from '@/components/Glass';
import Icon, { type IconName } from '@/components/Icon';
import PressableScale from '@/components/PressableScale';
import { colors, HIT_SLOP_MIN, radius } from '@/theme';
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
 * Dokunma alanı hiçbir zaman 44 pt'nin altına inmez (`hitSlop` ile tamamlanır).
 */
export default function CircleButton({
  icon,
  accessibilityLabel,
  onPress,
  variant = 'fill',
  size = HIT_SLOP_MIN,
  iconColor = colors.ink,
  children,
  style,
}: Props) {
  const ek = Math.max(0, (HIT_SLOP_MIN - size) / 2);
  const icerik =
    children ?? (icon ? <Icon name={icon} size={size * 0.4} color={iconColor} /> : null);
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

const styles = StyleSheet.create({
  orta: { alignItems: 'center', justifyContent: 'center' },
  dolgu: { backgroundColor: colors.fill },
});
