import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Card } from '@/components';
import { colors, spacing, type as typeScale } from '@/theme';

/** Faz 7'de alternatif rota kartları burada listelenecek. */
export default function RouteSelectScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.description}>
        Başlangıç ve varış noktasını girdiğinde alternatif rotalar burada kart olarak listelenecek;
        seçtiğin rota haritada vurgulanacak.
      </Text>
      <Badge label="Faz 7" />
      <Card>
        <View style={styles.routeRow}>
          <View style={styles.routeMain}>
            <Text style={typeScale.subtitle}>Örnek rota</Text>
            <Text style={typeScale.small}>E-5 üzerinden</Text>
          </View>
          <View style={styles.routeMeta}>
            <Text style={typeScale.data}>2 sa 14 dk</Text>
            <Text style={styles.distance}>168 km</Text>
          </View>
        </View>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.xl,
    gap: spacing.lg,
    backgroundColor: colors.paper,
    flexGrow: 1,
  },
  description: { ...typeScale.bodySoft, maxWidth: 340 },
  routeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  routeMain: { flex: 1, gap: 2 },
  routeMeta: { alignItems: 'flex-end', gap: 2 },
  distance: { ...typeScale.caption, color: colors.inkSoft },
});
