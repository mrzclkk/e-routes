import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import {
  Button,
  Card,
  MapAppPicker,
  RouteCard,
  RouteStationList,
  SearchField,
  StationPin,
} from '@/components';
import { useAreaStations, useLocation, usePlaceSearch, useRouteStations, useRoutes } from '@/hooks';
import type { PlaceResult } from '@/services';
import type { TabParamList } from '@/navigation/types';
import type { Coords, Station } from '@/types';
import { env } from '@/config/env';
import { colors, radius, spacing, type as typeScale } from '@/theme';

/** Rota haritaya sığdırılırken kenarlarda bırakılan boşluk. */
const HARITA_KENARI = { top: 60, right: 60, bottom: 60, left: 60 };

type Gorunum = 'harita' | 'liste';
/** Hangi arama kutusunun sonuç listesi açık. */
type AktifKutu = 'baslangic' | 'varis' | null;

export default function RouteScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<TabParamList, 'Route'>>();
  const { coords, status } = useLocation();
  const { routes, selected, loading, error, search, select, clear } = useRoutes();
  // Rota seçilmeden istek atılmıyor; koridor taraması tek çağrıda onlarca arama.
  const {
    stations: rotaIstasyonlari,
    loading: istasyonlarYukleniyor,
    error: istasyonHatasi,
  } = useRouteStations(selected);

  const [gorunum, setGorunum] = useState<Gorunum>('harita');

  // Rota seçilmeden önce harita boş kalmasın: Harita sekmesindeki gibi
  // çerçevedeki istasyonlar gösteriliyor (`stationStore` önbelleğinden, ağ
  // isteği yok). Rota seçilince yerini koridor istasyonları alıyor -- ikisi
  // birden çizilseydi koridordakiler kalabalıkta kaybolurdu.
  const [cerceve, setCerceve] = useState<Region | null>(null);
  const { stations: cevredekiIstasyonlar } = useAreaStations(selected ? null : cerceve);

  const mapRef = useRef<MapView>(null);

  // İki bağımsız arama kutusu, aynı davranış (geciktirme, yarış koruması,
  // seçim sonrası susma) -- ikisi de `usePlaceSearch`'ten geliyor.
  const baslangicArama = usePlaceSearch(coords);
  const varisArama = usePlaceSearch(coords);
  const [aktifKutu, setAktifKutu] = useState<AktifKutu>(null);
  const [haritaSecici, setHaritaSecici] = useState(false);

  /**
   * Başlangıç noktası: kullanıcı bir yer seçmediyse bulunduğu konum.
   * Roadmap'in varsayılanı buydu; artık üzerine yazılabiliyor ama boş
   * bırakmak hâlâ "buradan" demek.
   */
  const baslangicKoordinati: Coords | null = baslangicArama.selected?.coords ?? coords ?? null;
  const varis = varisArama.selected;

  // Seçili rota değiştiğinde haritayı ona sığdır: kullanıcı alternatife
  // dokununca hangi yolu seçtiğini görmeli.
  useEffect(() => {
    if (!selected || selected.points.length === 0) return;
    mapRef.current?.fitToCoordinates(selected.points, {
      edgePadding: HARITA_KENARI,
      animated: true,
    });
  }, [selected, gorunum]);

  /**
   * Rotayı hesapla. İki uçtan biri eksikse hiçbir şey yapmıyor -- ücretli bir
   * çağrı, kullanıcı ikisini de belirlemeden tetiklenmemeli.
   *
   * Effect DEĞİL, olay işleyicisi: `coords` canlı konumla değiştiği için
   * effect'e bağlansaydı kullanıcı yürüdükçe rota tekrar tekrar hesaplanırdı.
   */
  const rotayiHesapla = useCallback(
    async (bas: Coords | null, hedef: PlaceResult | null) => {
      if (!bas || !hedef) return;
      await search(bas, hedef.coords);
    },
    [search],
  );

  const varisSec = useCallback(
    async (yer: PlaceResult) => {
      Keyboard.dismiss();
      setAktifKutu(null);
      varisArama.select(yer);
      await rotayiHesapla(baslangicKoordinati, yer);
    },
    [varisArama, baslangicKoordinati, rotayiHesapla],
  );

  const baslangicSec = useCallback(
    async (yer: PlaceResult) => {
      Keyboard.dismiss();
      setAktifKutu(null);
      baslangicArama.select(yer);
      // Varış zaten seçiliyse rotayı yeni başlangıca göre yeniden hesapla.
      await rotayiHesapla(yer.coords, varis);
    },
    [baslangicArama, varis, rotayiHesapla],
  );

  /** Başlangıcı "bulunduğun konum"a döndür. */
  const baslangiciKonumaAl = useCallback(async () => {
    baslangicArama.reset();
    await rotayiHesapla(coords ?? null, varis);
  }, [baslangicArama, coords, varis, rotayiHesapla]);

  /**
   * Harita ekranındaki istasyon aramasından "rota oluştur" ile geldiğimizde
   * varış noktası `route.params`'ta duruyor. Aynı hedefi ikinci kez
   * işlememek için kimliği bir ref'te tutuyoruz -- yoksa kullanıcı Rota
   * sekmesinde başka bir şeyle uğraşırken sekme yeniden odaklandığında
   * (params aynı kalsa da) arama tekrar tetiklenebilirdi. `coords` henüz
   * gelmediyse bekliyor: `varisSec` konumsuz hiçbir şey aramıyor.
   */
  const islenenHedefRef = useRef<PlaceResult | null>(null);
  useEffect(() => {
    const hedef = route.params?.destination;
    if (!hedef || !coords || islenenHedefRef.current === hedef) return;
    islenenHedefRef.current = hedef;
    void varisSec(hedef);
  }, [route.params?.destination, coords, varisSec]);

  const sifirla = useCallback(() => {
    baslangicArama.reset();
    varisArama.reset();
    setAktifKutu(null);
    setGorunum('harita');
    clear();
  }, [baslangicArama, varisArama, clear]);

  const detayaGit = useCallback(
    (station: Station) => navigation.navigate('StationDetail', { station }),
    [navigation],
  );

  const konumYok = status === 'denied' || !coords;
  /** Ne konum ne de elle seçilmiş bir başlangıç var -- rota hesaplanamaz. */
  const baslangicYok = !baslangicKoordinati;

  /** Sonuç listesi hangi kutunun aramasını gösteriyor. */
  const aktifArama =
    aktifKutu === 'baslangic' ? baslangicArama : aktifKutu === 'varis' ? varisArama : null;

  if (!env.googleMapsConfigured) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.durum}>
          <MaterialCommunityIcons name="map-outline" size={34} color={colors.inkSoft} />
          <Text style={typeScale.display}>Harita yapılandırılmamış</Text>
          <Text style={styles.durumAciklama}>
            Google Maps anahtarı olmadan derlendiği için rota haritada gösterilemiyor.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.baslikAlani}>
        <Text style={typeScale.display}>Rota</Text>

        {/* İki uç: başlangıç boş bırakılırsa bulunduğun konum. */}
        <View style={styles.uclar}>
          <View style={styles.ucSatiri}>
            <MaterialCommunityIcons name="circle-slice-8" size={16} color={colors.inkSoft} />
            <View style={styles.ucAlani}>
              <SearchField
                value={baslangicArama.query}
                onChangeText={(metin) => {
                  setAktifKutu('baslangic');
                  baslangicArama.setQuery(metin);
                  if (baslangicArama.selected) clear();
                }}
                placeholder={konumYok ? 'Nereden?' : 'Nereden? (bulunduğun konum)'}
                accessibilityLabel="Başlangıç noktası ara"
              />
            </View>
          </View>

          <View style={styles.ucSatiri}>
            <MaterialCommunityIcons name="map-marker" size={16} color={colors.inkSoft} />
            <View style={styles.ucAlani}>
              <SearchField
                value={varisArama.query}
                onChangeText={(metin) => {
                  setAktifKutu('varis');
                  varisArama.setQuery(metin);
                  if (varisArama.selected) clear();
                }}
                placeholder="Nereye gidiyorsun?"
                accessibilityLabel="Varış noktası ara"
              />
            </View>
          </View>
        </View>

        {baslangicArama.selected ? (
          <View style={styles.varisSatiri}>
            <Text style={styles.varisAdres} numberOfLines={1}>
              {baslangicArama.selected.address}
            </Text>
            <Button label="Konumumu kullan" variant="quiet" onPress={baslangiciKonumaAl} />
          </View>
        ) : null}

        {varis ? (
          <View style={styles.varisSatiri}>
            <Text style={styles.varisAdres} numberOfLines={1}>
              {varis.address}
            </Text>
            <Button label="Temizle" variant="quiet" onPress={sifirla} />
          </View>
        ) : null}

        {/* Rota bulunduğunda harita ile liste arasında geçiş. Roadmap ikisini
            de istiyor; aynı anda göstermek ikisini de dar bırakırdı. */}
        {selected ? (
          <View style={styles.sekmeler}>
            {(['harita', 'liste'] as const).map((secenek) => {
              const etkin = gorunum === secenek;
              return (
                <Pressable
                  key={secenek}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: etkin }}
                  onPress={() => setGorunum(secenek)}
                  style={[styles.sekme, etkin && styles.sekmeEtkin]}
                >
                  <Text style={[styles.sekmeMetni, etkin && styles.sekmeMetniEtkin]}>
                    {secenek === 'harita'
                      ? 'Harita'
                      : `İstasyonlar${rotaIstasyonlari.length > 0 ? ` (${rotaIstasyonlari.length})` : ''}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      {/* Arama sonuçları en üstte: konum izni yokken de kullanıcı başlangıcı
          elle seçebilmeli, yoksa aşağıdaki "konum gerekli" uyarısı sonuç
          listesini yutar ve izni vermeden hiçbir şey yapılamazdı. */}
      {aktifArama && (aktifArama.results.length > 0 || aktifArama.loading || aktifArama.error) ? (
        /* Arama sonuçları haritanın yerini alıyor: iki liste aynı anda
           görünseydi ekran ikiye bölünür, ikisi de dar kalırdı. Hangi kutunun
           sonuçları -- en son yazılan kutununki (`aktifKutu`). */
        <View style={styles.sonucAlani}>
          {aktifArama.loading && aktifArama.results.length === 0 ? (
            <View style={styles.ortala}>
              <ActivityIndicator color={colors.ink} />
            </View>
          ) : aktifArama.error ? (
            <Card>
              <Text style={styles.hata}>{aktifArama.error}</Text>
            </Card>
          ) : (
            <FlatList
              data={aktifArama.results}
              keyExtractor={(yer) => yer.id}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.sonucListesi}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}, ${item.address}`}
                  onPress={() => (aktifKutu === 'baslangic' ? baslangicSec(item) : varisSec(item))}
                  style={({ pressed }) => [styles.sonuc, pressed && styles.sonucBasili]}
                >
                  <MaterialCommunityIcons
                    name="map-marker-outline"
                    size={20}
                    color={colors.inkSoft}
                  />
                  <View style={styles.sonucMetin}>
                    <Text style={typeScale.subtitle} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={typeScale.caption} numberOfLines={1}>
                      {item.address}
                    </Text>
                  </View>
                </Pressable>
              )}
            />
          )}
        </View>
      ) : baslangicYok ? (
        /* Ne konum izni var ne de elle seçilmiş bir başlangıç. Artık bu bir
           çıkmaz değil: yukarıdaki "Nereden?" kutusuna yazmak da bir çıkış. */
        <View style={styles.durum}>
          <MaterialCommunityIcons name="map-marker-off-outline" size={34} color={colors.inkSoft} />
          <Text style={typeScale.title}>Başlangıç noktası gerekli</Text>
          <Text style={styles.durumAciklama}>
            Konum izni verilmemiş. Yukarıdaki &quot;Nereden?&quot; kutusuna bir yer yazabilir ya da
            izni Harita sekmesinden verebilirsin.
          </Text>
        </View>
      ) : selected && gorunum === 'liste' ? (
        <RouteStationList
          stations={rotaIstasyonlari}
          loading={istasyonlarYukleniyor}
          error={istasyonHatasi}
          onOpenDetail={detayaGit}
        />
      ) : (
        <View style={styles.haritaAlani}>
          <MapView
            ref={mapRef}
            onMapReady={() => {
              if (selected)
                mapRef.current?.fitToCoordinates(selected.points, {
                  edgePadding: HARITA_KENARI,
                  animated: false,
                });
            }}
            provider={PROVIDER_GOOGLE}
            style={StyleSheet.absoluteFill}
            // Konum izni yokken de harita çizilebiliyor (başlangıç elle
            // seçilmiş olabilir), o yüzden `coords` değil başlangıç noktası.
            initialRegion={{
              ...baslangicKoordinati,
              latitudeDelta: 0.08,
              longitudeDelta: 0.08,
            }}
            // Kaydırma bitince tetikleniyor; çerçevedeki istasyonlar buna göre
            // süzülüyor (rota seçiliyken bu liste zaten kullanılmıyor).
            onRegionChangeComplete={setCerceve}
            showsUserLocation
            showsMyLocationButton={false}
            toolbarEnabled={false}
          >
            {/* Seçili olmayanlar önce çiziliyor ki seçili olan üstte kalsın. */}
            {routes
              .filter((r) => r.id !== selected?.id)
              .map((r) => (
                <Polyline
                  key={r.id}
                  coordinates={r.points}
                  strokeColor={colors.inkMuted}
                  strokeWidth={4}
                  tappable
                  onPress={() => select(r.id)}
                />
              ))}
            {selected ? (
              <Polyline coordinates={selected.points} strokeColor={colors.brand} strokeWidth={6} />
            ) : null}

            {/* Rota seçiliyse koridordaki istasyonlar, değilse çerçevedekiler.
                Pin Harita sekmesiyle aynı bileşen: turuncu DC, teal AC. */}
            {(selected ? rotaIstasyonlari.map(({ station }) => station) : cevredekiIstasyonlar).map(
              (station) => (
                <Marker
                  key={station.id}
                  coordinate={station.coords}
                  // Damlanın ucu koordinatı göstermeli, merkezi değil.
                  anchor={{ x: 0.5, y: 1 }}
                  title={station.name}
                  description={
                    station.maxPowerKw ? `${Math.round(station.maxPowerKw)} kW` : undefined
                  }
                  onCalloutPress={() => detayaGit(station)}
                >
                  <StationPin currentType={station.currentType} />
                </Marker>
              ),
            )}

            {varis ? <Marker coordinate={varis.coords} title={varis.name} /> : null}
          </MapView>

          {loading ? (
            <View style={styles.yukleniyorKatmani}>
              <ActivityIndicator color={colors.ink} />
              <Text style={typeScale.small}>Rota hesaplanıyor…</Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.altKatman}>
              <Card>
                <Text style={styles.hata}>{error}</Text>
              </Card>
            </View>
          ) : routes.length > 0 ? (
            <View style={styles.altKatman}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.kartlar}
              >
                {routes.map((r, i) => (
                  <RouteCard
                    key={r.id}
                    route={r}
                    selected={selected?.id === r.id}
                    fastest={i === 0}
                    onPress={select}
                  />
                ))}
              </ScrollView>
              {routes.length === 1 ? (
                <Text style={styles.tekRotaNotu}>Bu mesafe için tek sürülebilir rota bulundu.</Text>
              ) : null}
              {/* Uygulama rotayı gösteriyor ama sesli yönlendirme yapmıyor;
                  sürüş için işi harita uygulamasına devrediyoruz. */}
              <Button
                label="Harita uygulamasında başlat"
                variant="secondary"
                block
                onPress={() => setHaritaSecici(true)}
              />
            </View>
          ) : !varis ? (
            <View style={styles.altKatman}>
              <Card>
                <Text style={typeScale.body}>Nereye gideceğini yaz.</Text>
                <Text style={styles.bosAciklama}>
                  Başlangıç boş bırakılırsa bulunduğun konumdan hesaplanır; alternatifler haritada
                  gösterilir.
                </Text>
              </Card>
            </View>
          ) : null}
        </View>
      )}
      {varis ? (
        <MapAppPicker
          visible={haritaSecici}
          onClose={() => setHaritaSecici(false)}
          destination={varis.coords}
          destinationLabel={varis.name}
          // Başlangıç elle seçildiyse onu geçiyoruz; boşsa harita uygulaması
          // kullanıcının o anki konumundan başlatıyor.
          origin={baslangicArama.selected?.coords ?? null}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  baslikAlani: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, gap: spacing.md },
  uclar: { gap: spacing.sm },
  ucSatiri: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  ucAlani: { flex: 1 },
  varisSatiri: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  varisAdres: { ...typeScale.caption, flex: 1 },
  sekmeler: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    backgroundColor: colors.surfaceSunken,
    borderRadius: radius.md,
  },
  sekme: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.sm,
  },
  sekmeEtkin: { backgroundColor: colors.surface },
  sekmeMetni: { ...typeScale.small, color: colors.inkSoft },
  sekmeMetniEtkin: { color: colors.ink, fontWeight: '600' },

  sonucAlani: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.lg },
  sonucListesi: { gap: spacing.sm, paddingBottom: spacing.xl },
  sonuc: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
  },
  sonucBasili: { backgroundColor: colors.surfaceSunken },
  sonucMetin: { flex: 1, gap: 2 },

  haritaAlani: { flex: 1, marginTop: spacing.lg },
  yukleniyorKatmani: {
    position: 'absolute',
    top: spacing.lg,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  altKatman: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.lg,
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
  },
  kartlar: { gap: spacing.md, paddingRight: spacing.xl },
  tekRotaNotu: { ...typeScale.caption, textAlign: 'center' },

  durum: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xxl, gap: spacing.lg },
  durumAciklama: { ...typeScale.bodySoft, maxWidth: 340 },
  ortala: { paddingVertical: spacing.xxl, alignItems: 'center' },
  hata: { ...typeScale.small, color: colors.danger },
  bosAciklama: { ...typeScale.small, marginTop: spacing.xs },
});
