import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  PixelRatio,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Polyline, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useKeepAwake } from 'expo-keep-awake';
import { NavigationBar } from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import BottomSheet, {
  BottomSheetScrollView,
  useBottomSheetSpringConfigs,
  type BottomSheetBackgroundProps,
} from '@gorhom/bottom-sheet';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import {
  BackButton,
  Button,
  Card,
  ClusterMarker,
  HaritaPerdesi,
  HaritaPini,
  useHaritaYuklendi,
  Icon,
  IconCircle,
  KonumOku,
  ListRow,
  ListSection,
  LoadingOverlay,
  ManeuverBanner,
  MapControlStack,
  MAP_CONTROL_ITEM_HEIGHT,
  PressableScale,
  RouteEndPin,
  RouteStartDot,
  SheetBackground,
  StationMarker,
  collapsedBottomGap,
  useSheetIcerikYuksekligi,
} from '@/components';
import { acikHaritaStili, haritaRenkSemasi, karanlikHaritaStili } from '@/theme/mapStyle';
import { useGeriTusu } from '@/navigation/useGeriTusu';
import { surusGeriEylemi } from '@/utils/geriTusu';
import {
  useMapPreferences,
  useMapStations,
  useNavDurakDeposu,
  useNavGuide,
  useRoutes,
  useStationFilters,
  useTomTomAttribution,
  useVehicles,
} from '@/hooks';
import {
  aktifFiltreSayisi,
  passesRouteStationFilters,
  type StationFilterValues,
} from '@/store/stationFilters';
import { formatDuration, formatDetourLabel } from '@/types';
import type { NavWaypoint, RootStackParamList } from '@/navigation/types';
import type { ConnectorType, Coords, MapItem, Route, RouteStation, Station } from '@/types';
import { distanceMeters, formatDistance } from '@/utils/geo';
import { KESIKLI_UC, kesikliDesen } from '@/utils/haritaCizgisi';
import { konumBaglantisi } from '@/utils/konumBaglantisi';
import { okEkranYonu } from '@/utils/konumOku';
import {
  remainingWaypoints,
  routeMetrics,
  splitRouteAtProgress,
  VARIS_YAKINLIK_ESIGI_M,
} from '@/utils/navGuide';
import { yumusatPolyline } from '@/utils/polylineYumusat';
import {
  SURUS_EGIMI,
  SURUS_ZOOM,
  sonrakiSurusTakibi,
  surusKamerasi,
  takipDonmeli,
  type SurusTakibi,
} from '@/utils/surusKamerasi';
import { haritaCamiKoyu } from '@/utils/haritaCami';
import { takipGorunumunde } from '@/utils/takipGorunumu';
import { dokunmaPayi, elevation, motion, radius, sheet, spacing } from '@/theme';
import { makeStyles, useColors, useTheme } from '@/theme/useTheme';

/**
 * Çekmecedeki liste ve haritadaki pinler için önümüzdeki istasyonlar: varış
 * istasyonunun kendisi düşer; kullanıcının filtreleri uygulanır (mesafe rota
 * boyunca, aracın ilerlemesinden — "önündeki X km"); eklenmiş duraklar filtreye
 * takılsa da kalır.
 *
 * Filtre değerleri AYRI AYRI geçiyor, nesne burada kuruluyor: render'da kurulan
 * filtre nesnesi bu fonksiyona verilince React Compiler, aşağıdaki geri tuşu
 * `useCallback`'inin bağımlılıklarını yanlış çıkarıp bileşeni derlemiyordu
 * (`react-hooks/preserve-manual-memoization`; bisect ile bulundu).
 */
function ileridekiIstasyonlar(
  onumuzdekiler: readonly RouteStation[],
  varisKimligi: string | undefined,
  eklenenKimlikler: ReadonlySet<string>,
  tiers: StationFilterValues['tiers'],
  minPowerKw: number | null,
  showRestricted: boolean,
  onlyCompatible: boolean,
  maxDistanceKm: number | null,
  aracSoketleri: readonly ConnectorType[] | undefined,
  ilerlemeMetre: number,
): RouteStation[] {
  const filtre = { tiers, minPowerKw, showRestricted, onlyCompatible, maxDistanceKm };
  return onumuzdekiler.filter(
    (r) =>
      r.station.id !== varisKimligi &&
      (eklenenKimlikler.has(r.station.id) ||
        passesRouteStationFilters(r, filtre, aracSoketleri, ilerlemeMetre)),
  );
}

/** Sağdaki kapsüldeki tuş sayısı (harita modları, filtreler, konum) — konumlandırma için. */
const KONTROL_TUS_SAYISI = 3;

/** İzin var ama bu süre boyunca hiç sabit gelmediyse "Konum gerekli" kartı. */
const KONUM_BEKLEME_MS = 8000;
/** Listedeki "Durağa ekle" ikonunun boyutu. */
const DURAK_IKON = 24;
const BITIR_PAYI = dokunmaPayi(38);
/**
 * Sapma sürerse bu aralıkla rota yeniden hesaplanır (başarısızsa yine bu
 * aralıkla tekrar denenir). `useNavGuide`'ın 5 sn'lik `offRoute` sönümlemesinin
 * ÜSTÜNE biniyor: kısa şerit değişiklikleri OSRM'e istek attırmasın.
 */
const REROUTE_MS = 10_000;
/**
 * Bu kadar denemede rotaya oturulamadıysa pes et. Konum yoldan uzaksa (orman,
 * otopark içi) yeni rota da hep sapmış sayılır; sınır olmadan kendi OSRM
 * sunucumuza sonsuz istek gidiyor.
 */
const REROUTE_MAX = 3;

function saat(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Sessiz canlı rehber (Spec 2B). Seçili rotayı param alır. Rota GÜNCEL
 * konumdan iki durumda yeniden hesaplanır, ikisi de aynı `rotaAra` çağrısını
 * kullanır ve ikisinde de VARIŞ değişmez: sapma sürerse kendiliğinden
 * (`REROUTE_MS`, aşağıdaki effect) ve kullanıcı çekmeceden bir istasyona
 * "Durağa ekle" derse elle (`durakEkle`). Kamera yöne döner, üstte manevra
 * banner'ı, altta gorhom cam sayfa (Apple sürüş görünümü, V2 A5).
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
  return (
    <NavRehber
      route={params.route}
      planDuraklari={params.waypoints ?? []}
      varisKimligi={params.destinationId}
      konumdan={params.konumdan !== false}
      onBitir={bitir}
    />
  );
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
  const styles = useStyles();
  const { type: typeScale } = useTheme();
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

/** Rota koridorundaki bir istasyona "Durağa ekle" — eklendiyse yeşil onay. */
function DurakEkleTusu({ eklendi, onPress }: { eklendi: boolean; onPress: () => void }) {
  const colors = useColors();
  if (eklendi) {
    return <Icon name="checkmark" size={20} color={colors.brand} />;
  }
  return (
    <PressableScale
      feedback="icon"
      accessibilityRole="button"
      accessibilityLabel="Durağa ekle"
      // 24 pt ikon; dokunma hedefi platform alt sınırına (iOS 44pt, Android
      // 48dp) tamamlanır, yoksa dokunuş satırın kendisine (istasyon detayı) gidiyor.
      hitSlop={dokunmaPayi(DURAK_IKON)}
      onPress={onPress}
    >
      <Icon name="plusCircle" size={DURAK_IKON} color={colors.brand} />
    </PressableScale>
  );
}

function NavRehber({
  route,
  planDuraklari,
  varisKimligi,
  konumdan,
  onBitir,
}: {
  route: Route;
  planDuraklari: NavWaypoint[];
  varisKimligi: string | undefined;
  /** Rota kullanıcının kendi konumundan mı başlıyor (Yol Tarifi'nde başlangıç seçilmediyse)? */
  konumdan: boolean;
  onBitir: () => void;
}) {
  const styles = useStyles();
  const { colors, type: typeScale } = useTheme();
  useKeepAwake();
  const navigation = useNavigation();
  const { defaultVehicle } = useVehicles();
  // Harita modları sayfasının tercihleri (ana ekranla ortak, cihazda kalıcı).
  const mapType = useMapPreferences((s) => s.mapType);
  const showsTraffic = useMapPreferences((s) => s.showsTraffic);
  // Kullanıcının filtreleri (rota istasyonlarına da uygulanır, aşağıda `ilerideki`).
  const tiers = useStationFilters((s) => s.tiers);
  const minPowerKw = useStationFilters((s) => s.minPowerKw);
  const showRestricted = useStationFilters((s) => s.showRestricted);
  const onlyCompatible = useStationFilters((s) => s.onlyCompatible);
  const maxDistanceKm = useStationFilters((s) => s.maxDistanceKm);
  const filtreDegerleri = { tiers, minPowerKw, showRestricted, onlyCompatible, maxDistanceKm };
  // Daraltan bir filtre açıksa filtre tuşu vurgulu (ana ekrandaki `MapChrome` kuralı).
  const filtreSayisi = aktifFiltreSayisi(filtreDegerleri);
  const filtreAcik = filtreSayisi > 0;
  const filtreleriTemizle = useStationFilters((s) => s.clearFilters);
  const tomtomAtfi = useTomTomAttribution();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const koyuTema = useTheme().dark;
  const harita = useHaritaYuklendi();

  const [cekmeceAcik, setCekmeceAcik] = useState(false);
  const [cikisSor, setCikisSor] = useState(false);
  // Konum tuşunun kipi (ana ekrandaki `TrackingMode` ile aynı üç durum, bkz.
  // `@/utils/surusKamerasi`). Sürüş gidiş yönüne dönük takiple başlar.
  const [takip, setTakip] = useState<SurusTakibi>('heading');
  const [konumBekleme, setKonumBekleme] = useState(false);
  // Görünür harita çerçevesi + kameranın GERÇEK zoom'u — yalnız istasyon pinlerini
  // gruplamak için. Zoom ayrı okunuyor çünkü sürüş kamerası eğimli (45°) ve yön
  // dönük: `region` görünen yamuğun sınır kutusu, ondan türetilen zoom gerçeğinden
  // ~1 düşük çıkıp pinleri gereğinden çok rozete topluyordu (bkz. `MapViewport.zoom`).
  const [gorunum, setGorunum] = useState<{
    region: Region;
    zoom?: number;
    heading?: number;
  } | null>(null);

  /**
   * "Durağa ekle" — rota koridoru kartlarındaki (RouteScreen) aynı buton
   * burada da var: dokunulan istasyon ARA DURAK olur, rota GÜNCEL konumdan
   * bu duraktan geçip asıl varışa (`route`'un son noktası, DEĞİŞMEZ) varacak
   * şekilde yeniden hesaplanır. Kaldırma/yeniden sıralama kapsam dışı
   * (RouteScreen'deki "Durağa ekle" kararıyla aynı sınır, kararlar.md).
   */
  const [duraklar, setDuraklar] = useState<Station[]>([]);
  // Planlayıcıda eklenen duraklar da "eklendi": ✓ işareti, büyük pin, yeniden
  // eklenemez.
  const [planKimlikleri] = useState(() => planDuraklari.map((w) => w.id));
  const eklenenDuraklarKimlikleri = useMemo(
    () => new Set([...planKimlikleri, ...duraklar.map((s) => s.id)]),
    [planKimlikleri, duraklar],
  );
  // Rotanın henüz uğramadığı ara duraklar (planlayıcıdan gelenler + burada
  // eklenenler). Her yeniden hesaplama bunları taşır; geçilenler o anda düşer.
  const [bekleyenDuraklar, setBekleyenDuraklar] = useState<Coords[]>(() =>
    planDuraklari.map((w) => w.coords),
  );
  const { selected: hesaplananRota, search: rotaAra, loading: durakHesaplaniyor } = useRoutes();
  // Sürüşte kullanılan CANLI rota: ekranın aldığı `route` param'ı, sonra en
  // son BAŞARILI yeniden hesaplamanın sonucu. Başarısız bir istek `useRoutes`
  // seçimini `null`'a çekiyor; `hesaplananRota ?? route` o anda param rotasına
  // (sürüşte eklenen duraklar olmadan) geri düşüyordu. Render'da koşullu
  // güncelleme: React'in "önceki render'dan bilgi saklama" deseni.
  const [canliRota, setCanliRota] = useState(route);
  if (hesaplananRota && hesaplananRota !== canliRota) setCanliRota(hesaplananRota);
  const rotaMetrikleri = useMemo(() => routeMetrics(canliRota), [canliRota]);

  // Konum izni/servisi + sabit + istasyon isteği durumu `useNavGuide`'dan
  // geliyor (Mirza, `695158c`) — NavScreen `useLocation`'a ayrıca abone olmuyor.
  // Üçüncü argüman istasyonları GİZLEMİYOR, yalnız 30 sn'lik tazelemeyi
  // çekmece açıkken çalıştırıyor: pin'ler ve peek etiketi hep dolu olmalı.
  // `route` DEĞİL `canliRota`: bir durak eklendiğinde rehber de yeni rotaya
  // göre yeniden kurulmalı (ilerleme, istasyonlar, sonraki manevra).
  // Yeniden hesaplanmış rota (sapma ya da "Durağa ekle") kullanıcının konumundan
  // başlar: o andan sonra "konumdan başlayan rota" kuralları geçerli.
  const guide = useNavGuide(
    canliRota,
    defaultVehicle?.connectorTypes,
    cekmeceAcik,
    konumdan || hesaplananRota !== null,
  );
  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheet>(null);

  // Koyu görünüm YALNIZ kullanıcı koyu temayı seçtiyse (Tercihler → Görünüm).
  // Eskiden açık temada da güneş batınca sürüş ekranı kendiliğinden koyuya geçiyordu;
  // kullanıcı açık temayı seçtiyse açık kalsın istedi (2026-11-01). Değişken adı
  // `gece` kaldı: kartlar, liste, harita stili ve cam hep bu bayrağa bakıyor.
  const gece = koyuTema;
  // Haritanın üstünde yüzen cam (geri tuşu, kontrol kapsülü): gece VEYA uydu/hibrit
  // harita seçiliyse koyu cam + açık ikon. Uyduda görüntü kestirilemez, koyu bölgede
  // açık cam üstündeki koyu ikon kayboluyordu (`haritaCamiKoyu`). Kartlar/liste
  // (`koyu={gece}`) değişmedi: onların zemini harita değil.
  const camKoyu = gece || haritaCamiKoyu(mapType);

  // Android gezinme çubuğu: gündüz açık (koyu ikon), gece koyu (açık ikon) —
  // varsayılan açık çubuk koyu haritayla çakışıyordu (uygulama denetimi
  // 2026-09-28, D4; `app.config.ts` → `expo-navigation-bar`, `enforceContrast:
  // false`). Ekrandan çıkınca uygulamanın geri kalanı için açığa dönülür.
  // Bilinen sınır: Android 15 emülatöründe bir hata yüzünden etkisiz kalabilir
  // (Expo belgesi) — gerçek cihazda ya da başka bir API düzeyinde doğrulanmalı.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    NavigationBar.setStyle(gece ? 'dark' : 'light');
    return () => {
      NavigationBar.setStyle(koyuTema ? 'dark' : 'light');
    };
  }, [gece, koyuTema]);

  // gorhom `backgroundComponent`'i bileşen alıyor, prop değil — `gece`yi
  // geçirmenin yolu sarmalamak. `useCallback` şart: her render'da yeni bir
  // bileşen kimliği sayfayı baştan kurardı.
  const sayfaZemini = useCallback(
    (p: BottomSheetBackgroundProps) => <SheetBackground {...p} koyu={gece} />,
    [gece],
  );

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
  const kameraHedefi =
    guide.phase === 'offRoute' || guide.phase === 'toRoute'
      ? (guide.coords ?? guide.snapped)
      : guide.snapped;

  // "Durağa ekle" en GÜNCEL konumdan hesaplamalı ama kendi referansı her GPS
  // tikinde değişmemeli (`kameraHedefi` her render'da yeni bir nesne,
  // callback'e doğrudan bağımlılık yapılırsa liste her konum okumasında
  // yeniden kurulur). Güncel konum bir ref'te tutulup yalnızca dokunma
  // ANINDA (`durakEkle` çağrıldığında) okunuyor.
  const konumRef = useRef(kameraHedefi);
  useEffect(() => {
    konumRef.current = kameraHedefi;
    // `kameraHedefi` her render'da yeni bir nesne — koordinatlarına bağlan
    // (aşağıdaki kamera efektiyle aynı desen).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kameraHedefi.latitude, kameraHedefi.longitude]);

  // Aynı gerekçe: geçilen durakları ayıklamak için ilerleme yalnız yeniden
  // hesaplama ANINDA okunuyor.
  const ilerlemeRef = useRef(guide.progressMeters);
  useEffect(() => {
    ilerlemeRef.current = guide.progressMeters;
  }, [guide.progressMeters]);

  // Kullanıcı haritayı kaydırınca takip durur (`takip === 'none'`). Harita
  // `TAKIP_DONUS_MS` boyunca dokunulmazsa takip kaldığı kipten devam eder ve
  // kamera canlı konuma döner. Önceden takip yalnız konum tuşuyla geri geliyordu:
  // konum ekrandan çıkınca kamera onu göstermiyordu (kullanıcı bildirdi).
  // `devamKipiRef`: takip durmadan önceki kip; `sonEtkilesimRef`: haritaya en son
  // dokunulma anı; `yonRef`: güncel gidiş yönü (zamanlayıcı bayat değer okumasın).
  // Üçü de yalnız olay işleyicisinde/zamanlayıcıda okunur, render'da değil.
  const devamKipiRef = useRef<Exclude<SurusTakibi, 'none'>>('heading');
  const sonEtkilesimRef = useRef(0);
  const yonRef = useRef(guide.heading);
  useEffect(() => {
    yonRef.current = guide.heading;
  }, [guide.heading]);

  /** Takibi bırakır (elle kaydırma) ve geri dönüş sayacını yeniden başlatır. */
  const takibiBirak = useCallback(() => {
    sonEtkilesimRef.current = Date.now();
    if (takip === 'none') return;
    devamKipiRef.current = takip;
    setTakip('none');
  }, [takip]);

  useEffect(() => {
    if (takip !== 'none') return;
    const id = setInterval(() => {
      if (!takipDonmeli(sonEtkilesimRef.current, Date.now())) return;
      const kip = devamKipiRef.current;
      setTakip(kip);
      // Takip effect'i kipe bağlı değil (aşağıda): dönüşü burada TEK `animateCamera`
      // çağrısıyla yapıyoruz, bir sonraki konum okumasını beklemeden.
      mapRef.current?.animateCamera(surusKamerasi(kip, konumRef.current, yonRef.current), {
        duration: 600,
      });
    }, 1000);
    return () => clearInterval(id);
  }, [takip]);

  // Takip açıkken (`heading` ya da `follow`) kamerayı her konum ya da yön
  // değişiminde TEK `animateCamera` çağrısıyla taşı: merkez + yön + eğim + zoom
  // birlikte. Render sırasında DEĞİL — `mapRef.current` bir yan etki, effect'e ait.
  //
  // Neden tek çağrı, neden `setCamera` yok (iOS ve Android AYNI): react-native-maps
  // yeni mimaride `setCamera`'yı `[GMSMapView setCamera:]` ile ANINDA uyguluyor,
  // eksik alanları haritanın O ANKİ (animasyon ortası) kamerasından dolduruyor.
  // Aynı render'da önce `animateCamera(merkez)`, ardından `setCamera({heading})`
  // gelirse ikincisi birincisini iptal edip kamerayı eski merkezde bırakıyordu:
  // sürüşte harita yön olarak dönüyor ama konumu takip etmiyor, sürücü ekranın
  // kenarına kayıyordu (simülatörde `simctl location start` ile yeniden üretildi,
  // 2026-10-13; Android'de aynı hata 2026-10-07'de bulunmuş ve tek çağrıyla
  // çözülmüştü). Aynı sebep "konuma dön" tuşunu da ilk dokunuşta bozuyordu
  // (kararlar.md → "2026-09-15 — Rota ekranı 'konumuma dön'").
  //
  // KİP (`takip`) bağımlılıklarda YOK, bilerek: kip değişimini `konumTusu`
  // kendi `animateCamera` çağrısıyla uyguluyor. Kuzeye kilitli kipte yön
  // bağımlılığı sabit 0 (`kameraYonu`), gidiş yönü değişince effect boşuna
  // çalışmasın. Effect gövdesindeki `takip` o render'ın değeri — bayat değil,
  // güncel.
  //
  // Yine de tuşa basınca effect BİR KEZ DAHA çalışabilir: `kameraYonu` kipe
  // bağlı olduğundan `heading` ↔ `follow` geçişinde (0 ↔ gidiş yönü) değişir.
  // Zararsız: iki çağrı AYNI hedefi (`surusKamerasi(yeniKip, …)`) taşıyor, ikincisi
  // birincinin üstüne biniyor. Asıl hata iki çağrının FARKLI alanları (merkez /
  // yön) ayrı ayrı vermesiydi; burada ikisi de merkez + yön + eğim + zoom veriyor.
  //
  // Süre 400ms: `watchCoords` `distanceInterval: 10` ile geliyor, sürüş
  // hızında (özellikle şehir içi 40-60 km/s) bu iki okuma arasını genelde
  // 700-900ms yapar ama garanti değil — okumalar 700ms'den sık gelirse bir
  // önceki animasyon YARIDA kesilip yenisi o an bulunduğu ARA konumdan
  // başlar; bu üst üste binme haritanın sürekli "kayması"/geri sıçraması
  // gibi görünüyordu. Süre kısaltılıp gerçek okuma aralığının altına çekildi:
  // animasyon neredeyse her zaman bir sonraki okuma gelmeden BİTER.
  const kameraYonu = takip === 'heading' ? guide.heading : 0;
  useEffect(() => {
    if (takip === 'none') return;
    mapRef.current?.animateCamera(surusKamerasi(takip, kameraHedefi, guide.heading), {
      duration: 400,
    });
    // `kameraHedefi` her render'da yeni bir nesne — koordinatlarına bağlan,
    // yoksa her render kamerayı yeniden oynatır (gereksiz titreme). `takip` ve
    // `guide.heading` bilerek yok (yukarıdaki açıklama).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kameraHedefi.latitude, kameraHedefi.longitude, kameraYonu]);

  // 8 sn içinde hiç sabit gelmediyse "Konum gerekli" (izin var ama servis
  // takılı olabilir). Sabit gelince ya da izin reddedilince timer anlamsız —
  // saate bağlı olduğu için setState yalnız setTimeout içinde (useNavGuide deseni).
  useEffect(() => {
    const bekle = !konumHazir && !konumYok;
    const id = setTimeout(() => setKonumBekleme(bekle), bekle ? KONUM_BEKLEME_MS : 0);
    return () => clearTimeout(id);
  }, [konumHazir, konumYok]);

  /**
   * Konum tuşu — ana ekrandakiyle aynı döngü: takip kapalıyken ya da kuzeye
   * kilitliyken gidiş yönüne dön, gidiş yönündeyken kuzeye kilitle. Kamera
   * geçişi BURADA, tek `animateCamera` çağrısıyla yapılıyor (merkez + yön +
   * eğim); takip effect'leri kipe bağlı değil, araya girip kesmiyor.
   */
  const konumTusu = useCallback(() => {
    const kipiDegistir = () => {
      const sonraki = sonrakiSurusTakibi(takip);
      setTakip(sonraki);
      mapRef.current?.animateCamera(surusKamerasi(sonraki, kameraHedefi, guide.heading), {
        duration: 300,
      });
    };
    const harita = mapRef.current;
    if (takip === 'none' || !harita) {
      kipiDegistir();
      return;
    }
    // Takip açık görünüyor ama harita takip görünümünden kaymış olabilir
    // (algılanmayan döndürme/eğme/çift dokunuş, pine dokununca Google'ın kamerayı
    // pine kaydırması): o zaman bu dokunuş yalnız görünümü geri getirir, kipi
    // değiştirmez. Eskiden ilk dokunuş kipi değiştiriyor, konuma dönmek ikinciyi
    // istiyordu (kullanıcı bildirdi, 2026-10-18; ana ekrandaki tuşla aynı kural).
    const hedef = surusKamerasi(takip, kameraHedefi, guide.heading);
    void harita.getCamera().then((kamera) => {
      if (takipGorunumunde(kamera, hedef)) kipiDegistir();
      else harita.animateCamera(hedef, { duration: 300 });
    }, kipiDegistir);
  }, [takip, kameraHedefi, guide.heading]);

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
      setDuraklar([...duraklar, istasyon]);
      const yeniBekleyen = remainingWaypoints(canliRota, rotaMetrikleri, ilerlemeRef.current, [
        ...bekleyenDuraklar,
        istasyon.coords,
      ]);
      void rotaAra(konumRef.current, route.points[route.points.length - 1], yeniBekleyen).then(
        (basarili) => {
          if (basarili) setBekleyenDuraklar(yeniBekleyen);
          else setDuraklar(oncekiDuraklar);
        },
      );
    },
    [
      duraklar,
      eklenenDuraklarKimlikleri,
      bekleyenDuraklar,
      canliRota,
      rotaMetrikleri,
      route,
      rotaAra,
    ],
  );

  // İstasyon kartı (`StationDetail`, ayrı native sayfa) "Durağa ekle"yi buradan
  // çağırır: güncel `durakEkle` + eklenmiş/varış kimlikleri depoya yayınlanır
  // (`navDurakDeposu`), ekran kapanınca bırakılır. Gezinti parametresiyle
  // taşınmaz: serileştirilemez ve "eklendi" durumu bayatlardı.
  useEffect(() => {
    useNavDurakDeposu.getState().baglan({
      ekle: durakEkle,
      eklenenKimlikler: eklenenDuraklarKimlikleri,
      varisKimligi: varisKimligi ?? null,
    });
  }, [durakEkle, eklenenDuraklarKimlikleri, varisKimligi]);
  useEffect(() => () => useNavDurakDeposu.getState().birak(), []);

  /**
   * Otomatik yeniden hesaplama.
   *
   * Rotadan çıkınca ekran eskiden sonsuza kadar "Rotaya geri dön" yazıp
   * kalıyordu — bir dönüşü kaçıran sürücünün elinde kullanılamaz bir rota
   * kalıyordu. Artık sapma sürerse rota GÜNCEL konumdan yeniden hesaplanıyor.
   *
   * Varış DEĞİŞMEZ (`route`'un son noktası). Ara duraklar — planlayıcıdan
   * gelenler dahil — korunur, geçilmiş olanlar düşer (`remainingWaypoints`);
   * `durakEkle` ile aynı çağrı, tek fark tetikleyicisi.
   *
   * Zamanlama: `useNavGuide` zaten `offRoute` GİRİŞİNİ 5 sn sönümlüyor, bu
   * onun üstüne biniyor. Tek `setInterval` hem "önce bekle" hem "başarısızsa
   * tekrar dene" işini görüyor: ilk tetik de bir periyot sonra. Rota
   * düzelince faz `guiding` olur, effect temizlenir, sayaç sıfırlanır.
   *
   * DENEME SINIRI (`REROUTE_MAX`) şart. Simülatörde görüldü: konum yoldan
   * uzaktaysa (orman içi bir nokta) OSRM'in döndürdüğü YENİ rota da en yakın
   * yoldan başlıyor, yani yine `OFFROUTE_ENTER_M` dışında — faz `offRoute`
   * kalıyor ve 10 sn'de bir KENDİ OSRM sunucumuza sonsuz istek gidiyordu.
   * Birkaç denemede düzelmiyorsa sorun rota değil konum; pes edip uyarıyı
   * bırakmak doğrusu. Sürücü yola dönünce faz düzelir ve sayaç sıfırlanır.
   */
  const yenidenHesapUcusta = useRef(false);
  const rerouteDenemesi = useRef(0);
  const [rerouteVazgecti, setRerouteVazgecti] = useState(false);
  // Rotaya dönülünce sayaç sıfırlanır. Ayrı effect + `setTimeout(…, 0)`:
  // effect gövdesinde senkron `setState` React Compiler'ın yasakladığı desen
  // (kararlar.md → "React Compiler ve PanResponder").
  useEffect(() => {
    if (guide.phase === 'offRoute') return;
    rerouteDenemesi.current = 0;
    const id = setTimeout(() => setRerouteVazgecti(false), 0);
    return () => clearTimeout(id);
  }, [guide.phase]);

  useEffect(() => {
    if (guide.phase !== 'offRoute') return;
    const varis = route.points[route.points.length - 1];
    const id = setInterval(() => {
      // Ağ sürüşte sallanıyor; üst üste istek atma.
      if (yenidenHesapUcusta.current) return;
      if (rerouteDenemesi.current >= REROUTE_MAX) {
        setRerouteVazgecti(true);
        return;
      }
      rerouteDenemesi.current += 1;
      yenidenHesapUcusta.current = true;
      const kalan = remainingWaypoints(
        canliRota,
        rotaMetrikleri,
        ilerlemeRef.current,
        bekleyenDuraklar,
      );
      void rotaAra(konumRef.current, varis, kalan)
        .then((basarili) => {
          if (basarili) setBekleyenDuraklar(kalan);
        })
        .finally(() => {
          yenidenHesapUcusta.current = false;
        });
    }, REROUTE_MS);
    return () => clearInterval(id);
  }, [guide.phase, route, canliRota, rotaMetrikleri, bekleyenDuraklar, rotaAra]);

  const detaya = useCallback(
    (s: Station) => navigation.navigate('StationDetail', { station: s }),
    [navigation],
  );

  /**
   * Haritada çizilecek öğeler: koridor istasyonları `useMapStations`'a
   * `source` olarak veriliyor (A1'in supercluster'ı), il yüklemesi devre
   * dışı — koridor zaten `useNavGuide`'dan geliyor. `MAX_NAV_PIN` A1'le
   * birlikte kalktı: koridor modu ekranda birbirine 36 pt'den yakın istasyonları
   * sayı rozetinde topluyor (`cakismaGrupla`), yakınlaşınca ayrışıyorlar —
   * `SURUS_ZOOM=17`de (36 pt ≈ 30 m) yalnız aynı sahadaki istasyonlar rozet
   * kalır.
   *
   * `guide.stationsAhead` her render'da YENİ bir dizi (ilerledikçe süzülüyor);
   * `source`'u STABİL geçmek şart (`useMapStations` şartı) yoksa supercluster
   * indeksi her konum okumasında yeniden kurulur. Kimlik listesi anahtar
   * oluyor (`useNavGuide`'daki connectorTypes deseninin aynısı).
   *
   * İki ayrı süzme:
   * - Varış istasyonunun KENDİSİ (`varisKimligi`) "önümüzdeki istasyon"
   *   değil — hem listeden hem haritadan düşer ("+27 m sapma · durağa ekle"
   *   diye çıkıyordu).
   * - Varışa `VARIS_YAKINLIK_ESIGI_M`den yakın DİĞER istasyonlar yalnız
   *   PİN'DEN düşer — "Varış" işaretiyle üst üste biniyordu (RouteLayer aynı
   *   eşikle süzüyor, kararlar.md). Listede kalırlar: orada çakışma yok.
   */
  // Kullanıcının filtreleri sürüşte de geçerli (2026-10-18, kullanıcı istedi):
  // çekmecedeki liste ve haritadaki pinler aynı süzülmüş listeden. Mesafe filtresi
  // rota boyunca, aracın ilerlemesinden ölçülür ("önündeki X km"). Eklenmiş
  // duraklar filtreye takılsa da kalır: sürücü uğrayacağı yeri görmeli.
  const ilerideki = ileridekiIstasyonlar(
    guide.stationsAhead,
    varisKimligi,
    eklenenDuraklarKimlikleri,
    tiers,
    minPowerKw,
    showRestricted,
    onlyCompatible,
    maxDistanceKm,
    defaultVehicle?.connectorTypes,
    guide.progressMeters,
  );

  const varisLat = route.points[route.points.length - 1].latitude;
  const varisLon = route.points[route.points.length - 1].longitude;
  const pinIcinUzakOlanlar = ilerideki.filter(
    (r) =>
      distanceMeters(r.station.coords, { latitude: varisLat, longitude: varisLon }) >
      VARIS_YAKINLIK_ESIGI_M,
  );
  const koridorAnahtari = pinIcinUzakOlanlar.map((r) => r.station.id).join(',');
  const koridorHam = pinIcinUzakOlanlar.map((r) => r.station);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const koridorIstasyonlari = useMemo(() => koridorHam, [koridorAnahtari]);
  const viewport = useMemo(
    () => (gorunum ? { region: gorunum.region, widthPt: width, zoom: gorunum.zoom } : null),
    [gorunum, width],
  );
  const { items: haritaOgeleri } = useMapStations(viewport, { source: koridorIstasyonlari });

  /**
   * Kaydırma/kamera hareketi bitince çerçeve + gerçek zoom TEK durum güncellemesiyle
   * alınıyor (iki ayrı `setState` her bitişte pin hesabını iki kez koşturuyordu).
   * `getCamera` başarısız olursa zoom bilinmez, çerçeveden türetilir. Kamera yönü de
   * buradan geliyor: takip kapalıyken okun ekrana göre dönüşü bunu kullanır.
   */
  const cerceveBitti = useCallback((region: Region) => {
    const harita = mapRef.current;
    if (!harita) {
      setGorunum({ region });
      return;
    }
    harita.getCamera().then(
      (kamera) => setGorunum({ region, zoom: kamera.zoom, heading: kamera.heading }),
      () => setGorunum({ region }),
    );
  }, []);

  /**
   * Sayı rozetine dokununca üyelerin ayrılacağı yakınlığa uç. Takip kapanır —
   * kamera sürücünün kontrolüne geçer (kaydırmayla aynı: `onPanDrag`); konum
   * tuşu takibi geri açar. Takip açık kalsaydı sonraki konum okuması kamerayı
   * `SURUS_ZOOM`'a geri çekip rozeti yeniden kapatırdı.
   */
  const rozetiAc = useCallback(
    (oge: Extract<MapItem, { kind: 'cluster' }>) => {
      takibiBirak();
      mapRef.current?.animateCamera(
        { center: oge.coords, zoom: oge.expansionZoom + 0.5 },
        { duration: 500 },
      );
    },
    [takibiBirak],
  );

  /**
   * Kamera hareketi bitince çerçeveyi güncelle. `isGesture` (yalnız Google
   * Haritalar'da var — iki platformda da onu kullanıyoruz) hareketin
   * KULLANICIDAN geldiğini söylüyor: yakınlaştırma/döndürme de geri dönüş
   * sayacını sıfırlasın, kullanıcı haritaya bakarken kamera çekilmesin.
   */
  const haritaHareketiBitti = useCallback(
    (region: Region, ayrinti: { isGesture?: boolean }) => {
      if (ayrinti.isGesture) sonEtkilesimRef.current = Date.now();
      cerceveBitti(region);
    },
    [cerceveBitti],
  );

  /**
   * Rota çizgisi geçilen/kalan diye ikiye bölünüyor — RouteLayer'ın (Home
   * rota önizlemesi) zaten kullandığı aynı saf hesap. Geçilen kısım soluk
   * gri (`colors.routeTraveled`): sürücü hangi yoldan geldiğini görebilsin.
   * `rotaMetrikleri` (yukarıda) `canliRota` değişmedikçe yeniden hesaplanmaz.
   */
  const rotaBolumleri = useMemo(
    () =>
      splitRouteAtProgress(
        canliRota.points,
        rotaMetrikleri.cumulative,
        guide.progressMeters,
        guide.snapped,
      ),
    [canliRota, rotaMetrikleri, guide.progressMeters, guide.snapped],
  );
  // Çizim için köşeleri yuvarlanmış kopyalar (`yumusatPolyline`); ilerleme/mesafe
  // hesapları orijinal noktalarda (`rotaBolumleri`, `guide`).
  const yumusakBolumler = useMemo(
    () => ({
      gecilen: yumusatPolyline(rotaBolumleri.gecilen),
      kalan: yumusatPolyline(rotaBolumleri.kalan),
    }),
    [rotaBolumleri],
  );
  // Rotaya henüz oturmamış ya da rotadan çıkmış sürücünün konumu ile rotanın devam
  // ettiği nokta arasındaki kesikli bağlantı (ok ile rota başlangıcı arasındaki boşluk).
  const baglanti = useMemo(
    () => konumBaglantisi(guide.phase, guide.coords, guide.snapped),
    [guide.phase, guide.coords, guide.snapped],
  );
  // Okun EKRANA göre dönüşü (ok billboard; bkz. `okEkranYonu`).
  const okYonu = okEkranYonu(takip, guide.heading, gorunum?.heading);

  /**
   * Çekmecenin küçük basamağı: `sheet.collapsedContentHeight` (Home'un
   * arama satırı yüksekliğiyle aynı token, V2 tutarlılığı) + alt güvenli
   * alan. `MapView.mapPadding` de aynı sayıyı kullanır ki harita ortası
   * (Google logosu, konum imleci) kapalı çekmecenin altında kalmasın.
   */
  /**
   * Kapalı basamağın yüksekliği — `SheetBackground`'ın çizdiği cam zeminle
   * BİREBİR aynı hesabı kullanmalı, yoksa içerik zeminin dışına taşar.
   * Zemin altını `collapsedBottomGap` kadar yukarı kaldırıyor (ev çubuğunun
   * üstünde yüzsün diye) ve tutamaç içeriğin üstünde yer kaplıyor; ikisi de
   * eskiden bu hesapta yoktu, o yüzden "Varış ..." satırı camın altından
   * taşıyordu (kullanıcı bildirdi).
   */
  const altBosluk = collapsedBottomGap(insets.bottom);
  const kapaliYukseklik = sheet.handleHeight + sheet.collapsedContentHeight + altBosluk;
  const snapPoints = useMemo(() => [kapaliYukseklik, '55%'], [kapaliYukseklik]);
  const yayKonfigurasyonu = useBottomSheetSpringConfigs(motion.sheetSpring);

  // Sayfanın canlı üst kenarı (ekran koordinatında) — sağdaki yüzen kontrol
  // kapsülünü sayfanın hemen üstünde tutmak için (bkz. aşağıdaki `Animated.View`).
  const sayfaKonumu = useSharedValue(height);
  // `MapSheet` deseni: içeriğin yan boşluğu cam zeminin boşluğuyla birlikte
  // daralıp genişlesin. Sabit dolguyla kapalı basamakta içerik camdan
  // taşıyordu.
  const sayfaIndeksi = useSharedValue(0);
  const icerikStili = useAnimatedStyle(() => ({
    paddingHorizontal: interpolate(
      sayfaIndeksi.get(),
      [0, 1],
      [sheet.contentInset.collapsed, sheet.contentInset.medium],
      Extrapolation.CLAMP,
    ),
  }));
  /**
   * İçeriği GÖRÜNEN cam zeminin yüksekliğine kırpar (`MapSheet` → `kirpik`),
   * `SheetBackground`'ın zeminiyle AYNI kaynaktan (`useSheetIcerikYuksekligi`):
   * ayrı hesaplanırsa sayfanın kabı camın altında devam ettiği için kırpmadan
   * istasyon listesi o boşlukta, camın dışında görünüyor (kullanıcı bildirdi;
   * Home'da "Son Arananlar" ile aynı desen, bkz. `SheetBackground` doc-comment'i).
   */
  const icerikYuksekligi = useSheetIcerikYuksekligi({
    animatedIndex: sayfaIndeksi,
    animatedPosition: sayfaKonumu,
  });
  const kirpmaStili = useAnimatedStyle(() => ({ height: icerikYuksekligi.get() }));
  // Yığın üç tuş (harita modları, filtreler, konum). Çekmece büyük basamağa
  // açılırken solar ve dokunulmaz olur (ana ekrandaki `MapChrome` deseni):
  // küçük ekranda (iPhone SE) büyük basamakta üç tuş manevra bandının altına
  // giriyordu.
  const kontrolStili = useAnimatedStyle(() => ({
    transform: [
      { translateY: sayfaKonumu.get() - KONTROL_TUS_SAYISI * MAP_CONTROL_ITEM_HEIGHT - spacing.md },
    ],
    opacity: interpolate(sayfaIndeksi.get(), [0.5, 1], [1, 0.01], Extrapolation.CLAMP),
  }));
  const [kontrolDokunulmaz, setKontrolDokunulmaz] = useState(false);
  useAnimatedReaction(
    () => sayfaIndeksi.get() > 0.9,
    (gizli, onceki) => {
      if (gizli !== onceki) scheduleOnRN(setKontrolDokunulmaz, gizli);
    },
  );

  // Android geri tuşu (fark listesi S2): sürüşte onaysız çıkılmasın — önce
  // açık kutu/çekmece kapanır, sonra "Navigasyonu bitir?" sorulur. Varışta ve
  // "Konum gerekli" kartında onay yok.
  const varildi = guide.phase === 'arrived';
  const geriTusu = useCallback(() => {
    switch (
      surusGeriEylemi({
        durumKarti: konumYok || konumBekleme,
        onayAcik: cikisSor,
        cekmeceAcik,
        varildi,
      })
    ) {
      case 'onayiKapat':
        setCikisSor(false);
        return true;
      case 'cekmeceyiIndir':
        sheetRef.current?.snapToIndex(0);
        return true;
      case 'bitir':
        onBitir();
        return true;
      case 'onaySor':
        setCikisSor(true);
        return true;
      case null:
        return false;
    }
  }, [konumYok, konumBekleme, cikisSor, cekmeceAcik, varildi, onBitir]);
  useGeriTusu(geriTusu);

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
      {/* Gece koyu haritada durum çubuğunun koyu yazısı okunmuyor. */}
      <StatusBar style={gece ? 'light' : 'dark'} />
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        userInterfaceStyle={haritaRenkSemasi}
        // Gündüz Google'ın kendi renkleri; güneş batınca koyu sürüş zemini
        // (gece uzun yolda açık harita göz kamaştırıyor).
        // Uydu/hibritte özel stil verilmez (ana ekranla aynı: Google uydu
        // karolarında stil yok sayılıyor ama POI ayarı karışıyor).
        customMapStyle={
          mapType === 'standard' ? (gece ? karanlikHaritaStili : acikHaritaStili) : undefined
        }
        mapType={mapType}
        showsTraffic={showsTraffic}
        showsBuildings={false}
        showsIndoors={false}
        style={StyleSheet.absoluteFill}
        initialCamera={{
          center: route.points[0],
          heading: guide.heading,
          pitch: SURUS_EGIMI,
          zoom: SURUS_ZOOM,
        }}
        mapPadding={{ top: 0, bottom: kapaliYukseklik, left: 0, right: 0 }}
        // Google'ın mavi noktası yok: canlı konum aşağıdaki `KonumOku` ile gidiş
        // yönünü gösteren ok olarak çiziliyor (Google Haritalar'daki gibi).
        showsUserLocation={false}
        showsMyLocationButton={false}
        // Yerel pusula gizli (Android fark listesi N4, ana ekranla aynı): üst
        // güvenli alanı bilmediği için Android'de durum çubuğundaki saatin
        // üstüne biniyordu. iOS'ta pusula yalnız harita dönünce çıkıyor;
        // simülatörde yön olmadığı için görülmedi. Takip modunda zaten
        // işlevsiz — dokununca kuzeye döner, bir sonraki yön güncellemesi geri
        // çevirir. `mapPadding.top` ile aşağı almak geri düğmesi/manevra
        // şeridiyle çakışıyor ya da sürüş kamerasının merkezini kaydırıyordu.
        showsCompass={false}
        toolbarEnabled={false}
        onPanDrag={takibiBirak}
        onRegionChangeComplete={haritaHareketiBitti}
        onMapLoaded={harita.onMapLoaded}
      >
        {/* `canliRota`: durak eklenmediyse `route` ile aynı referans, eklendiyse
            yeniden hesaplanmış güncel yol. Geçilen kesim soluk, kalan marka
            yeşili — ikisi `snapped` noktasında buluşuyor, arada boşluk yok. */}
        {yumusakBolumler.gecilen.length >= 2 ? (
          <Polyline
            coordinates={yumusakBolumler.gecilen}
            strokeColor={colors.routeTraveled}
            strokeWidth={6}
          />
        ) : null}
        {yumusakBolumler.kalan.length >= 2 ? (
          <Polyline
            coordinates={yumusakBolumler.kalan}
            strokeColor={colors.brand}
            strokeWidth={6}
          />
        ) : null}
        {/* Konumdan rotaya kesikli (yuvarlak noktalı) bağlantı: OSRM rotayı en yakın
            sürülebilir yola oturtuyor, sürücü yolda olmayabilir — çizgi olmadan ok ile
            rota arasında açıklanamayan bir boşluk kalıyordu. */}
        {baglanti ? (
          <Polyline
            coordinates={baglanti}
            strokeColor={colors.brand}
            strokeWidth={4}
            lineCap={KESIKLI_UC}
            lineDashPattern={kesikliDesen([8, 7], Platform.OS, PixelRatio.get())}
          />
        ) : null}

        {/* Önümüzdeki istasyonlar rota çizgisinin üstünde. B7'nin
            StationMarker/ClusterMarker'ı henüz yok (Selim) — tek istasyon
            mevcut StationPin'le, seyrek görülecek küme öğesi basit bir
            yedekle çiziliyor. */}
        {haritaOgeleri.map((oge) => {
          const eklendi = oge.kind === 'station' && eklenenDuraklarKimlikleri.has(oge.station.id);
          return (
            // Google marker'ı bitmap'e çeviriyor — `eklendi` değişince görünüm
            // de değişsin diye `key`'e katılıyor (StationMarker'ın kendi tuzak
            // notu: "marker bitmap tuzağı").
            <HaritaOgesi
              key={`${oge.id}:${oge.kind === 'station' ? '' : oge.count}:${eklendi}`}
              oge={oge}
              eklendi={eklendi}
              onPress={detaya}
              onKumePress={rozetiAc}
            />
          );
        })}

        {/* Rotanın iki ucu. İşaretsizken çizgi haritada "boşlukta başlayıp
            boşlukta biten" bir şerit gibi duruyordu (kullanıcı geri
            bildirimi); Rota ekranındaki işaretin aynısı. */}
        <HaritaPini coordinate={route.points[0]} anchor={{ x: 0.5, y: 0.5 }}>
          <RouteStartDot />
        </HaritaPini>
        <HaritaPini
          coordinate={route.points[route.points.length - 1]}
          anchor={{ x: 0.5, y: 1 }}
          zIndex={3}
        >
          <RouteEndPin />
        </HaritaPini>

        {/* Canlı konum oku. Kameranın baktığı noktada durur (`kameraHedefi`: rotada
            rotaya oturmuş nokta, rotadan çıkınca gerçek okuma) — takip açıkken ok
            hep ekranın ortasında kalır, konum kadrajdan çıkamaz. Rota çiziminin
            titremeden kalması için de aynı noktayı kullanıyor. İlk sabit gelene
            kadar çizilmez. */}
        {konumHazir ? <KonumOku konum={kameraHedefi} yon={okYonu} /> : null}
      </MapView>
      <HaritaPerdesi gorunur={gece && !harita.yuklendi} />

      <SafeAreaView style={styles.ust} edges={['top', 'left', 'right']} pointerEvents="box-none">
        <View style={styles.ustRow}>
          <BackButton onPress={() => setCikisSor(true)} style={styles.geri} koyu={camKoyu} />
          <View style={styles.bannerSlot}>
            {guide.phase === 'arrived' ? (
              <ListSection style={[styles.varisKart, gece && styles.varisKartKoyu]} koyu={gece}>
                <ListRow title="Vardınız" first trailing={<BitirKapsulu onPress={onBitir} />} />
              </ListSection>
            ) : (
              <ManeuverBanner
                maneuver={guide.nextManeuver}
                following={guide.followingManeuver}
                offRoute={guide.phase === 'offRoute'}
                toRouteMeters={guide.phase === 'toRoute' ? guide.offsetMeters : null}
                rerouting={durakHesaplaniyor}
                rerouteGaveUp={rerouteVazgecti}
              />
            )}
          </View>
        </View>
      </SafeAreaView>

      {/* Sağdaki yüzen kontrol kapsülü — sayfanın üst kenarına, aralarında
          12pt boşluk kalacak şekilde bağlı (`B3`nin `MapChrome` deseni:
          translateY = konum - yığınYüksekliği - 12). */}
      <Animated.View
        style={[styles.kontrolKatman, kontrolStili]}
        pointerEvents={kontrolDokunulmaz ? 'none' : 'box-none'}
      >
        <MapControlStack
          koyu={camKoyu}
          items={[
            // Ana ekrandaki kapsülün aynısı (kullanıcı istedi, 2026-10-18):
            // harita modları ve istasyon filtreleri aynı sayfaları açar. Filtre
            // haritadaki koridor pinlerine uygulanır (`useMapStations`), çekmecedeki
            // liste ana ekranın rota listesi gibi süzülmez.
            {
              icon: 'layers',
              accessibilityLabel: 'Harita modları',
              onPress: () => navigation.navigate('MapModes'),
            },
            {
              icon: 'filter',
              accessibilityLabel: filtreAcik ? 'İstasyon filtreleri, açık' : 'İstasyon filtreleri',
              active: filtreAcik,
              onPress: () => navigation.navigate('StationFilters'),
            },
            // Ana ekrandaki konum tuşuyla aynı simgeler ve aynı döngü
            // (`MapChrome`): boş ok = takip kapalı, dolu ok = kuzeye kilitli,
            // kuzey çizgili ok = gidiş yönüne dönük. Etiket, basınca
            // YAPILACAK eylemi söylüyor (ana ekranla aynı kural).
            {
              icon:
                takip === 'heading'
                  ? 'locationHeading'
                  : takip === 'follow'
                    ? 'locationFill'
                    : 'location',
              accessibilityLabel:
                takip === 'heading'
                  ? 'Haritayı kuzeye sabitle'
                  : takip === 'follow'
                    ? 'Gidiş yönüne dön'
                    : 'Konumuma dön',
              onPress: konumTusu,
              active: takip !== 'none',
            },
          ]}
        />
      </Animated.View>

      <BottomSheet
        ref={sheetRef}
        snapPoints={snapPoints}
        index={0}
        enableDynamicSizing={false}
        backgroundComponent={sayfaZemini}
        handleStyle={styles.tutamacKap}
        handleIndicatorStyle={gece ? styles.tutamacKoyu : styles.tutamac}
        animatedPosition={sayfaKonumu}
        animatedIndex={sayfaIndeksi}
        animationConfigs={yayKonfigurasyonu}
        onChange={(i) => setCekmeceAcik(i === 1)}
      >
        <Animated.View style={[styles.kirpik, kirpmaStili]}>
          <Animated.View style={[styles.kucukIcerik, icerikStili]}>
            <View>
              <Text style={[typeScale.headline, gece && styles.geceMetin]}>
                {guide.phase === 'arrived' ? 'Vardınız' : `Varış ${saat(guide.eta)}`}
              </Text>
              {/* Varışta "1 dk · 0 m" yazıp duruyordu; kalan yol kalmadı, satır da kalkıyor. */}
              {guide.phase === 'arrived' ? null : (
                <Text style={[typeScale.subheadline, gece && styles.geceMetinIkincil]}>
                  {`${formatDuration(guide.remainingSeconds)} · ${formatDistance(guide.remainingMeters)}`}
                </Text>
              )}
            </View>
            <BitirKapsulu onPress={() => setCikisSor(true)} />
          </Animated.View>

          <BottomSheetScrollView
            contentContainerStyle={styles.buyukIcerik}
            showsVerticalScrollIndicator={false}
          >
            {guide.stationsLoading && ilerideki.length === 0 ? (
              <View style={styles.araniyor}>
                <ActivityIndicator color={colors.brand} />
                <Text style={[styles.bos, gece && styles.geceMetinIkincil]}>
                  İstasyonlar aranıyor…
                </Text>
              </View>
            ) : ilerideki.length === 0 && filtreAcik ? (
              // Filtreler rota istasyonlarına da uygulanıyor (2026-10-18): liste filtre
              // yüzünden boşsa nedeni söylenir ve tek dokunuşla temizlenir.
              <View style={styles.filtreBos}>
                <Text style={[styles.bos, gece && styles.geceMetinIkincil]}>
                  Seçili filtrelerle eşleşen istasyon yok.
                </Text>
                <Button
                  label="Filtreleri temizle"
                  variant="destructive"
                  onPress={filtreleriTemizle}
                  style={styles.temizle}
                />
              </View>
            ) : ilerideki.length === 0 ? (
              <Text style={[styles.bos, gece && styles.geceMetinIkincil]}>
                Rotanın kalanında istasyon görünmüyor.
              </Text>
            ) : (
              <ListSection koyu={gece}>
                {ilerideki.map((r) => (
                  <ListRow
                    key={r.station.id}
                    title={r.station.name}
                    subtitle={formatDetourLabel(r.detour)}
                    leading={
                      <IconCircle icon="bolt" tone={r.station.currentType === 'dc' ? 'dc' : 'ac'} />
                    }
                    trailing={
                      <DurakEkleTusu
                        eklendi={eklenenDuraklarKimlikleri.has(r.station.id)}
                        onPress={() => durakEkle(r.station)}
                      />
                    }
                    onPress={() => detaya(r.station)}
                  />
                ))}
              </ListSection>
            )}
            <Text style={styles.atif}>
              {/* Liste TomTom+OCM+Google karışık olabilir; atıf yalnız listede
                gerçekten TomTom kaynaklı istasyon varsa. */}
              {ilerideki.some((r) => r.station.source === 'tomtom')
                ? `İstasyonlar: ${tomtomAtfi} · `
                : ''}
              Sapma süreleri: © OpenStreetMap katkıcıları · OSRM
            </Text>
          </BottomSheetScrollView>
        </Animated.View>
      </BottomSheet>

      {/* İlk GPS sabiti gelene kadar (8 sn sonra "Konum gerekli" kartına
          düşüyor). Diğer ekranlarla aynı ortalı Liquid Glass gösterge. */}
      <LoadingOverlay visible={!konumHazir && !konumYok} label="Konum alınıyor…" />
      {/* "Durağa ekle" sonrası OSRM'den yeni rota beklenirken. */}
      <LoadingOverlay visible={durakHesaplaniyor} label="Rota güncelleniyor…" />

      {cikisSor ? (
        <View style={styles.overlay}>
          <View style={[styles.onayKart, gece && styles.onayKartKoyu]}>
            <Text style={[typeScale.subtitle, gece && styles.onayBaslikKoyu]}>
              Navigasyonu bitir?
            </Text>
            <View style={styles.onayBtnlar}>
              <Button
                label="Vazgeç"
                // Gündüz "secondary" (gri dolgu + koyu metin) aynen kalıyor;
                // gece kartın zemini koyu olunca gri dolgu/koyu metin neredeyse
                // görünmez oluyordu — "quiet" (marka rengi dolgu/metin) her
                // zeminde okunur (D5).
                variant={gece ? 'quiet' : 'secondary'}
                onPress={() => setCikisSor(false)}
                style={styles.onayBtn}
              />
              <Button
                label="Bitir"
                variant="destructive"
                onPress={onBitir}
                style={styles.onayBtn}
              />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** "Bitir" kırmızı kapsül — küçük çekmecede ve "Vardınız" kartında ortak. */
function BitirKapsulu({ onPress }: { onPress: () => void }) {
  const styles = useStyles();
  return (
    <PressableScale
      feedback="critical"
      onPress={onPress}
      // Kapsül yaklaşık 38 yüksekliğinde; dokunma alanı platform alt sınırına tamamlanır.
      hitSlop={{ top: BITIR_PAYI, bottom: BITIR_PAYI }}
      style={styles.bitirKapsul}
    >
      <Text style={styles.bitirMetin}>Bitir</Text>
    </PressableScale>
  );
}

/** Rota üstü istasyon/küme pinleri — B7'nin `StationMarker`/`ClusterMarker`'ı
 *  (harita ekranlarıyla birebir görünüm). `eklendi`: bu istasyon "Durağa
 *  ekle" ile rotaya durak olarak eklenmiş — `StationMarker`'ın zaten var olan
 *  `selected` görünümünü (büyük daire + balon ucu + kalın etiket) ödünç alıp
 *  "seçili" değil "eklenmiş durak" anlamında kullanıyoruz; NavScreen'de ayrıca
 *  bir "seçili istasyon" kavramı yok, çakışma riski taşımıyor. */
function HaritaOgesi({
  oge,
  eklendi,
  onPress,
  onKumePress,
}: {
  oge: MapItem;
  eklendi: boolean;
  onPress: (s: Station) => void;
  /** Rota koridoru rozeti (üst üste binen istasyonlar): dokununca yakınlaş. */
  onKumePress: (oge: Extract<MapItem, { kind: 'cluster' }>) => void;
}) {
  if (oge.kind === 'station') {
    return (
      <HaritaPini
        coordinate={oge.station.coords}
        anchor={{ x: 0.5, y: eklendi ? 1 : 0.5 }}
        onPress={(olay) => {
          olay.stopPropagation();
          onPress(oge.station);
        }}
      >
        <StationMarker
          currentType={oge.station.currentType}
          selected={eklendi}
          label={eklendi ? oge.station.name : undefined}
        />
      </HaritaPini>
    );
  }
  if (oge.kind === 'cluster') {
    return (
      <HaritaPini
        coordinate={oge.coords}
        anchor={{ x: 0.5, y: 0.5 }}
        onPress={(olay) => {
          olay.stopPropagation();
          onKumePress(oge);
        }}
      >
        <ClusterMarker count={oge.count} />
      </HaritaPini>
    );
  }
  if (oge.kind === 'province') {
    return (
      <HaritaPini coordinate={oge.coords} anchor={{ x: 0.5, y: 0.5 }}>
        <ClusterMarker count={oge.count} />
      </HaritaPini>
    );
  }
  return null;
}

const useStyles = makeStyles((c, t) => ({
  dolu: { flex: 1, backgroundColor: c.paper },
  ust: { paddingHorizontal: spacing.sm, paddingTop: spacing.sm },
  ustRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  geri: { flexShrink: 0 },
  bannerSlot: { flex: 1 },
  // `flex: 1` değil: `bannerSlot` yüksekliği içeriğe göre, `flex: 1` kartı sıkıştırıp
  // "Bitir" kapsülünün altını kesiyordu (Android, 2026-10-07). Yatayda zaten uzar.
  varisKart: { alignSelf: 'stretch' },
  // Gece: kartın koyu zemini yarı saydam (`c.surfaceDark`); haritanın
  // üstünde yüzen bu kartın altına opak koyu taban, yoksa yol çizgileri
  // metnin altından görünüyor. Manevra bandı da aynı sebeple opak koyu.
  varisKartKoyu: {
    backgroundColor: c.groupedBackgroundDark,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
  },
  kontrolKatman: {
    position: 'absolute',
    top: 0,
    right: spacing.sm,
    bottom: 0,
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
  },
  // gorhom'un varsayılan tutamacı 24 dp (padding 10 + 4); kapalı basamağın
  // bütün hesabı (`kapaliYukseklik`, `SheetBackground`, `useSheetIcerikYuksekligi`)
  // `sheet.handleHeight` (16) varsayıyor -- `MapSheet` bunu kendi tutamacıyla
  // sağlıyor. Aradaki 8 dp, "Varış"/"Bitir" satırını camın altına doğru
  // kaydırıyordu (kullanıcı bildirdi).
  tutamacKap: { padding: 0, height: sheet.handleHeight, justifyContent: 'center' },
  tutamac: { backgroundColor: c.fill },
  tutamacKoyu: { backgroundColor: c.glassDarkEdge },
  geceMetin: { color: c.onInk },
  geceMetinIkincil: { color: c.onInkSoft },
  kirpik: { overflow: 'hidden' },
  kucukIcerik: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // Yatay dolgu animasyonlu (`icerikStili`) — zeminle birlikte daralıyor.
    height: sheet.collapsedContentHeight,
    // Satır, tutamacın ALTINDAKİ 64 dp'nin değil camın TAMAMININ ortasında
    // dursun: tutamaç payının yarısı kadar yukarı (yalnız görsel, yerleşim aynı).
    transform: [{ translateY: -sheet.handleHeight / 2 }],
  },
  bitirKapsul: {
    backgroundColor: c.dangerFill,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  bitirMetin: { ...t.headline, color: c.onInk },
  buyukIcerik: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.md },
  araniyor: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  bos: { ...t.small, marginTop: spacing.md },
  filtreBos: { gap: spacing.sm, alignItems: 'flex-start' },
  temizle: { alignSelf: 'flex-start' },
  atif: {
    ...t.caption,
    color: c.inkMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: c.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  onayKart: {
    width: '100%',
    backgroundColor: c.surface,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    padding: spacing.xl,
    gap: spacing.lg,
    ...elevation.lifted,
  },
  // Gece sürüşünde beyaz kutu koyu haritayla çarpışıyordu (uygulama denetimi
  // 2026-09-28, D5). Butonların kendi zemini (dolgu/kırmızı) zaten okunur —
  // yalnız kart zemini ve başlık metni değişiyor.
  onayKartKoyu: { backgroundColor: c.groupedBackgroundDark },
  onayBaslikKoyu: { color: c.onInk },
  onayBtnlar: { flexDirection: 'row', gap: spacing.md },
  onayBtn: { flex: 1 },
  durum: {
    flex: 1,
    backgroundColor: c.paper,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  durumKart: { width: '100%', gap: spacing.md },
  durumMesaj: { ...t.small },
}));
