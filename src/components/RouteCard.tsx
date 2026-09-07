import { Pressable, StyleSheet, Text } from 'react-native';
import Badge from '@/components/Badge';
import { formatDuration, type Route } from '@/types';
import { formatDistance } from '@/utils/geo';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  route: Route;
  selected: boolean;
  /** Listedeki ilk rota — Google'ın en hızlı bulduğu. */
  fastest: boolean;
  onPress: (routeId: string) => void;
};

/**
 * Bir rota alternatifi.
 *
 * Süre en büyük yazı: kullanıcı rotalar arasında önce süreye bakıyor,
 * mesafe ikincil. Seçili kart kenarlıkla belli oluyor — gölge yok, çünkü
 * tasarım kuralımız kartlarda gölge kullanmıyor (kararlar.md, Faz 1).
 */
export default function RouteCard({ route, selected, fastest, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${formatDuration(route.durationSeconds)}, ${formatDistance(route.distanceMeters)}${fastest ? ', en hızlı' : ''}`}
      onPress={() => onPress(route.id)}
      style={({ pressed }) => [
        styles.kart,
        selected && styles.secili,
        pressed && !selected && styles.basili,
      ]}
    >
      <Text style={styles.sure}>{formatDuration(route.durationSeconds)}</Text>
      <Text style={typeScale.small}>{formatDistance(route.distanceMeters)}</Text>
      {fastest ? <Badge label="En hızlı" /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kart: {
    minWidth: 132,
    gap: spacing.xs,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  secili: { borderColor: colors.brand, borderWidth: 2 },
  basili: { backgroundColor: colors.surfaceSunken },
  sure: { ...typeScale.data, fontSize: 22, lineHeight: 26 },
});
