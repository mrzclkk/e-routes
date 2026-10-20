import { useState } from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { uyariGoster } from '@/utils/uyari';
import {
  Button,
  IconCircle,
  ListRow,
  ListSection,
  SectionHeader,
  SheetHeader,
  VehiclePicker,
} from '@/components';
import ListInputRow from '@/components/ListInputRow';
import { useVehicles } from '@/hooks';
import { VEHICLE_CATALOG, type VehicleModel } from '@/data/vehicleCatalog';
import {
  CONNECTOR_INFO,
  CONNECTOR_TYPES,
  validateVehicle,
  type Vehicle,
  type ConnectorType,
} from '@/types';
import type { RootStackParamList } from '@/navigation/types';
import { spacing } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';

/**
 * Hem ekleme hem düzenleme ekranı (V2, A6 — Apple gruplu liste dili).
 * `vehicleId` geldiyse düzenleme, gelmediyse ekleme -- iki ayrı ekran yazmak
 * yerine tek ekran, çünkü alanlar birebir aynı.
 *
 * Marka/model serbest metin DEĞİL: `VehiclePicker` ile katalogdan seçiliyor,
 * seçilince batarya/güç/soket alanları otomatik doluyor
 * (`src/data/vehicleCatalog.ts`). Bu değerler ölçülmedi, üreticinin genel
 * verisi — bu yüzden otomatik dolsa da alanlar KİLİTLENMİYOR, kullanıcı
 * kendi aracının donanım seviyesine göre düzeltebiliyor. Katalogda olmayan
 * bir araç için "Listede yok, elle gir" serbest metin akışına dönüyor.
 */
export default function VehicleFormScreen() {
  const styles = useStyles();
  const { colors, type: typeScale } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'VehicleForm'>>();
  const { vehicles, loading, error } = useVehicles();
  const vehicleId = route.params?.vehicleId;
  const vehicle = vehicles.find((v) => v.id === vehicleId);
  if (vehicleId && loading) return <ActivityIndicator color={colors.ink} />;
  if (vehicleId && !vehicle)
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.icerik}>
          <SheetHeader layout="large" title="Araç" onClose={() => navigation.goBack()} />
          <Text style={typeScale.body}>{error ?? 'Araç bulunamadı. Silinmiş olabilir.'}</Text>
          <Button label="Geri dön" onPress={() => navigation.goBack()} />
        </View>
      </SafeAreaView>
    );
  // Asenkron veri deseni: form ayrı bileşen + `key` — veri gelince yeniden kurulur.
  return <VehicleEditor key={vehicleId ?? 'yeni'} duzenlenen={vehicle} />;
}

/** Bir mod: henüz seçim yapılmadı / katalogdan seçildi / serbest girildi. */
type Mod = 'secilecek' | 'ozet' | 'elle';

function VehicleEditor({ duzenlenen }: { duzenlenen: Vehicle | undefined }) {
  const styles = useStyles();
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

  const soketiCevir = (soket: ConnectorType) => {
    setSoketler((onceki) =>
      onceki.includes(soket) ? onceki.filter((s) => s !== soket) : [...onceki, soket],
    );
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
    uyariGoster('Aracı sil', `${duzenlenen.make} ${duzenlenen.model} silinsin mi?`, [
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
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* iOS'ta ekran native formSheet: `KeyboardAvoidingView` sayfanın alt
          kenarını ekranın altı sanıp yanlış ölçüyor ve odaklanan alan
          klavyenin altında kalıyordu. iOS'ta bunu ScrollView'ın kendi
          `automaticallyAdjustKeyboardInsets`'i yapıyor (kararlar.md,
          2026-09-30); `KeyboardAvoidingView` yalnız Android'de. */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? undefined : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.icerik}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
        >
          <SheetHeader
            layout="large"
            title={duzenlemeMi ? 'Aracı düzenle' : 'Araç ekle'}
            onClose={() => navigation.goBack()}
          />
          <Text style={styles.giris}>
            Bu bilgiler, sana hangi istasyonların uyduğunu ve şarjın ne kadar süreceğini
            belirleyecek.
          </Text>

          <SectionHeader title="Araç" />
          {mod === 'secilecek' ? (
            <ListSection>
              <ListRow
                title="Marka ve model seç"
                leading={<IconCircle icon="car" tone="brand" />}
                chevron
                onPress={() => setPickerAcik(true)}
              />
            </ListSection>
          ) : mod === 'ozet' ? (
            <ListSection footer="Batarya, şarj gücü ve soket bilgisi bu modele göre dolduruldu — aracının donanım seviyesi farklıysa aşağıdan düzeltebilirsin.">
              <ListRow
                title={`${marka} ${model}`}
                subtitle="Katalogdan"
                leading={<IconCircle icon="car" tone="brand" />}
                value="Değiştir"
                chevron
                onPress={() => setPickerAcik(true)}
              />
            </ListSection>
          ) : (
            <ListSection footer="Elle giriliyor.">
              <ListInputRow
                label="Marka"
                value={marka}
                onChangeText={setMarka}
                placeholder="Togg"
                error={hatalar.marka || undefined}
              />
              <ListInputRow
                label="Model"
                value={model}
                onChangeText={setModel}
                placeholder="T10X"
                error={hatalar.model || undefined}
              />
              <ListRow title="Listeden seç" tint onPress={() => setPickerAcik(true)} />
            </ListSection>
          )}
          {mod === 'secilecek' && hatalar.marka ? (
            <Text style={styles.hata}>{hatalar.marka}</Text>
          ) : null}

          {mod !== 'secilecek' ? (
            <>
              <SectionHeader title="Batarya ve güç" />
              <ListSection footer="Batarya kWh, güç kW cinsinden — aracın ruhsatında veya üretici sayfasında yazar. Güç, aracın kabul edebileceği en yüksek şarj gücü.">
                <ListInputRow
                  label="Batarya (kWh)"
                  value={batarya}
                  onChangeText={setBatarya}
                  placeholder="58"
                  keyboardType="decimal-pad"
                  error={hatalar.batarya || undefined}
                />
                <ListInputRow
                  label="En yüksek güç (kW)"
                  value={maksGuc}
                  onChangeText={setMaksGuc}
                  placeholder="150"
                  keyboardType="decimal-pad"
                  error={hatalar.maksGuc || undefined}
                />
              </ListSection>

              <SectionHeader title="Soket tipleri" />
              <ListSection footer={hatalar.soketler || 'Aracının kabul ettiği soketleri işaretle.'}>
                {CONNECTOR_TYPES.map((soket) => (
                  <ListRow
                    key={soket}
                    title={soket}
                    subtitle={CONNECTOR_INFO[soket].description}
                    // Turuncu daire DC demek, süs değil — soketin akım tipi
                    // renge karar veriyor (kararlar.md, "DC / AC renk kodu").
                    leading={<IconCircle icon="plug" tone={CONNECTOR_INFO[soket].current} />}
                    checked={soketler.includes(soket)}
                    onPress={() => soketiCevir(soket)}
                  />
                ))}
              </ListSection>
            </>
          ) : null}

          {error ? <Text style={styles.hata}>{error}</Text> : null}

          <Button
            label={duzenlemeMi ? 'Değişiklikleri kaydet' : 'Aracı kaydet'}
            size="lg"
            block
            loading={busy}
            onPress={kaydet}
            style={styles.kaydet}
          />

          {duzenlemeMi ? (
            <ListSection style={styles.sil}>
              <ListRow title="Aracı sil" destructive onPress={sil} />
            </ListSection>
          ) : null}
        </ScrollView>

        <VehiclePicker
          visible={pickerAcik}
          onClose={() => setPickerAcik(false)}
          onSelect={katalogdanSec}
          onManual={elleGirisineGec}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c, t) => ({
  safe: { flex: 1, backgroundColor: c.groupedBackground },
  flex: { flex: 1 },
  icerik: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
  giris: { ...t.subheadline },
  hata: { ...t.footnote, color: c.danger, paddingHorizontal: spacing.lg },
  kaydet: { marginTop: spacing.xl },
  sil: { marginTop: spacing.md },
}));
