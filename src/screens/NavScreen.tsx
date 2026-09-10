import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  LayoutAnimation,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useKeepAwake } from 'expo-keep-awake';
import {
  BackButton,
  BottomDrawer,
  Button,
  Card,
  LoadingOverlay,
  MapControls,
  ManeuverBanner,
  RouteStartDot,
  StationListItem,
  StationPin,
} from '@/components';
import GlassSurface from '@/components/Glass';
import { acikHaritaStili } from '@/theme/mapStyle';
import {
  filterToViewport,
  useNavGuide,
  useRoutes,
  useTomTomAttribution,
  useVehicles,
} from '@/hooks';
import { formatDuration, formatDetourLabel } from '@/types';
import type { RootStackParamList } from '@/navigation/types';
import type { Route, Station } from '@/types';
import { formatDistance } from '@/utils/geo';
import { colors, elevation, radius, spacing, type as typeScale } from '@/theme';

const NAV_ZOOM = 17;
const NAV_PITCH = 45;
/**
 * Alt bar kapalı yüksekliği; `MapControls` bunun hemen üstüne oturur.
 * Tutamaç alanı (52) + cam durum barı (80) + barın alt boşluğu (12) = 144;
 * 4 punto pay. Bar cam yüzeye taşınınca kendi iç boşluğunu kazandığı için
 * 132'den yükseldi — küçültülürse bar peek'te kırpılır.
 */
const PEEK_HEIGHT = 148;
/** İzin var ama bu süre boyunca hiç sabit gelmediyse "Konum gerekli" kartı. */
const KONUM_BEKLEME_MS = 8000;
/**
 * Haritaya çizilecek en fazla istasyon pin'i. Liste tamamı kalıyor; sınır
 * yalnız harita için: `react-native-maps` özel marker'ları native tarafta tek
 * tek bitmap'e çeviriyor, birkaç yüz tanesi kareyi düşürüyor (Rota ekranında
 * aynı sınır `MAX_KORIDOR_PIN` adıyla var). Liste zaten yakın→uzak sıralı,
 * yani ilk N = "önümdeki ilk N istasyon" — sürerken ilgilenilen küme bu.
 */
const MAX_NAV_PIN = 24;

function saat(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Sessiz canlı rehber (Spec 2B). Seçili rotayı param alır; sapınca
 * KENDİLİĞİNDEN yeniden hesaplamaz (otomatik reroute hâlâ kapsam dışı — o
 * Spec 2C), ama kullanıcı çekmeceden bir istasyona "Durağa ekle" derse rota
 * GÜNCEL konumdan o istasyondan geçip asıl varışa varacak şekilde elle
 * yeniden hesaplanır (`durakEkle`, RouteScreen'deki aynı desen). Kamera yöne
 * döner, üstte manevra banner'ı, altta kalan/varış + Çıkış; çekmeceyi
 * çekince önümüzdeki istasyonlar (30 sn).
 *
 * Bozuk rota param'ında (spec §3.5) rehber alt bileşeni HİÇ mount edilmez —
 * hook'lar koşulsuz olmalı, o yüzden ayrı bileşen.
 */
export default function NavScreen() {
  const navigation = useNavigation();
  const { params } = useRoute<RouteProp<RootStackParamList, 'Navigation'>>();
  const bitir = useCallback(() => navigation.goBack(), [navigation]);

  if (params.route.points.length < 2) {
    return (
      <NavDurumKarti
        baslik="Rota geçersiz"
        mesaj="Bu rota görüntülenemiyor. Rota ekranına dönüp yeniden oluştur."
        onBitir={bitir}
      />
    );
  }
  return <NavRehber route={params.route} onBitir={bitir} />;
}

/** Tam ekran ortalı durum kartı — "Rota geçersiz" ve "Konum gerekli" için ortak. */
function NavDurumKarti({
  baslik,
  mesaj,
  onBitir,
}: {
  baslik: string;
  mesaj?: string;
  onBitir: () => void;
}) {
  return (
    <SafeAreaView style={styles.durum} edges={['top', 'bottom', 'left', 'right']}>
      <Card style={styles.durumKart}>
        <Text style={typeScale.subtitle}>{baslik}</Text>
        {mesaj ? <Text style={styles.durumMesaj}>{mesaj}</Text> : null}
        <Button label="Bitir" block onPress={onBitir} />
      </Card>
    </SafeAreaView>
  );
}

function NavRehber({ route, onBitir }: { route: Route; onBitir: () => void }) {
  useKeepAwake();
  const navigation = useNavigation();
  const { defaultVehicle } = useVehicles();
  const tomtomAtfi = useTomTomAttribution();
  const { height } = useWindowDimensions();

  const [cekmeceAcik, setCekmeceAcik] = useState(false);
  const [cikisSor, setCikisSor] = useState(false);
  const [takip, setTakip] = useState(true);
  const [acikId, setAcikId] = useState<string | null>(null);
  const [konumBekleme, setKonumBekleme] = useState(false);
  // Görünür harita çerçevesi — yalnız istasyon pin'lerini süzmek için.
  const [cerceve, setCerceve] = useState<Region | null>(null);

  /**
   * "Durağa ekle" — rota koridoru kartlarındaki (RouteScreen) aynı buton
   * burada da var: dokunulan istasyon ARA DURAK olur, rota GÜNCEL konumdan
   * bu duraktan geçip asıl varışa (`route`'un son noktası, DEĞİŞMEZ) varacak
   * şekilde yeniden hesaplanır. Kaldırma/yeniden sıralama kapsam dışı
   * (RouteScreen'deki "Durağa ekle" kararıyla aynı sınır, kararlar.md).
   */
  const [duraklar, setDuraklar] = useState<Station[]>([]);
  const eklenenDuraklarKimlikleri = useMemo(() => new Set(duraklar.map((s) => s.id)), [duraklar]);
  const { selected: hesaplananRota, search: rotaAra, loading: durakHesaplaniyor } = useRoutes();
  // Sürüşte kullanılan CANLI rota: hiç durak eklenmediyse ekranın aldığı
  // `route` param'ı, eklendiyse en son başarılı yeniden hesaplamanın sonucu.
  const canliRota = hesaplananRota ?? route;

  // Konum izni/servisi + sabit + istasyon isteği durumu `useNavGuide`'dan
  // geliyor (Mirza, `695158c`) — NavScreen `useLocation`'a ayrıca abone olmuyor.
  // Üçüncü argüman istasyonları GİZLEMİYOR, yalnız 30 sn'lik tazelemeyi
  // çekmece açıkken çalıştırıyor: pin'ler ve peek etiketi hep dolu olmalı.
  // `route` DEĞİL `canliRota`: bir durak eklendiğinde rehber de yeni rotaya
  // göre yeniden kurulmalı (ilerleme, istasyonlar, sonraki manevra).
  const guide = useNavGuide(canliRota, defaultVehicle?.connectorTypes, cekmeceAcik);
  const mapRef = useRef<MapView>(null);

  const konumYok = guide.locationStatus === 'denied';
  const konumHazir = guide.hasFix;

  /**
   * Kameranın baktığı nokta.
   *
   * Rota üstündeyken rotaya OTURTULMUŞ nokta (`snapped`): çizgi ekranda
   * titremeden sabit kalıyor. Rotadan çıkıldığında bu yanlış — `snapped`
   * sürücünün BULUNMADIĞI bir yeri gösteriyor, kendi konum imleci
   * (`showsUserLocation`) ekran dışında kalıyordu (kullanıcı geri bildirimi:
   * "başlangıç noktası yok"). Sapmışken kamera gerçek okumayı takip ediyor.
   */
  const kameraHedefi = guide.phase === 'offRoute' ? (guide.coords ?? guide.snapped) : guide.snapped;

  // "Durağa ekle" en GÜNCEL konumdan hesaplamalı ama kendi referansı her GPS
  // tikinde değişmemeli (`StationListItem` `memo`'lu; `kameraHedefi` her
  // render'da yeni bir nesne, callback'e doğrudan bağımlılık yapılırsa liste
  // her konum okumasında yeniden kurulur). Güncel konum bir ref'te tutulup
  // yalnızca dokunma ANINDA (`durakEkle` çağrıldığında) okunuyor.
  const konumRef = useRef(kameraHedefi);
  useEffect(() => {
    konumRef.current = kameraHedefi;
    // `kameraHedefi` her render'da yeni bir nesne — koordinatlarına bağlan
    // (yukarıdaki kamera efektiyle aynı desen).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kameraHedefi.latitude, kameraHedefi.longitude]);

  // Takip kilidi açıkken kamerayı her guide değişiminde konuma + yöne taşı.
  // Render sırasında DEĞİL — `mapRef.current` bir yan etki, effect'e ait.
  useEffect(() => {
    if (!takip) return;
    mapRef.current?.animateCamera(
      { center: kameraHedefi, pitch: NAV_PITCH, zoom: NAV_ZOOM },
      { duration: 700 },
    );
    // `kameraHedefi` her render'da yeni bir nesne — koordinatlarına bağlan,
    // yoksa her render kamerayı yeniden oynatır (gereksiz titreme).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [takip, kameraHedefi.latitude, kameraHedefi.longitude]);

  // Harita YÖNÜ ayrı: pusula tikinde `setCamera` ile ANINDA döner (animasyon
  // yok). `animateCamera`'ya duration'lı heading vermek, her tikte 700ms'lik
  // animasyonu kesip yeniden başlatıyordu — dönüş donuk/takılmalı görünüyordu.
  // Ayrı ve anlık olunca harita telefona "yapışık" dönüyor (gerçek nav hissi).
  useEffect(() => {
    if (takip) mapRef.current?.setCamera({ heading: guide.heading });
  }, [takip, guide.heading]);

  // 8 sn içinde hiç sabit gelmediyse "Konum gerekli" (izin var ama servis
  // takılı olabilir). Sabit gelince ya da izin reddedilince timer anlamsız —
  // saate bağlı olduğu için setState yalnız setTimeout içinde (useNavGuide deseni).
  useEffect(() => {
    const bekle = !konumHazir && !konumYok;
    const id = setTimeout(() => setKonumBekleme(bekle), bekle ? KONUM_BEKLEME_MS : 0);
    return () => clearTimeout(id);
  }, [konumHazir, konumYok]);

  const ortala = useCallback(() => {
    setTakip(true);
    mapRef.current?.animateCamera(
      { center: kameraHedefi, heading: guide.heading, pitch: NAV_PITCH, zoom: NAV_ZOOM },
      { duration: 300 },
    );
  }, [kameraHedefi, guide.heading]);

  const zoomla = useCallback(async (d: number) => {
    const cam = await mapRef.current?.getCamera();
    if (cam) {
      mapRef.current?.animateCamera(
        { ...cam, zoom: (cam.zoom ?? NAV_ZOOM) + d },
        { duration: 200 },
      );
    }
  }, []);

  /**
   * Çekmecedeki bir istasyon kartında "Durağa ekle": rotayı, konumdan (ref'ten
   * okunuyor, bkz. yukarı) bu istasyona uğrayıp asıl varışa (`route`'un son
   * noktası — durak eklemek varışı DEĞİŞTİRMEZ) varacak şekilde yeniden
   * hesaplar. Başarısızsa (ağ hatası vb.) eklenen durağı geri alır — kart
   * yanlışlıkla "eklendi" görünüp de rota değişmeden kalmasın.
   */
  const durakEkle = useCallback(
    (istasyon: Station) => {
      if (eklenenDuraklarKimlikleri.has(istasyon.id)) return;
      const oncekiDuraklar = duraklar;
      const yeniDuraklar = [...duraklar, istasyon];
      setDuraklar(yeniDuraklar);
      void rotaAra(
        konumRef.current,
        route.points[route.points.length - 1],
        yeniDuraklar.map((s) => s.coords),
      ).then((basarili) => {
        if (!basarili) setDuraklar(oncekiDuraklar);
      });
    },
    [duraklar, eklenenDuraklarKimlikleri, route, rotaAra],
  );

  const detaya = useCallback(
    (s: Station) => navigation.navigate('StationDetail', { station: s }),
    [navigation],
  );
  const kartiCevir = useCallback((s: Station) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setAcikId((onceki) => (onceki === s.id ? null : s.id));
  }, []);

  const bar = height * 0.55;

  /**
   * Haritaya çizilecek istasyonlar (en fazla `MAX_NAV_PIN`).
   *
   * TAKİP AÇIKKEN (varsayılan, sürerken): rota sırasına göre EN YAKIN N —
   * yani "önümdeki ilk N istasyon". `NAV_ZOOM=17` sokak ölçeğinde kamerayı
   * ekrandaki ÇERÇEVEYE göre süzseydik (aşağıdaki gibi) neredeyse HER ZAMAN
   * sıfır istasyon dönerdi: 58 km'lik bir rotada istasyonlar km'lerce
   * arayla, sokak ölçeğindeki görünen alan onlardan hiçbirini kapsamıyor.
   * Bu tam olarak kullanıcının bildirdiği hata: "rotayı başlatınca hiç
   * istasyon gözükmüyor" — tutamaçtaki "N istasyon önünde" doğruydu, harita
   * boştu (bulundu: `react-compiler-purity-reviewer` turu değil, gerçek
   * cihaz/simülatör testinde görüldü, 2026-09-09).
   *
   * TAKİP KAPALIYKEN (kullanıcı haritayı elle kaydırdı, önden bakıyor):
   * ÇERÇEVEDEKİ N — nereye bakılırsa oradaki istasyonlar gelsin diye
   * (`kararlar.md` → "harita pin sınırı BAŞTAN N değil, ÇERÇEVEDEKİ N
   * olmalı" kuralı, burada `takip` şartıyla daraltıldı). Çerçeve henüz
   * gelmediyse (ilk kare) yine baştan N.
   *
   * `guide.stationsAhead` her render'da YENİ bir dizi (ilerledikçe süzülüyor);
   * doğrudan bağlansaydık her konum okumasında marker'lar yeniden kurulurdu.
   * Kimlik listesi sabit anahtar oluyor (`useNavGuide`'daki connectorTypes
   * deseninin aynısı).
   *
   * VARSAYIM: aynı rota + aynı soket seti için bir istasyonun `detour`'u
   * (marker açıklamasına giriyor) sabit — `routeStations.ts` sapmayı yalnız
   * geometriden hesaplıyor, trafiğe ya da canlı doluluğa bakmıyor. O gün
   * gelirse (trafik-duyarlı `/table`, canlı doluluk alanı) anahtar da o alanı
   * içermeli, yoksa 30 sn'lik tazeleme haritada görünmez.
   */
  const gorunenPinler =
    !takip && cerceve
      ? (() => {
          const secili = new Set(
            filterToViewport(
              guide.stationsAhead.map((r) => r.station),
              cerceve,
              MAX_NAV_PIN,
            ).map((s) => s.id),
          );
          return guide.stationsAhead.filter((r) => secili.has(r.station.id));
        })()
      : guide.stationsAhead.slice(0, MAX_NAV_PIN);
  const pinAnahtari = gorunenPinler.map((r) => r.station.id).join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const haritaPinleri = useMemo(() => gorunenPinler, [pinAnahtari]);

  /**
   * Çekmece tutamacındaki ipucu. Boş bırakılırsa kullanıcı altta bir liste
   * olduğunu hiç anlamıyordu — sayı hem "çekilecek bir şey var" diyor hem
   * çekmeden önce kaç seçenek olduğunu söylüyor.
   */
  const istasyonEtiketi = guide.stationsLoading
    ? 'İstasyonlar aranıyor…'
    : guide.stationsAhead.length > 0
      ? `${guide.stationsAhead.length} istasyon önünde`
      : '';

  if (konumYok || konumBekleme) {
    return (
      <NavDurumKarti
        baslik="Konum gerekli"
        mesaj="Sürüş rehberi için konum izni ve açık konum servisi gerekiyor. İzni Harita sekmesinden ya da Ayarlar'dan verebilirsin."
        onBitir={onBitir}
      />
    );
  }

  return (
    <View style={styles.dolu}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        // MapScreen/RouteScreen ile aynı açık, sessiz zemin.
        customMapStyle={acikHaritaStili}
        style={StyleSheet.absoluteFill}
        initialCamera={{ center: route.points[0], heading: 0, pitch: NAV_PITCH, zoom: NAV_ZOOM }}
        // Çekmecenin AÇIK değil KAPALI yüksekliği: `mapPadding` haritaya
        // "altımın şu kadarı kapalı" diyor ve Google logosunu o kadar yukarı
        // itiyor. Açık yükseklik (ekranın %55'i) verilince logo ekranın tam
        // ortasında kalıyordu (kullanıcı geri bildirimi). Yan fayda: puck da
        // görünür alanın ortasına oturuyor, yani önündeki yol görünüyor.
        mapPadding={{ top: 0, bottom: PEEK_HEIGHT, left: 0, right: 0 }}
        showsUserLocation
        showsMyLocationButton={false}
        toolbarEnabled={false}
        onPanDrag={() => setTakip(false)}
        onRegionChangeComplete={setCerceve}
      >
        {/* `canliRota`: durak eklenmediyse `route` ile aynı referans, eklendiyse
            yeniden hesaplanmış güncel yol. */}
        <Polyline coordinates={canliRota.points} strokeColor={colors.brand} strokeWidth={6} />

        {/* Önümüzdeki istasyonlar rota çizgisinin üstünde. Geride kalanlar
            `stationsAhead` süzgecinde zaten düşüyor — sürücü geçtiği
            istasyonu haritada görmesin. */}
        {haritaPinleri.map((r) => (
          <Marker
            key={r.station.id}
            coordinate={r.station.coords}
            anchor={{ x: 0.5, y: 1 }}
            title={r.station.name}
            description={formatDetourLabel(r.detour)}
            onCalloutPress={() => detaya(r.station)}
          >
            <StationPin currentType={r.station.currentType} />
          </Marker>
        ))}

        {/* Rotanın iki ucu. İşaretsizken çizgi haritada "boşlukta başlayıp
            boşlukta biten" bir şerit gibi duruyordu (kullanıcı geri
            bildirimi); Rota ekranındaki işaretin aynısı. */}
        <Marker
          coordinate={route.points[0]}
          anchor={{ x: 0.5, y: 0.5 }}
          title="Rota başlangıcı"
          tracksViewChanges={false}
        >
          <RouteStartDot />
        </Marker>
        <Marker coordinate={route.points[route.points.length - 1]} title="Varış" />
      </MapView>

      <SafeAreaView style={styles.ust} edges={['top', 'left', 'right']} pointerEvents="box-none">
        <View style={styles.ustRow}>
          <BackButton onPress={() => setCikisSor(true)} style={styles.geri} />
          <View style={styles.bannerSlot}>
            {guide.phase === 'arrived' ? (
              <GlassSurface radius={radius.lg} strong style={styles.varis}>
                <Text style={typeScale.subtitle}>Vardınız</Text>
                <Button label="Bitir" onPress={onBitir} style={styles.varisBtn} />
              </GlassSurface>
            ) : (
              <ManeuverBanner maneuver={guide.nextManeuver} offRoute={guide.phase === 'offRoute'} />
            )}
          </View>
        </View>
      </SafeAreaView>

      <BottomDrawer
        peekHeight={PEEK_HEIGHT}
        expandedHeight={Math.round(bar)}
        expanded={cekmeceAcik}
        onExpandedChange={setCekmeceAcik}
        peekLabel={istasyonEtiketi}
        // Diğer harita ekranlarıyla (Map/Route) birebir aynı davranış: artık
        // `!cekmeceAcik` koşuluyla ışınlanarak görünüp kaybolmuyor, çekmeceyle
        // birlikte sürekli kayıyor (kararlar.md → "aboveSlot sözleşmesi").
        aboveSlot={
          <MapControls
            onRecenter={ortala}
            onZoomIn={() => void zoomla(1)}
            onZoomOut={() => void zoomla(-1)}
          />
        }
      >
        {/* Sürüş barı sabit; istasyon listesi altında KAYDIRILABİLİR. Önce
            hepsi tek bir `View` içindeydi: çekmece yüksekliği sabit olduğu
            için üç-dört istasyondan sonrasına ulaşılamıyordu. */}
        <GlassSurface radius={radius.xl} strong style={styles.durumBar}>
          <View style={styles.barOzet}>
            <Text style={styles.barSure}>{formatDuration(guide.remainingSeconds)}</Text>
            <Text style={styles.barAlt}>
              {`${formatDistance(guide.remainingMeters)} · varış ${saat(guide.eta)}`}
            </Text>
          </View>
          <Button label="Çıkış" onPress={() => setCikisSor(true)} style={styles.cikis} />
        </GlassSurface>

        <ScrollView
          contentContainerStyle={styles.liste}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {guide.stationsLoading && guide.stationsAhead.length === 0 ? (
            <View style={styles.araniyor}>
              <ActivityIndicator color={colors.brand} />
              <Text style={styles.bos}>İstasyonlar aranıyor…</Text>
            </View>
          ) : guide.stationsAhead.length === 0 ? (
            <Text style={styles.bos}>Rotanın kalanında istasyon görünmüyor.</Text>
          ) : (
            guide.stationsAhead.map((r) => (
              <StationListItem
                key={r.station.id}
                station={r.station}
                detourLabel={formatDetourLabel(r.detour)}
                connectorFit={r.connectorMatch === 'unknown' ? undefined : r.connectorMatch}
                expanded={acikId === r.station.id}
                onToggle={kartiCevir}
                onOpenDetail={detaya}
                onAddStop={durakEkle}
                stopAdded={eklenenDuraklarKimlikleri.has(r.station.id)}
              />
            ))
          )}
          <Text style={styles.atif}>
            {/* Liste TomTom+OCM+Google karışık olabilir; atıf yalnız listede
                gerçekten TomTom kaynaklı istasyon varsa. */}
            {guide.stationsAhead.some((r) => r.station.source === 'tomtom')
              ? `İstasyonlar: ${tomtomAtfi} · `
              : ''}
            Sapma süreleri: © OpenStreetMap katkıcıları · OSRM
          </Text>
        </ScrollView>
      </BottomDrawer>

      {/* İlk GPS sabiti gelene kadar (8 sn sonra "Konum gerekli" kartına
          düşüyor). Diğer ekranlarla aynı ortalı Liquid Glass gösterge. */}
      <LoadingOverlay visible={!konumHazir && !konumYok} label="Konum alınıyor…" />
      {/* "Durağa ekle" sonrası OSRM'den yeni rota beklenirken. */}
      <LoadingOverlay visible={durakHesaplaniyor} label="Rota güncelleniyor…" />

      {cikisSor ? (
        <View style={styles.overlay}>
          <View style={styles.onayKart}>
            <Text style={typeScale.subtitle}>Navigasyonu bitir?</Text>
            <View style={styles.onayBtnlar}>
              <Button
                label="Vazgeç"
                variant="secondary"
                onPress={() => setCikisSor(false)}
                style={styles.onayBtn}
              />
              <Button label="Bitir" onPress={onBitir} style={styles.onayBtn} />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dolu: { flex: 1, backgroundColor: colors.paper },
  ust: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  ustRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  geri: { flexShrink: 0 },
  bannerSlot: { flex: 1 },
  varis: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  varisBtn: { minWidth: 96 },
  /**
   * Sürüş özeti. Çekmecenin içinde ama kendi cam yüzeyinde — çekmecenin düz
   * beyazından bir tile gibi ayrışıyor, altındaki liste ise düz kalıyor
   * (kaydırılan her satırın arkasında blur olmasın).
   *
   * Yükseklik PEEK_HEIGHT ile senkron: 12 + 56 + 12 = 80, altına 12 boşluk.
   * Biri değişirse öteki de değişmeli, yoksa bar peek'te kırpılır.
   */
  durumBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  barOzet: { flex: 1 },
  /**
   * Kalan süre ve mesafe `type.data`nın tabular rakamlarını ödünç alıyor:
   * değerler saniyede bir güncelleniyor, orantılı rakamlarda satır her
   * güncellemede genişleyip daralıyordu (sürerken göz alıcı bir titreme).
   */
  barSure: { ...typeScale.title, fontVariant: typeScale.data.fontVariant },
  barAlt: { ...typeScale.small, fontVariant: typeScale.data.fontVariant, marginTop: 2 },
  liste: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, gap: spacing.md },
  cikis: { backgroundColor: colors.danger, borderColor: colors.danger, minWidth: 96 },
  araniyor: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  bos: { ...typeScale.small, marginTop: spacing.md },
  atif: {
    ...typeScale.caption,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  onayKart: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    padding: spacing.xl,
    gap: spacing.lg,
    ...elevation.lifted,
  },
  onayBtnlar: { flexDirection: 'row', gap: spacing.md },
  onayBtn: { flex: 1 },
  durum: {
    flex: 1,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  durumKart: { width: '100%', gap: spacing.md },
  durumMesaj: { ...typeScale.small },
});
