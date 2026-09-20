import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { NextManeuver } from '@/types';
import { formatDistance } from '@/utils/geo';
import { maneuverIcon, yonMetni } from '@/utils/maneuver';
import { colors, elevation, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  maneuver: NextManeuver | null;
  offRoute: boolean;
};

/** `< YAKIN_M` → "Şimdi sağa"; üstünde "300 m sonra sağa" (spec §3.3). */
const YAKIN_M = 30;

/**
 * Üstteki koyu manevra kutusu. `offRoute` iken kırmızı uyarıya döner.
 * `maneuver` null ise (steps yok / arrived) NavScreen bunu hiç render etmez.
 * İkon + yön eşlemesi saf `@/utils/maneuver` içinde (test edilebilir).
 */
/** Manevra oku boyutu (spec: sürüş kartı, direksiyon başında bir bakışta okunmalı). */
const OK_BOYUTU = 44;

export default function ManeuverBanner({ maneuver, offRoute }: Props) {
  if (offRoute) {
    return (
      <View style={[styles.kutu, styles.uyari]}>
        <MaterialCommunityIcons name="alert-circle-outline" size={OK_BOYUTU} color={colors.onInk} />
        <View style={styles.metin}>
          <Text style={styles.mesafe}>Rotadan çıktın</Text>
          <Text style={styles.sokak}>Rotaya geri dön</Text>
        </View>
      </View>
    );
  }
  if (!maneuver) return null;

  const yon = yonMetni(maneuver.modifier);
  const ikon = maneuverIcon(maneuver.type, maneuver.modifier);
  const mesafeMetni =
    maneuver.distanceMeters < YAKIN_M
      ? `Şimdi ${yon}`
      : `${formatDistance(maneuver.distanceMeters)} sonra ${yon}`;

  return (
    <View style={styles.kutu}>
      <MaterialCommunityIcons name={ikon} size={OK_BOYUTU} color={colors.onInk} />
      <View style={styles.metin}>
        {/* `largeTitle` uzun manevralarda ("1,2 km sonra keskin sola")
            bandın genişliğini aşıp ORTADAN kırpıyordu ("...sonra s…") —
            sürüşte dönüş yönünü GÖSTERMEMEK güvenlik sorunu. Kırpmak yerine
            küçültüyoruz: tek satır kalıyor, tam metin hep okunuyor. */}
        <Text style={styles.mesafe} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {mesafeMetni}
        </Text>
        <Text style={styles.sokak} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {maneuver.streetName || 'Düz devam'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /**
   * Liquid Glass kuralının BİLİNÇLİ istisnası: bu bant haritanın üstünde
   * yüzüyor ama cam değil, koyu ve düz. Direksiyon başında bir bakışta
   * okunması cam estetiğinden önce gelir — buzlu bir yüzeyin altından geçen
   * yol/POI renkleri metnin kontrastını sürekli değiştirirdi. Apple da sürüş
   * ekranında opak koyu bant kullanıyor.
   */
  kutu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.ink,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...elevation.lifted,
  },
  uyari: { backgroundColor: colors.danger },
  metin: { flex: 1 },
  mesafe: { ...typeScale.largeTitle, color: colors.onInk },
  // 80% beyaz: sokak adı ikincil bilgi, mesafenin/yönün önüne geçmemeli.
  sokak: { ...typeScale.headline, color: colors.onInk, opacity: 0.8 },
});
