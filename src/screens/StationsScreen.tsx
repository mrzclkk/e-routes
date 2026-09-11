import { useCallback, useMemo, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  ActivityIndicator,
  FlatList,
  LayoutAnimation,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  Button,
  Card,
  ChipSelect,
  OptionRow,
  ProvincePicker,
  SearchField,
  Sheet,
  StationListItem,
  type ProvinceSelection,
} from '@/components';
import { useLocation, useProvinceStations, useStationFilters, useTomTomAttribution } from '@/hooks';
import { stationToPlace } from '@/services';
import { provinceForPoint } from '@/data/turkeyProvinces';
import { SORT_PREFERENCE_LABELS, type SortPreference, type Station } from '@/types';
import { distanceMeters } from '@/utils/geo';
import { normalizeSearch as normalize } from '@/utils/text';
import { colors, HIT_SLOP_MIN, radius, spacing, type as typeScale, TAB_BAR_KAPLAMA } from '@/theme';

/** "Hepsi" seçeneğinin çip değeri. Gerçek bir güç eşiği olamayacağı için güvenli. */
const TUMU = 'Tümü';

type Yon = 'asc' | 'desc';
type Siralama = { anahtar: SortPreference; yon: Yon };
type Akim = 'all' | 'ac' | 'dc';
type Satir = { station: Station; distanceM: number | null };

/**
 * Sıralama seçenekleri açıkça listeleniyor: ölçüt + yön ayrı iki kontrol
 * olsaydı kullanıcı "fiyata göre artan mı azalan mı" sorusunu iki dokunuşla
 * cevaplardı. Altı satır, tek dokunuş.
 */
const SIRALAMA_SECENEKLERI: { anahtar: SortPreference; yon: Yon; hint: string }[] = [
  { anahtar: 'distance', yon: 'asc', hint: 'yakından uzağa' },
  { anahtar: 'distance', yon: 'desc', hint: 'uzaktan yakına' },
  { anahtar: 'price', yon: 'asc', hint: 'düşükten yükseğe' },
  { anahtar: 'price', yon: 'desc', hint: 'yüksekten düşüğe' },
  { anahtar: 'power', yon: 'desc', hint: 'yüksekten düşüğe' },
  { anahtar: 'power', yon: 'asc', hint: 'düşükten yükseğe' },
];

/** Alt güç sınırı seçenekleri. Kaydırıcı yerine hazır değer: tek dokunuş. */
const MIN_KW_SECENEKLERI = [22, 50, 100, 150, 250];

const AKIM_SECENEKLERI: Akim[] = ['all', 'ac', 'dc'];
const AKIM_ETIKETLERI: Record<Akim, string> = {
  all: 'Hepsi',
  ac: 'AC (yavaş)',
  dc: 'DC (hızlı)',
};

/** EPDK'nın "Özel" (şirket/şantiye/site) işaretlediği istasyonlar — varsayılan gizli. */
type OzelSecim = 'gizli' | 'goster';
const OZEL_SECENEKLERI: OzelSecim[] = ['gizli', 'goster'];
const OZEL_ETIKETLERI: Record<OzelSecim, string> = { gizli: 'Gizli', goster: 'Göster' };

/**
 * Serbest metin fiyattan sayı çıkarmayı dener: `"7,49 TL/kWh"` → `7.49`.
 *
 * Sağlayıcılar fiyatı yapılandırılmış vermiyor (bkz. `Station.price`), bu
 * yüzden sıralama elimizden geleni yapıyor: sayı okunabiliyorsa ona göre,
 * okunamıyorsa liste sonuna.
 */
function priceValue(price: string | null): number | null {
  if (!price) return null;
  const eslesme = price.replace(',', '.').match(/\d+(\.\d+)?/);
  return eslesme ? Number(eslesme[0]) : null;
}

/** Türkçe arama: büyük/küçük ve aksan farkını yok sayar ("İ" ile "i" eşleşsin). */

/** Arama kutusunun altındaki "Sırala" / "Filtrele" düğmesi. */
function BarButton({
  icon,
  label,
  badge,
  onPress,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  badge?: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge} filtre etkin` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.barButon, pressed && styles.barButonBasili]}
    >
      <MaterialCommunityIcons name={icon} size={18} color={colors.ink} />
      <Text style={styles.barButonMetni} numberOfLines={1}>
        {label}
      </Text>
      {badge ? (
        <View style={styles.rozet}>
          <Text style={styles.rozetMetni}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export default function StationsScreen() {
  const navigation = useNavigation();
  const { status, coords, canAskAgain, request } = useLocation();

  const [bolge, setBolge] = useState<ProvinceSelection>(null);

  // Tek veri yolu: il seçilmemişse kullanıcının konumundan ilini türetip aynı
  // `useProvinceStations`e veriyoruz. "Yakınım" da artık `stationStore`
  // (Firestore önbelleği) üzerinden okuyor, canlı TomTom aramasından değil.
  // Mesafe sütunu zaten `coords`'tan hesaplanıyor.
  const yakinIl = coords ? provinceForPoint(coords) : null;
  const etkinBolge = useMemo<ProvinceSelection>(
    () => (bolge ? bolge : yakinIl ? { province: yakinIl, districts: [] } : null),
    [bolge, yakinIl],
  );

  const { stations, loading, error } = useProvinceStations(etkinBolge);
  const tomtomAtfi = useTomTomAttribution();

  const [arama, setArama] = useState('');
  const [siralama, setSiralama] = useState<Siralama>({ anahtar: 'distance', yon: 'asc' });
  const [akim, setAkim] = useState<Akim>('all');
  const [minKw, setMinKw] = useState<number | null>(null);
  const showRestricted = useStationFilters((s) => s.showRestricted);
  const setShowRestricted = useStationFilters((s) => s.setShowRestricted);

  const [siralamaAcik, setSiralamaAcik] = useState(false);
  const [filtreAcik, setFiltreAcik] = useState(false);
  const [ilAcik, setIlAcik] = useState(false);
  /** Aynı anda tek kart açık; hangisi olduğunu ekran tutuyor. */
  const [acikId, setAcikId] = useState<string | null>(null);

  const mesafeli = useMemo<Satir[]>(
    () =>
      stations.map((station) => ({
        station,
        distanceM: coords ? distanceMeters(coords, station.coords) : null,
      })),
    [stations, coords],
  );

  const gosterilen = useMemo(() => {
    const aranan = normalize(arama.trim());
    const seciliIlceler = etkinBolge?.districts.map(normalize) ?? [];

    const suzulmus = mesafeli.filter(({ station }) => {
      // Belge zaten il-atamalı olduğu için bu filtre çoğunlukla gereksiz;
      // yalnızca taranmamış ilin canlı ızgara yedeği komşu istasyon
      // döndürürse işe yarıyor (bkz. kararlar.md — il/ilçe eşlemesi).
      if (etkinBolge && normalize(station.province ?? '') !== normalize(etkinBolge.province))
        return false;
      if (seciliIlceler.length > 0 && !seciliIlceler.includes(normalize(station.town ?? ''))) {
        return false;
      }
      if (akim !== 'all' && station.currentType !== akim) return false;
      if (minKw !== null && (station.maxPowerKw === null || station.maxPowerKw < minKw))
        return false;
      if (aranan && !normalize(station.name).includes(aranan)) return false;
      return true;
    });

    // Bilgisi olmayan (null) kayıtlar hangi yönde sıralanırsa sıralansın sona
    // gider; "bilinmiyor"u en ucuz ya da en yakın gibi göstermek yanıltıcı olur.
    const kucukOnce = siralama.yon === 'asc';
    const karsilastir = (a: number | null, b: number | null) => {
      if (a === null && b === null) return 0;
      if (a === null) return 1;
      if (b === null) return -1;
      return kucukOnce ? a - b : b - a;
    };

    return [...suzulmus].sort((a, b) => {
      switch (siralama.anahtar) {
        case 'distance':
          return karsilastir(a.distanceM, b.distanceM);
        case 'power':
          return karsilastir(a.station.maxPowerKw, b.station.maxPowerKw);
        case 'price':
          return karsilastir(priceValue(a.station.price), priceValue(b.station.price));
      }
    });
  }, [mesafeli, arama, etkinBolge, akim, minKw, siralama]);

  const fiyatBilgisiVar = useMemo(
    () => gosterilen.some(({ station }) => priceValue(station.price) !== null),
    [gosterilen],
  );

  const etkinFiltreSayisi =
    (akim !== 'all' ? 1 : 0) + (minKw !== null ? 1 : 0) + (showRestricted ? 1 : 0);
  const filtreVar = etkinFiltreSayisi > 0 || arama.length > 0 || bolge !== null;

  const filtreleriTemizle = useCallback(() => {
    setAkim('all');
    setMinKw(null);
    setShowRestricted(false);
  }, [setShowRestricted]);

  const kartiCevir = useCallback((station: Station) => {
    // Açılıp kapanma anlık zıplamasın diye yerleşim değişimi yumuşatılıyor.
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAcikId((onceki) => (onceki === station.id ? null : station.id));
  }, []);

  const detayaGit = useCallback(
    (station: Station) => navigation.navigate('StationDetail', { station }),
    [navigation],
  );

  /** Harita sekmesine geç ve haritayı bu istasyona odakla. */
  const haritadaGoster = useCallback(
    (station: Station) =>
      navigation.navigate('Tabs', { screen: 'Map', params: { focusStation: station } }),
    [navigation],
  );

  /** Rota sekmesine geç, varış noktası bu istasyon olsun. */
  const rotaOlustur = useCallback(
    (station: Station) =>
      navigation.navigate('Tabs', {
        screen: 'Route',
        params: { destination: stationToPlace(station) },
      }),
    [navigation],
  );

  // Konum izni yalnızca "yakınımdaki istasyonlar" modunda şart. Bir il
  // seçilmişse kullanıcı zaten kendi konumundan bağımsız bir bölgeye
  // bakıyor -- mesafe sütunu boş kalır, ama liste engellenmemeli.
  if (status === 'denied' && !bolge) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.durum}>
          <MaterialCommunityIcons name="map-marker-off-outline" size={34} color={colors.inkSoft} />
          <Text style={typeScale.display}>Konum izni gerekli</Text>
          <Text style={styles.durumAciklama}>
            İstasyonları sana olan uzaklığına göre sıralayabilmek için konumunu bilmemiz gerekiyor.
            İstersen bunun yerine bir il seçip o bölgeye bakabilirsin.
          </Text>
          {canAskAgain ? (
            <Button label="Konum iznini ver" onPress={request} />
          ) : (
            <Button
              label="Ayarları aç"
              variant="secondary"
              onPress={() => Linking.openSettings()}
            />
          )}
          <Button label="İl seç" variant="secondary" onPress={() => setIlAcik(true)} />
        </View>
        <ProvincePicker
          visible={ilAcik}
          onClose={() => setIlAcik(false)}
          value={bolge}
          onChange={setBolge}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <FlatList
        data={gosterilen}
        keyExtractor={(satir) => satir.station.id}
        contentContainerStyle={styles.liste}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        renderItem={({ item }) => (
          <StationListItem
            station={item.station}
            distanceM={item.distanceM}
            expanded={acikId === item.station.id}
            onToggle={kartiCevir}
            onOpenDetail={detayaGit}
            onShowOnMap={haritadaGoster}
            onCreateRoute={rotaOlustur}
          />
        )}
        ListHeaderComponent={
          <View style={styles.baslikAlani}>
            <Text style={typeScale.display}>İstasyonlar</Text>

            <SearchField
              value={arama}
              onChangeText={setArama}
              placeholder="İstasyon adı ara"
              accessibilityLabel="İstasyon adına göre ara"
            />

            {/* Google Haritalar'ın arama kutusu altındaki "Ev / Restoranlar /
                Alışveriş" hapları gibi: içerik kadar geniş, tam yuvarlak,
                hafif gölgeli, taşarsa yana kayan tek satır -- üç eşit
                sütuna zorlanmıyor. */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.bar}
            >
              <BarButton
                icon="swap-vertical"
                label={SORT_PREFERENCE_LABELS[siralama.anahtar]}
                onPress={() => setSiralamaAcik(true)}
              />
              <BarButton
                icon="map-marker-radius-outline"
                label={
                  bolge
                    ? bolge.districts.length
                      ? `${bolge.province} (${bolge.districts.length})`
                      : bolge.province
                    : 'İl / İlçe'
                }
                onPress={() => setIlAcik(true)}
              />
              <BarButton
                icon="tune-variant"
                label="Filtrele"
                badge={etkinFiltreSayisi || undefined}
                onPress={() => setFiltreAcik(true)}
              />
            </ScrollView>

            {siralama.anahtar === 'price' && !fiyatBilgisiVar ? (
              <Text style={styles.not}>
                Bu listedeki istasyonların hiçbirinde fiyat bilgisi yok; sıralama değişmedi.
              </Text>
            ) : null}

            <Text style={typeScale.small}>
              {loading && stations.length === 0
                ? 'Aranıyor…'
                : `${gosterilen.length} istasyon${filtreVar ? ` · ${stations.length} içinden` : ''}`}
            </Text>
          </View>
        }
        ListFooterComponent={
          gosterilen.length > 0 ? (
            <View style={styles.atiflar}>
              {gosterilen.some(({ station }) => station.source === 'tomtom') ? (
                <Text style={styles.atif}>İstasyonlar: {tomtomAtfi}</Text>
              ) : null}
              {gosterilen.some(({ station }) => station.source === 'google') ? (
                <Text style={styles.atif}>Bazı istasyon konumları: Google Maps</Text>
              ) : null}
              {gosterilen.some(({ station }) => station.source === 'ocm') ? (
                <Text style={styles.atif}>
                  Bazı istasyonlar: Open Charge Map ve kayıt sağlayıcıları
                </Text>
              ) : null}
            </View>
          ) : null
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.durumKucuk}>
              <ActivityIndicator color={colors.ink} />
            </View>
          ) : error ? (
            <Card>
              <Text style={typeScale.body}>İstasyonlar alınamadı.</Text>
              <Text style={styles.hata}>{error}</Text>
            </Card>
          ) : (
            <Card>
              <Text style={typeScale.body}>
                {bolge
                  ? `${bolge.province}'de kayıtlı şarj istasyonu bulunamadı.`
                  : filtreVar
                    ? 'Filtreye uyan istasyon yok.'
                    : 'Çevrende istasyon bulunamadı.'}
              </Text>
              <Text style={styles.bosAciklama}>
                {bolge
                  ? 'Şu an yalnızca il merkezi çevresi taranıyor; farklı bir ilçe veya il deneyebilirsin.'
                  : filtreVar
                    ? 'Aramayı veya filtreleri değiştirmeyi dene.'
                    : 'Yakınında kayıtlı şarj istasyonu görünmüyor.'}
              </Text>
            </Card>
          )
        }
      />

      <Sheet
        visible={siralamaAcik}
        onClose={() => setSiralamaAcik(false)}
        title="Sırala"
        closeLabel={`${gosterilen.length} istasyonu göster`}
      >
        <View style={styles.secenekler}>
          {SIRALAMA_SECENEKLERI.map((secenek) => (
            <OptionRow
              key={`${secenek.anahtar}-${secenek.yon}`}
              label={SORT_PREFERENCE_LABELS[secenek.anahtar]}
              hint={secenek.hint}
              selected={siralama.anahtar === secenek.anahtar && siralama.yon === secenek.yon}
              onPress={() => setSiralama({ anahtar: secenek.anahtar, yon: secenek.yon })}
            />
          ))}
        </View>
      </Sheet>

      <Sheet
        visible={filtreAcik}
        onClose={() => setFiltreAcik(false)}
        title="Filtrele"
        action={etkinFiltreSayisi ? { label: 'Temizle', onPress: filtreleriTemizle } : undefined}
        closeLabel={`${gosterilen.length} istasyonu göster`}
      >
        <ChipSelect
          label="Şarj tipi"
          single
          options={AKIM_SECENEKLERI}
          labels={AKIM_ETIKETLERI}
          selected={[akim]}
          onChange={(next) => next[0] && setAkim(next[0])}
        />

        <ChipSelect
          label="En düşük güç"
          single
          options={[TUMU, ...MIN_KW_SECENEKLERI.map((kw) => `${kw} kW+`)]}
          selected={[minKw === null ? TUMU : `${minKw} kW+`]}
          onChange={(next) => {
            const secim = next[0];
            setMinKw(!secim || secim === TUMU ? null : Number.parseInt(secim, 10));
          }}
        />

        <ChipSelect
          label="Özel istasyonlar"
          single
          options={OZEL_SECENEKLERI}
          labels={OZEL_ETIKETLERI}
          selected={[showRestricted ? 'goster' : 'gizli']}
          onChange={(next) => setShowRestricted(next[0] === 'goster')}
        />
      </Sheet>

      <ProvincePicker
        visible={ilAcik}
        onClose={() => setIlAcik(false)}
        value={bolge}
        onChange={setBolge}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  atif: {
    ...typeScale.caption,
    color: colors.inkMuted,
    textAlign: 'center',
  },
  atiflar: { gap: spacing.xs, paddingTop: spacing.md },
  liste: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    // Cam sekme çubuğu (absolute) son kartı örtmesin.
    paddingBottom: TAB_BAR_KAPLAMA + spacing.lg,
    gap: spacing.lg,
  },
  baslikAlani: { gap: spacing.lg, marginBottom: spacing.xs },

  // Üç bağımsız hap. Eskiden `elevation.resting` gölgesi vardı; üç yumuşak
  // gölge 8pt aralıkla birbirine karışıp "hepsi tek bir şeridin içinde" gibi
  // görünüyordu (kullanıcı, 2026-09-10). Gölge kalktı, aralık açıldı — Apple
  // Maps'in düz "Ev / İş / Restoranlar" hapları gibi.
  bar: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.xs },
  barButon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: HIT_SLOP_MIN,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    borderRadius: radius.pill,
    borderCurve: 'continuous',
  },
  barButonBasili: { backgroundColor: colors.surfaceSunken },
  barButonMetni: { ...typeScale.small, color: colors.ink, fontWeight: '600', flexShrink: 1 },
  rozet: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rozetMetni: { ...typeScale.caption, color: colors.onInk, fontWeight: '700' },

  secenekler: { gap: spacing.sm },
  not: { ...typeScale.caption },
  durum: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    gap: spacing.lg,
  },
  durumAciklama: { ...typeScale.bodySoft, maxWidth: 340 },
  durumKucuk: { paddingVertical: spacing.xxl, alignItems: 'center' },
  hata: { ...typeScale.small, color: colors.danger, marginTop: spacing.xs },
  bosAciklama: { ...typeScale.small, marginTop: spacing.xs },
});
