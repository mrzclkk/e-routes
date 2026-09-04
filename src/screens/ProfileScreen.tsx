import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card } from '@/components';
import { useAuth, useVehicles } from '@/gecici/GeciciAuthProvider';
import type { Vehicle } from '@/gecici/sozlesme';
import { colors, spacing, type as typeScale } from '@/theme';

function AracKarti({ vehicle, onPress }: { vehicle: Vehicle; onPress: () => void }) {
  return (
    <Card onPress={onPress} accessibilityLabel={`${vehicle.marka} ${vehicle.model}, düzenle`}>
      <View style={styles.aracUst}>
        <View style={styles.aracAd}>
          <Text style={typeScale.subtitle}>
            {vehicle.marka} {vehicle.model}
          </Text>
          <Text style={typeScale.small}>{vehicle.bataryaKwh} kWh batarya</Text>
        </View>
        <Text style={typeScale.data}>{vehicle.maksSarjGucuKw} kW</Text>
      </View>
      <View style={styles.soketler}>
        {vehicle.soketTipleri.map((soket) => (
          <Badge key={soket} label={soket} />
        ))}
      </View>
    </Card>
  );
}

export default function ProfileScreen() {
  const navigation = useNavigation();
  const { user, signOut } = useAuth();
  const { vehicles } = useVehicles();

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.baslik}>
          <Text style={typeScale.display}>{user?.displayName ?? 'Profil'}</Text>
          <Text style={typeScale.bodySoft}>{user?.email}</Text>
        </View>

        <View style={styles.bolum}>
          <Text style={typeScale.title}>Araçların</Text>
          {vehicles.length === 0 ? (
            <Card>
              <Text style={typeScale.body}>Henüz araç eklemedin.</Text>
              <Text style={styles.bosAciklama}>
                Aracının batarya kapasitesi ve soket tipi, sana hangi istasyonların uyduğunu
                belirleyecek.
              </Text>
            </Card>
          ) : (
            vehicles.map((vehicle) => (
              <AracKarti
                key={vehicle.id}
                vehicle={vehicle}
                onPress={() => navigation.navigate('VehicleForm', { vehicleId: vehicle.id })}
              />
            ))
          )}
          <Button
            label={vehicles.length === 0 ? 'İlk aracını ekle' : 'Araç ekle'}
            block
            onPress={() => navigation.navigate('VehicleForm', {})}
          />
        </View>

        <Button
          label="Çıkış yap"
          variant="secondary"
          block
          onPress={signOut}
          style={styles.cikis}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
    gap: spacing.xxl,
    flexGrow: 1,
  },
  baslik: { gap: spacing.xs },
  bolum: { gap: spacing.md },
  aracUst: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  aracAd: { flex: 1, gap: 2 },
  soketler: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  bosAciklama: { ...typeScale.small, marginTop: spacing.xs },
  cikis: { marginTop: 'auto' },
});
