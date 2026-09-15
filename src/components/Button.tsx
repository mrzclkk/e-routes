import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { colors, HIT_SLOP_MIN, radius, spacing, type as typeScale } from '@/theme';

type Variant = 'primary' | 'secondary' | 'quiet';
type Size = 'md' | 'lg';

type Props = {
  /** Buton üzerindeki yazı. Ne olacağını söyle ("Rotayı oluştur"), "Gönder" deme. */
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  /** Satırın tamamını kaplasın mı (form altı, ekran altı eylemler). */
  block?: boolean;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
};

export default function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  block = false,
  disabled = false,
  loading = false,
  style,
}: Props) {
  const isInactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isInactive, busy: loading }}
      disabled={isInactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[`size_${size}`],
        styles[`variant_${variant}`],
        block && styles.block,
        // Basılı geri bildirimi: dolgu butonu koyulaşır, diğerleri zemin kazanır.
        pressed && styles[`pressed_${variant}`],
        isInactive && styles.inactive,
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator
            size="small"
            color={variant === 'primary' ? colors.onInk : colors.ink}
            style={styles.spinner}
          />
        ) : null}
        <Text style={[styles.label, styles[`label_${variant}`], styles[`label_${size}`]]}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    // Arama kutuları, çipler ve barlar tam yuvarlakken paylaşılan Button hâlâ
    // radius.md'ydi -- uygulamadaki neredeyse tek köşeli dikdörtgen kalmıştı.
    borderRadius: radius.pill,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: 'transparent',
    alignSelf: 'flex-start',
  },
  block: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center' },
  spinner: { marginRight: spacing.sm },

  // Araçta tek elle kullanılıyor: dokunma hedefi 44pt'nin altına inmiyor.
  size_md: { minHeight: HIT_SLOP_MIN + 4, paddingHorizontal: spacing.lg },
  size_lg: { minHeight: 52, paddingHorizontal: spacing.xl },

  variant_primary: { backgroundColor: colors.brand },
  variant_secondary: { backgroundColor: colors.surface, borderColor: colors.line },
  // `quiet` artık "görünmez metin" değil: yumuşak Liquid Glass hap. Bare
  // renkli metin kullanıcıya buton gibi gelmiyordu ("tıklanabilir mi belli
  // değil", 2026-09-10). secondary beyaz + çerçeve, quiet ise çukur gri
  // dolgu — üçüncül eylem ama yine de belirgin bir hedef.
  variant_quiet: { backgroundColor: colors.surfaceSunken },

  pressed_primary: { backgroundColor: colors.brandPressed },
  pressed_secondary: { backgroundColor: colors.surfaceSunken },
  pressed_quiet: { backgroundColor: colors.line },

  inactive: { opacity: 0.45 },

  // `textAlign` şart: iki satıra sarılan etiketlerde (ör. "Kullanıcıyı
  // engelle") bu olmadan ikinci satır sola yaslı kalıp hap butonun ortasında
  // kaymış görünüyor (2026-09-15, gerçek cihazda görüldü).
  label: { ...typeScale.subtitle, textAlign: 'center' },
  label_md: { fontSize: 16 },
  label_lg: { fontSize: 18 },
  label_primary: { color: colors.onInk },
  label_secondary: { color: colors.ink },
  label_quiet: { color: colors.ink },
});
