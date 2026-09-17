import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  children: ReactNode;
  /** Kartın altındaki gri açıklama. */
  footer?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * Apple inset gruplu liste kartı (V2) — beyaz, yuvarlak, içinde `ListRow`'lar.
 *
 * İlk satıra `first` geçer ki üstünde ayraç çizilmesin; ayraçları satırlar
 * kendisi çiziyor (ikon genişliği kadar içeriden başlaması için).
 */
export default function ListSection({ children, footer, style }: Props) {
  // Önce geçerli öğeleri süz, sonra sıraya göre `first` ver — dışarıdaki bir
  // değişkeni `map` içinde değiştirmek React Compiler'ın saflık kuralına takılıyor.
  const satirlar = Children.toArray(children)
    .filter(isValidElement)
    .map((cocuk, i) =>
      cloneElement(cocuk as ReactElement<{ first?: boolean }>, { first: i === 0 }),
    );

  return (
    <View style={style}>
      <View style={styles.kart}>{satirlar}</View>
      {footer ? <Text style={styles.dipnot}>{footer}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kart: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  dipnot: {
    ...typeScale.footnote,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
});
