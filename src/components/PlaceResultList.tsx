import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { PlaceKind, PlaceResult } from '@/services';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  results: PlaceResult[];
  loading: boolean;
  error: string | null;
  onSelect: (place: PlaceResult) => void;
};

const IKON: Record<PlaceKind, keyof typeof MaterialCommunityIcons.glyphMap> = {
  city: 'city-variant-outline',
  district: 'map-marker-radius-outline',
  address: 'map-marker-outline',
  charging: 'ev-station',
  fuel: 'gas-station-outline',
  food: 'silverware-fork-knife',
  poi: 'storefront-outline',
};

/**
 * Yer araması sonuç listesi — Apple Maps deseni: tam genişlik, kart kenarı
 * yok, satır arası ince ayraç, türe göre yuvarlak ikon çipi. `RouteScreen`
 * tam ekran kullanıyor; ileride `MapScreen` de aynı bileşeni alabilir.
 */
export default function PlaceResultList({ results, loading, error, onSelect }: Props) {
  if (loading && results.length === 0) {
    return (
      <View style={styles.ortala}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }
  if (error) {
    return (
      <View style={styles.ortala}>
        <Text style={styles.hata}>{error}</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.liste}
      data={results}
      keyExtractor={(yer) => yer.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ItemSeparatorComponent={() => <View style={styles.ayrac} />}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.address ? `${item.name}, ${item.address}` : item.name}
          onPress={() => onSelect(item)}
          style={({ pressed }) => [styles.satir, pressed && styles.satirBasili]}
        >
          <View style={styles.ikonCip}>
            <MaterialCommunityIcons
              name={IKON[item.kind ?? 'poi']}
              size={20}
              color={colors.inkSoft}
            />
          </View>
          <View style={styles.metin}>
            <Text style={typeScale.body} numberOfLines={1}>
              {item.name}
            </Text>
            {item.address ? (
              <Text style={styles.adres} numberOfLines={1}>
                {item.address}
              </Text>
            ) : null}
          </View>
        </Pressable>
      )}
    />
  );
}

const CIP = 44;

const styles = StyleSheet.create({
  liste: { flex: 1 },
  ortala: { paddingVertical: spacing.xxl, alignItems: 'center' },
  hata: { ...typeScale.small, color: colors.danger },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  satirBasili: { backgroundColor: colors.surfaceSunken },
  ikonCip: {
    width: CIP,
    height: CIP,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metin: { flex: 1, gap: 2 },
  adres: { ...typeScale.caption, color: colors.inkMuted },
  // Ayraç ikon çipinin sağından başlıyor (Apple deseni).
  ayrac: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
    marginLeft: spacing.lg + CIP + spacing.md,
  },
});
