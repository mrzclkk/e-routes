import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors, elevation, radius, spacing } from '@/theme';
import type { ReactNode } from 'react';

type Props = {
  children: ReactNode;
  /** Verildiğinde kart dokunulabilir olur (liste satırı, istasyon kartı). */
  onPress?: () => void;
  /** Dokunulabilir kartlar için ekran okuyucuya okunacak metin. */
  accessibilityLabel?: string;
  style?: ViewStyle;
};

/**
 * Kartlar gölge değil, saç teli kenarlık kullanıyor. Gölgeli kart yığını her
 * arayüzü birbirine benzetiyor; kenarlık aynı ayrımı yapıp zemini sakin
 * bırakıyor. Tek gölge sekme çubuğunda — o gerçekten haritanın üstünde yüzüyor.
 */
export default function Card({ children, onPress, accessibilityLabel, style }: Props) {
  if (!onPress) {
    return <View style={[styles.card, style]}>{children}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    // Liquid Glass: saç teli kenarlık yerine çok hafif gölge. Kenarlık kalıyor
    // ama neredeyse görünmez (`glassBorder`) — kart kağıt zeminden bu ikisiyle
    // birlikte ayrışıyor.
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.glassBorder,
    ...elevation.resting,
    padding: spacing.xl,
  },
  pressed: { backgroundColor: colors.surfaceSunken },
});
