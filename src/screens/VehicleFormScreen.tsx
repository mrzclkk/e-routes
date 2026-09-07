import { useLayoutEffect, useState } from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import {
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button, ChipSelect, Input } from '@/components';
import { useVehicles } from '@/hooks';
import { CONNECTOR_TYPES, validateVehicle, type Vehicle, type ConnectorType } from '@/types';
import type { RootStackParamList } from '@/navigation/types';
import { colors, spacing, type as typeScale } from '@/theme';

/**
 * Hem ekleme hem düzenleme ekranı. `vehicleId` geldiyse düzenleme, gelmediyse
 * ekleme -- iki ayrı ekran yazmak yerine tek ekran, çünkü alanlar birebir aynı
 * ve ikisinin ayrı yaşaması iki yerde bakım demek.
 */
export default function VehicleFormScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'VehicleForm'>>();
  const { vehicles, loading, error } = useVehicles();
  const vehicleId = route.params?.vehicleId;
  const vehicle = vehicles.find((v) => v.id === vehicleId);
  if (vehicleId && loading) return <ActivityIndicator color={colors.ink} />;
  if (vehicleId && !vehicle)
    return (
      <View style={styles.content}>
        <Text>{error ?? 'Araç bulunamadı. Silinmiş olabilir.'}</Text>
        <Button label="Geri dön" onPress={() => navigation.goBack()} />
      </View>
    );
  return <VehicleEditor key={vehicleId ?? 'new'} duzenlenen={vehicle} />;
}

function VehicleEditor({ duzenlenen }: { duzenlenen: Vehicle | undefined }) {
  const navigation = useNavigation();
  const { addVehicle, updateVehicle, removeVehicle, busy, error } = useVehicles();

  const duzenlemeMi = Boolean(duzenlenen);

  const [marka, setMarka] = useState(duzenlenen?.make ?? '');
  const [model, setModel] = useState(duzenlenen?.model ?? '');
  const [batarya, setBatarya] = useState(duzenlenen ? String(duzenlenen.batteryCapacityKwh) : '');
  const [maksGuc, setMaksGuc] = useState(duzenlenen ? String(duzenlenen.maxChargePowerKw) : '');
  const [soketler, setSoketler] = useState<ConnectorType[]>(duzenlenen?.connectorTypes ?? []);
  const [hatalar, setHatalar] = useState<Record<string, string>>({});

  useLayoutEffect(() => {
    navigation.setOptions({ title: duzenlemeMi ? 'Aracı düzenle' : 'Araç ekle' });
  }, [navigation, duzenlemeMi]);

  const sayiOku = (deger: string) => Number(deger.replace(',', '.'));

  const dogrula = () => {
    const h = validateVehicle({
      make: marka,
      model,
      batteryCapacityKwh: sayiOku(batarya),
      maxChargePowerKw: sayiOku(maksGuc),
      connectorTypes: soketler,
    });
    setHatalar({
      marka: h.make ?? '',
      model: h.model ?? '',
      batarya: h.batteryCapacityKwh ?? '',
      maksGuc: h.maxChargePowerKw ?? '',
      soketler: h.connectorTypes ?? '',
    });
    return Object.keys(h).length === 0;
  };

  const kaydet = async () => {
    if (!dogrula()) return;
    const veri = {
      make: marka.trim(),
      model: model.trim(),
      batteryCapacityKwh: sayiOku(batarya),
      maxChargePowerKw: sayiOku(maksGuc),
      connectorTypes: soketler,
    };
    // Hook hata fırlatmıyor, `false` dönüyor. Başarısızsa ekranda kalıyoruz ki
    // kullanıcı `error` mesajını görsün ve girdiği veriyi kaybetmesin.
    const oldu = duzenlenen ? await updateVehicle(duzenlenen.id, veri) : await addVehicle(veri);
    if (oldu) navigation.goBack();
  };

  const sil = () => {
    if (!duzenlenen) return;
    Alert.alert('Aracı sil', `${duzenlenen.make} ${duzenlenen.model} silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          if (await removeVehicle(duzenlenen.id)) navigation.goBack();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 96 : 0}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.giris}>
          Bu bilgiler, sana hangi istasyonların uyduğunu ve şarjın ne kadar süreceğini belirleyecek.
        </Text>

        <View style={styles.ikili}>
          <Input
            label="Marka"
            value={marka}
            onChangeText={setMarka}
            placeholder="Togg"
            error={hatalar.marka}
            containerStyle={styles.yarim}
          />
          <Input
            label="Model"
            value={model}
            onChangeText={setModel}
            placeholder="T10X"
            error={hatalar.model}
            containerStyle={styles.yarim}
          />
        </View>

        <Input
          label="Batarya kapasitesi"
          value={batarya}
          onChangeText={setBatarya}
          placeholder="58"
          keyboardType="decimal-pad"
          hint="kWh cinsinden. Aracın ruhsatında veya üretici sayfasında yazar."
          error={hatalar.batarya}
        />

        <Input
          label="Maksimum şarj gücü"
          value={maksGuc}
          onChangeText={setMaksGuc}
          placeholder="150"
          keyboardType="decimal-pad"
          hint="kW cinsinden. Aracın kabul edebileceği en yüksek güç."
          error={hatalar.maksGuc}
        />

        <ChipSelect
          label="Soket tipleri"
          options={CONNECTOR_TYPES}
          selected={soketler}
          onChange={setSoketler}
          error={hatalar.soketler}
        />

        {error ? <Text style={styles.hata}>{error}</Text> : null}

        <Button
          label={duzenlemeMi ? 'Değişiklikleri kaydet' : 'Aracı kaydet'}
          size="lg"
          block
          loading={busy}
          onPress={kaydet}
        />

        {duzenlemeMi ? (
          <Button label="Aracı sil" variant="quiet" block onPress={sil} style={styles.sil} />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.paper },
  content: {
    padding: spacing.xl,
    gap: spacing.lg,
    flexGrow: 1,
  },
  giris: { ...typeScale.bodySoft, maxWidth: 340 },
  hata: { ...typeScale.small, color: colors.danger },
  ikili: { flexDirection: 'row', gap: spacing.md },
  yarim: { flex: 1 },
  sil: { marginTop: spacing.xs },
});
