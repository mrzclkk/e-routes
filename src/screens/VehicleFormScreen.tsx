import { useLayoutEffect, useState } from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Button, ChipSelect, Input } from '@/components';
import { useVehicles } from '@/hooks';
import { CONNECTOR_TYPES, type ConnectorType } from '@/types';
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
  const { vehicles, addVehicle, updateVehicle, removeVehicle, busy, error } = useVehicles();

  const duzenlenen = vehicles.find((v) => v.id === route.params?.vehicleId);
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
    const h: Record<string, string> = {};
    if (!marka.trim()) h.marka = 'Marka gerekli.';
    if (!model.trim()) h.model = 'Model gerekli.';

    const kwh = sayiOku(batarya);
    if (!batarya.trim()) h.batarya = 'Batarya kapasitesi gerekli.';
    else if (!Number.isFinite(kwh) || kwh <= 0) h.batarya = 'Sayı olarak yaz, örneğin 58.';
    else if (kwh > 250) h.batarya = 'Bu değer fazla görünüyor. kWh cinsinden mi yazdın?';

    const kw = sayiOku(maksGuc);
    if (!maksGuc.trim()) h.maksGuc = 'Maksimum şarj gücü gerekli.';
    else if (!Number.isFinite(kw) || kw <= 0) h.maksGuc = 'Sayı olarak yaz, örneğin 150.';
    else if (kw > 400) h.maksGuc = 'Bu değer fazla görünüyor. kW cinsinden mi yazdın?';

    if (soketler.length === 0) h.soketler = 'En az bir soket tipi seç.';

    setHatalar(h);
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
