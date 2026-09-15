import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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
  LoadingOverlay,
  MapControls,
  PlaceResultList,
  ROUTE_SHEET_PEEK,
  RoutePlanSheet,
  RouteStartDot,
  RouteStationList,
  SearchField,
  StationPin,
} from '@/components';
import GlassSurface from '@/components/Glass';
import { acikHaritaStili } from '@/theme/mapStyle';
import {
  filterToViewport,
  useAreaStations,
  useCompassHeading,
  useLocation,
  usePlaceSearch,
  useRouteStations,
  useRoutes,
  useVehicles,
} from '@/hooks';
import { reverseGeocode, stationToPlace, type PlaceResult } from '@/services';
import { sonYerEkle, sonYerleriYukle } from '@/data/recents';
import {
  progressOnRoute,
  routeMetrics,
  splitRouteAtProgress,
  travelHeading,
} from '@/utils/navGuide';
import type { TabParamList } from '@/navigation/types';
import type { Coords, Route, Station } from '@/types';
import { env } from '@/config/env';
import { colors, HIT_SLOP_MIN, radius, spacing, type as typeScale } from '@/theme';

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

/** "Beni bul" / istasyona odak yakınlığı — mahalle ölçeği. NavScreen daha yakın (NAV_ZOOM). */
const ODAK_ZOOM = 15;

type Gorunum = 'harita' | 'liste';

export default function RouteScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<TabParamList, 'Route'>>();
  const { coords, live, refresh, heading: gpsYonu, speed } = useLocation();
  /**
   * Pusula — canlı takip açıkken haritayı gidiş yönüne çeviren kamera
   * efektinin (aşağıda) girdisi. Kullanıcı geri bildirimi: "rota
   * oluşturduğun zaman harita yönü rota yönüne doğru olsun" (2026-09-10).
   * Hook'lar koşullu çağrılamadığı için abonelik `takipEt` kapalıyken de
   * canlı — pil maliyeti `useCompassHeading`'in kendi belgesinde not edilmiş
   * bilinçli bir ödün, `NavScreen`'in zaten yaptığı şeyin aynısı.
   */
  const pusula = useCompassHeading();
  const { routes, selected, loading, error, search, select, clear } = useRoutes();

  const navigasyonuBaslat = useCallback(() => {
    if (!selected) return;
    Alert.alert(
      'Sürüş güvenliği',
      'Trafik kurallarına uy ve sürüş sırasında telefonu kullanma. Rota ve istasyon bilgileri değişebilir.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Navigasyonu başlat',
          onPress: () => navigation.navigate('Navigation', { route: selected }),
        },
      ],
    );
  }, [navigation, selected]);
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
   * Hangi rota ucunun tam ekran editörü açık. Başlangıçta `null`: önce
   * harita görünür, kullanıcı arama kutusuna dokununca arama açılır. Rota
   * varken bir satıra dokunulursa `'baslangic'` / `'varis'` olur.
   */
  const [duzenle, setDuzenle] = useState<'baslangic' | 'varis' | null>(null);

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
  // 'Rotanı oluştur'a DOKUNULUNCA tam ekran (yazmayı beklemeden).
  const [aramaAcik, setAramaAcik] = useState(false);
  const [sonYerler, setSonYerler] = useState<PlaceResult[]>([]);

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
   * Rota-üstü ARA DURAKLAR (kullanıcı koridor listesinden "Durağa ekle"
   * dedikçe birikiyor). Yalnız EKLENME sırası; kaldırma/yeniden sıralama bu
   * turun kapsamı dışında (bkz. kararlar.md).
   */
  const [duraklar, setDuraklar] = useState<PlaceResult[]>([]);
  const duraklarKimlikleri = useMemo(() => new Set(duraklar.map((d) => d.id)), [duraklar]);

  /**
   * Canlı takip: rota seçiliyken kamera her yeni konum okumasında rotaya
   * oturtulmuş noktaya kayıyor (kullanıcı geri bildirimi: "oluşturulan
   * rotada canlı konumu takip et"). Kullanıcı haritayı elle kaydırırsa
   * durur -- `NavScreen`'deki `takip` deseninin aynısı; burada zoom/heading
   * DEĞİŞMİYOR, yalnız kamera kayıyor (bu ekran bir önizleme, tam sürüş
   * rehberi değil).
   */
  const [takipEt, setTakipEt] = useState(true);

  /**
   * Güncel ilerleme: rota + konumdan `useNavGuide`'ın kullandığı SAF
   * hesaplarla türetiliyor (ağ/GPS yok, `navGuide.ts`). Rota yoksa ya da
   * konum yoksa `null` -- o zaman geçilen/kalan ayrımı ve canlı takip devre
   * dışı, tek renk düz rota gösteriliyor (aşağıdaki render).
   */
  const rotaMetrikleri = useMemo(() => (selected ? routeMetrics(selected) : null), [selected]);
  const ilerleme = useMemo(
    () =>
      selected && coords && rotaMetrikleri
        ? progressOnRoute(selected, coords, rotaMetrikleri)
        : null,
    [selected, coords, rotaMetrikleri],
  );
  const rotaBolumleri = useMemo(() => {
    if (!selected || !ilerleme || !rotaMetrikleri) return null;
    return splitRouteAtProgress(
      selected.points,
      rotaMetrikleri.cumulative,
      ilerleme.progressMeters,
      ilerleme.snapped,
    );
  }, [selected, ilerleme, rotaMetrikleri]);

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
   * olduğu anlamına gelmiyor, `onMapReady` öncesi `animateCamera` sessizce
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
    // "Konumuma dön" ile aynı zoom: ekran önce uzakta açılıp ancak butona
    // basınca yakınlaşmasın.
    mapRef.current?.animateCamera({ center: coords, zoom: ODAK_ZOOM }, { duration: 400 });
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
    async (
      bas: Coords | null,
      hedef: PlaceResult | null,
      // Varsayılan: şu anki duraklar. Yalnız "durağa ekle"/"durakları
      // temizle" güncel listeyi henüz state'e YAZILMADAN önce geçiyor --
      // `setDuraklar` + `rotayiHesapla` art arda çağrıldığında `duraklar`
      // hâlâ ESKİ render'ın kapanışında olurdu.
      duraklarListesi: PlaceResult[] = duraklar,
    ) => {
      if (!bas || !hedef) return;
      await search(
        bas,
        hedef.coords,
        duraklarListesi.map((d) => d.coords),
      );
    },
    [search, duraklar],
  );

  const varisSec = useCallback(
    async (yer: PlaceResult) => {
      Keyboard.dismiss();
      setDuzenle(null);
      setAramaAcik(false);
      if (!yer.id.startsWith('harita:') && yer.id !== 'konum') {
        void sonYerEkle(yer).then(setSonYerler);
      }
      varisArama.select(yer);
      await rotayiHesapla(baslangicKoordinati, yer);
    },
    [varisArama, baslangicKoordinati, rotayiHesapla],
  );

  const baslangicSec = useCallback(
    async (yer: PlaceResult) => {
      Keyboard.dismiss();
      setDuzenle(null);
      setAramaAcik(false);
      if (!yer.id.startsWith('harita:') && yer.id !== 'konum') {
        void sonYerEkle(yer).then(setSonYerler);
      }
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

  /** ✕ — rotayı ve seçimleri temizle, hedef kutusu açık haritaya dön. */
  const rotayiKapat = useCallback(() => {
    clear();
    varisArama.reset();
    baslangicArama.reset();
    setDuzenle(null);
    setGorunum('harita');
    setDuraklar([]);
    setTakipEt(true);
  }, [clear, varisArama, baslangicArama]);

  /** Rota koridoru kartındaki "Durağa ekle": istasyonu ARA DURAK olarak
   *  ekleyip rotayı bu durağı geçecek şekilde yeniden hesaplar. */
  const durakEkle = useCallback(
    (istasyon: Station) => {
      if (duraklarKimlikleri.has(istasyon.id)) return;
      const yeniDuraklar = [...duraklar, stationToPlace(istasyon)];
      setDuraklar(yeniDuraklar);
      void rotayiHesapla(baslangicKoordinati, varis, yeniDuraklar);
    },
    [duraklar, duraklarKimlikleri, baslangicKoordinati, varis, rotayiHesapla],
  );

  /** Durak hapına dokununca: tüm ara durakları kaldırıp rotayı yeniden hesapla. */
  const duraklariTemizle = useCallback(() => {
    setDuraklar([]);
    void rotayiHesapla(baslangicKoordinati, varis, []);
  }, [baslangicKoordinati, varis, rotayiHesapla]);

  /**
   * Rota varken bir durağa dokununca açılan tam ekran "durağı değiştir"
   * editörünün önceki seçimi — kullanıcı seçim yapmadan ✕'lerse geri konur,
   * yoksa rota yarım kalırdı (varış null → alt kart + pin kaybolur).
   */
  const oncekiSecimRef = useRef<PlaceResult | null>(null);

  /** DestinationBar satırına dokunuş: tam ekran editörü aç (adı yazılı + seçili). */
  const stopDuzenleAc = useCallback(
    (hangi: 'baslangic' | 'varis') => {
      const arama = hangi === 'baslangic' ? baslangicArama : varisArama;
      oncekiSecimRef.current = arama.selected;
      setDuzenle(hangi);
      // Apple deseni: mevcut ad kutuda dursun ve o ad için sonuçlar hemen
      // gelsin. `setQuery` seçimi null'lar → `usePlaceSearch` aramayı tetikler.
      arama.setQuery(arama.selected?.name ?? '');
    },
    [baslangicArama, varisArama],
  );

  /** Editörün başlık ✕'i: seçim yapılmadıysa önceki durağı geri koy, kapat. */
  const stopDuzenleKapat = useCallback(() => {
    const arama = duzenle === 'baslangic' ? baslangicArama : varisArama;
    if (!arama.selected && oncekiSecimRef.current) arama.select(oncekiSecimRef.current);
    oncekiSecimRef.current = null;
    setDuzenle(null);
  }, [duzenle, baslangicArama, varisArama]);

  // Tam ekran arama açıkken (durak düzenle ya da 'Rotanı oluştur') son
  // aranan yerleri getir.
  useEffect(() => {
    if (aramaAcik || duzenle !== null) void sonYerleriYukle().then(setSonYerler);
  }, [aramaAcik, duzenle]);

  /** Editördeki "Şu anki konumum" satırı: durağı cihaz konumuna ayarla. */
  const konumSec = useCallback(() => {
    if (!coords) return;
    const yer: PlaceResult = { id: 'konum', name: 'Konumunuz', address: '', coords };
    if (duzenle === 'baslangic') void baslangicSec(yer);
    else void varisSec(yer);
  }, [coords, duzenle, baslangicSec, varisSec]);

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

  /**
   * "Takibi az önce `ortala` açtı" işareti. `takipEt` false→true geçince
   * aşağıdaki yön effect'i `setCamera({ heading })` çağırıyor; yeni mimaride
   * (Fabric) bu çağrı kamerayı ANINDA ayarlayıp süren `animateCamera`'yı
   * yarıda kesiyordu. Haritayı elle kaydırdıktan sonra ilk dokunuş bu yüzden
   * ortalamıyor, ikincisi (takip zaten açık, effect çalışmıyor) ortalıyordu
   * (kullanıcı geri bildirimi, 2026-09-15). `ortala` yönü kendi animasyonuna
   * katıyor, effect bu tek geçişi atlıyor.
   */
  const ortalaniyorRef = useRef(false);
  const ortala = useCallback(async () => {
    // "Beni bul" canlı takibi de yeniden açıyor -- kullanıcı elle kaydırıp
    // takibi durdurduysa buraya dokunmak eski hâline dönmenin yolu.
    if (!takipEt) ortalaniyorRef.current = true;
    setTakipEt(true);
    // `coords` henüz `null`ken (ilk GPS sabiti gelmeden önce) eskiden
    // sessizce hiçbir şey yapmıyordu — "ilk tıkladığında çalışmıyor"
    // (kullanıcı geri bildirimi, 2026-09-10). Taze bir okuma (`refresh`)
    // isteyip SONUCUYLA ortalıyor.
    const hedef = coords ?? (await refresh());
    if (!hedef) {
      ortalaniyorRef.current = false;
      return;
    }
    // Yalnız ortalamak yetmiyordu (harita uzaktaysa uzak kalıyordu). Mahalle
    // ölçeğine (Apple Maps'in orta uzaklığı) da çekiyoruz. Yön de burada:
    // yön effect'i bu geçişte kamerayı kesmesin diye kendini atlıyor.
    mapRef.current?.animateCamera(
      { center: hedef, zoom: ODAK_ZOOM, heading: travelHeading(gpsYonu, speed, pusula) },
      { duration: 350 },
    );
  }, [takipEt, coords, refresh, gpsYonu, speed, pusula]);

  /**
   * Canlı takip: rota seçiliyken her yeni ilerleme okumasında kamerayı
   * rotaya oturtulmuş noktaya kaydır. `ilerleme` haritanın gerçekten hazır
   * olduğu ilk anda henüz `null` olabilir -- o durumda hiçbir şey yapmıyoruz,
   * ilk konuma odaklanma zaten yukarıdaki effect'in işi.
   *
   * `rotaDegistiRef`: `selected` değiştiğinde (yeni durak eklendi/kaldırıldı,
   * yeni varış seçildi) `ilerleme.snapped` de AYNI render'da değişiyor --
   * ikisi de aynı GPS okumasından ama YENİ rota geometrisinden türüyor. Bu
   * effect o an ateşlenirse hemen üstteki "rotayı ekrana sığdır" effect'ini
   * eziyordu: kullanıcı yeni rotanın TAMAMINI göremeden kamera tekrar
   * konumuna kayıyordu (react-compiler-purity-reviewer bulgusu). Rota
   * değiştiği geçişi o effect'e bırakıyoruz; takip BİR SONRAKİ gerçek konum
   * okumasında (aynı rota üzerinde) devam ediyor.
   */
  const rotaDegistiRef = useRef<Route | null>(null);
  useEffect(() => {
    if (!takipEt || !ilerleme) return;
    if (rotaDegistiRef.current !== selected) {
      rotaDegistiRef.current = selected;
      return;
    }
    mapRef.current?.animateCamera({ center: ilerleme.snapped }, { duration: 500 });
    // `ilerleme.snapped` her render'da YENİ bir nesne -- koordinatlarına
    // bağlan, yoksa her render kamerayı yeniden oynatır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [takipEt, selected, ilerleme?.snapped.latitude, ilerleme?.snapped.longitude]);

  /**
   * Harita YÖNÜ — "rota oluşturduğunda harita rota yönüne dönsün" (kullanıcı
   * geri bildirimi, 2026-09-10). `NavScreen`'in kamera-yönü efektiyle aynı
   * desen: `setCamera` ile ANINDA (animasyonsuz), yukarıdaki merkez
   * animasyonuyla (500ms) çakışmasın. `takipEt` kapalıyken (kullanıcı
   * haritayı elle kaydırdı) dönmüyor -- harita ne yöne bakıyorsa öyle kalır.
   */
  const yon = travelHeading(gpsYonu, speed, pusula);
  useEffect(() => {
    if (!takipEt) return;
    // Takibi `ortala` açtıysa yön onun animasyonunda; burada `setCamera`
    // çağırmak o animasyonu yarıda keserdi (bkz. `ortalaniyorRef`).
    if (ortalaniyorRef.current) {
      ortalaniyorRef.current = false;
      return;
    }
    mapRef.current?.setCamera({ heading: yon });
  }, [takipEt, yon]);

  const zoomla = useCallback(async (delta: number) => {
    const cam = await mapRef.current?.getCamera();
    if (!cam) return;
    mapRef.current?.animateCamera({ ...cam, zoom: (cam.zoom ?? 12) + delta }, { duration: 200 });
  }, []);
  const yakinlas = useCallback(() => void zoomla(1), [zoomla]);
  const uzaklas = useCallback(() => void zoomla(-1), [zoomla]);

  /** Ne konum ne de elle seçilmiş bir başlangıç var -- rota hesaplanamaz. */
  const baslangicYok = !baslangicKoordinati;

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
          onFocus={() => {
            if (!selected) setAramaAcik(true);
          }}
          onChangeText={(metin) => {
            // Boş metin (İptal ya da ✕) seçili rotayı SİLMEZ — yalnız kutuyu
            // temizler; `clear()` yalnız kullanıcı yeni bir şey yazınca.
            if (baslangicDuzenle) {
              baslangicArama.setQuery(metin);
              if (metin.length > 0 && baslangicArama.selected) clear();
            } else {
              varisArama.setQuery(metin);
              if (metin.length > 0 && varisArama.selected) clear();
            }
          }}
          onCancel={() => {
            setDuzenle(null);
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
          onEditOrigin={() => stopDuzenleAc('baslangic')}
          onEditDestination={() => stopDuzenleAc('varis')}
          onSwap={() => void swapUclar()}
        />
      )}

      {selected && !aramaModu ? (
        <GlassSurface radius={radius.pill} strong style={styles.toggle}>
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
        </GlassSurface>
      ) : null}

      {/* Eklenen ara duraklar -- dokununca hepsini kaldırır. Tek tek
          kaldırma/yeniden sıralama bu turun kapsamı dışında (kararlar.md). */}
      {selected && duraklar.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${duraklar.length} durak eklendi. Kaldırmak için dokun.`}
          onPress={duraklariTemizle}
          style={({ pressed }) => [styles.durakHap, pressed && styles.durakHapBasili]}
        >
          <MaterialCommunityIcons name="map-marker-plus" size={14} color={colors.brand} />
          <Text style={styles.durakHapMetni}>
            {duraklar.length === 1 ? '1 durak eklendi' : `${duraklar.length} durak eklendi`}
          </Text>
          <MaterialCommunityIcons name="close" size={14} color={colors.inkSoft} />
        </Pressable>
      ) : null}
    </>
  );

  /**
   * Rota varken bir durağa dokununca: Apple "Durağı Değiştir" deseni — tam
   * ekran, başlıklı yüzey; ad kutuda yazılı + seçili gelir, altında liste hep
   * dolu (sonuç yoksa "Şu anki konumum"). Haritanın üstünde tek başına kutu
   * kalmıyor. Başlık ✕'i editörü kapatır (seçim yapılmadıysa önceki durak
   * geri gelir); kutu içi ✕ yalnız metni siler.
   */
  // Tam ekran yer seçimi: (a) rota varken bir durağa dokununca ("Durağı
  // Değiştir" editörü), (b) rota yokken "Rotanı oluştur"a dokununca. İkisi de
  // aynı yüzey — üstte başlık + kutu, altında dolu liste / "Son Arananlar".
  const tamAramaModu = duzenle !== null || (!selected && aramaAcik);
  if (tamAramaModu) {
    const hangi: 'baslangic' | 'varis' = duzenle ?? 'varis';
    const duzArama = hangi === 'baslangic' ? baslangicArama : varisArama;
    const duzBaslik = !selected
      ? 'Rotanı oluştur'
      : hangi === 'baslangic'
        ? 'Başlangıç noktası'
        : 'Varış noktası';
    const listeDolu = duzArama.results.length > 0 || duzArama.loading || !!duzArama.error;
    const sec = (yer: PlaceResult) => (hangi === 'baslangic' ? baslangicSec(yer) : varisSec(yer));
    const kapat = () => {
      if (duzenle !== null) stopDuzenleKapat();
      else {
        setAramaAcik(false);
        varisArama.setQuery('');
      }
    };
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.duzenleUst}>
          <Text style={typeScale.title}>{duzBaslik}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Aramayı kapat"
            onPress={kapat}
            hitSlop={HIT_SLOP_MIN}
          >
            <MaterialCommunityIcons name="close" size={24} color={colors.inkSoft} />
          </Pressable>
        </View>
        <View style={styles.baslikAlani}>
          <SearchField
            value={duzArama.query}
            onChangeText={(metin) => duzArama.setQuery(metin)}
            autoFocus
            selectTextOnFocus={!!selected}
            placeholder={duzBaslik}
            accessibilityLabel={`${duzBaslik} ara`}
          />
        </View>
        {listeDolu ? (
          <PlaceResultList
            results={duzArama.results}
            loading={duzArama.loading}
            error={duzArama.error}
            onSelect={sec}
          />
        ) : (
          <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
            {coords && hangi === 'baslangic' ? (
              <Pressable
                accessibilityRole="button"
                onPress={konumSec}
                style={({ pressed }) => [styles.oneriSatir, pressed && styles.oneriBasili]}
              >
                <View style={styles.oneriIkon}>
                  <MaterialCommunityIcons name="crosshairs-gps" size={20} color={colors.inkSoft} />
                </View>
                <Text style={typeScale.body}>Şu anki konumum</Text>
              </Pressable>
            ) : null}
            {sonYerler.length > 0 ? (
              <>
                <Text style={styles.aramaBolumBaslik}>Son Arananlar</Text>
                {sonYerler.map((yer, i) => (
                  <Pressable
                    key={yer.id}
                    accessibilityRole="button"
                    accessibilityLabel={yer.name}
                    onPress={() => sec(yer)}
                    style={({ pressed }) => [
                      styles.oneriSatir,
                      i > 0 && styles.oneriAyrac,
                      pressed && styles.oneriBasili,
                    ]}
                  >
                    <View style={styles.oneriIkon}>
                      <MaterialCommunityIcons
                        name="clock-outline"
                        size={20}
                        color={colors.inkSoft}
                      />
                    </View>
                    <View style={styles.oneriMetin}>
                      <Text style={typeScale.body} numberOfLines={1}>
                        {yer.name}
                      </Text>
                      {yer.address ? (
                        <Text style={typeScale.small} numberOfLines={1}>
                          {yer.address}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                ))}
              </>
            ) : null}
          </ScrollView>
        )}
      </SafeAreaView>
    );
  }

  // Liste görünümü: harita yerine tam ekran liste, üst blok normal başlık.
  if (selected && gorunum === 'liste') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.baslikAlani}>{aramaBlogu}</View>
        <RouteStationList
          stations={rotaIstasyonlari}
          loading={istasyonlarYukleniyor}
          error={istasyonHatasi}
          onOpenDetail={detayaGit}
          onAddStop={durakEkle}
          addedStopIds={duraklarKimlikleri}
        />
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
        // MapScreen ile aynı açık/sade zemin.
        customMapStyle={acikHaritaStili}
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
        // Kullanıcı haritayı elle kaydırınca canlı takip duruyor -- "beni
        // bul" (`ortala`) yeniden açıyor.
        onPanDrag={() => setTakipEt(false)}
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
        {/* Konum varsa rota GEÇİLEN (saydam gri) / KALAN (dolu marka rengi)
            diye ikiye ayrılıyor -- kullanıcı geri bildirimi: "geçilen
            yerleri farklı renkle göster". Konum henüz yoksa (ör. izin
            reddedilmiş) düz tek renk -- `rotaBolumleri` o durumda `null`. */}
        {selected && rotaBolumleri ? (
          <>
            {rotaBolumleri.gecilen.length >= 2 ? (
              <Polyline
                coordinates={rotaBolumleri.gecilen}
                strokeColor={colors.routeTraveled}
                strokeWidth={6}
              />
            ) : null}
            {rotaBolumleri.kalan.length >= 2 ? (
              <Polyline
                coordinates={rotaBolumleri.kalan}
                strokeColor={colors.brand}
                strokeWidth={6}
              />
            ) : null}
          </>
        ) : selected ? (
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
            <RouteStartDot />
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
        {/* Rota durumundan ve alt çekmeceden bağımsız, hep aynı sağ-üst konum. */}
        <MapControls
          onRecenter={() => void ortala()}
          onZoomIn={yakinlas}
          onZoomOut={uzaklas}
          style={styles.kontroller}
        />
      </SafeAreaView>

      <LoadingOverlay visible={loading} label="Rota hesaplanıyor…" />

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
          onStart={navigasyonuBaslat}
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

  ustKatman: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },

  // Harita⇆İstasyonlar: ortada duran yüzen bir pill (segmentli).
  toggle: {
    alignSelf: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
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

  // Eklenen durak(lar) hapı -- toggle pill'iyle aynı dil, marka rengi çerçeve.
  durakHap: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.brandSoft,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.brand,
  },
  durakHapBasili: { backgroundColor: colors.surfaceSunken },
  durakHapMetni: { ...typeScale.caption, color: colors.brand, fontWeight: '600' },

  // Arama bloğunun hemen altında, sağa yaslı — ortada yüzmesin.
  kontroller: { alignSelf: 'flex-end' },

  baslikAlani: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },

  // "Durağı değiştir" editörünün başlık satırı: başlık solda, kapat ✕ sağda.
  duzenleUst: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  // Sonuç yokken tek öneri satırı ("Şu anki konumum") — PlaceResultList satır dili.
  aramaBolumBaslik: {
    ...typeScale.small,
    color: colors.inkSoft,
    fontWeight: '600',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xs,
  },
  oneriAyrac: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator },
  oneriMetin: { flex: 1, gap: 2 },
  oneriSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  oneriBasili: { backgroundColor: colors.surfaceSunken },
  oneriIkon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSunken,
    alignItems: 'center',
    justifyContent: 'center',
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
  hata: { ...typeScale.small, color: colors.danger },
  bosAciklama: { ...typeScale.small, marginTop: spacing.xs },
});
