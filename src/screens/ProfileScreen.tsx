import { Card, Input, ScreenPlaceholder } from '@/components';
import { StyleSheet, Text } from 'react-native';
import { spacing, type as typeScale } from '@/theme';

export default function ProfileScreen() {
  return (
    <ScreenPlaceholder
      icon="account-outline"
      title="Profil"
      description="Hesabın ve araçların. Aracının batarya kapasitesi ve soket tipi, istasyon önerilerini belirleyecek."
      phase="Faz 2"
    >
      <Card>
        <Text style={styles.cardTitle}>Araç profili</Text>
        <Input
          label="Batarya kapasitesi"
          placeholder="58"
          hint="kWh cinsinden. Aracın ruhsatında veya üretici sayfasında yazar."
          keyboardType="numeric"
          editable={false}
          containerStyle={styles.field}
        />
      </Card>
    </ScreenPlaceholder>
  );
}

const styles = StyleSheet.create({
  cardTitle: { ...typeScale.subtitle, marginBottom: spacing.md },
  field: { opacity: 0.6 },
});
