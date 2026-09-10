import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, HIT_SLOP_MIN, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  label: string;
  /** Altta küçük açıklama (ör. "yakından uzağa"). */
  hint?: string;
  selected: boolean;
  onPress: () => void;
};

/**
 * Tek seçimli liste satırı — sıralama panelinde kullanılıyor.
 *
 * Çip yerine satır: sıralama seçenekleri "Fiyata göre, düşükten yükseğe" gibi
 * uzun ve yön bilgisi taşıyor. Çipe sığdırmak metni kısaltmayı gerektirirdi;
 * satırda hem ölçüt hem yön tam yazılabiliyor.
 */
export default function OptionRow({ label, hint, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={hint ? `${label}, ${hint}` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.satir, selected && styles.secili, pressed && styles.basili]}
    >
      <View style={styles.metinler}>
        <Text style={[typeScale.body, selected && styles.seciliMetin]}>{label}</Text>
        {hint ? <Text style={typeScale.caption}>{hint}</Text> : null}
      </View>
      {selected ? <MaterialCommunityIcons name="check" size={20} color={colors.brand} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: HIT_SLOP_MIN,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  secili: { borderColor: colors.brand, borderWidth: 2 },
  basili: { backgroundColor: colors.surfaceSunken },
  metinler: { flex: 1, gap: 2 },
  seciliMetin: { fontWeight: '600' },
});
