import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import GlassSurface from '@/components/Glass';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  originLabel: string;
  destinationLabel: string;
  onEditOrigin: () => void;
  onEditDestination: () => void;
  onSwap: () => void;
};

/**
 * Google Maps'teki "Konumunuz / hedef" iki satırlık paneli.
 *
 * Satırlara dokununca ilgili arama açılır (ekran yönetir); ⇅ takas eder.
 * Salt sunum — arama alanı `RouteScreen`'de koşullu render ediliyor.
 */
export default function DestinationBar({
  originLabel,
  destinationLabel,
  onEditOrigin,
  onEditDestination,
  onSwap,
}: Props) {
  return (
    <GlassSurface radius={radius.lg} strong style={styles.kart}>
      <View style={styles.satirlar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Başlangıç: ${originLabel}. Değiştir.`}
          onPress={onEditOrigin}
          style={styles.satir}
        >
          <View style={styles.halka} />
          <Text style={typeScale.body} numberOfLines={1}>
            {originLabel}
          </Text>
        </Pressable>
        <View style={styles.cizgi} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Varış: ${destinationLabel}. Değiştir.`}
          onPress={onEditDestination}
          style={styles.satir}
        >
          <MaterialCommunityIcons name="map-marker" size={16} color={colors.dc} />
          <Text style={typeScale.body} numberOfLines={1}>
            {destinationLabel}
          </Text>
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Başlangıç ve varışı değiştir"
        onPress={onSwap}
        hitSlop={8}
        style={styles.takas}
      >
        <MaterialCommunityIcons name="swap-vertical" size={20} color={colors.inkSoft} />
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  // Yalnız yerleşim — zemin, kenarlık, yuvarlaklık, gölge `GlassSurface`'te.
  kart: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  satirlar: { flex: 1 },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  halka: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.inkMuted,
  },
  cizgi: { height: 1, backgroundColor: colors.line },
  takas: { paddingLeft: spacing.md },
});
