import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, HIT_SLOP_MIN, radius, spacing, type as typeScale } from '@/theme';

type Props<T extends string> = {
  label: string;
  options: readonly T[];
  selected: readonly T[];
  onChange: (next: T[]) => void;
  /** Tek seçim mi, çoklu mu. Varsayılan çoklu. */
  single?: boolean;
  /**
   * Çipte gösterilecek metin. Verilmezse değerin kendisi yazılır.
   *
   * Değerler İngilizce tanımlayıcı, gösterim Türkçe olduğu için gerekli:
   * `'distance'` seçeneği ekranda "Mesafeye göre" görünmeli.
   */
  labels?: Partial<Record<T, string>>;
  error?: string;
};

/**
 * Seçenek sayısı az ve hepsi bir bakışta görülebiliyorsa (soket tipleri,
 * sıralama ölçütü) açılır liste yerine çip. Kullanıcı neyi seçebileceğini
 * dokunmadan görüyor; açılır listede bir dokunuş fazla harcanıyor.
 */
export default function ChipSelect<T extends string>({
  label,
  options,
  selected,
  onChange,
  single = false,
  labels,
  error,
}: Props<T>) {
  const toggle = (option: T) => {
    if (single) {
      onChange([option]);
      return;
    }
    onChange(
      selected.includes(option) ? selected.filter((s) => s !== option) : [...selected, option],
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {options.map((option) => {
          const active = selected.includes(option);
          return (
            <Pressable
              key={option}
              accessibilityRole={single ? 'radio' : 'checkbox'}
              accessibilityState={{ checked: active }}
              accessibilityLabel={labels?.[option] ?? option}
              onPress={() => toggle(option)}
              style={({ pressed }) => [
                styles.chip,
                active && styles.chipActive,
                pressed && !active && styles.chipPressed,
              ]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {labels?.[option] ?? option}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { ...typeScale.small, color: colors.ink, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: HIT_SLOP_MIN - 8,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipPressed: { backgroundColor: colors.surfaceSunken },
  chipText: { ...typeScale.small, color: colors.ink },
  chipTextActive: { color: colors.onInk, fontWeight: '600' },
  error: { ...typeScale.caption, color: colors.danger },
});
