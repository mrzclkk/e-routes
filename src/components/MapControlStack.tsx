import { Fragment } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import GlassSurface from '@/components/Glass';
import Icon, { type IconName } from '@/components/Icon';
import PressableScale from '@/components/PressableScale';
import { HIT_SLOP_MIN, radius } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

export type MapControlItem = {
  icon: IconName;
  accessibilityLabel: string;
  onPress: () => void;
  /** Etkin (ör. konum takibi açık) — ikon marka renginde. */
  active?: boolean;
};

/** Yığının genişliği — konumlandırma hesabı (`MapChrome`) için dışa açık. */
export const MAP_CONTROL_WIDTH = HIT_SLOP_MIN + 4;
/** Tek tuşun yüksekliği. */
export const MAP_CONTROL_ITEM_HEIGHT = HIT_SLOP_MIN + 4;

/**
 * Apple Haritalar'ın sağdaki dikey cam kapsülü (V2): harita modları + konum.
 * Konumu çağıran (`MapChrome`) sayfanın canlı konumuna bağlar; bu bileşen
 * yalnız görünüm.
 */
export default function MapControlStack({
  items,
  style,
  koyu = false,
}: {
  items: MapControlItem[];
  style?: StyleProp<ViewStyle>;
  /** Gece sürüşü: koyu cam + açık ikon (uygulama denetimi 2026-09-28, D3). */
  koyu?: boolean;
}) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <GlassSurface radius={radius.pill} strong koyu={koyu} style={[styles.yigin, style]}>
      {items.map((oge, i) => (
        <Fragment key={oge.accessibilityLabel}>
          {i > 0 ? <View style={styles.ayrac} /> : null}
          <PressableScale
            feedback="icon"
            accessibilityRole="button"
            accessibilityLabel={oge.accessibilityLabel}
            accessibilityState={{ selected: oge.active ?? false }}
            onPress={oge.onPress}
            style={styles.tus}
          >
            <Icon
              name={oge.icon}
              size={20}
              color={oge.active ? colors.brand : koyu ? colors.onInk : colors.ink}
            />
          </PressableScale>
        </Fragment>
      ))}
    </GlassSurface>
  );
}

const useStyles = makeStyles((c) => ({
  yigin: { width: MAP_CONTROL_WIDTH, alignItems: 'center' },
  tus: {
    width: MAP_CONTROL_WIDTH,
    height: MAP_CONTROL_ITEM_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayrac: { width: '60%', height: StyleSheet.hairlineWidth, backgroundColor: c.line },
}));
