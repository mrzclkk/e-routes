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
  Card,
  MapAppButtons,
  RouteCard,
  RouteStationList,
  SearchField,
  StationPin,
} from '@/components';
import {
  useAreaStations,
  useLocation,
  usePlaceSearch,
  useRouteStations,
  useRoutes,
  useVehicles,
} from '@/hooks';
import type { PlaceResult } from '@/services';
import type { TabParamList } from '@/navigation/types';
import type { Coords, Station } from '@/types';
import { env } from '@/config/env';
import { colors, elevation, radius, spacing, type as typeScale } from '@/theme';

/**
 * Rota haritaya sığdırılırken kenarlarda bırakılan boşluk. Aynı değer
 * `mapPadding` olarak da veriliyor: arama kutuları üstte, rota kartı altta
 * haritanın ÜSTÜNDE durduğu için ortalama açıkta kalan alana göre yapılmalı.
 */
const HARITA_KENARI = { top: 150, right: 24, bottom: 190, left: 24 };

/** Başlangıç da konum da yokken haritanın açılacağı yer. */
const TURKIYE_MERKEZI = { latitude: 39.0, longitude: 35.0 };

type Gorunum = 'harita' | 'liste';
/** Hangi arama kutusunun sonuç listesi açık. */
type AktifKutu = 'baslangic' | 'varis' | null;

export default function RouteScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<TabParamList, 'Route'>>();
  const { coords, status } = useLocation();
  const { routes, selected, loading, error, search, select, clear } = useRoutes();
  // Seçili aracın soketleri koridor listesinde "aracına uygun" rozetini ve
  // uyuşmayan istasyonların soluk gösterimini besliyor. Araç yoksa nötr.
  const { defaultVehicle } = useVehicles();
  // Rota seçilmeden istek atılmıyor; koridor taraması tek çağrıda onlarca arama.
  const {
    stations: rotaIstasyonlari,
    loading: istasyonlarYukleniyor,
    error: istasyonHatasi,
  } = useRouteStations(selected, defaultVehicle?.connectorTypes);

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

  /**
   * Arama kutuları + sekmeler. Harita görünümünde haritanın ÜSTÜNDE yüzüyor
   * (Harita sekmesindeki desen), liste görünümünde normal başlık olarak.
   */
  const aramaBlogu = (
    <>
      {/* Kutular ayrı ayrı yüzüyor; her biri kendi gölgesiyle haritadan
          ayrılıyor. Yanlarındaki ikonlar kaldırıldı: harita zemininde
          okunmuyorlardı ve yer tutuyorlardı -- hangi kutunun ne olduğunu
          zaten yer tutucu metni söylüyor. */}
      <View style={styles.aramaSarmal}>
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

      <View style={styles.aramaSarmal}>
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

      {/* Rota bulunduğunda harita ile liste arasında geçiş. */}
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
    </>
  );

  const aramaSonuclari =
    aktifArama && (aktifArama.results.length > 0 || aktifArama.loading || aktifArama.error) ? (
      /* Sonuçlar da yüzen bir katman: haritanın yerini almıyor, üstüne
         biniyor. Hangi kutunun sonuçları -- en son yazılan kutununki. */
      <View style={styles.sonucKatmani}>
        {aktifArama.loading && aktifArama.results.length === 0 ? (
          <View style={styles.ortala}>
            <ActivityIndicator color={colors.ink} />
          </View>
        ) : aktifArama.error ? (
          <Text style={styles.sonucHatasi}>{aktifArama.error}</Text>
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
    ) : null;

  // Liste görünümü: harita yerine tam ekran liste, arama bloğu üstte normal
  // (yüzen değil) başlık olarak duruyor.
  if (selected && gorunum === 'liste') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.baslikAlani}>{aramaBlogu}</View>
        {aramaSonuclari ?? (
          <RouteStationList
            stations={rotaIstasyonlari}
            loading={istasyonlarYukleniyor}
            error={istasyonHatasi}
            onOpenDetail={detayaGit}
          />
        )}
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.dolu}>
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
        // Konum izni yokken de harita çizilebiliyor (başlangıç elle seçilmiş
        // olabilir), o yüzden `coords` değil başlangıç noktası.
        initialRegion={{
          ...(baslangicKoordinati ?? TURKIYE_MERKEZI),
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        }}
        // Kaydırma bitince tetikleniyor; çerçevedeki istasyonlar buna göre
        // süzülüyor (rota seçiliyken bu liste zaten kullanılmıyor).
        onRegionChangeComplete={setCerceve}
        // Arama kutuları ve rota kartı haritanın üstünde duruyor; ortalama
        // yalnızca açıkta kalan dikdörtgene göre yapılsın.
        mapPadding={HARITA_KENARI}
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

        {/* Rota seçiliyse koridordaki istasyonlar, değilse çerçevedekiler. */}
        {(selected ? rotaIstasyonlari.map(({ station }) => station) : cevredekiIstasyonlar).map(
          (station) => (
            <Marker
              key={station.id}
              coordinate={station.coords}
              // Damlanın ucu koordinatı göstermeli, merkezi değil.
              anchor={{ x: 0.5, y: 1 }}
              title={station.name}
              description={station.maxPowerKw ? `${Math.round(station.maxPowerKw)} kW` : undefined}
              onCalloutPress={() => detayaGit(station)}
            >
              <StationPin currentType={station.currentType} />
            </Marker>
          ),
        )}

        {varis ? <Marker coordinate={varis.coords} title={varis.name} /> : null}
      </MapView>

      {/* Üst katman: `box-none` sayesinde aradaki boşluklardan haritaya
          dokunulabiliyor, yalnızca kutuların kendisi dokunmayı yakalıyor. */}
      <SafeAreaView
        style={styles.ustKatman}
        edges={['top', 'left', 'right']}
        pointerEvents="box-none"
      >
        {aramaBlogu}
        {aramaSonuclari}
      </SafeAreaView>

      {loading ? (
        <View style={styles.yukleniyorKatmani}>
          <ActivityIndicator color={colors.ink} />
          <Text style={typeScale.small}>Rota hesaplanıyor…</Text>
        </View>
      ) : null}

      {baslangicYok ? (
        <View style={styles.altKatman}>
          <Card>
            <Text style={typeScale.body}>Başlangıç noktası gerekli</Text>
            <Text style={styles.bosAciklama}>
              Konum izni verilmemiş. Yukarıdaki &quot;Nereden?&quot; kutusuna bir yer yazabilir ya
              da izni Harita sekmesinden verebilirsin.
            </Text>
          </Card>
        </View>
      ) : error ? (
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
                actions={
                  selected?.id === r.id && varis ? (
                    <MapAppButtons
                      yon="dikey"
                      destination={varis.coords}
                      destinationLabel={varis.name}
                      // Başlangıç elle seçildiyse onu geçiyoruz; boşsa harita
                      // uygulaması mevcut konumdan başlatıyor.
                      origin={baslangicArama.selected?.coords ?? null}
                    />
                  ) : null
                }
              />
            ))}
          </ScrollView>
          {routes.length === 1 ? (
            // Harita zemininde düz metin okunmuyordu (harita etiketleriyle
            // iç içe geçiyor); kendi zemini olan bir hapın içinde.
            <View style={styles.notHap}>
              <Text style={styles.tekRotaNotu}>Bu mesafe için tek sürülebilir rota bulundu.</Text>
            </View>
          ) : null}
          {/* İstasyon sapma süreleri OSRM'den (OpenStreetMap yol verisi)
              hesaplanıyor; lisans atfı gerekli. */}
          <Text style={styles.atif}>İstasyon sapmaları: © OpenStreetMap katkıcıları · OSRM</Text>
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
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  dolu: { flex: 1, backgroundColor: colors.paper },

  // Harita görünümünde arama bloğu haritanın üstünde yüzüyor.
  ustKatman: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },
  // Her kutu kendi gölgesiyle haritadan ayrılıyor.
  // SearchField artık tam yuvarlak; sarmalayıcının yarıçapı aynı olmalı,
  // yoksa gölge köşeli bir kutunun şeklini alır.
  aramaSarmal: { ...elevation.floating, borderRadius: radius.pill },

  sonucKatmani: {
    maxHeight: 320,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    ...elevation.floating,
  },
  sonucHatasi: { ...typeScale.small, color: colors.danger, padding: spacing.md },
  // Boşluklar bilinçli dar: bu ekranın işi haritayı göstermek.
  baslikAlani: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },
  // Dış kap: arama kutuları ve HPC/DC/AC çipleriyle aynı dil -- beyaz zemin,
  // ince kenarlık, tam yuvarlak, hafif gölge. Eskiden gri zeminli (surfaceSunken)
  // ve köşesi az yuvarlaktı (radius.md); üstündeki beyaz pill kutularla
  // uyuşmuyordu.
  sekmeler: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    ...elevation.floating,
  },
  sekme: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  // Seçili sekme: ChipSelect'teki `chipActive` ile aynı ikili (brand dolgu +
  // onInk yazı) -- uygulamada "seçili" her yerde aynı renk anlamına geliyor.
  sekmeEtkin: { backgroundColor: colors.brand },
  sekmeMetni: { ...typeScale.small, color: colors.inkSoft },
  sekmeMetniEtkin: { color: colors.onInk, fontWeight: '600' },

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

  haritaAlani: { flex: 1, marginTop: spacing.sm },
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
    bottom: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.xs,
  },
  kartlar: { gap: spacing.sm, paddingRight: spacing.lg },
  notHap: {
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  tekRotaNotu: { ...typeScale.caption, textAlign: 'center' },
  atif: {
    ...typeScale.caption,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },

  durum: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xxl, gap: spacing.lg },
  durumAciklama: { ...typeScale.bodySoft, maxWidth: 340 },
  ortala: { paddingVertical: spacing.xxl, alignItems: 'center' },
  hata: { ...typeScale.small, color: colors.danger },
  bosAciklama: { ...typeScale.small, marginTop: spacing.xs },
});
