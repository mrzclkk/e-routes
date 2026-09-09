import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { colors, HIT_SLOP_MIN, radius } from '@/theme';

type Props = {
  /** Verilmezse `navigation.goBack()`. Onay isteyen ekranlar (NavScreen) ya da
   *  aramadan çıkış (SearchField) kendi handler'ını geçer. */
  onPress?: () => void;
  style?: ViewStyle;
};

/**
 * Alt ekranların (StationDetail, VehicleForm, Register, NavScreen) ve odaklı
 * arama kutusunun geri tuşu. Ana ekranlarda (sekmeler, Login) yok.
 *
 * Görsel dil `MapControls`'un tuşuyla aynı. Konumlandırma çağıranın işi —
 * bileşen düz akış-içi bir buton; hiçbir şeyin üstüne binmez.
 */
export default function BackButton({ onPress, style }: Props) {
  const navigation = useNavigation();
  const geri = onPress ?? (() => navigation.goBack());

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Geri"
      onPress={geri}
      hitSlop={8}
      style={({ pressed }) => [styles.tus, style, pressed && styles.basili]}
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
