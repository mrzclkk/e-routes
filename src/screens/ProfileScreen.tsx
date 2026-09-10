import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Badge, Button, Card } from '@/components';
import { useAuth, useVehicles } from '@/hooks';
import { CONNECTOR_INFO, type Vehicle } from '@/types';
import { colors, HIT_SLOP_MIN, radius, spacing, TAB_BAR_KAPLAMA, type as typeScale } from '@/theme';

function AracKarti({ vehicle, onPress }: { vehicle: Vehicle; onPress: () => void }) {
  return (
    <Card onPress={onPress} accessibilityLabel={`${vehicle.make} ${vehicle.model}, düzenle`}>
      <View style={styles.aracUst}>
        <View style={styles.aracAd}>
          <Text style={typeScale.subtitle}>
            {vehicle.make} {vehicle.model}
          </Text>
          <Text style={typeScale.small}>{vehicle.batteryCapacityKwh} kWh batarya</Text>
        </View>
        <Text style={typeScale.data}>{vehicle.maxChargePowerKw} kW</Text>
      </View>
      <View style={styles.soketler}>
        {/* Turuncu rozet DC demek, süs değil — soketin akım tipi renge karar
            veriyor (bkz. kararlar.md, "DC / AC renk kodu"). */}
        {vehicle.connectorTypes.map((soket) => (
          <Badge key={soket} label={soket} tone={CONNECTOR_INFO[soket].current} />
        ))}
      </View>
    </Card>
  );
}

export default function ProfileScreen() {
  const navigation = useNavigation();
  const { user, profile } = useAuth();
  const { vehicles, loading, error } = useVehicles();

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.baslik}>
          <View style={styles.baslikSatiri}>
            {/* Ad iki yerde duruyor: Firestore profili (asıl) ve Auth kaydı
                (çevrimdışı açılışta elimizde olan). Profil birkaç yüz ms sonra
                geldiği için ikisi de yoksa nötr bir başlık gösteriyoruz. */}
            <Text style={[typeScale.display, styles.baslikMetni]} numberOfLines={1}>
              {profile?.displayName || user?.displayName || 'Profil'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ayarlar"
              hitSlop={8}
              onPress={() => navigation.navigate('Settings')}
              style={({ pressed }) => [styles.ayarlarTus, pressed && styles.ayarlarTusBasili]}
            >
              <MaterialCommunityIcons name="cog-outline" size={26} color={colors.ink} />
            </Pressable>
          </View>
          <Text style={typeScale.bodySoft}>{user?.email}</Text>
        </View>

        <View style={styles.bolum}>
          <Text style={typeScale.title}>Araçların</Text>
          {loading ? (
            // Sahte katmanda liste anında hazırdı; Firestore'da değil. Bu
            // olmadan kullanıcı, araçları varken bir an "hiç araç yok"
            // yazısını görüyor.
            <ActivityIndicator color={colors.inkSoft} style={styles.yukleniyor} />
          ) : vehicles.length === 0 ? (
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
          {error ? <Text style={styles.hata}>{error}</Text> : null}
          <Button
            label={vehicles.length === 0 ? 'İlk aracını ekle' : 'Araç ekle'}
            block
            onPress={() => navigation.navigate('VehicleForm', {})}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    // Sekme çubuğu artık `position: 'absolute'` — bu boşluk olmadan içerik
    // çubuğun arkasında kalıyor.
    paddingBottom: TAB_BAR_KAPLAMA + spacing.lg,
    gap: spacing.xxl,
    flexGrow: 1,
  },
  baslik: { gap: spacing.xs },
  baslikSatiri: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  baslikMetni: { flex: 1 },
  ayarlarTus: {
    width: HIT_SLOP_MIN,
    height: HIT_SLOP_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  ayarlarTusBasili: { backgroundColor: colors.surfaceSunken },
  bolum: { gap: spacing.xl },
  aracUst: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  aracAd: { flex: 1, gap: 2 },
  soketler: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  bosAciklama: { ...typeScale.small, marginTop: spacing.xs },
  yukleniyor: { alignSelf: 'flex-start', paddingVertical: spacing.lg },
  hata: { ...typeScale.small, color: colors.danger },
});
