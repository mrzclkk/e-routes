import { useState } from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { BackButton, Button, Card, ChipSelect, Input, VehiclePicker } from '@/components';
import { useVehicles } from '@/hooks';
import { VEHICLE_CATALOG, type VehicleModel } from '@/data/vehicleCatalog';
import { CONNECTOR_TYPES, validateVehicle, type Vehicle, type ConnectorType } from '@/types';
import type { RootStackParamList } from '@/navigation/types';
import { colors, HIT_SLOP_MIN, radius, spacing, type as typeScale } from '@/theme';

/**
 * Hem ekleme hem düzenleme ekranı. `vehicleId` geldiyse düzenleme, gelmediyse
 * ekleme -- iki ayrı ekran yazmak yerine tek ekran, çünkü alanlar birebir aynı
 * ve ikisinin ayrı yaşaması iki yerde bakım demek.
 *
 * Marka/model artık serbest metin DEĞİL: `VehiclePicker` ile katalogdan
 * seçiliyor, seçilince batarya/güç/soket alanları otomatik doluyor
 * (`src/data/vehicleCatalog.ts`). Bu değerler ölçülmedi, üreticinin genel
 * verisi — bu yüzden otomatik dolsa da alanlar KİLİTLENMİYOR, kullanıcı
 * kendi aracının donanım seviyesine göre düzeltebiliyor. Katalogda olmayan
 * bir araç için "Listede yok, elle gir" eski serbest metin akışına dönüyor.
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
      <View style={styles.flex}>
        <SafeAreaView edges={['top']} style={styles.hdr}>
          <BackButton />
        </SafeAreaView>
        <View style={styles.content}>
          <Text style={typeScale.body}>{error ?? 'Araç bulunamadı. Silinmiş olabilir.'}</Text>
          <Button label="Geri dön" onPress={() => navigation.goBack()} />
        </View>
      </View>
    );
  return <VehicleEditor key={vehicleId ?? 'new'} duzenlenen={vehicle} />;
}

/** Bir mod: henüz seçim yapılmadı / katalogdan seçildi / serbest girildi. */
type Mod = 'secilecek' | 'ozet' | 'elle';

function VehicleEditor({ duzenlenen }: { duzenlenen: Vehicle | undefined }) {
  const navigation = useNavigation();
  const { addVehicle, updateVehicle, removeVehicle, busy, error } = useVehicles();

  const duzenlemeMi = Boolean(duzenlenen);

  // Düzenlenen araç katalogla birebir eşleşiyorsa özet görünümünden başla;
  // eşleşmiyorsa (katalog eklenmeden önce kaydedilmiş ya da elle girilmiş bir
  // araçsa) doğrudan serbest alanlarla aç -- kullanıcının yazdığı değerleri
  // bir eşleşme aramasıyla kaybetmeyelim.
  const eslesenKatalogKaydi = duzenlenen
    ? (VEHICLE_CATALOG.find((v) => v.make === duzenlenen.make && v.model === duzenlenen.model) ??
      null)
    : null;

  const [mod, setMod] = useState<Mod>(() => {
    if (!duzenlenen) return 'secilecek';
    return eslesenKatalogKaydi ? 'ozet' : 'elle';
  });
  const [pickerAcik, setPickerAcik] = useState(false);

  const [marka, setMarka] = useState(duzenlenen?.make ?? '');
  const [model, setModel] = useState(duzenlenen?.model ?? '');
  const [batarya, setBatarya] = useState(duzenlenen ? String(duzenlenen.batteryCapacityKwh) : '');
  const [maksGuc, setMaksGuc] = useState(duzenlenen ? String(duzenlenen.maxChargePowerKw) : '');
  const [soketler, setSoketler] = useState<ConnectorType[]>(duzenlenen?.connectorTypes ?? []);
  const [hatalar, setHatalar] = useState<Record<string, string>>({});

  const sayiOku = (deger: string) => Number(deger.replace(',', '.'));

  const katalogdanSec = (secilen: VehicleModel) => {
    setMarka(secilen.make);
    setModel(secilen.model);
    setBatarya(String(secilen.batteryCapacityKwh));
    setMaksGuc(String(secilen.maxChargePowerKw));
    setSoketler(secilen.connectorTypes);
    setMod('ozet');
    setPickerAcik(false);
    setHatalar({});
  };

  const elleGirisineGec = () => {
    setMod('elle');
    setPickerAcik(false);
  };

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
    <View style={styles.flex}>
      <SafeAreaView edges={['top']} style={styles.hdr}>
        <BackButton />
        <Text style={styles.baslik}>{duzenlemeMi ? 'Aracı düzenle' : 'Araç ekle'}</Text>
      </SafeAreaView>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 96 : 0}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.giris}>
            Bu bilgiler, sana hangi istasyonların uyduğunu ve şarjın ne kadar süreceğini
            belirleyecek.
          </Text>

          {mod === 'secilecek' ? (
            <View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Marka ve model seç"
                onPress={() => setPickerAcik(true)}
                style={({ pressed }) => [styles.secimButonu, pressed && styles.secimButonuBasili]}
              >
                <MaterialCommunityIcons name="car-electric-outline" size={22} color={colors.ink} />
                <Text style={styles.secimButonuMetni}>Marka ve model seç</Text>
                <MaterialCommunityIcons name="chevron-right" size={20} color={colors.inkMuted} />
              </Pressable>
              {hatalar.marka ? <Text style={styles.hata}>{hatalar.marka}</Text> : null}
            </View>
          ) : mod === 'ozet' ? (
            <Card>
              <View style={styles.ozetUst}>
                <View style={styles.ozetMetinler}>
                  <Text style={typeScale.subtitle}>
                    {marka} {model}
                  </Text>
                  <Text style={styles.ozetAciklama}>
                    Batarya, şarj gücü ve soket bilgisi bu modele göre dolduruldu -- aracının
                    donanım seviyesi farklıysa aşağıdan düzeltebilirsin.
                  </Text>
                </View>
                <Button label="Değiştir" variant="quiet" onPress={() => setPickerAcik(true)} />
              </View>
            </Card>
          ) : (
            <View>
              <View style={styles.elleUst}>
                <Text style={styles.elleBaslik}>Elle giriliyor</Text>
                <Button label="Listeden seç" variant="quiet" onPress={() => setPickerAcik(true)} />
              </View>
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
            </View>
          )}

          {mod !== 'secilecek' ? (
            <>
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
            </>
          ) : null}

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

        <VehiclePicker
          visible={pickerAcik}
          onClose={() => setPickerAcik(false)}
          onSelect={katalogdanSec}
          onManual={elleGirisineGec}
        />
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.paper },
  hdr: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.lg,
    flexGrow: 1,
  },
  baslik: { ...typeScale.title, flexShrink: 1 },
  giris: { ...typeScale.bodySoft, maxWidth: 340 },
  hata: { ...typeScale.small, color: colors.danger },
  ikili: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  yarim: { flex: 1 },
  sil: { marginTop: spacing.xs },

  /** `Input`/`Button` diliyle aynı: hap biçim, saç teli kenarlık. */
  secimButonu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: HIT_SLOP_MIN + 8,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  secimButonuBasili: { backgroundColor: colors.surfaceSunken },
  secimButonuMetni: { ...typeScale.body, flex: 1, fontWeight: '600' },

  ozetUst: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  ozetMetinler: { flex: 1, gap: spacing.xs },
  ozetAciklama: { ...typeScale.caption, color: colors.inkSoft },

  elleUst: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  elleBaslik: { ...typeScale.small, color: colors.inkSoft },
});
