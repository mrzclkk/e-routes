import { StyleSheet, View, type ViewStyle } from 'react-native';
import PressableScale from '@/components/PressableScale';
import { elevation, radius, spacing } from '@/theme';
import { makeStyles } from '@/theme/useTheme';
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
  const styles = useStyles();
  if (!onPress) {
    return <View style={[styles.card, style]}>{children}</View>;
  }

  return (
    <PressableScale
      feedback="row"
      haptic={false}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={[styles.card, style]}
    >
      {children}
    </PressableScale>
  );
}

const useStyles = makeStyles((c) => ({
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    // Liquid Glass: saç teli kenarlık yerine çok hafif gölge. Kenarlık kalıyor
    // ama neredeyse görünmez (`glassBorder`) — kart kağıt zeminden bu ikisiyle
    // birlikte ayrışıyor.
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: c.glassBorder,
    ...elevation.resting,
    padding: spacing.xl,
  },
}));
