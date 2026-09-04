import { useRoute, type RouteProp } from '@react-navigation/native';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Badge, Card } from '@/components';
import type { RootStackParamList } from '@/navigation/types';
import { colors, spacing, type as typeScale } from '@/theme';

/**
 * Sekmelerin üstüne açılan alt sayfa. İçeriği Faz 6'da dolacak; şu an sadece
 * stack navigasyonunun çalıştığını ve parametrenin geldiğini gösteriyor.
 */
export default function StationDetailScreen() {
  const route = useRoute<RouteProp<RootStackParamList, 'StationDetail'>>();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.description}>
        Güç, fiyat, soket tipi ve sayısı, adres, haritada önizleme, canlı konuma uzaklık ve
        kullanıcı puanları burada olacak.
      </Text>
      <Badge label="Faz 6" />
      <Card>
        <Text style={typeScale.small}>Bu ekrana gelen parametre</Text>
        <Text style={styles.param}>stationId: {route.params.stationId}</Text>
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
  param: { ...typeScale.data, marginTop: spacing.xs },
});
