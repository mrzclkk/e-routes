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
import { useVehicles } from '@/gecici/GeciciAuthProvider';
import { SOKET_TIPLERI, type SoketTipi } from '@/gecici/sozlesme';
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
  const { vehicles, add, update, remove, loading } = useVehicles();

  const duzenlenen = vehicles.find((v) => v.id === route.params?.vehicleId);
  const duzenlemeMi = Boolean(duzenlenen);

  const [marka, setMarka] = useState(duzenlenen?.marka ?? '');
  const [model, setModel] = useState(duzenlenen?.model ?? '');
  const [batarya, setBatarya] = useState(duzenlenen ? String(duzenlenen.bataryaKwh) : '');
  const [maksGuc, setMaksGuc] = useState(duzenlenen ? String(duzenlenen.maksSarjGucuKw) : '');
  const [soketler, setSoketler] = useState<SoketTipi[]>(duzenlenen?.soketTipleri ?? []);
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
      marka: marka.trim(),
      model: model.trim(),
      bataryaKwh: sayiOku(batarya),
      maksSarjGucuKw: sayiOku(maksGuc),
      soketTipleri: soketler,
    };
    if (duzenlenen) {
      await update(duzenlenen.id, veri);
    } else {
      await add(veri);
    }
    navigation.goBack();
  };

  const sil = () => {
    if (!duzenlenen) return;
    Alert.alert('Aracı sil', `${duzenlenen.marka} ${duzenlenen.model} silinsin mi?`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          await remove(duzenlenen.id);
          navigation.goBack();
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
          options={SOKET_TIPLERI}
          selected={soketler}
          onChange={setSoketler}
          error={hatalar.soketler}
        />

        <Button
          label={duzenlemeMi ? 'Değişiklikleri kaydet' : 'Aracı kaydet'}
          size="lg"
          block
          loading={loading}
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
  ikili: { flexDirection: 'row', gap: spacing.md },
  yarim: { flex: 1 },
  sil: { marginTop: spacing.xs },
});
