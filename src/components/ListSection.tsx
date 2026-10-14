import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, spacing } from '@/theme';
import { makeStyles } from '@/theme/useTheme';

type Props = {
  children: ReactNode;
  /** Kartın altındaki gri açıklama. */
  footer?: string;
  style?: StyleProp<ViewStyle>;
  /**
   * Gece sürüşü: koyu kart + açık metin. Satırlara (`ListRow koyu`) kendiliğinden
   * geçer. Beyaz kart koyu cam sayfanın üstünde göz alıyordu (kullanıcı bildirdi).
   * Yalnız `NavScreen` veriyor; vermeyen çağıranlar değişmez.
   */
  koyu?: boolean;
};

/**
 * Apple inset gruplu liste kartı (V2) — beyaz, yuvarlak, içinde `ListRow`'lar.
 *
 * İlk satıra `first` geçer ki üstünde ayraç çizilmesin; ayraçları satırlar
 * kendisi çiziyor (ikon genişliği kadar içeriden başlaması için).
 */
export default function ListSection({ children, footer, style, koyu = false }: Props) {
  const styles = useStyles();
  // Önce geçerli öğeleri süz, sonra sıraya göre `first` ver — dışarıdaki bir
  // değişkeni `map` içinde değiştirmek React Compiler'ın saflık kuralına takılıyor.
  // `koyu` yalnız açıkken geçiyor: `ListRow` dışı çocuklara fazladan prop gitmesin.
  const satirlar = Children.toArray(children)
    .filter(isValidElement)
    .map((cocuk, i) =>
      cloneElement(
        cocuk as ReactElement<{ first?: boolean; koyu?: boolean }>,
        koyu ? { first: i === 0, koyu } : { first: i === 0 },
      ),
    );

  return (
    <View style={style}>
      <View style={[styles.kart, koyu && styles.kartKoyu]}>{satirlar}</View>
      {footer ? <Text style={[styles.dipnot, koyu && styles.dipnotKoyu]}>{footer}</Text> : null}
    </View>
  );
}

/**
 * Sanal listede (`FlatList`) kartın BİR satırlık dilimi. `ListSection` bütün
 * satırları tek kartta monte eder — binlerce satırlı listede (İstanbul 3.334
 * istasyon) bu, hepsini aynı anda çizmek demek. Sanal listede her satır kendi
 * dilimini çizer: ilk dilim üst, son dilim alt köşeleri yuvarlar; yan yana
 * gelince tek kart görünür. `first`'ü satıra (ayraç için) çağıran verir.
 */
export function ListSectionItem({
  first,
  last,
  children,
}: {
  first: boolean;
  last: boolean;
  children: ReactNode;
}) {
  const styles = useStyles();
  return (
    <View style={[styles.dilim, first && styles.dilimUst, last && styles.dilimAlt]}>
      {children}
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  dilim: { backgroundColor: c.surface },
  // Kırpma yalnız köşeli dilimlerde — basma ölçeği/ripple köşeden taşmasın;
  // aradaki yüzlerce satırda gereksiz kırpma katmanı açılmıyor.
  dilimUst: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  dilimAlt: {
    borderBottomLeftRadius: radius.lg,
    borderBottomRightRadius: radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  kart: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  kartKoyu: { backgroundColor: c.surfaceDark },
  dipnot: {
    ...t.footnote,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  dipnotKoyu: { color: c.onInkSoft },
}));
