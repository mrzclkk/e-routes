import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import CircleButton from '@/components/CircleButton';
import { HIT_SLOP_MIN, spacing, type as typeScale } from '@/theme';
import type { ReactNode } from 'react';

type Props = {
  title: string;
  subtitle?: string;
  /**
   * `large`: solda büyük başlık ("Yol Tarifi", "Tercihler").
   * `centered`: ortada başlık + alt başlık (yer/istasyon kartı).
   */
  layout: 'large' | 'centered';
  /** Verilirse sağda ✕. */
  onClose?: () => void;
  /** `centered` düzende solda yuvarlak tuş (ör. paylaş). */
  leading?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Apple Haritalar sayfa başlığı (V2). */
export default function SheetHeader({ title, subtitle, layout, onClose, leading, style }: Props) {
  const kapat = onClose ? (
    <CircleButton icon="close" accessibilityLabel="Kapat" onPress={onClose} size={36} />
  ) : null;

  if (layout === 'large') {
    return (
      <View style={[styles.satir, style]}>
        <View style={styles.buyukMetin}>
          <Text style={typeScale.largeTitle} accessibilityRole="header" numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? <Text style={typeScale.subheadline}>{subtitle}</Text> : null}
        </View>
        {kapat}
      </View>
    );
  }

  return (
    <View style={[styles.satir, style]}>
      <View style={styles.yan}>{leading}</View>
      <View style={styles.ortaMetin}>
        <Text
          style={[typeScale.headline, styles.ortali, styles.ortaBaslik]}
          accessibilityRole="header"
          numberOfLines={2}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={[typeScale.subheadline, styles.ortali]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={[styles.yan, styles.sag]}>{kapat}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  buyukMetin: { flex: 1 },
  yan: { width: HIT_SLOP_MIN, alignItems: 'flex-start' },
  sag: { alignItems: 'flex-end' },
  ortaMetin: { flex: 1, alignItems: 'center' },
  ortali: { textAlign: 'center' },
  ortaBaslik: { fontSize: 20, lineHeight: 25, fontWeight: '700' },
});
