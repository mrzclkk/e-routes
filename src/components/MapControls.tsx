import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, HIT_SLOP_MIN, radius, spacing } from '@/theme';

type Props = {
  onRecenter: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  style?: ViewStyle;
};

/**
 * Harita üstü yüzen kontroller: konuma dön, yakınlaştır, uzaklaştır.
 *
 * Google/Apple Maps'teki sağ kenar yığınının bizim karşılığı. Rota ekranında
 * hem boş durumda hem rota seçiliyken görünür.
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
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.tus, pressed && styles.tusBasili]}
    >
      <MaterialCommunityIcons name={icon} size={20} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  yigin: { gap: spacing.sm },
  tus: {
    width: HIT_SLOP_MIN,
    height: HIT_SLOP_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
  },
  tusBasili: { backgroundColor: colors.surfaceSunken },
});
