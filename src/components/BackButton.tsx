import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, HIT_SLOP_MIN, radius, spacing } from '@/theme';

type Props = {
  /** Verilmezse `navigation.goBack()`. Onay isteyen ekranlar (NavScreen) kendi
   *  handler'ını geçer. */
  onPress?: () => void;
  /** Varsayılan sol-üst konumu ezmek için (ör. bir başlık satırının içinde). */
  style?: ViewStyle;
};

/**
 * Alt ekranların (StationDetail, VehicleForm, Register, NavScreen) sol üstünde
 * yüzen tutarlı geri tuşu. Ana ekranlarda (sekmeler, Login) yok.
 *
 * Görsel dil `MapControls`'un tuşuyla aynı. Kendi güvenli-alan boşluğunu
 * kendisi bırakır; `style` verilirse mutlak konum devre dışı kalır.
 */
export default function BackButton({ onPress, style }: Props) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const geri = onPress ?? (() => navigation.goBack());

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Geri"
      onPress={geri}
      hitSlop={8}
      style={({ pressed }) => [
        styles.tus,
        style ?? {
          position: 'absolute',
          top: insets.top + spacing.sm,
          left: spacing.lg,
          zIndex: 10,
        },
        pressed && styles.basili,
      ]}
    >
      <MaterialCommunityIcons name="chevron-left" size={24} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
  basili: { backgroundColor: colors.surfaceSunken },
});
