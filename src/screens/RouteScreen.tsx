import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import MapView, {
  Marker,
  Polyline,
  PROVIDER_GOOGLE,
  type LongPressEvent,
  type Region,
} from 'react-native-maps';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import {
  Card,
  DestinationBar,
  MapControls,
  ROUTE_SHEET_PEEK,
  RoutePlanSheet,
  RouteStationList,
  SearchField,
  StationPin,
} from '@/components';
import {
  filterToViewport,
  useAreaStations,
  useLocation,
  usePlaceSearch,
  useRouteStations,
  useRoutes,
  useVehicles,
} from '@/hooks';
import { reverseGeocode, type PlaceResult } from '@/services';
import type { TabParamList } from '@/navigation/types';
import type { Coords, Station } from '@/types';
import { env } from '@/config/env';
import { colors, elevation, radius, spacing, type as typeScale } from '@/theme';

/**
 * `fitToCoordinates`'e verilen SALT GÖRSEL kenar payı — rota çizgisi ekranın
 * kenarına yapışmasın diye.
 *
 * Bir zamanlar `mapPadding` ile AYNI değerdi (üstte 150, altta 240). İkisi
 * üst üste biniyordu: Google Maps SDK'sı hem haritanın kendi `padding`ini hem
 * kamera güncellemesinin `edgeInsets`ini uyguluyor. 874pt'lik ekranda
 * 150+240 iki kez düşülünce geriye ~94pt kalıyor ve harita rotayı oraya
 * sığdırmak için ~9 kat uzaklaşıyordu (316 km'lik rotada Libya görünüyordu).
 * Artık UI'ın kapattığı alanı YALNIZ `mapPadding` söylüyor, bu ise sadece
 * estetik pay.
 */
const HARITA_KENARI = {
  top: spacing.xxl,
  right: spacing.xxl,
  bottom: spacing.xxl,
  left: spacing.xxl,
};

/** Üstteki yüzen blok (arama kutusu / DestinationBar + toggle) haritayı kapatıyor. */
const UST_KAPLAMA = 132;

/** Rota yokken altta çekmece yok; Google logosu ekranın dibinde dursun. */
const ALT_KAPLAMA_BOS = spacing.lg;

/**
 * Haritada aynı anda çizilecek koridor istasyonu üst sınırı.
 *
 * `useAreaStations` pinleri `MAX_PINS = 150` ile sınırlıyor ama koridor
 * listesinde böyle bir sınır yoktu: uzun bir rotada 150-250 özel `Marker`
 * (her biri kendi `StationPin` görünümüyle) native tarafta tökezliyor ve
 * pinler ya çok geç çiziliyor ya hiç görünmüyordu
 * (`docs/perf-rota-olusturma-2026-09-09.md` → çözüm E). Liste görünümü
 * hepsini göstermeye devam ediyor; bu yalnız harita katmanı için.
 */
const MAX_KORIDOR_PIN = 80;

/** Başlangıç da konum da yokken haritanın açılacağı yer. */
const TURKIYE_MERKEZI = { latitude: 39.0, longitude: 35.0 };

/** Başlangıç işaretinin çapı — arama kutusundaki halka ikonuyla aynı dil. */
const BASLANGIC_ISARETI = 18;

type Gorunum = 'harita' | 'liste';
/** Hangi arama kutusunun sonuç listesi açık. */
type AktifKutu = 'baslangic' | 'varis' | null;

export default function RouteScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<TabParamList, 'Route'>>();
  const { coords, live } = useLocation();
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
  /**
   * Hangi ucun arama alanı açık. Rota yokken `'varis'` (hedef kutusu);
   * rota varken `null` → DestinationBar; kullanıcı bir satıra dokununca
   * `'baslangic'` / `'varis'`.
   */
  const [duzenle, setDuzenle] = useState<'baslangic' | 'varis' | null>('varis');

  // Rota seçilmeden önce harita boş kalmasın: Harita sekmesindeki gibi
  // çerçevedeki istasyonlar gösteriliyor (`stationStore` önbelleğinden, ağ
  // isteği yok). Rota seçilince yerini koridor istasyonları alıyor.
  const [cerceve, setCerceve] = useState<Region | null>(null);
  const { stations: cevredekiIstasyonlar } = useAreaStations(selected ? null : cerceve);

  const mapRef = useRef<MapView>(null);
  // `onMapReady` gelmeden imperatif kamera çağrıları sessizce düşüyor.
  const [haritaHazir, setHaritaHazir] = useState(false);

  // İki bağımsız arama kutusu, aynı davranış -- ikisi de `usePlaceSearch`'ten.
  const baslangicArama = usePlaceSearch(coords);
  const varisArama = usePlaceSearch(coords);
  const [aktifKutu, setAktifKutu] = useState<AktifKutu>(null);

  const baslangicKoordinati: Coords | null = baslangicArama.selected?.coords ?? coords ?? null;
  const varis = varisArama.selected;
  /**
   * `varis?.id`'nin en güncel hâli, bir ref'te. Haritaya uzun basınca başlayan
   * `reverseGeocode` isteği bitene kadar kullanıcı başka bir hedef seçebilir
   * (arama, ✕, ikinci bir uzun basış) — geç dönen sonuç hâlâ AYNI noktayı mı
   * hedefliyoruz diye bunu kontrol ediyor, yoksa geriye yazıp geçerli seçimi
   * sessizce eziyordu.
   */
  const varisIdRef = useRef<string | null>(null);
  useEffect(() => {
    varisIdRef.current = varis?.id ?? null;
  }, [varis?.id]);
  /** Başlangıç arama alanı yalnız rota varken (DestinationBar açıkken) anlamlı. */
  const baslangicDuzenle = duzenle === 'baslangic' && !!selected;
  /** DestinationBar yerine bir arama alanı gösterilecek mi? */
  const aramaModu = !selected || duzenle !== null;

  /**
   * Haritanın gerçekten açıkta kalan dikdörtgeni. Google logosu, "beni bul"
   * ortalaması ve `fitToCoordinates` bunu esas alıyor; verilmezse logo
   * çekmecenin arkasında kalıyor (SDK onu görünür tutmak için yukarı itiyor →
   * kullanıcı geri bildirimi "logo ekranın ortasında").
   */
  const haritaKaplamasi = useMemo(
    () => ({
      top: UST_KAPLAMA,
      right: 0,
      bottom: selected && varis ? ROUTE_SHEET_PEEK : ALT_KAPLAMA_BOS,
      left: 0,
    }),
    [selected, varis],
  );

  /**
   * Haritaya çizilecek koridor pinleri — görünen çerçeveye göre süzülüp
   * `MAX_KORIDOR_PIN` ile sınırlanıyor (bkz. sabitin yorumu). `useMemo`,
   * `setCerceve` gibi sık durum değişimlerinde marker ağacının boşuna
   * yeniden kurulmasını engelliyor.
   */
  const koridorPinleri = useMemo(() => {
    const hepsi = rotaIstasyonlari.map(({ station }) => station);
    if (hepsi.length <= MAX_KORIDOR_PIN) return hepsi;
    return cerceve
      ? filterToViewport(hepsi, cerceve, MAX_KORIDOR_PIN)
      : hepsi.slice(0, MAX_KORIDOR_PIN);
  }, [rotaIstasyonlari, cerceve]);

  /**
   * İlk konum sabitine BİR KEZ git.
   *
   * `initialRegion` yalnız mount anında uygulanıyor; konum sabiti birkaç
   * saniye sonra geldiği için harita "Türkiye geneli" yedeğinde takılı
   * kalıyordu — kullanıcı ekranı açınca alakasız bir yer görüyordu. Rota
   * seçiliyse ona sığdırma (aşağıdaki effect) zaten devrede, karışmasın.
   *
   * "Bir kez" burada en fazla İKİ odaklanma: `MapScreen`'deki ile aynı iki
   * kilit. İlk değer cihaz önbelleğinden (`live: false`, bayat olabilir)
   * geliyorsa hızlı bir önizleme için oraya gidiyoruz, gerçek GPS sabiti
   * gelince doğru konuma bir kez daha. Tek kilit olsaydı bayat önbellek
   * kamerayı kilitlerdi (bkz. `kararlar.md` → "açılışta harita bayat
   * konumda kalabiliyordu").
   *
   * `haritaHazir` şart: `mapRef.current`'ın dolu olması yerli haritanın hazır
   * olduğu anlamına gelmiyor, `onMapReady` öncesi `animateToRegion` sessizce
   * düşüyor. Kilit çağrının başarısına bakmadan yandığı için, ilk değer zaten
   * canlıysa (önbellek hiç gelmemişse) ikinci bir şans olmazdı.
   */
  const ilkKonumaGidildiRef = useRef(false);
  const ilkCanliKonumaGidildiRef = useRef(false);
  useEffect(() => {
    if (!haritaHazir || !coords || selected) return;
    const kilit = live ? ilkCanliKonumaGidildiRef : ilkKonumaGidildiRef;
    if (kilit.current) return;
    kilit.current = true;
    mapRef.current?.animateToRegion({ ...coords, latitudeDelta: 0.08, longitudeDelta: 0.08 }, 400);
  }, [haritaHazir, coords, live, selected]);

  // Seçili rota değiştiğinde haritayı ona sığdır.
  useEffect(() => {
    if (!selected || selected.points.length === 0) return;
    mapRef.current?.fitToCoordinates(selected.points, {
      edgePadding: HARITA_KENARI,
      animated: true,
    });
  }, [selected, gorunum]);

  /**
   * Rotayı hesapla. İki uçtan biri eksikse hiçbir şey yapmıyor.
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
      setDuzenle(null);
      varisArama.select(yer);
      await rotayiHesapla(baslangicKoordinati, yer);
    },
    [varisArama, baslangicKoordinati, rotayiHesapla],
  );

  const baslangicSec = useCallback(
    async (yer: PlaceResult) => {
      Keyboard.dismiss();
      setAktifKutu(null);
      setDuzenle(null);
      baslangicArama.select(yer);
      // Varış zaten seçiliyse rotayı yeni başlangıca göre yeniden hesapla.
      await rotayiHesapla(yer.coords, varis);
    },
    [baslangicArama, varis, rotayiHesapla],
  );

  /**
   * Haritaya uzun basınca o nokta hedef olur ve rota HEMEN hesaplanır;
   * ters geocode adı ("Atakum, Samsun") arka planda gelir, gelmezse
   * "Haritada seçilen nokta" kalır. `reverseGeocode`'u beklemiyoruz —
   * `expo-location` bazen (özellikle simülatörde) geç/hiç dönmüyor.
   */
  const haritayaUzunBasildi = useCallback(
    (olay: LongPressEvent) => {
      const nokta = olay.nativeEvent.coordinate;
      Keyboard.dismiss();
      setAktifKutu(null);
      setDuzenle(null);
      const yer: PlaceResult = {
        id: `harita:${nokta.latitude.toFixed(5)},${nokta.longitude.toFixed(5)}`,
        name: 'Haritada seçilen nokta',
        address: '',
        coords: nokta,
      };
      varisArama.select(yer);
      void rotayiHesapla(baslangicKoordinati, yer);
      void reverseGeocode(nokta).then((ad) => {
        // Kullanıcı bu arada başka bir hedef seçmiş/rotayı kapatmışsa
        // (varisIdRef artık bu noktayı göstermiyor) eski sonucu uygulama.
        if (ad && varisIdRef.current === yer.id) varisArama.select({ ...yer, name: ad });
      });
    },
    [varisArama, baslangicKoordinati, rotayiHesapla],
  );

  /** Başlangıç ve varışı takas et, rotayı yeniden hesapla. */
  const swapUclar = useCallback(async () => {
    const oncekiVaris = varisArama.selected;
    if (!oncekiVaris) return;
    if (!baslangicArama.selected && !coords) return;
    const oncekiBas: PlaceResult = baslangicArama.selected ?? {
      id: 'konum',
      name: 'Konumunuz',
      address: '',
      coords: coords as Coords,
    };
    baslangicArama.select(oncekiVaris);
    varisArama.select(oncekiBas);
    setDuzenle(null);
    await rotayiHesapla(oncekiVaris.coords, oncekiBas);
  }, [baslangicArama, varisArama, coords, rotayiHesapla]);

  /** ✕ — rotayı ve seçimleri temizle, "Rotanı oluştur" arama durumuna dön. */
  const rotayiKapat = useCallback(() => {
    clear();
    varisArama.reset();
    baslangicArama.reset();
    setDuzenle('varis');
    setAktifKutu(null);
    setGorunum('harita');
  }, [clear, varisArama, baslangicArama]);

  /**
   * Harita ekranındaki istasyon aramasından "rota oluştur" ile geldiğimizde
   * varış noktası `route.params`'ta duruyor. Aynı hedefi ikinci kez
   * işlememek için kimliği bir ref'te tutuyoruz.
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

  const ortala = useCallback(() => {
    if (coords) mapRef.current?.animateCamera({ center: coords }, { duration: 300 });
  }, [coords]);

  const zoomla = useCallback(async (delta: number) => {
    const cam = await mapRef.current?.getCamera();
    if (!cam) return;
    mapRef.current?.animateCamera({ ...cam, zoom: (cam.zoom ?? 12) + delta }, { duration: 200 });
  }, []);
  const yakinlas = useCallback(() => void zoomla(1), [zoomla]);
  const uzaklas = useCallback(() => void zoomla(-1), [zoomla]);

  /** Ne konum ne de elle seçilmiş bir başlangıç var -- rota hesaplanamaz. */
  const baslangicYok = !baslangicKoordinati;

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
   * Üst blok: hedef kutusu / DestinationBar + Harita⇆İstasyonlar toggle.
   * Harita görünümünde haritanın ÜSTÜNDE yüzüyor, liste görünümünde başlık.
   */
  const aramaBlogu = (
    <>
      {aramaModu ? (
        <SearchField
          value={baslangicDuzenle ? baslangicArama.query : varisArama.query}
          onChangeText={(metin) => {
            // Boş metin (İptal ya da ✕) seçili rotayı SİLMEZ — yalnız kutuyu
            // temizler; `clear()` yalnız kullanıcı yeni bir şey yazınca.
            if (baslangicDuzenle) {
              setAktifKutu('baslangic');
              baslangicArama.setQuery(metin);
              if (metin.length > 0 && baslangicArama.selected) clear();
            } else {
              setAktifKutu('varis');
              varisArama.setQuery(metin);
              if (metin.length > 0 && varisArama.selected) clear();
            }
          }}
          onCancel={() => {
            setDuzenle(null);
            setAktifKutu(null);
          }}
          placeholder={
            baslangicDuzenle ? 'Başlangıç noktası' : selected ? 'Varış noktası' : 'Rotanı oluştur'
          }
          accessibilityLabel={baslangicDuzenle ? 'Başlangıç noktası ara' : 'Varış noktası ara'}
        />
      ) : (
        <DestinationBar
          originLabel={baslangicArama.selected?.name ?? 'Konumunuz'}
          destinationLabel={varis?.name ?? ''}
          onEditOrigin={() => {
            setDuzenle('baslangic');
            setAktifKutu('baslangic');
          }}
          onEditDestination={() => {
            setDuzenle('varis');
            setAktifKutu('varis');
          }}
          onSwap={() => void swapUclar()}
        />
      )}

      {selected ? (
        <View style={styles.toggle}>
          {(['harita', 'liste'] as const).map((secenek) => {
            const etkin = gorunum === secenek;
            return (
              <Pressable
                key={secenek}
                accessibilityRole="tab"
                accessibilityState={{ selected: etkin }}
                onPress={() => setGorunum(secenek)}
                style={[styles.toggleSecenek, etkin && styles.toggleEtkin]}
              >
                <Text style={[styles.toggleMetni, etkin && styles.toggleMetniEtkin]}>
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
      <View style={styles.sonucKatmani}>
        {aktifArama.loading && aktifArama.results.length === 0 ? (
          <View style={styles.ortalaKutu}>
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

  // Liste görünümü: harita yerine tam ekran liste, üst blok normal başlık.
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
          setHaritaHazir(true);
          if (selected)
            mapRef.current?.fitToCoordinates(selected.points, {
              edgePadding: HARITA_KENARI,
              animated: false,
            });
        }}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          ...(baslangicKoordinati ?? TURKIYE_MERKEZI),
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        }}
        onRegionChangeComplete={setCerceve}
        // Haritaya uzun bas → o nokta hedef (Google/Apple deseni; kısa dokunuş
        // kaydırırken kazara tetiklenirdi).
        onLongPress={haritayaUzunBasildi}
        mapPadding={haritaKaplamasi}
        showsUserLocation
        showsMyLocationButton={false}
        toolbarEnabled={false}
      >
        {/* Alternatifler soluk gri, dokununca seçilir; seçili rota dolu mint,
            en üstte çizilir. */}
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
        {(selected ? koridorPinleri : cevredekiIstasyonlar).map((station) => (
          <Marker
            key={station.id}
            coordinate={station.coords}
            anchor={{ x: 0.5, y: 1 }}
            title={station.name}
            description={station.maxPowerKw ? `${Math.round(station.maxPowerKw)} kW` : undefined}
            onCalloutPress={() => detayaGit(station)}
          >
            <StationPin currentType={station.currentType} />
          </Marker>
        ))}

        {/* Rota çizilince başlangıç da işaretleniyor. Olmadığı sürece çizgi
            "boşlukta başlıyor" gibi duruyordu (kullanıcı geri bildirimi);
            ayrıca OSRM başlangıcı en yakın yola oturttuğu için seçilen nokta
            ile çizginin başladığı yer arasında birkaç on metre olabiliyor —
            işaret bu farkı görünür kılıyor. */}
        {selected && baslangicKoordinati ? (
          <Marker
            coordinate={baslangicKoordinati}
            anchor={{ x: 0.5, y: 0.5 }}
            title={baslangicArama.selected?.name ?? 'Konumunuz'}
          >
            <View style={styles.baslangicIsareti} />
          </Marker>
        ) : null}
        {varis ? <Marker coordinate={varis.coords} title={varis.name} /> : null}
      </MapView>

      <SafeAreaView
        style={styles.ustKatman}
        edges={['top', 'left', 'right']}
        pointerEvents="box-none"
      >
        {aramaBlogu}
        {aramaSonuclari ? null : (
          <MapControls
            onRecenter={ortala}
            onZoomIn={yakinlas}
            onZoomOut={uzaklas}
            style={styles.kontroller}
          />
        )}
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
              Konum izni verilmemiş. Üstteki kutuya bir yer yazabilir ya da izni Harita sekmesinden
              verebilirsin.
            </Text>
          </Card>
        </View>
      ) : error ? (
        <View style={styles.altKatman}>
          <Card>
            <Text style={styles.hata}>{error}</Text>
          </Card>
        </View>
      ) : selected && varis ? (
        <RoutePlanSheet
          routes={routes}
          selected={selected}
          onSelect={select}
          onStart={() => {
            if (selected) navigation.navigate('Navigation', { route: selected });
          }}
          onClose={rotayiKapat}
          destination={varis.coords}
          destinationLabel={varis.name}
          origin={baslangicArama.selected?.coords ?? null}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  dolu: { flex: 1, backgroundColor: colors.paper },

  baslangicIsareti: {
    width: BASLANGIC_ISARETI,
    height: BASLANGIC_ISARETI,
    borderRadius: BASLANGIC_ISARETI / 2,
    backgroundColor: colors.surface,
    borderWidth: 4,
    borderColor: colors.brand,
  },

  ustKatman: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },

  // Harita⇆İstasyonlar: ortada duran yüzen bir pill (segmentli).
  toggle: {
    alignSelf: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    ...elevation.floating,
  },
  toggleSecenek: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
  toggleEtkin: { backgroundColor: colors.brand },
  toggleMetni: { ...typeScale.small, color: colors.inkSoft },
  toggleMetniEtkin: { color: colors.onInk, fontWeight: '600' },

  // Arama bloğunun hemen altında, sağa yaslı — ortada yüzmesin.
  kontroller: { alignSelf: 'flex-end' },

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
  baslikAlani: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },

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

  durum: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xxl, gap: spacing.lg },
  durumAciklama: { ...typeScale.bodySoft, maxWidth: 340 },
  ortalaKutu: { paddingVertical: spacing.xxl, alignItems: 'center' },
  hata: { ...typeScale.small, color: colors.danger },
  bosAciklama: { ...typeScale.small, marginTop: spacing.xs },
});
