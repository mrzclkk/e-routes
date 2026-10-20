import { Text, View } from 'react-native';
import { radius, spacing } from '@/theme';
import { makeStyles } from '@/theme/useTheme';
import { formatDuration } from '@/types';

type Props = {
  seconds: number;
  /** Seçili rota marka yeşili dolu; alternatif beyaz + koyu yazı. */
  selected: boolean;
  /** Yol adı ("O-4 + O-1") ya da "En hızlı" / "Alternatif". */
  label: string;
};

/**
 * Rota üstü süre balonu (V2) — Apple Haritalar'ın "8 dk. En Hızlı" balonu.
 * Harita `Marker` içi: MCI/SF Symbol yok, yalnız düz metin (Google bitmap'e
 * çeviriyor, seçim değişince `key`e yansıtılmalı — bkz. `RouteLayer`).
 */
export default function RouteLabelMarker({ seconds, selected, label }: Props) {
  const styles = useStyles();
  return (
    <View style={[styles.balon, selected ? styles.secili : styles.alternatif]}>
      {/* Harita `Marker`'ı bitmap'e çevriliyor: balonun ölçüsü sabit olmalı.
          Yazı ölçeği açıkken satır yükseklikleri sabit kalıp "6 dk" üstten
          kesiliyordu (denetim D10) — Apple Haritalar da harita etiketlerini
          ölçeklemiyor. */}
      <Text style={[styles.sure, selected && styles.sureSecili]} allowFontScaling={false}>
        {formatDuration(seconds)}
      </Text>
      <Text
        style={[styles.etiket, selected && styles.etiketSecili]}
        allowFontScaling={false}
        numberOfLines={1}
      >
        {label}
      </Text>
      <View style={[styles.uc, selected ? styles.ucSecili : styles.ucAlternatif]} />
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  balon: {
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    minWidth: 64,
  },
  secili: { backgroundColor: c.brandFill },
  alternatif: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  sure: { ...t.headline, fontSize: 15, lineHeight: 18, color: c.ink },
  sureSecili: { color: c.onInk },
  etiket: { ...t.footnote, fontSize: 11, lineHeight: 13, color: c.inkSoft },
  etiketSecili: { color: c.onInk, opacity: 0.85 },
  uc: {
    position: 'absolute',
    bottom: -4,
    width: 8,
    height: 8,
    transform: [{ rotate: '45deg' }],
  },
  ucSecili: { backgroundColor: c.brandFill },
  ucAlternatif: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.line },
}));
