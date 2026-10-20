import { memo, useCallback, useMemo, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { ActivityIndicator, Text, View } from 'react-native';
import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { useBottomSheetScrollableCreator } from '@gorhom/bottom-sheet';
import {
  Button,
  Chip,
  ListSectionItem,
  ProvincePicker,
  SheetHeader,
  secimSor,
  type ProvinceSelection,
} from '@/components';
import { useOperatorPrices, useProvinceStations, useTomTomAttribution, useVehicles } from '@/hooks';
import { provinceForPoint } from '@/data/turkeyProvinces';
import { useHome } from '@/screens/home/HomeContext';
import { useSheet } from '@/screens/home/SheetContext';
import SearchResultRow from '@/screens/home/panels/SearchResultRow';
import {
  aktifFiltreSayisi,
  categoryPredicate,
  passesStationFilters,
  useStationFilters,
} from '@/store/stationFilters';
import {
  fiyatDegeri,
  fiyatEtiketi,
  ilceyeGoreSuz,
  siraliIstasyonlar,
  type MesafeliIstasyon,
  type Siralama,
} from '@/utils/stationListSort';
import { spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';
import type { Station } from '@/types';

const SIRALAMA_SECENEKLERI: { siralama: Siralama; etiket: string }[] = [
  { siralama: { anahtar: 'distance', yon: 'asc' }, etiket: 'Mesafe: yakından uzağa' },
  { siralama: { anahtar: 'distance', yon: 'desc' }, etiket: 'Mesafe: uzaktan yakına' },
  { siralama: { anahtar: 'price', yon: 'asc' }, etiket: 'Fiyat: düşükten yükseğe' },
  { siralama: { anahtar: 'price', yon: 'desc' }, etiket: 'Fiyat: yüksekten düşüğe' },
  { siralama: { anahtar: 'power', yon: 'desc' }, etiket: 'Güç: yüksekten düşüğe' },
  { siralama: { anahtar: 'power', yon: 'asc' }, etiket: 'Güç: düşükten yükseğe' },
];

/**
 * Tek liste satırı — `memo`: harita kaydırılınca/GPS gelince panel yeniden
 * çizilir (`useHome` bağlamı değişiyor), ama satırın girdileri (aynı istasyon
 * nesnesi, aynı mesafe, kararlı `onSelect`) değişmediyse satır atlanır.
 */
const IstasyonSatiri = memo(function IstasyonSatiri({
  oge,
  first,
  last,
  fiyat,
  onSelect,
}: {
  oge: MesafeliIstasyon;
  first: boolean;
  last: boolean;
  /** Yalnız fiyata göre sıralıyken dolu; `memo` için düz metin. */
  fiyat: string | null;
  onSelect: (station: Station) => void;
}) {
  return (
    <ListSectionItem first={first} last={last}>
      <SearchResultRow
        first={first}
        fiyatMetni={fiyat}
        result={{
          kind: 'station',
          id: oge.station.id,
          station: oge.station,
          distanceM: oge.distanceM,
        }}
        onPress={() => onSelect(oge.station)}
      />
    </ListSectionItem>
  );
});

const anahtarCikar = (oge: MesafeliIstasyon) => oge.station.id;

/**
 * İstasyonlar listesi (V2, spec "stationList") — v1 `StationsScreen`'in
 * il/ilçe + sıralama mantığı, Apple liste diliyle. Konum seçilmemişse
 * kullanıcının bulunduğu il varsayılan.
 */
export default function StationListPanel({
  onSelectStation,
}: {
  onSelectStation: (station: Station) => void;
}) {
  const styles = useStyles();
  const kaydirmaBileseni = useBottomSheetScrollableCreator();
  const colors = useColors();
  const navigation = useNavigation();
  const { dispatch } = useSheet();
  // `provinceFilter` artık `HomeContext`'te — yüzen "İl/İlçe" tuşuyla
  // (`QuickFindBar`) PAYLAŞILAN seçim, panel kendi kopyasını tutmuyor.
  const { location, provinceFilter: bolge, setProvinceFilter: setBolge } = useHome();
  const { defaultVehicle } = useVehicles();
  const [ilPickerAcik, setIlPickerAcik] = useState(false);
  const [siralama, setSiralama] = useState<Siralama>({ anahtar: 'distance', yon: 'asc' });
  const tomtomAtfi = useTomTomAttribution();
  const tiers = useStationFilters((s) => s.tiers);
  const minPowerKw = useStationFilters((s) => s.minPowerKw);
  const showRestricted = useStationFilters((s) => s.showRestricted);
  const onlyCompatible = useStationFilters((s) => s.onlyCompatible);
  const maxDistanceKm = useStationFilters((s) => s.maxDistanceKm);
  const filtreSayisi = useStationFilters(aktifFiltreSayisi);
  const filtreleriTemizle = useStationFilters((s) => s.clearFilters);
  const { priceFor } = useOperatorPrices();
  // İstasyonun kWh fiyatı: önce operatör tarifesi (TomTom'da `Station.price` hep boş),
  // yoksa sağlayıcının ham metni (OCM). Sıralama ve satırdaki fiyat aynı kaynağı kullanır.
  const fiyatOf = useCallback(
    (s: Station) => priceFor(s)?.pricePerKwh ?? fiyatDegeri(s.price),
    [priceFor],
  );

  const yakinIl = location.coords ? provinceForPoint(location.coords) : null;
  const etkinBolge = useMemo<ProvinceSelection>(
    () => bolge ?? (yakinIl ? { province: yakinIl, districts: [] } : null),
    [bolge, yakinIl],
  );
  const { stations, loading, error } = useProvinceStations(etkinBolge);

  const siraliListe = useMemo(() => {
    const yuklem = categoryPredicate('all');
    const degerler = { tiers, minPowerKw, showRestricted, onlyCompatible, maxDistanceKm };
    const suzulmus = ilceyeGoreSuz(stations, etkinBolge?.districts ?? []).filter(
      (s) =>
        yuklem(s) &&
        passesStationFilters(s, degerler, defaultVehicle?.connectorTypes, location.coords),
    );
    return siraliIstasyonlar(suzulmus, siralama, location.coords, fiyatOf);
  }, [
    stations,
    etkinBolge,
    siralama,
    tiers,
    minPowerKw,
    showRestricted,
    onlyCompatible,
    maxDistanceKm,
    defaultVehicle,
    location.coords,
    fiyatOf,
  ]);
  const tomtomVar = useMemo(
    () => siraliListe.some((x) => x.station.source === 'tomtom'),
    [siraliListe],
  );

  const sonIndeks = siraliListe.length - 1;
  const fiyataGore = siralama.anahtar === 'price';
  const satirCiz = useCallback<ListRenderItem<MesafeliIstasyon>>(
    ({ item, index }) => {
      // Fiyata göre sıralıyken sıranın nedeni satırda görünsün: değer yoksa boş kalır.
      const tarife = fiyataGore ? priceFor(item.station)?.pricePerKwh : undefined;
      const fiyat =
        tarife !== undefined
          ? fiyatEtiketi(tarife, false)
          : fiyataGore && fiyatDegeri(item.station.price) !== null
            ? item.station.price
            : null;
      return (
        <IstasyonSatiri
          oge={item}
          first={index === 0}
          last={index === sonIndeks}
          fiyat={fiyat}
          onSelect={onSelectStation}
        />
      );
    },
    [sonIndeks, onSelectStation, fiyataGore, priceFor],
  );

  const siraSec = () =>
    secimSor(
      'Sırala',
      SIRALAMA_SECENEKLERI.map(({ siralama: s, etiket }) => ({
        label: etiket,
        onPress: () => setSiralama(s),
      })),
    );

  const konumEtiketi = bolge
    ? [bolge.province, ...bolge.districts].join(' · ')
    : yakinIl
      ? `${yakinIl} (yakınım)`
      : 'İl seç';

  // Kapalı çekmecede başlık özeti; "İl seç" bir eylem etiketi, özete girmesin.
  const ozetEtiketi =
    bolge || yakinIl
      ? `${siraliListe.length} istasyon · ${konumEtiketi}`
      : `${siraliListe.length} istasyon`;

  return (
    <View style={styles.kap}>
      <SheetHeader
        layout="large"
        title="İstasyonlar"
        compactSubtitle={loading ? '' : ozetEtiketi}
        onClose={() => dispatch({ type: 'pop' })}
      />
      <View style={styles.cipSatiri}>
        {/* Daraltan filtre açıkken çip dolu ve sayılı: yoksa "HPC + 150 kW" ile 38
            istasyon 5'e inerken listenin neden kısa olduğu hiçbir yerde görünmüyordu.
            `menu` çiplerinde seçili durum erişilebilirlik ağacına geçmiyor → etikette. */}
        <Chip
          label={filtreSayisi > 0 ? `Filtrele · ${filtreSayisi}` : 'Filtrele'}
          accessibilityLabel={
            filtreSayisi > 0 ? `Filtrele, ${filtreSayisi} filtre açık` : 'Filtrele'
          }
          icon="filter"
          menu
          selected={filtreSayisi > 0}
          onPress={() => navigation.navigate('StationFilters')}
        />
        {/* Ortadaki çip daralır: "Filtrele · 2" ile yan yana "<il> (yakınım)" 411 dp'ye
            sığmıyor, "Sırala" sağ kenardan taşıp kırpılıyordu. Uzun ilçe listesi de
            aynı şekilde taşıyordu; artık etiket `…` ile kısalıyor. */}
        <Chip
          label={konumEtiketi}
          menu
          onPress={() => setIlPickerAcik(true)}
          style={styles.konumCipi}
        />
        <Chip label="Sırala" menu onPress={siraSec} />
      </View>

      {/* SANAL liste (performans, 2026-09-30): eskiden ilin BÜTÜN istasyonları
          `ScrollView` içinde tek seferde monte ediliyordu (İstanbul 3.334
          satır) — telefonda kaydırma ve sayfa sürükleme ciddi kasıyordu.
          Artık yalnız ekrandaki satırlar ve kısa bir tampon çiziliyor.
          FlashList (FlatList değil): satır görünümlerini GERİ DÖNÜŞTÜRÜYOR —
          FlatList kaydırdıkça her yeni satır için yeni yerel görünümler (SF
          Symbol, animasyonlu Pressable) kuruyordu; telefonda İstanbul
          listesinde ana iş parçacığı 34 kare/sn'ye düşüyordu (simülatörde
          görünmüyor, Mac CPU'su hızlı). */}
      <FlashList
        // gorhom'un kendi `BottomSheetFlashList`'i kullanımdan kalktı (uyarı veriyordu);
        // aynı işi görüyor: kaydırma bileşeni çekmeceyle konuşan ScrollView.
        renderScrollComponent={kaydirmaBileseni}
        data={loading || error ? [] : siraliListe}
        keyExtractor={anahtarCikar}
        renderItem={satirCiz}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.govde}
        ListEmptyComponent={
          loading ? (
            <View style={styles.durum}>
              <ActivityIndicator color={colors.inkSoft} />
            </View>
          ) : error ? (
            <Text style={styles.hata}>{error}</Text>
          ) : filtreSayisi > 0 ? (
            <View style={styles.filtreBos}>
              <Text style={styles.bos}>Seçili filtrelerle eşleşen istasyon bulunamadı.</Text>
              <Button
                label="Filtreleri temizle"
                variant="destructive"
                onPress={filtreleriTemizle}
                style={styles.temizle}
              />
            </View>
          ) : (
            <Text style={styles.bos}>Bu bölgede istasyon bulunamadı.</Text>
          )
        }
        ListFooterComponent={
          !loading && !error ? (
            <>
              {/* Tarife yalnız tabloda olan operatörler için var; sıralama "en ucuz istasyonlar"
                  gibi okunmasın. Satırda değer görünmeyenlerin fiyatı bilinmiyor. */}
              {fiyataGore && siraliListe.length > 0 ? (
                <Text style={styles.atif}>
                  Fiyatlar kWh başına, operatörün ilan ettiği yaklaşık tarifedir. Fiyatı bilinmeyen
                  istasyonlar listenin sonundadır.
                </Text>
              ) : null}
              {tomtomVar ? <Text style={styles.atif}>{tomtomAtfi}</Text> : null}
            </>
          ) : null
        }
      />

      <ProvincePicker
        visible={ilPickerAcik}
        onClose={() => setIlPickerAcik(false)}
        value={bolge}
        onChange={setBolge}
      />
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  kap: { flex: 1 },
  cipSatiri: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  govde: { paddingTop: spacing.md, paddingBottom: spacing.xxxl * 2 },
  durum: { paddingVertical: spacing.xl, alignItems: 'center' },
  hata: {
    ...t.subheadline,
    color: c.danger,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
  bos: { ...t.subheadline, textAlign: 'center', paddingVertical: spacing.xl },
  konumCipi: { flexShrink: 1 },
  filtreBos: { gap: spacing.sm, paddingBottom: spacing.xl },
  // `Button` kendi `alignSelf: 'flex-start'`ını getiriyor; üst kabın `alignItems`'ı onu ezemez.
  temizle: { alignSelf: 'center' },
  atif: { ...t.footnote, textAlign: 'center', marginTop: spacing.md },
}));
