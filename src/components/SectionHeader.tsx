import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Icon from '@/components/Icon';
import PressableScale from '@/components/PressableScale';
import { dokunmaPayi, spacing } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';

type Props = {
  title: string;
  /** Verilirse başlığın yanında › belirir ve başlık dokunulabilir olur. */
  onPress?: () => void;
  /** Sağda metin eylemi ("Temizle", "Sıfırla"). */
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Apple Haritalar bölüm başlığı: "Son Arananlar ›" (V2). */
export default function SectionHeader({ title, onPress, actionLabel, onAction, style }: Props) {
  const styles = useStyles();
  const { colors, type: typeScale } = useTheme();
  const baslik = (
    <View style={styles.baslik}>
      <Text style={[typeScale.sectionTitle, styles.baslikMetni]} accessibilityRole="header">
        {title}
      </Text>
      {onPress ? (
        <Icon name="chevronRight" size={15} color={colors.inkMuted} weight="bold" />
      ) : null}
    </View>
  );

  return (
    <View style={[styles.satir, style]}>
      {onPress ? (
        <PressableScale
          feedback="row"
          haptic={false}
          accessibilityRole="button"
          accessibilityLabel={`${title}, tümünü gör`}
          onPress={onPress}
          style={styles.daralabilir}
        >
          {baslik}
        </PressableScale>
      ) : (
        baslik
      )}
      {actionLabel && onAction ? (
        <PressableScale
          feedback="icon"
          haptic={false}
          accessibilityRole="button"
          onPress={onAction}
          // Metin ~22 yüksekliğinde; dokunma alanı platform alt sınırına tamamlanır.
          hitSlop={dokunmaPayi(22)}
        >
          <Text style={styles.eylem}>{actionLabel}</Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
  },
  // Büyük yazıda başlık sert kesilmesin, iki satıra sarsın (denetim D10).
  baslik: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 1 },
  daralabilir: { flexShrink: 1 },
  baslikMetni: { flexShrink: 1 },
  eylem: { ...t.body, color: c.brand },
}));
