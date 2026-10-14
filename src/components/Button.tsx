import { ActivityIndicator, Text, View, type ViewStyle } from 'react-native';
import PressableScale from '@/components/PressableScale';
import { HIT_SLOP_MIN, radius, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

/** `destructive`: geri alınamaz ya da oturumu bitiren eylem ("Navigasyonu bitir"). */
type Variant = 'primary' | 'secondary' | 'quiet' | 'destructive';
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
  const styles = useStyles();
  const colors = useColors();
  const isInactive = disabled || loading;
  const dolu = variant === 'primary' || variant === 'destructive';

  return (
    <PressableScale
      // V2: basılı geri bildirimi ölçek + solma + haptic (spec K8). Birincil
      // eylem hafif, yıkıcı eylem orta titreşir; ikincil/sessiz yalnız animasyon.
      feedback={variant === 'destructive' ? 'critical' : 'tile'}
      haptic={dolu}
      accessibilityRole="button"
      accessibilityState={{ disabled: isInactive, busy: loading }}
      disabled={isInactive}
      onPress={onPress}
      style={[
        styles.base,
        styles[`size_${size}`],
        styles[`variant_${variant}`],
        block && styles.block,
        isInactive && styles.inactive,
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator
            size="small"
            color={dolu ? colors.onInk : colors.ink}
            style={styles.spinner}
          />
        ) : null}
        <Text style={[styles.label, styles[`label_${variant}`], styles[`label_${size}`]]}>
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

const useStyles = makeStyles((c, t) => ({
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

  variant_primary: { backgroundColor: c.brandFill },
  // V2 Apple dili: ikincil = gri tonlu dolgu (çerçevesiz), sessiz = marka tonlu
  // dolgu + marka rengi metin (Apple Haritalar "Adımlar" düğmesi). İkisi de
  // dolgulu kalıyor — bare renkli metin tıklanabilir görünmüyordu (2026-09-10).
  variant_secondary: { backgroundColor: c.fill },
  variant_quiet: { backgroundColor: c.tintSoft },
  variant_destructive: { backgroundColor: c.dangerFill },

  inactive: { opacity: 0.45 },

  // `textAlign` şart: iki satıra sarılan etiketlerde (ör. "Kullanıcıyı
  // engelle") bu olmadan ikinci satır sola yaslı kalıp hap butonun ortasında
  // kaymış görünüyor (2026-09-15, gerçek cihazda görüldü).
  label: { ...t.subtitle, textAlign: 'center' },
  label_md: { fontSize: 16 },
  label_lg: { fontSize: 18 },
  label_primary: { color: c.onInk },
  label_secondary: { color: c.ink },
  label_quiet: { color: c.brand },
  label_destructive: { color: c.onInk },
}));
