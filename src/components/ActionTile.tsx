import { StyleSheet, Text } from 'react-native';
import Icon, { type IconName } from '@/components/Icon';
import PressableScale from '@/components/PressableScale';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  icon: IconName;
  label: string;
  onPress: () => void;
  /** `primary`: marka dolu (Yol tarifi); `secondary`: marka tonlu. */
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  accessibilityLabel?: string;
  /**
   * Dört karo yan yana (rota varken: Yol tarifi, Durağa ekle, Haritalarda aç, Puan
   * ver): karo ~86 pt, 13 pt "Haritalarda" sığmayıp kelimenin ortasından
   * bölünüyordu ("Haritalard / a aç", 2026-10-18 tarama). Kompakt: 12 pt yazı +
   * dar yan boşluk.
   */
  kompakt?: boolean;
};

/**
 * Yer kartındaki eşit genişlikli eylem karosu (V2) — Apple Haritalar'da
 * "🚗 8 dk." / "Ara" / "Web Sitesi". Yan yana üç tane, `flex: 1`.
 */
export default function ActionTile({
  icon,
  label,
  onPress,
  variant = 'secondary',
  disabled = false,
  accessibilityLabel,
  kompakt = false,
}: Props) {
  const birincil = variant === 'primary';
  const renk = birincil ? colors.onInk : colors.brand;
  return (
    <PressableScale
      feedback="tile"
      haptic={birincil}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.karo,
        kompakt && styles.karoKompakt,
        birincil ? styles.birincil : styles.ikincil,
        disabled && styles.pasif,
      ]}
    >
      <Icon name={icon} size={20} color={renk} />
      {/* İki satıra kadar sarar: büyük yazıda "Haritalarda aç" tek satıra
          sığmıyor ve "Haritalarda…" diye kesiliyordu (denetim D10). */}
      <Text
        style={[styles.etiket, kompakt && styles.etiketKompakt, { color: renk }]}
        numberOfLines={2}
        maxFontSizeMultiplier={1.3}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  karo: {
    flex: 1,
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderCurve: 'continuous',
  },
  karoKompakt: { paddingHorizontal: spacing.xs },
  birincil: { backgroundColor: colors.brand },
  ikincil: { backgroundColor: colors.tintSoft },
  pasif: { opacity: 0.45 },
  etiket: { ...typeScale.footnote, fontWeight: '600' },
  etiketKompakt: { fontSize: 12, lineHeight: 16 },
});
