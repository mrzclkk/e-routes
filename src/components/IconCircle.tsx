import { StyleSheet, View } from 'react-native';
import Icon, { type IconName } from '@/components/Icon';
import { colors } from '@/theme';

export type IconCircleTone = 'dc' | 'ac' | 'brand' | 'place' | 'neutral' | 'danger' | 'unknown';

/** Ton → daire zemini. İkon `neutral` dışında beyaz. */
const ZEMIN: Record<IconCircleTone, string> = {
  dc: colors.dc,
  ac: colors.ac,
  brand: colors.brand,
  place: colors.placeIcon,
  neutral: colors.fill,
  danger: colors.danger,
  unknown: colors.inkMuted,
};

/**
 * Renkli dairede ikon — Apple Haritalar sonuç satırlarının sol ikonu (V2).
 *
 * Renk ANLAM taşır: `dc` turuncu yalnız DC şarj, `ac` teal yalnız AC şarj;
 * gidilecek yerler hep `place` (gri) — kullanıcı istasyonla yeri ikondan
 * ayırt ediyor (spec K6).
 */
export default function IconCircle({
  icon,
  tone,
  size = 36,
}: {
  icon: IconName;
  tone: IconCircleTone;
  size?: number;
}) {
  return (
    <View
      style={[
        styles.daire,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: ZEMIN[tone] },
      ]}
    >
      <Icon
        name={icon}
        size={Math.round(size * 0.5)}
        color={tone === 'neutral' ? colors.ink : colors.onInk}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  daire: { alignItems: 'center', justifyContent: 'center' },
});
