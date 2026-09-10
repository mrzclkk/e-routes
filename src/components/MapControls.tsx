import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import GlassSurface from '@/components/Glass';
import { colors, HIT_SLOP_MIN, radius, spacing } from '@/theme';

type Props = {
  onRecenter: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * Harita üstü yüzen kontroller: konuma dön, yakınlaştır, uzaklaştır.
 *
 * Google/Apple Maps'teki sağ kenar yığınının bizim karşılığı. Rota ekranında
 * hem boş durumda hem rota seçiliyken görünür. Her tuş bir Liquid Glass pill —
 * haritanın üstünde yüzdüğü için.
 */
export default function MapControls({ onRecenter, onZoomIn, onZoomOut, style }: Props) {
  return (
    <View style={[styles.yigin, style]}>
      <Tus icon="crosshairs-gps" label="Konumuma dön" onPress={onRecenter} />
      <Tus icon="plus" label="Yakınlaştır" onPress={onZoomIn} />
      <Tus icon="minus" label="Uzaklaştır" onPress={onZoomOut} />
    </View>
  );
}

function Tus({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <GlassSurface radius={radius.pill} strong style={styles.tus}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        hitSlop={8}
        style={({ pressed }) => [styles.hit, pressed && styles.basili]}
      >
        <MaterialCommunityIcons name={icon} size={20} color={colors.ink} />
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  yigin: { gap: spacing.sm },
  tus: { width: HIT_SLOP_MIN, height: HIT_SLOP_MIN },
  hit: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  basili: { backgroundColor: colors.surfaceSunken },
});
