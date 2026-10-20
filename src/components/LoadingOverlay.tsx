import { ActivityIndicator, Text, View } from 'react-native';
import GlassSurface from '@/components/Glass';
import { radius, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

type Props = {
  /** Görünür mü. `false` ise hiç render edilmiyor. */
  visible: boolean;
  /** Spinner'ın altındaki kısa metin. Verilmezse yalnız spinner. */
  label?: string;
};

/**
 * Ekranın TAM ORTASINDA yüzen Liquid Glass yükleniyor göstergesi.
 *
 * Eskiden her ekran kendi çözümünü yazıyordu; RouteScreen'inki `top: spacing.lg`
 * ile Dynamic Island'ın hemen altına denk geliyordu (kullanıcı: "yükleniyor
 * yazısı adanın olduğu yerde"). Artık tek bileşen, tek yer: dikey+yatay
 * ortalı, buzlu cam hap, Apple'ın "spinner + tek satır" deseni.
 */
export default function LoadingOverlay({ visible, label }: Props) {
  const styles = useStyles();
  const colors = useColors();
  if (!visible) return null;
  return (
    <View style={styles.katman} pointerEvents="none">
      <GlassSurface radius={radius.xl} strong style={styles.hap}>
        <ActivityIndicator color={colors.ink} />
        {label ? <Text style={styles.metin}>{label}</Text> : null}
      </GlassSurface>
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  katman: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hap: {
    minWidth: 132,
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
  },
  metin: { ...t.small, color: c.ink },
}));
