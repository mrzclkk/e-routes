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
import { Button, Card, RouteCard, RouteStationList, SearchField, StationPin } from '@/components';
import { useAreaStations, useLocation, useRouteStations, useRoutes } from '@/hooks';
import { searchPlaces, type PlaceResult } from '@/services';
import type { TabParamList } from '@/navigation/types';
import type { Station } from '@/types';
import { env } from '@/config/env';
import { colors, radius, spacing, type as typeScale } from '@/theme';

/** Kullanıcı yazmayı bıraktıktan sonra kaç ms bekleyip arayacağız. */
const ARAMA_GECIKMESI_MS = 350;

/** Rota haritaya sığdırılırken kenarlarda bırakılan boşluk. */
const HARITA_KENARI = { top: 60, right: 60, bottom: 60, left: 60 };

type Gorunum = 'harita' | 'liste';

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
  const [sorgu, setSorgu] = useState('');
  const [sonuclar, setSonuclar] = useState<PlaceResult[]>([]);
  const [araniyor, setAraniyor] = useState(false);
  const [aramaHatasi, setAramaHatasi] = useState<string | null>(null);
  const [varis, setVaris] = useState<PlaceResult | null>(null);

  /**
   * Yer araması geciktiriliyor: her harfte istek atmak hem TomTom kotasını
   * yakar hem de geç dönen eski cevap yenisinin üstüne yazabilir. Kuşak
   * sayacı ikinci sorunu çözüyor.
   */
  const kusakRef = useRef(0);
  useEffect(() => {
    const metin = sorgu.trim();
    // Kısa sorgu ya da seçilmiş varış: arama yapmıyoruz. Listeyi BURADA
    // temizlemiyoruz — effect gövdesinde senkron setState zincirleme render
    // tetikliyor; temizlik yazma anında, olay işleyicisinde yapılıyor.
    if (varis || metin.length < 3) return;

    const kusak = ++kusakRef.current;
    const zamanlayici = setTimeout(async () => {
      setAraniyor(true);
      try {
        const bulunan = await searchPlaces(metin, coords ?? undefined);
        if (kusak === kusakRef.current) {
          setSonuclar(bulunan);
          setAramaHatasi(null);
        }
      } catch {
        if (kusak === kusakRef.current) {
          setSonuclar([]);
          setAramaHatasi('Arama yapılamadı. İnternet bağlantını kontrol et.');
        }
      } finally {
        if (kusak === kusakRef.current) setAraniyor(false);
      }
    }, ARAMA_GECIKMESI_MS);

    return () => {
      kusakRef.current += 1;
      clearTimeout(zamanlayici);
    };
  }, [sorgu, varis, coords]);

  // Seçili rota değiştiğinde haritayı ona sığdır: kullanıcı alternatife
  // dokununca hangi yolu seçtiğini görmeli.
  useEffect(() => {
    if (!selected || selected.points.length === 0) return;
    mapRef.current?.fitToCoordinates(selected.points, {
      edgePadding: HARITA_KENARI,
      animated: true,
    });
  }, [selected, gorunum]);

  const varisSec = useCallback(
    async (yer: PlaceResult) => {
      Keyboard.dismiss();
      kusakRef.current += 1;
      setAraniyor(false);
      setVaris(yer);
      setSorgu(yer.name);
      setSonuclar([]);
      if (coords) await search(coords, yer.coords);
    },
    [coords, search],
  );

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
    kusakRef.current += 1;
    setAraniyor(false);
    setVaris(null);
    setSorgu('');
    setSonuclar([]);
    setAramaHatasi(null);
    setGorunum('harita');
    clear();
  }, [clear]);

  const detayaGit = useCallback(
    (station: Station) => navigation.navigate('StationDetail', { station }),
    [navigation],
  );

  const konumYok = status === 'denied' || !coords;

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

        {/* Başlangıç sabit: kullanıcının konumu. Roadmap varsayılan olarak
            bunu istiyor; farklı bir başlangıç seçimi ileriki bir iş. */}
        <View style={styles.baslangic}>
          <MaterialCommunityIcons name="circle-slice-8" size={16} color={colors.inkSoft} />
          <Text style={typeScale.small}>
            {konumYok ? 'Konumun bilinmiyor' : 'Başlangıç: bulunduğun konum'}
          </Text>
        </View>

        <SearchField
          value={sorgu}
          onChangeText={(metin) => {
            kusakRef.current += 1;
            setAraniyor(false);
            setSorgu(metin);
            setAramaHatasi(null);
            // Sorgu arama eşiğinin altına düştüyse eski sonuçlar ekranda
            // kalmasın; bu temizliği effect değil, yazma olayı yapıyor.
            if (metin.trim().length < 3) setSonuclar([]);
            // Kullanıcı yazmaya devam ediyorsa seçili varış artık geçersiz.
            if (varis) {
              setVaris(null);
              clear();
            }
          }}
          placeholder="Nereye gidiyorsun?"
          accessibilityLabel="Varış noktası ara"
        />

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

      {konumYok ? (
        <View style={styles.durum}>
          <MaterialCommunityIcons name="map-marker-off-outline" size={34} color={colors.inkSoft} />
          <Text style={typeScale.title}>Konum izni gerekli</Text>
          <Text style={styles.durumAciklama}>
            Rota, bulunduğun konumdan başlıyor. İzni Harita sekmesinden verebilirsin.
          </Text>
        </View>
      ) : sonuclar.length > 0 || araniyor || aramaHatasi ? (
        /* Arama sonuçları haritanın yerini alıyor: iki liste aynı anda
           görünseydi ekran ikiye bölünür, ikisi de dar kalırdı. */
        <View style={styles.sonucAlani}>
          {araniyor && sonuclar.length === 0 ? (
            <View style={styles.ortala}>
              <ActivityIndicator color={colors.ink} />
            </View>
          ) : aramaHatasi ? (
            <Card>
              <Text style={styles.hata}>{aramaHatasi}</Text>
            </Card>
          ) : (
            <FlatList
              data={sonuclar}
              keyExtractor={(yer) => yer.id}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.sonucListesi}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}, ${item.address}`}
                  onPress={() => varisSec(item)}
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
            initialRegion={{ ...coords, latitudeDelta: 0.08, longitudeDelta: 0.08 }}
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
            </View>
          ) : !varis ? (
            <View style={styles.altKatman}>
              <Card>
                <Text style={typeScale.body}>Nereye gideceğini yaz.</Text>
                <Text style={styles.bosAciklama}>
                  Rota bulunduğun konumdan hesaplanır; alternatifler haritada gösterilir.
                </Text>
              </Card>
            </View>
          ) : null}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  baslikAlani: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, gap: spacing.md },
  baslangic: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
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
