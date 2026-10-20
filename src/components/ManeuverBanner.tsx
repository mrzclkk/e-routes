import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { NextManeuver } from '@/types';
import { formatDistance } from '@/utils/geo';
import { maneuverIcon, yonMetni } from '@/utils/maneuver';
import { elevation, radius, spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

type Props = {
  maneuver: NextManeuver | null;
  /** Sıradakinin ardındaki manevra — "sonra ..." satırı. Yoksa satır çizilmez. */
  following?: NextManeuver | null;
  offRoute: boolean;
  /** Sapma sonrası rota yeniden hesaplanıyor — uyarının alt satırı bunu söyler. */
  rerouting?: boolean;
  /** Yeniden hesaplama denemeleri tükendi: artık sürücünün yola dönmesi gerek. */
  rerouteGaveUp?: boolean;
  /** Sürüş rotanın dışında başladı (`toRoute`): rotaya dik uzaklık, metre. */
  toRouteMeters?: number | null;
};

/** `< YAKIN_M` → "Şimdi sağa"; üstünde "300 m sonra sağa" (spec §3.3). */
const YAKIN_M = 30;

/**
 * Üstteki koyu manevra kutusu. `offRoute` iken kırmızı uyarıya döner.
 * `maneuver` null ise (steps yok / arrived) NavScreen bunu hiç render etmez.
 * Ara durağa yaklaşırken `type: 'arrive'` gelir → "N m sonra durak".
 * İkon + yön eşlemesi saf `@/utils/maneuver` içinde (test edilebilir).
 */
/** Manevra oku boyutu (spec: sürüş kartı, direksiyon başında bir bakışta okunmalı). */
const OK_BOYUTU = 44;

export default function ManeuverBanner({
  maneuver,
  following,
  offRoute,
  rerouting,
  rerouteGaveUp,
  toRouteMeters,
}: Props) {
  const styles = useStyles();
  const colors = useColors();
  if (offRoute) {
    return (
      <View style={[styles.kutu, styles.uyari]}>
        <View style={styles.satir}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={OK_BOYUTU}
            color={colors.onInk}
          />
          <View style={styles.metin}>
            <Text style={styles.mesafe}>Rotadan çıktın</Text>
            <Text style={styles.sokak}>
              {rerouteGaveUp
                ? 'Rotaya geri dön'
                : rerouting
                  ? 'Rota yeniden hesaplanıyor…'
                  : 'Yeni rota aranıyor'}
            </Text>
          </View>
        </View>
      </View>
    );
  }
  if (toRouteMeters != null) {
    // Hata değil (kırmızı yok): sürücü otoparktan/yan yoldan rotaya çıkıyor.
    return (
      <View style={styles.kutu}>
        <View style={styles.satir}>
          <MaterialCommunityIcons name="map-marker-path" size={OK_BOYUTU} color={colors.onInk} />
          <View style={styles.metin}>
            <Text style={styles.mesafe}>Rotaya git</Text>
            <Text style={styles.sokak}>{`${formatDistance(toRouteMeters)} ötede`}</Text>
          </View>
        </View>
      </View>
    );
  }
  if (!maneuver) return null;

  const yon = yonMetni(maneuver.modifier, maneuver.type);
  const ikon = maneuverIcon(maneuver.type, maneuver.modifier);
  const mesafeMetni =
    maneuver.distanceMeters < YAKIN_M
      ? `Şimdi ${yon}`
      : `${formatDistance(maneuver.distanceMeters)} sonra ${yon}`;

  return (
    <View style={styles.kutu}>
      <View style={styles.satir}>
        <MaterialCommunityIcons name={ikon} size={OK_BOYUTU} color={colors.onInk} />
        <View style={styles.metin}>
          {/* `largeTitle` uzun manevralarda ("1,2 km sonra keskin sola")
            bandın genişliğini aşıp ORTADAN kırpıyordu ("...sonra s…") —
            sürüşte dönüş yönünü GÖSTERMEMEK güvenlik sorunu. Kırpmak yerine
            küçültüyoruz: tek satır kalıyor, tam metin hep okunuyor. */}
          <Text style={styles.mesafe} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
            {mesafeMetni}
          </Text>
          {/* İsimsiz yolda satır hiç çizilmez: eski "Düz devam" yedeği
              "174 m sonra sağa"nın altında sürücüye ters yön söylüyordu. */}
          {maneuver.streetName ? (
            <Text
              style={styles.sokak}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {maneuver.streetName}
            </Text>
          ) : null}
        </View>
      </View>
      {following ? <SonraSatiri manevra={following} /> : null}
    </View>
  );
}

/**
 * "sonra ↰ sola — Orman Yolu". Arka arkaya kavşaklarda sürücünün ilk dönüşü
 * yaparken ikincisine şerit tutması gerekiyor; tek manevra gösterince dönüş
 * kaçıyor. Mesafe YOK: ikincil bilgi, bandı şişirmemeli.
 */
function SonraSatiri({ manevra }: { manevra: NextManeuver }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.sonra}>
      <MaterialCommunityIcons
        name={maneuverIcon(manevra.type, manevra.modifier)}
        size={16}
        color={colors.onInk}
      />
      <Text style={styles.sonraMetin} numberOfLines={1}>
        sonra {yonMetni(manevra.modifier, manevra.type)}
        {manevra.streetName ? ` — ${manevra.streetName}` : ''}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  /**
   * Liquid Glass kuralının BİLİNÇLİ istisnası: bu bant haritanın üstünde
   * yüzüyor ama cam değil, koyu ve düz. Direksiyon başında bir bakışta
   * okunması cam estetiğinden önce gelir — buzlu bir yüzeyin altından geçen
   * yol/POI renkleri metnin kontrastını sürekli değiştirirdi. Apple da sürüş
   * ekranında opak koyu bant kullanıyor.
   */
  kutu: {
    backgroundColor: c.inkSurface,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...elevation.lifted,
  },
  satir: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  uyari: { backgroundColor: c.dangerFill },
  metin: { flex: 1 },
  mesafe: { ...t.largeTitle, color: c.onInk },
  // 80% beyaz: sokak adı ikincil bilgi, mesafenin/yönün önüne geçmemeli.
  sokak: { ...t.headline, color: c.onInk, opacity: 0.8 },
  sonra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.onInk,
    opacity: 0.6,
  },
  sonraMetin: { ...t.footnote, color: c.onInk, flex: 1 },
}));
