import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Icon from '@/components/Icon';
import PressableScale from '@/components/PressableScale';
import { colors, dokunmaPayi, spacing, type as typeScale } from '@/theme';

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
  const baslik = (
    <View style={styles.baslik}>
      <Text style={typeScale.title2} accessibilityRole="header">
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

const styles = StyleSheet.create({
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.xl,
    paddingBottom: spacing.sm,
  },
  baslik: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  eylem: { ...typeScale.body, color: colors.brand },
});
