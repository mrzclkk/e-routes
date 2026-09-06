import { useCallback, useMemo, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import {
  ActivityIndicator,
  FlatList,
  LayoutAnimation,
  Linking,
  Pressable,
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
  SearchField,
  Sheet,
  StationListItem,
} from '@/components';
import { useLocation, useStations } from '@/hooks';
import { MAX_SEARCH_RADIUS_M } from '@/services';
import { SORT_PREFERENCE_LABELS, type SortPreference, type Station } from '@/types';
import { distanceMeters } from '@/utils/geo';
import { colors, HIT_SLOP_MIN, radius, spacing, type as typeScale } from '@/theme';

/** "Hepsi" seçeneğinin çip değeri. Gerçek bir il/ilçe adı olamayacağı için güvenli. */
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

/** Listedeki benzersiz, boş olmayan, alfabetik değerler. */
function secenekler(degerler: (string | null)[]): string[] {
  return [...new Set(degerler.filter((d): d is string => Boolean(d)))].sort((a, b) =>
    a.localeCompare(b, 'tr'),
  );
}

/** Türkçe arama: büyük/küçük ve aksan farkını yok sayar ("İ" ile "i" eşleşsin). */
function normalize(metin: string): string {
  return metin
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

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

  // Liste haritadan bağımsız ama sağlayıcı yine merkez+yarıçap istiyor;
  // kullanıcının konumu merkez, izin verilen en geniş yarıçap kullanılıyor.
  const { stations, loading, error } = useStations(coords, MAX_SEARCH_RADIUS_M);

  const [arama, setArama] = useState('');
  const [siralama, setSiralama] = useState<Siralama>({ anahtar: 'distance', yon: 'asc' });
  const [akim, setAkim] = useState<Akim>('all');
  const [il, setIl] = useState<string | null>(null);
  const [ilce, setIlce] = useState<string | null>(null);
  const [minKw, setMinKw] = useState<number | null>(null);

  const [siralamaAcik, setSiralamaAcik] = useState(false);
  const [filtreAcik, setFiltreAcik] = useState(false);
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

  // Filtre seçenekleri veriden türetiliyor: listede olmayan bir il gösterilmiyor,
  // yani "seçtim ama sonuç yok" durumu baştan imkânsız.
  const iller = useMemo(() => secenekler(stations.map((s) => s.province)), [stations]);
  const ilceler = useMemo(
    () => secenekler(stations.filter((s) => !il || s.province === il).map((s) => s.town)),
    [stations, il],
  );

  const gosterilen = useMemo(() => {
    const aranan = normalize(arama.trim());

    const suzulmus = mesafeli.filter(({ station }) => {
      if (il && station.province !== il) return false;
      if (ilce && station.town !== ilce) return false;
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
  }, [mesafeli, arama, il, ilce, akim, minKw, siralama]);

  const fiyatBilgisiVar = useMemo(
    () => gosterilen.some(({ station }) => priceValue(station.price) !== null),
    [gosterilen],
  );

  const etkinFiltreSayisi =
    (akim !== 'all' ? 1 : 0) + (il ? 1 : 0) + (ilce ? 1 : 0) + (minKw !== null ? 1 : 0);
  const filtreVar = etkinFiltreSayisi > 0 || arama.length > 0;

  const filtreleriTemizle = useCallback(() => {
    setAkim('all');
    setIl(null);
    setIlce(null);
    setMinKw(null);
  }, []);

  const kartiCevir = useCallback((station: Station) => {
    // Açılıp kapanma anlık zıplamasın diye yerleşim değişimi yumuşatılıyor.
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAcikId((onceki) => (onceki === station.id ? null : station.id));
  }, []);

  const detayaGit = useCallback(
    (station: Station) => navigation.navigate('StationDetail', { stationId: station.id }),
    [navigation],
  );

  if (status === 'denied') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.durum}>
          <MaterialCommunityIcons name="map-marker-off-outline" size={34} color={colors.inkSoft} />
          <Text style={typeScale.display}>Konum izni gerekli</Text>
          <Text style={styles.durumAciklama}>
            İstasyonları sana olan uzaklığına göre sıralayabilmek için konumunu bilmemiz gerekiyor.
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
        </View>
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

            <View style={styles.bar}>
              <BarButton
                icon="swap-vertical"
                label={SORT_PREFERENCE_LABELS[siralama.anahtar]}
                onPress={() => setSiralamaAcik(true)}
              />
              <BarButton
                icon="tune-variant"
                label="Filtrele"
                badge={etkinFiltreSayisi || undefined}
                onPress={() => setFiltreAcik(true)}
              />
            </View>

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
                {filtreVar ? 'Filtreye uyan istasyon yok.' : 'Çevrende istasyon bulunamadı.'}
              </Text>
              <Text style={styles.bosAciklama}>
                {filtreVar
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

        {iller.length > 1 ? (
          <ChipSelect
            label="İl"
            single
            options={[TUMU, ...iller]}
            selected={[il ?? TUMU]}
            onChange={(next) => {
              setIl(next[0] === TUMU ? null : (next[0] ?? null));
              setIlce(null); // il değişince ilçe geçersiz kalır
            }}
          />
        ) : null}

        {ilceler.length > 1 ? (
          <ChipSelect
            label="İlçe"
            single
            options={[TUMU, ...ilceler]}
            selected={[ilce ?? TUMU]}
            onChange={(next) => setIlce(next[0] === TUMU ? null : (next[0] ?? null))}
          />
        ) : null}
      </Sheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  liste: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  baslikAlani: { gap: spacing.lg, marginBottom: spacing.xs },

  bar: { flexDirection: 'row', gap: spacing.md },
  barButon: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: HIT_SLOP_MIN,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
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
