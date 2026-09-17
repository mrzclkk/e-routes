import { StyleSheet, Text, View } from 'react-native';
import Icon, { type IconName } from '@/components/Icon';
import PressableScale from '@/components/PressableScale';
import { colors, spacing, type as typeScale } from '@/theme';

type Tone = 'dc' | 'ac' | 'brand';

const ZEMIN: Record<Tone, string> = {
  dc: colors.dcSoft,
  ac: colors.acSoft,
  brand: colors.brandSoft,
};
const RENK: Record<Tone, string> = { dc: colors.dc, ac: colors.ac, brand: colors.brand };

type Props = {
  icon: IconName;
  label: string;
  /** Etiketin altında marka renkli ikinci satır (Apple "Ev / Ekle"). */
  sublabel?: string;
  tone: Tone;
  onPress: () => void;
};

/** Apple Haritalar "Yerler" dairesi — bizde "Hızlı Bul" kategorileri (V2). */
export default function QuickFindButton({ icon, label, sublabel, tone, onPress }: Props) {
  return (
    <PressableScale
      feedback="icon"
      accessibilityRole="button"
      accessibilityLabel={sublabel ? `${label}, ${sublabel}` : label}
      onPress={onPress}
      style={styles.kap}
    >
      <View style={[styles.daire, { backgroundColor: ZEMIN[tone] }]}>
        <Icon name={icon} size={28} color={RENK[tone]} />
      </View>
      <Text style={styles.etiket} numberOfLines={1}>
        {label}
      </Text>
      {sublabel ? (
        <Text style={styles.altEtiket} numberOfLines={1}>
          {sublabel}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const DAIRE = 64;

const styles = StyleSheet.create({
  kap: { width: DAIRE + spacing.lg, alignItems: 'center', gap: spacing.xs },
  daire: {
    width: DAIRE,
    height: DAIRE,
    borderRadius: DAIRE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  etiket: { ...typeScale.footnote, color: colors.ink, fontWeight: '600' },
  altEtiket: { ...typeScale.footnote, color: colors.brand, marginTop: -spacing.xs },
});
