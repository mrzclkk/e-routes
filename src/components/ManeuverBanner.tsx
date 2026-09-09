import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { NextManeuver } from '@/types';
import { formatDistance } from '@/utils/geo';
import { maneuverIcon, yonMetni } from '@/utils/maneuver';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  maneuver: NextManeuver | null;
  offRoute: boolean;
};

/** `< YAKIN_M` → "Şimdi sağa"; üstünde "300 m sonra sağa" (spec §3.3). */
const YAKIN_M = 30;

/**
 * Üstteki mint manevra kutusu. `offRoute` iken kırmızı uyarıya döner.
 * `maneuver` null ise (steps yok / arrived) NavScreen bunu hiç render etmez.
 * İkon + yön eşlemesi saf `@/utils/maneuver` içinde (test edilebilir).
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

  const yon = yonMetni(maneuver.modifier);
  const ikon = maneuverIcon(maneuver.type, maneuver.modifier);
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
