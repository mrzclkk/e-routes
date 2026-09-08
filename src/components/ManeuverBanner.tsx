import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { NextManeuver } from '@/types';
import { formatDistance } from '@/utils/geo';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  maneuver: NextManeuver | null;
  offRoute: boolean;
};

/** Küçük eşleme yeter; bilinmeyen → düz ok. */
const IKON: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  left: 'arrow-left-top',
  right: 'arrow-right-top',
  'slight left': 'arrow-top-left',
  'slight right': 'arrow-top-right',
  'sharp left': 'arrow-left-bottom',
  'sharp right': 'arrow-right-bottom',
  straight: 'arrow-up',
  uturn: 'arrow-u-left-top',
};

const YON: Record<string, string> = {
  left: 'sola',
  right: 'sağa',
  'slight left': 'hafif sola',
  'slight right': 'hafif sağa',
  'sharp left': 'keskin sola',
  'sharp right': 'keskin sağa',
  straight: 'düz',
  uturn: 'geri dön',
};

const YAKIN_M = 30;

/**
 * Üstteki mint manevra kutusu. `offRoute` iken kırmızı uyarıya döner.
 * `maneuver` null ise (steps yok / arrived) NavScreen bunu hiç render etmez.
 */
export default function ManeuverBanner({ maneuver, offRoute }: Props) {
  if (offRoute) {
    return (
      <View style={[styles.kutu, styles.uyari]}>
        <MaterialCommunityIcons name="alert-circle-outline" size={26} color={colors.onInk} />
        <View style={styles.metin}>
          <Text style={styles.baslik}>Rotadan çıktın</Text>
          <Text style={styles.alt}>Rotaya geri dön</Text>
        </View>
      </View>
    );
  }
  if (!maneuver) return null;

  const anahtar = maneuver.modifier ?? 'straight';
  const yon = YON[anahtar] ?? 'düz';
  const ikon = IKON[anahtar] ?? 'arrow-up';
  const altMetin =
    maneuver.distanceMeters < YAKIN_M
      ? `Şimdi ${yon}`
      : `${formatDistance(maneuver.distanceMeters)} sonra ${yon}`;

  return (
    <View style={styles.kutu}>
      <MaterialCommunityIcons name={ikon} size={30} color={colors.onInk} />
      <View style={styles.metin}>
        <Text style={styles.baslik} numberOfLines={1}>
          {maneuver.streetName || 'Düz devam'}
        </Text>
        <Text style={styles.alt}>{altMetin}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kutu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.brand,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  uyari: { backgroundColor: colors.danger },
  metin: { flex: 1 },
  baslik: { ...typeScale.subtitle, color: colors.onInk, fontWeight: '700' },
  alt: { ...typeScale.small, color: colors.onInk },
});
