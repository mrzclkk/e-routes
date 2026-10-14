import { View } from 'react-native';
import Icon, { type IconName } from '@/components/Icon';
import type { Palette } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

export type IconCircleTone = 'dc' | 'ac' | 'brand' | 'place' | 'neutral' | 'danger' | 'unknown';

/** Ton → daire zemini. İkon `neutral` dışında beyaz. */
function zemin(c: Palette): Record<IconCircleTone, string> {
  return {
    dc: c.dc,
    ac: c.ac,
    brand: c.brandFill,
    place: c.placeIcon,
    neutral: c.fill,
    danger: c.danger,
    unknown: c.inkMuted,
  };
}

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
  const styles = useStyles();
  const colors = useColors();
  return (
    <View
      style={[
        styles.daire,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: zemin(colors)[tone] },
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

const useStyles = makeStyles(() => ({
  daire: { alignItems: 'center', justifyContent: 'center' },
}));
