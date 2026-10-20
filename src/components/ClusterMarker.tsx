import { memo } from 'react';
import { Text, View } from 'react-native';
import { formatClusterCount } from '@/utils/format';
import { radius, spacing } from '@/theme';
import { makeStyles } from '@/theme/useTheme';

/** Çap sayı kademesine göre (spec K7). */
function cap(count: number): number {
  if (count < 10) return 34;
  if (count < 100) return 40;
  if (count < 1000) return 46;
  return 52;
}

/**
 * İstasyon kümesi / il balonu (V2, spec K7) — marka yeşili daire + beyaz
 * sayı. Renk bilinçli olarak DC/AC değil: karışık bir kümeyi turuncuya
 * boyamak "hepsi DC" yalanı olur.
 *
 * Google marker'ı bitmap'e çeviriyor — çağıran `key`'e sayıyı katmalı ve
 * `HaritaPini` içinde kullanmalı (bkz. `StationLayer`).
 */
/** `React.memo`: `StationMarker`'daki aynı gerekçe — harita her yeniden
 * render olduğunda bu küme pin'inin yeniden hesaplanmasına gerek yok. */
function ClusterMarker({ count, label }: { count: number; label?: string }) {
  const styles = useStyles();
  const d = cap(count);
  return (
    <View style={styles.kap}>
      <View style={[styles.daire, { width: d, height: d, borderRadius: d / 2 }]}>
        <Text style={styles.sayi}>{formatClusterCount(count)}</Text>
      </View>
      {label ? (
        <Text style={styles.etiket} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  kap: { alignItems: 'center' },
  // Gölge YOK: `shadow*`, harita marker'ı bitmap'e çevrilirken dairenin
  // sınırlarını aşıp haritada saydam köşeli bir kare gibi görünüyordu
  // (kullanıcı gerçek cihazda bildirdi, `StationMarker`le aynı sebep).
  daire: {
    backgroundColor: c.brandFill,
    borderWidth: 2,
    borderColor: c.onInk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sayi: { ...t.data, fontSize: 15, lineHeight: 18, fontWeight: '700', color: c.onInk },
  // Zemin VAR: `StationMarker`deki aynı okunurluk düzeltmesi — altta duran
  // harita etiketiyle (bina/yol adı) çakışınca metin metnin içinden geçip
  // okunmaz oluyordu.
  etiket: {
    ...t.footnote,
    fontWeight: '600',
    color: c.ink,
    marginTop: 2,
    maxWidth: 120,
    backgroundColor: c.surface,
    paddingHorizontal: spacing.xs,
    paddingVertical: 1,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
}));

export default memo(ClusterMarker);
