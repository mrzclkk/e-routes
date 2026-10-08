import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, type as typeScale } from '@/theme';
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

const styles = StyleSheet.create({
  balon: {
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    minWidth: 64,
  },
  secili: { backgroundColor: colors.brand },
  alternatif: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  sure: { ...typeScale.headline, fontSize: 15, lineHeight: 18, color: colors.ink },
  sureSecili: { color: colors.onInk },
  etiket: { ...typeScale.footnote, fontSize: 11, lineHeight: 13, color: colors.inkSoft },
  etiketSecili: { color: colors.onInk, opacity: 0.85 },
  uc: {
    position: 'absolute',
    bottom: -4,
    width: 8,
    height: 8,
    transform: [{ rotate: '45deg' }],
  },
  ucSecili: { backgroundColor: colors.brand },
  ucAlternatif: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
});
