import { StyleSheet, Text, View } from 'react-native';
import Icon from '@/components/Icon';
import PressableScale from '@/components/PressableScale';
import { spacing } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';
import type { ReactNode } from 'react';

type Props = {
  title: string;
  /** Başlığı özel çizmek için (ör. arama eşleşmesi kalın). `title` yine erişilebilirlik adıdır. */
  titleNode?: ReactNode;
  subtitle?: string;
  /** Solda ikon (genelde `IconCircle`). */
  leading?: ReactNode;
  /** Sağda özel öğe (anahtar, yuvarlak tuş, kW). `value`/`chevron`/`checked` ile birlikte kullanılabilir. */
  trailing?: ReactNode;
  /** Sağda gri değer ("3", "Sürüş"). */
  value?: string;
  chevron?: boolean;
  checked?: boolean;
  /** Kırmızı başlık — "Hesabı sil", "Çıkış yap". */
  destructive?: boolean;
  /** Bağlantı rengi başlık — "+ Durak Ekle". */
  tint?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** `ListSection` verir: ilk satırın üstünde ayraç yok. */
  first?: boolean;
  /** Başlık tek satır mı (liste), çok satır mı (açıklama). */
  titleLines?: number;
  /**
   * Başlık kendi genişliğinde kalsın, `trailing` kalan alanın TAMAMINI alsın.
   * Varsayılan (`flex: 1`) başlık ile sağ öğe satırı yarı yarıya bölüyor; giriş
   * satırlarında bu uzun bir e-postayı kesiyordu (`ListInputRow` kullanıyor).
   */
  titleFit?: boolean;
  /** Gece sürüşü: açık metin + koyu ayraç. `ListSection koyu` kendiliğinden verir. */
  koyu?: boolean;
};

/**
 * Apple inset gruplu liste satırı (V2). Dokunulabiliyorsa `PressableScale`
 * (satır türü: hafif küçülme, titreşim yok — listede art arda dokunuluyor).
 */
export default function ListRow({
  title,
  titleNode,
  subtitle,
  leading,
  trailing,
  value,
  chevron = false,
  checked = false,
  destructive = false,
  tint = false,
  onPress,
  accessibilityLabel,
  first = false,
  titleLines = 1,
  titleFit = false,
  koyu = false,
}: Props) {
  const styles = useStyles();
  const { colors, type: typeScale } = useTheme();
  const icerik = (
    <View style={styles.satir}>
      {leading ? <View style={styles.onde}>{leading}</View> : null}
      <View style={styles.govde}>
        {/* Ayraç metnin başladığı yerden: önde ikon varsa ikonun sağından (Apple). */}
        {first ? null : <View style={[styles.ayrac, koyu && styles.ayracKoyu]} />}
        <View
          style={[
            styles.metin,
            value ? styles.metinOncelikli : titleFit ? styles.metinIcerik : styles.metinEsnek,
          ]}
        >
          {titleNode ?? (
            <Text
              style={[
                typeScale.body,
                // Yıkıcı/bağlantı renkleri koyuda da kendi anlamını koruyor.
                koyu && styles.baslikKoyu,
                destructive && styles.yikici,
                tint && styles.renkli,
              ]}
              numberOfLines={titleLines}
            >
              {title}
            </Text>
          )}
          {subtitle ? (
            <Text style={[typeScale.subheadline, koyu && styles.altMetinKoyu]} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {value ? (
          <Text style={[styles.deger, koyu && styles.altMetinKoyu]} numberOfLines={1}>
            {value}
          </Text>
        ) : null}
        {trailing}
        {checked ? <Icon name="checkmark" size={17} color={colors.brand} weight="bold" /> : null}
        {chevron ? (
          <Icon
            name="chevronRight"
            size={14}
            color={koyu ? colors.onInkSoft : colors.inkMuted}
            weight="bold"
          />
        ) : null}
      </View>
    </View>
  );

  if (!onPress) return icerik;

  return (
    <PressableScale
      feedback="row"
      haptic={false}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={checked ? { checked } : undefined}
      onPress={onPress}
    >
      {icerik}
    </PressableScale>
  );
}

const useStyles = makeStyles((c, t) => ({
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.lg,
    minHeight: 52,
  },
  onde: { marginRight: spacing.md },
  govde: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'stretch',
    paddingRight: spacing.lg,
    paddingVertical: spacing.sm + 2,
  },
  ayrac: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: c.line,
  },
  metin: { gap: 2 },
  metinEsnek: { flex: 1 },
  // Değer varken başlık önce yerini alır, uzun değer kırpılır ("Varsayılan
  // ar… Tesla Model Y RWD" yerine "Varsayılan araç  Tesla Model…"). `flex: 1`
  // burada OLMAMALI: RN'de taban genişliği 0 yapıyor, başlık yine eziliyor.
  metinOncelikli: { flexShrink: 0, maxWidth: '65%' },
  // Başlık içeriği kadar; çok uzunsa en fazla %55 (sonra `titleLines` kadar sarar).
  metinIcerik: { flexShrink: 1, maxWidth: '55%' },
  deger: {
    ...t.body,
    color: c.inkSoft,
    flexGrow: 1,
    flexShrink: 1,
    textAlign: 'right',
  },
  yikici: { color: c.danger },
  renkli: { color: c.brand },
  ayracKoyu: { backgroundColor: c.separatorDark },
  baslikKoyu: { color: c.onInk },
  altMetinKoyu: { color: c.onInkSoft },
}));
