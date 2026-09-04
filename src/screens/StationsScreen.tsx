import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, ScreenPlaceholder } from '@/components';
import { colors, spacing, type as typeScale } from '@/theme';

/**
 * Tasarım dilinin örneği: gerçek liste satırı Faz 5'te gelecek, ama rozet
 * renginin (turuncu = DC) ve hizalı rakamların nasıl duracağını şimdiden
 * görmek, sonraki fazlarda tutarlılığı kolaylaştırıyor. Veriler uydurma.
 */
function StationRowPreview() {
  return (
    <View style={styles.row}>
      <View style={styles.rowMain}>
        <Text style={typeScale.subtitle}>Beylikdüzü Migros AVM</Text>
        <Text style={typeScale.small}>İstanbul · Beylikdüzü</Text>
      </View>
      <View style={styles.rowMeta}>
        <Badge label="DC" tone="dc" />
        <Text style={typeScale.data}>180 kW</Text>
        <Text style={styles.distance}>4,2 km</Text>
      </View>
    </View>
  );
}

export default function StationsScreen() {
  const navigation = useNavigation();

  return (
    <ScreenPlaceholder
      icon="ev-station"
      title="İstasyonlar"
      description="Haritadan bağımsız istasyon listesi. İl ve ilçeye göre süz, mesafeye veya fiyata göre sırala."
      phase="Faz 5"
    >
      <Card>
        <StationRowPreview />
      </Card>
      <Button
        label="Örnek istasyon detayını aç"
        variant="secondary"
        onPress={() => navigation.navigate('StationDetail', { stationId: 'ornek-1' })}
      />
    </ScreenPlaceholder>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  rowMain: { flex: 1, gap: 2 },
  rowMeta: { alignItems: 'flex-end', gap: spacing.xs },
  distance: { ...typeScale.caption, color: colors.inkSoft },
});
