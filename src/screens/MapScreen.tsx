import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import GlassSurface from '@/components/Glass';
import { acikHaritaStili } from '@/theme/mapStyle';
import {
  Badge,
  BottomDrawer,
  Button,
  Card,
  LoadingOverlay,
  MapControls,
  MINIMIZED_HEIGHT_DEFAULT,
  SearchField,
  StationListItem,
  StationPin,
} from '@/components';
import {
  useAreaStations,
  useAuth,
  useLiveLocation,
  useLocation,
  useOperatorPrices,
  useTomTomAttribution,
} from '@/hooks';
import { sonIstasyonEkle, sonIstasyonlariYukle } from '@/data/recents';
import { stationToPlace } from '@/services';
import type { TabParamList } from '@/navigation/types';
import type { Coords, Station } from '@/types';
import { env } from '@/config/env';
import {
  colors,
  elevation,
  HIT_SLOP_MIN,
  radius,
  spacing,
  type as typeScale,
  TAB_BAR_KAPLAMA,
} from '@/theme';

/**
 * Konum yokken haritanın açılacağı yer: Türkiye'yi bütün olarak gösteren
 * bir çerçeve. Boş griye değil, tanıdık bir şeye açılıyor.
 */
const TURKIYE: Region = {
  latitude: 39.0,
  longitude: 35.0,
  latitudeDelta: 12,
  longitudeDelta: 12,
};

/** Bir derece enlem, metre. Boylamda bu değer `cos(enlem)` ile çarpılır. */
const METRE_BASINA_DERECE = 111_320;

/**
 * "Beni bul" ve ilk odaklanmadaki harita ÖLÇEĞİ: ekranda bir noktanın (pt)
 * karşılık geldiği gerçek mesafe. Sokak değil, mahalle ölçeği.
 *
 * Sabit tutulan şey "ne kadar mesafe görünsün" DEĞİL "ne kadar yakın
 * görünsün": görünür alan küçüldüğünde (çekmece açılınca) dünyadan daha azı
 * görünür, ama sokaklar aynı büyüklükte kalır. Tersi denendi -- görünür
 * mesafeyi sabitleyince çekmece açıkken harita aynı 2.4 km'yi dar bir şeride
 * sıkıştırmaya çalışıp ölçeği belirgin biçimde kaydırıyordu.
 *
 * Değer eski davranıştan kalibre edildi: sabit 0.02° delta, çekmece kapalıyken
 * ~580pt'lik görünür alanda ~2.4 km'ye denk geliyordu.
 */
// 4.2 -> 2.6: "beni bul" sonrası harita çok uzak kalıyordu; mahalle ölçeğine indi.
const YAKIN_METRE_BASINA_NOKTA = 2.6;

/**
 * Verilen noktayı ortalayan, GÖRÜNÜR alanın hem ölçeğine hem en-boy oranına
 * uyan çerçeve.
 *
 * En-boy oranı önemli: `Region` bir aralık (span) tarif ediyor, harita da onu
 * görünür dikdörtgene sığdırıyor. Oran tutmazsa harita sığdırmak için bir
 * ekseni kendiliğinden genişletir, yani istenen ölçek tutmaz. Boylam derecesi
 * enlemde daralıyor (`cos`), bu yüzden metrik genişliği yakalamak için daha
 * çok dereceye ihtiyaç var.
 */
function bolge(coords: Coords, gorunurGenislik: number, gorunurYukseklik: number): Region {
  const yukseklikM = YAKIN_METRE_BASINA_NOKTA * Math.max(1, gorunurYukseklik);
  const genislikM = YAKIN_METRE_BASINA_NOKTA * Math.max(1, gorunurGenislik);
  // Türkiye enlemlerinde ~0.75; taban, uç durumda sıfıra bölmeyi engelliyor.
  const enlemDaralmasi = Math.max(0.1, Math.cos((coords.latitude * Math.PI) / 180));
  return {
    ...coords,
    latitudeDelta: yukseklikM / METRE_BASINA_DERECE,
    longitudeDelta: genislikM / (METRE_BASINA_DERECE * enlemDaralmasi),
  };
}

/** DC soketler turuncu, AC'ler teal — tema kuralı burada da geçerli. */
const DC_SOKETLER = new Set(['CCS2', 'CHAdeMO', 'Tesla']);

/**
 * Arama çubuğunun altındaki soket tipi filtreleri. Hiçbiri seçili değilken
 * (varsayılan) tüm istasyonlar görünür; biri veya birkaçı seçilince harita
 * yalnızca en az bir eşleşen soketi olanları gösterir.
 */
type SarjTipi = 'HPC' | 'DC' | 'AC';
const SARJ_TIPLERI: readonly SarjTipi[] = ['HPC', 'DC', 'AC'];
/** HPC = bu eşiğin (kW) üzerindeki DC soketler; ayrı bir veri alanı yok,
 *  var olan `powerKw`'dan türetiliyor. */
const HPC_ESIK_KW = 150;
const TIP_RENK: Record<SarjTipi, { renk: string; soft: string }> = {
  HPC: { renk: colors.brand, soft: colors.brandSoft },
  DC: { renk: colors.dc, soft: colors.dcSoft },
  AC: { renk: colors.ac, soft: colors.acSoft },
};
/** Filtre çipinin yüksekliği — hem stilde hem üst kaplama hesabında kullanılıyor. */
const TIP_HAP_YUKSEKLIGI = 36;
/**
 * Yakın istasyon kartı açıldığında çekmecenin geçici yüksekliği. Tam açık
 * listenin %62/560pt yüksekliği tek kart için haritayı gereksiz kapatıyordu;
 * referans ekrandaki panel yaklaşık ekranın alt %54'ünü kaplıyor.
 */
const ISTASYON_KARTI_CEKMECE_ORANI = 0.54;
const ISTASYON_KARTI_CEKMECE_TAVAN = 480;
const TIP_IKON: Record<SarjTipi, keyof typeof MaterialCommunityIcons.glyphMap> = {
  HPC: 'lightning-bolt',
  DC: 'lightning-bolt',
  AC: 'power-plug-outline',
};

function istasyonTipeUyuyor(istasyon: Station, tip: SarjTipi): boolean {
  // Soket bilgisi yok (ör. `source: 'google'` istasyonları) — tipini
  // bilemediğimiz için hiçbir filtreyle GİZLEMİYORUZ, her filtreye uyuyor
  // sayılıyor. Yoksa filtre seçilince ~yüzlerce Google istasyonu kaybolur.
  if (istasyon.connectors.length === 0) return true;
  return istasyon.connectors.some((soket) => {
    const dc = DC_SOKETLER.has(soket.type);
    if (tip === 'AC') return !dc;
    if (tip === 'DC') return dc;
    return dc && (soket.powerKw ?? 0) >= HPC_ESIK_KW;
  });
}

/** Tam ekran arama listesinin tek satırı — ikon çipi + ad + il/ilçe. */
function IstasyonSatiri({
  istasyon,
  ilk,
  onSelect,
}: {
  istasyon: Station;
  ilk: boolean;
  /** Stabil (useCallback) referans geç — render'da yeni kapanış üretme. */
  onSelect: (istasyon: Station) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={istasyon.name}
      onPress={() => onSelect(istasyon)}
      style={({ pressed }) => [
        styles.tamAramaSatiri,
        !ilk && styles.tamAramaAyrac,
        pressed && styles.aramaSatiriBasili,
      ]}
    >
      <View style={styles.tamAramaIkon}>
        <MaterialCommunityIcons
          name="ev-station"
          size={20}
          color={istasyon.currentType === 'dc' ? colors.dc : colors.ac}
        />
      </View>
      <View style={styles.tamAramaMetin}>
        <Text style={typeScale.body} numberOfLines={1}>
          {istasyon.name}
        </Text>
        <Text style={typeScale.small} numberOfLines={1}>
          {[istasyon.province, istasyon.town].filter(Boolean).join(' · ') ||
            istasyon.operator ||
            'Operatör bilinmiyor'}
        </Text>
      </View>
    </Pressable>
  );
}

/**
 * Pin'e dokununca açılan kart.
 *
 * Ayrı bir dosyaya çıkarmadım: yalnızca bu ekran kullanıyor ve haritanın
 * durumuna sıkı bağlı. Faz 5'te istasyon listesi gelince ortak bir bileşene
 * dönüşmesi gerekirse o zaman taşınır.
 */
function IstasyonKarti({
  station,
  onClose,
  onRoute,
}: {
  station: Station;
  onClose: () => void;
  onRoute: (station: Station) => void;
}) {
  const navigation = useNavigation();
  const { priceFor } = useOperatorPrices();
  const tarife = priceFor(station);

  return (
    <View style={styles.kartSarmal} pointerEvents="box-none">
      <Card>
        <View style={styles.kartUst}>
          <View style={styles.kartAd}>
            <Text style={typeScale.subtitle}>{station.name}</Text>
            <Text style={typeScale.small}>
              {[station.operator, station.town].filter(Boolean).join(' · ') ||
                'Operatör bilinmiyor'}
            </Text>
          </View>
          {station.maxPowerKw !== null ? (
            <Text style={typeScale.data}>{station.maxPowerKw} kW</Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kartı kapat"
            onPress={onClose}
            hitSlop={10}
            style={({ pressed }) => [styles.kartKapat, pressed && styles.basiliSaydam]}
          >
            <MaterialCommunityIcons name="close" size={18} color={colors.inkSoft} />
          </Pressable>
        </View>

        <View style={styles.soketler}>
          {station.connectors.length > 0 ? (
            station.connectors.map((soket, i) => (
              <Badge
                key={`${soket.type}-${soket.powerKw}-${i}`}
                label={`${soket.type}${soket.powerKw ? ` ${soket.powerKw} kW` : ''}${soket.count > 1 ? ` ×${soket.count}` : ''}`}
                tone={DC_SOKETLER.has(soket.type) ? 'dc' : 'ac'}
              />
            ))
          ) : (
            <Text style={typeScale.small}>Soket bilgisi yok</Text>
          )}
        </View>

        <Text style={styles.fiyat}>
          {/* Fiyat sağlayıcıdan gelmiyor (TomTom `price`'ı hiç doldurmuyor);
              operatörün ilan ettiği tarifeden geliyor ve YAKLAŞIK -- ayrıntılı
              uyarı istasyon detayında. */}
          {tarife
            ? `≈ ${tarife.pricePerKwh.toLocaleString('tr')} ₺/kWh (${tarife.tier})`
            : station.price
              ? `Fiyat: ${station.price}`
              : 'Fiyat bilgisi yok'}
        </Text>

        <Button
          label="Rota oluştur"
          block
          onPress={() => onRoute(station)}
          style={styles.rotaButonu}
        />
        <Button
          label="Detay ve puanlar"
          variant="secondary"
          block
          onPress={() => navigation.navigate('StationDetail', { station })}
          style={styles.kartButonlar}
        />
      </Card>
    </View>
  );
}

export default function MapScreen() {
  const route = useRoute<RouteProp<TabParamList, 'Map'>>();
  const { status, coords, live, error, canAskAgain, request, refresh } = useLocation();
  const { isGuest, signOut } = useAuth();
  const navigation = useNavigation();
  const mapRef = useRef<MapView>(null);
  const pencere = useWindowDimensions();
  const guvenliAlan = useSafeAreaInsets();
  const tomtomAtfi = useTomTomAttribution();
  // İki ayrı kilit: önbellek konumuna bir kez, gerçek GPS'e bir kez. Tek
  // kilit olsaydı ve ilk gelen değer önbellekten (bayat, `live: false`)
  // gelseydi, harita o bayat konumda kalır, birkaç saniye sonra gelen
  // gerçek sabiti hiç görmezdi — bkz. `useLocation`'daki `live` açıklaması.
  const ilkOdaklandiOnizleme = useRef(false);
  const ilkOdaklandiCanli = useRef(false);
  const [haritaHazir, setHaritaHazir] = useState(false);

  const misafirdenCik = useCallback(() => {
    Alert.alert(
      'Giriş yap veya hesap oluştur',
      'Devam edersen geçici misafir hesabın ve bu oturumdaki engel/şikâyet kayıtların kalıcı olarak silinecek.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Devam et',
          onPress: () => {
            void signOut().then((ok) => {
              if (!ok) {
                Alert.alert(
                  'Geçici hesap silinemedi',
                  'İnternet bağlantını kontrol edip tekrar dene.',
                );
              }
            });
          },
        },
      ],
    );
  }, [signOut]);

  // Haritanın görünen çerçevesi. İstasyonlar buna göre çekiliyor: kullanıcı
  // nereye bakıyorsa orayı soruyoruz, tüm Türkiye'yi değil.
  const [cerceve, setCerceve] = useState<Region | null>(null);
  const [secili, setSecili] = useState<Station | null>(null);
  // Arama kutusuna DOKUNULUNCA tam ekran (yazmayı beklemeden).
  const [aramaModu, setAramaModu] = useState(false);
  const [sonIstasyonlar, setSonIstasyonlar] = useState<Station[]>([]);

  // İstasyonlar artık canlı TomTom aramasından değil, `stationStore`'dan
  // (Firestore önbelleği). Çerçeveyle kesişen il(ler) bir kez yüklenip pin'ler
  // istemcide süzülüyor — aynı il içinde kaydırmada ağ isteği yok.

  // Arama çubuğunun altındaki HPC/DC/AC çipleri: hiçbiri seçili değilken
  // haritadaki her istasyon görünür. Filtre `useAreaStations`e predicate
  // olarak veriliyor ki 150 pin sınırı SÜZME SONRASI uygulansın — yoksa
  // "AC" filtresi en yakın 150 (çoğu DC) içinden süzüp elde az AC bırakırdı.
  const [seciliTipler, setSeciliTipler] = useState<ReadonlySet<SarjTipi>>(() => new Set());
  const tipSec = useCallback((tip: SarjTipi) => {
    setSeciliTipler((onceki) => {
      const sonraki = new Set(onceki);
      if (sonraki.has(tip)) sonraki.delete(tip);
      else sonraki.add(tip);
      return sonraki;
    });
  }, []);
  const soketFiltresi = useMemo(() => {
    if (seciliTipler.size === 0) return undefined;
    const tipler = Array.from(seciliTipler);
    return (istasyon: Station) => tipler.some((tip) => istasyonTipeUyuyor(istasyon, tip));
  }, [seciliTipler]);

  const {
    stations,
    loading: istasyonlarYukleniyor,
    tooWide,
    error: istasyonHatasi,
  } = useAreaStations(cerceve, soketFiltresi);

  // Haritanın çerçevesinden bağımsız: kullanıcının GERÇEK konumuna göre en
  // yakın istasyonlar (Faz 9). `stations` haritada görünen çerçeveyi
  // taşıyor -- kullanıcı uzağa kaydırırsa çekmecedeki liste onunla
  // değişmemeli, hep "sana en yakın" listesi olarak kalmalı.
  const { nearestStations } = useLiveLocation(coords);

  // Çekmece: açık/kapalı durumu ve içindeki hangi kartın genişlediği.
  const [cekmeceAcik, setCekmeceAcik] = useState(false);
  /**
   * "Peek"in de ALTINA sürüklenmiş mi -- yalnız tutamaç görünecek kadar
   * küçültülmüş (kullanıcı geri bildirimi: "çekmeceyi aşağıya da
   * kaydırabilelim", haritanın tamamını görmek için). `BottomDrawer`'a bu
   * ikisi ayrı prop çifti olarak veriliyor; `expanded`/`cekmeceAcik` zaten
   * var olan iki basamağı, bu üçüncüsünü ekliyor.
   */
  const [cekmeceKucuk, setCekmeceKucuk] = useState(false);
  const [acikId, setAcikId] = useState<string | null>(null);
  const cekmeceYuksekligi = Math.min(pencere.height * 0.62, 560);
  // Kapalıyken en yakın İKİ istasyon kartı görünüyor: kullanıcı hiçbir şey
  // sürüklemeden "yakınımda ne var" sorusunun cevabını görüyor, daha fazlası
  // için çekiyor ya da liste içinde kaydırıyor.
  //
  // Ekran oranı DEĞİL sabit yükseklik: kart yüksekliği içeriğe bağlı (~113pt),
  // ekran boyuyla ölçeklenmiyor -- oran verilince büyük ekranda üçüncü kartın
  // yarısı görünüyordu. 56 (tutamaç + özet satırı) + 113 + 12 + 113 ≈ 294.
  // Küçük ekranda açık yüksekliği geçmesin diye alt sınır var.
  //
  // + TAB_BAR_KAPLAMA: çekmecenin `bottom: 0`'ı sekme çubuğunun (absolute cam,
  // 83pt) ARKASINA denk geliyor -- görünmesi gereken içerik (kartlar / tutamaç)
  // o kadar yukarı itilmezse çubuğun altında kalıyor. Küçültülmüşken tutamaç
  // TÜMÜYLE çubuğun arkasında kaybolup çekmece bir daha yukarı çekilemiyordu.
  // Alt sınır `cekmeceYuksekligi - spacing.xl`: küçük ekranda peek, açık
  // yüksekliği geçmesin (çubuk payı eklenince eski `- 80` marjı yetmiyordu).
  const CEKMECE_PEEK = Math.min(294 + TAB_BAR_KAPLAMA, cekmeceYuksekligi - spacing.xl);
  const CEKMECE_KUCUK = MINIMIZED_HEIGHT_DEFAULT + TAB_BAR_KAPLAMA;
  const ISTASYON_KARTI_CEKMECE = Math.min(
    cekmeceYuksekligi,
    Math.max(
      CEKMECE_PEEK,
      Math.min(pencere.height * ISTASYON_KARTI_CEKMECE_ORANI, ISTASYON_KARTI_CEKMECE_TAVAN),
    ),
  );

  // Arama: yalnızca zaten elde olan istasyonlar arasında (harita
  // çerçevesindeki + kullanıcıya en yakın). Türkiye çapında tüm istasyonlar
  // arasında arama için TomTom'a isim bazlı bir uç nokta gerekir -- bu henüz
  // yok, o yüzden kapsam şimdilik "şu an bildiğimiz istasyonlar" ile sınırlı.
  const [arama, setArama] = useState('');
  const bilinenIstasyonlar = useMemo(() => {
    const harita = new Map<string, Station>();
    for (const istasyon of stations) harita.set(istasyon.id, istasyon);
    for (const { station } of nearestStations) harita.set(station.id, station);
    return Array.from(harita.values());
  }, [stations, nearestStations]);
  const aramaSonuclari = useMemo(() => {
    const sorgu = arama.trim().toLocaleLowerCase('tr');
    if (!sorgu) return [];
    return bilinenIstasyonlar
      .filter((istasyon) => istasyon.name.toLocaleLowerCase('tr').includes(sorgu))
      .slice(0, 8);
  }, [arama, bilinenIstasyonlar]);

  // Haritanın gerçekten görünen kısmı: çekmecenin kapattığı kadarı düşülüyor.
  // `mapPadding` de aynı değeri kullandığı için harita çerçeveyi tam bu
  // dikdörtgene sığdırıyor -- ikisi ayrışırsa yakınlaştırma tutmaz.
  //
  // Üstte arama çubuğu + filtre çipleri de haritayı kapatıyor: çentik boşluğu
  // + katmanın kendi üst boşluğu + arama kutusu + çipler. Bu düşülmezse
  // "beni bul" mavi noktayı arama çubuğunun ARKASINA ortalıyordu.
  const ustKaplama = guvenliAlan.top + spacing.sm + HIT_SLOP_MIN + spacing.sm + TIP_HAP_YUKSEKLIGI;
  // Küçültülmüşken çekmecenin gerçekten kapattığı alan yalnız tutamaç + sekme
  // çubuğu payı kadar. `CEKMECE_KUCUK`/`CEKMECE_PEEK` `BottomDrawer`'a birebir
  // bu değerlerle veriliyor ki harita padding'iyle çekmece asla ayrışmasın.
  const gorunenCekmeceYuksekligi = cekmeceKucuk ? CEKMECE_KUCUK : CEKMECE_PEEK;
  const cekmeceVar = nearestStations.length > 0 && !secili;
  const altKaplama = cekmeceAcik ? cekmeceYuksekligi : gorunenCekmeceYuksekligi;
  const gorunurYukseklik = pencere.height - ustKaplama - altKaplama;
  /**
   * `mapPadding`e giden alt pay — ORTALAMA matematiğinden (`gorunurYukseklik`)
   * ayrı ve hep KAPALI (küçültülmüşse KÜÇÜLTÜLMÜŞ) yükseklik, hiçbir zaman
   * AÇIK yükseklik değil.
   *
   * Sebep: `mapPadding` Google logosunu kapalı saydığı alanın üstüne itiyor.
   * Çekmece açıkken gerçek yüksekliği (ekranın %62'si) verilince logo ekranın
   * ortasında kalıyordu. Çekmece açıkken logonun panelin arkasında kalması
   * kabul — kullanıcı o an listeye bakıyor, gerçek harita uygulamaları da
   * böyle yapıyor. Küçültülmüşken ise logo neredeyse dibe, tutamacın hemen
   * üstüne iniyor -- haritanın büyük kısmı boşalıyor.
   */
  const haritaAltPayi = gorunenCekmeceYuksekligi;

  const konumaGit = useCallback(
    (hedef: Coords, animasyonlu = true) => {
      mapRef.current?.animateToRegion(
        bolge(hedef, pencere.width, gorunurYukseklik),
        animasyonlu ? 500 : 0,
      );
    },
    [pencere.width, gorunurYukseklik],
  );

  /**
   * "Konumuma dön" butonu. `coords` henüz `null`ken (uygulama yeni açılmış,
   * ilk GPS sabiti gelmemiş — birkaç saniye sürebiliyor) eski hâli sessizce
   * hiçbir şey yapmıyordu: kullanıcı ilk dokunuşta "çalışmıyor" sanıp tekrar
   * dokunuyordu, o ana kadar sabit gelmiş oluyordu (kullanıcı geri bildirimi:
   * "ilk tıkladığında çalışmıyor", 2026-09-10). Şimdi `coords` yoksa taze bir
   * okuma (`refresh`) isteyip SONUCUYLA doğrudan ortalıyor.
   */
  const konumaDon = useCallback(async () => {
    const hedef = coords ?? (await refresh());
    if (hedef) konumaGit(hedef);
  }, [coords, refresh, konumaGit]);

  const zoomla = useCallback(async (delta: number) => {
    const cam = await mapRef.current?.getCamera();
    if (!cam) return;
    mapRef.current?.animateCamera({ ...cam, zoom: (cam.zoom ?? 12) + delta }, { duration: 200 });
  }, []);
  const yakinlas = useCallback(() => void zoomla(1), [zoomla]);
  const uzaklas = useCallback(() => void zoomla(-1), [zoomla]);

  /** Bir istasyon seçildiğinde (pin, çekmece ya da arama): haritayı oraya
   *  götür, kartını aç. */
  const istasyonSec = useCallback(
    (istasyon: Station) => {
      konumaGit(istasyon.coords);
      setSecili(istasyon);
      // Çekmece kapanıyor — açık kalan liste kartını da sıfırla ki çekmece
      // yeniden göründüğünde `snapHeight` ile açık başlamasın.
      setAcikId(null);
    },
    [konumaGit],
  );

  /**
   * İstasyonlar listesinden "Haritada göster" ile gelindiğinde odaklanılacak
   * istasyon `route.params`'ta duruyor.
   *
   * Aynı istasyonu ikinci kez işlememek için kimliği bir ref'te tutuyoruz --
   * RouteScreen'deki `destination` işleyicisiyle aynı sorun: kullanıcı
   * haritayı elle kaydırdıktan sonra sekme yeniden odaklandığında (params
   * aynı kalsa da) harita altından çekilirdi.
   */
  const islenenOdakRef = useRef<Station | null>(null);
  useEffect(() => {
    const odak = route.params?.focusStation;
    if (!odak || !haritaHazir || islenenOdakRef.current === odak) return;
    islenenOdakRef.current = odak;
    istasyonSec(odak);
  }, [route.params?.focusStation, haritaHazir, istasyonSec]);

  /** Arama sonucuna dokununca: klavyeyi kapat, aramayı temizle, istasyonu seç. */
  useEffect(() => {
    if (aramaModu) void sonIstasyonlariYukle().then(setSonIstasyonlar);
  }, [aramaModu]);

  const aramaKapat = useCallback(() => {
    Keyboard.dismiss();
    setAramaModu(false);
    setArama('');
  }, []);

  const aramaSonucSecildi = useCallback(
    (istasyon: Station) => {
      Keyboard.dismiss();
      setArama('');
      setAramaModu(false);
      void sonIstasyonEkle(istasyon).then(setSonIstasyonlar);
      istasyonSec(istasyon);
    },
    [istasyonSec],
  );

  /** Kart üzerindeki "Rota oluştur": istasyonu `PlaceResult` şekline çevirip
   *  Rota sekmesine varış noktası olarak taşıyor. `RouteScreen` bunu görünce
   *  aramayı kendisi tetikliyor (bkz. `navigation/types.ts`). */
  const rotaOlustur = useCallback(
    (istasyon: Station) => {
      setSecili(null);
      navigation.navigate('Tabs', {
        screen: 'Route',
        params: { destination: stationToPlace(istasyon) },
      });
    },
    [navigation],
  );

  // İlk konum geldiğinde bir kez otomatik odaklan. Sonrakilerde odaklamıyoruz:
  // kullanıcı haritayı elle kaydırmışken altından çekmek sinir bozucu olur --
  // ondan sonrası "beni bul" butonunun işi.
  //
  // "Bir kez" burada aslında en fazla İKİ odaklanma demek: ilk değer
  // önbellekten (bayat) gelmişse hızlı bir önizleme için oraya gidiyoruz,
  // gerçek GPS sabiti gelince (bkz. `useLocation`'daki `live`) DOĞRU konuma
  // bir kez daha gidiyoruz. Önbellek hiç gelmez veya ilk değer zaten canlıysa
  // (`live: true`) tek odaklanma yeterli. Bundan sonrası yine kullanıcının
  // elindeki "beni bul" butonunun işi.
  useEffect(() => {
    if (!haritaHazir || !coords) return;

    if (live) {
      if (ilkOdaklandiCanli.current) return;
      ilkOdaklandiCanli.current = true;
      konumaGit(coords, false);
      return;
    }

    if (ilkOdaklandiOnizleme.current) return;
    ilkOdaklandiOnizleme.current = true;
    konumaGit(coords, false);
  }, [haritaHazir, coords, live, konumaGit]);

  // Anahtar olmadan derlenmişse Google Maps SDK'sı binary'de yok; haritayı
  // yine de çizersek uygulama çöker. Çökmek yerine ne yapılacağını söylüyoruz.
  // Bu, `.env` dosyası olmayan bir makinede (yeni klon, ekip arkadaşı) en sık
  // karşılaşılacak durum.
  if (!env.googleMapsConfigured) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.izinGovde}>
          <MaterialCommunityIcons name="map-outline" size={34} color={colors.inkSoft} />
          <Text style={typeScale.display}>Harita yapılandırılmamış</Text>
          <Text style={styles.izinAciklama}>
            Google Maps anahtarı olmadan derlendiği için harita gösterilemiyor.
          </Text>
          <Card>
            <Text style={typeScale.small}>
              1. `.env.example` dosyasını `.env` olarak kopyala{'\n'}
              2. `GOOGLE_MAPS_API_KEY_IOS` satırını doldur{'\n'}
              3. `npm run ios` ile yeniden derle{'\n\n'}
              Anahtar derleme zamanında okunuyor; sunucuyu yeniden başlatmak yetmez.
            </Text>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  // İzin durumu okunana kadar haritayı ÇİZMİYORUZ. Çizseydik, MapView'in
  // `showsUserLocation` özelliği iOS'un izin penceresini kendiliğinden
  // açardı -- kullanıcı daha aşağıdaki açıklamayı görmeden. İstediğimiz sıra:
  // önce neden sorduğumuzu anlat, sonra kullanıcı butona bassın, sonra sor.
  if (status === 'checking') {
    return (
      <View style={styles.yukleniyor}>
        <LoadingOverlay visible label="Konum kontrol ediliyor…" />
      </View>
    );
  }

  if (status === 'denied') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.izinGovde}>
          <MaterialCommunityIcons name="map-marker-off-outline" size={34} color={colors.inkSoft} />
          <Text style={typeScale.display}>Konum izni gerekli</Text>
          <Text style={styles.izinAciklama}>
            Sana en yakın şarj istasyonlarını gösterebilmek için konumunu bilmemiz gerekiyor.
            Konumun yakındaki istasyonları bulmak ve rota hesaplamak için kullanılır; hesabına
            kaydedilmez.
          </Text>
          {error ? <Text style={styles.hata}>{error}</Text> : null}
          {/* Hook artık "izin bir daha istenebilir mi"yi söylüyor, o yüzden iki
              buton birden göstermek yerine doğru olanı gösteriyoruz. iOS bir
              kez reddedildikten sonra pencereyi bir daha açmıyor; o durumda
              "Konum iznini ver" hiçbir şey yapmayan bir butona dönüşüyordu. */}
          {canAskAgain ? (
            <View style={styles.izinButonlar}>
              <Button label="Konum iznini ver" onPress={request} />
            </View>
          ) : (
            <>
              <Card>
                <Text style={typeScale.small}>
                  Uygulama izni bir daha soramıyor. Ayarlar&apos;dan E-Route&apos;a konum erişimi
                  vermen gerekiyor.
                </Text>
              </Card>
              <View style={styles.izinButonlar}>
                <Button label="Ayarları aç" onPress={() => Linking.openSettings()} />
              </View>
            </>
          )}

          {/* Misafir hesap girişine bu izin ekranından da ulaşabilsin. */}
          {isGuest ? (
            <View style={styles.izinButonlar}>
              <Button
                label="Giriş yap veya hesap oluştur"
                variant="quiet"
                onPress={misafirdenCik}
              />
            </View>
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  // İstasyon araması: kutuya DOKUNULUNCA harita ÜSTÜNE tam ekran overlay
  // (erken `return` değil — MapView canlı kalsın, seçince ortalanabilsin).
  const aramaGirdisi = arama.trim();
  const aramaOverlay = aramaModu ? (
    <SafeAreaView style={styles.aramaOverlay} edges={['top', 'left', 'right']}>
      <View style={styles.aramaUst}>
        <View style={styles.aramaBasligiIc}>
          <SearchField
            value={arama}
            onChangeText={setArama}
            placeholder="İstasyon ara"
            accessibilityLabel="İstasyon ara"
            autoFocus
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Aramayı kapat"
          onPress={aramaKapat}
          hitSlop={10}
          style={({ pressed }) => [styles.aramaKapatTus, pressed && styles.basiliSaydam]}
        >
          <MaterialCommunityIcons name="close" size={20} color={colors.inkSoft} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.tamAramaListe}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {aramaGirdisi.length > 0 ? (
          aramaSonuclari.length > 0 ? (
            aramaSonuclari.map((istasyon, i) => (
              <IstasyonSatiri
                key={istasyon.id}
                istasyon={istasyon}
                ilk={i === 0}
                onSelect={aramaSonucSecildi}
              />
            ))
          ) : (
            <View style={styles.tamAramaBos}>
              <Text style={typeScale.small}>Eşleşen istasyon yok</Text>
            </View>
          )
        ) : (
          <>
            {sonIstasyonlar.length > 0 ? (
              <>
                <Text style={styles.aramaBolumBaslik}>Son Arananlar</Text>
                {sonIstasyonlar.map((istasyon, i) => (
                  <IstasyonSatiri
                    key={`son-${istasyon.id}`}
                    istasyon={istasyon}
                    ilk={i === 0}
                    onSelect={aramaSonucSecildi}
                  />
                ))}
              </>
            ) : null}
            {nearestStations.length > 0 ? (
              <>
                <Text style={styles.aramaBolumBaslik}>Yakındakiler</Text>
                {nearestStations.map(({ station }, i) => (
                  <IstasyonSatiri
                    key={`yakin-${station.id}`}
                    istasyon={station}
                    ilk={i === 0}
                    onSelect={aramaSonucSecildi}
                  />
                ))}
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  ) : null;

  return (
    <View style={styles.dolu}>
      <MapView
        ref={mapRef}
        // Provider'ı burada sabitliyoruz: Android'de zaten Google, iOS'ta ise
        // app.config.ts'teki anahtar sayesinde Google SDK'sı derlemeye bağlı.
        provider={PROVIDER_GOOGLE}
        // Apple'ın soluk zeminine yaklaşan açık stil: POI gürültüsü kısılıyor,
        // istasyon pinleri kendi renkleriyle öne çıkıyor.
        customMapStyle={acikHaritaStili}
        style={StyleSheet.absoluteFill}
        initialRegion={TURKIYE}
        onMapReady={() => setHaritaHazir(true)}
        // Kaydırma bitince tetikleniyor (her karede değil); istasyon çağrısı
        // ayrıca hook içinde geciktiriliyor.
        onRegionChangeComplete={setCerceve}
        // Haritanın boşluğuna dokununca seçili kart kapanıyor.
        onPress={() => setSecili(null)}
        // Harita tam ekran ama üstü de altı da kapalı: üstte arama çubuğu +
        // filtre çipleri, altta çekmece. Harita bunu kendiliğinden bilmiyor,
        // `animateToRegion`/`initialRegion` konumu TÜM ekranın ortasına
        // alıyordu -- mavi nokta bir bakıyorsun çekmecenin, bir bakıyorsun
        // arama çubuğunun arkasında kalıyordu. `mapPadding` native katmana
        // "şu kadarı kapalı" diyor; ondan sonra her ortalama (ilk açılış,
        // "beni bul") yalnızca açıkta kalan dikdörtgene göre hesaplanıyor.
        mapPadding={{
          top: ustKaplama,
          right: 0,
          bottom: haritaAltPayi,
          left: 0,
        }}
        showsUserLocation
        // Google'ın kendi konum butonunu kapatıyoruz; kendi butonumuz var,
        // ikisi birden görünürse hangisi hangisi belli olmuyor.
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        {stations.map((istasyon) => {
          const bu = secili?.id === istasyon.id;
          return (
            <Marker
              // `key`e seçili durumu KATILIYOR: react-native-maps özel marker
              // görünümünü native tarafta bitmap olarak önbelleklediği için
              // `secili` prop'unun değişmesi tek başına haritayı güncellemiyor.
              // Anahtar değişince marker yeniden kuruluyor ve büyük hâli
              // çiziliyor. Seçim değiştiğinde yalnızca iki marker etkileniyor
              // (eski ve yeni), yani `tracksViewChanges` açmaktan ucuz.
              key={bu ? `${istasyon.id}-secili` : istasyon.id}
              coordinate={istasyon.coords}
              // Damla şeklinin ucu koordinatı göstermeli, merkezi değil.
              anchor={{ x: 0.5, y: 1 }}
              // Büyüyen pin komşularının altında kalmasın.
              zIndex={bu ? 1 : 0}
              onPress={(olay) => {
                // Aksi hâlde MapView'in onPress'i de tetiklenip kartı hemen kapatıyor.
                olay.stopPropagation();
                setSecili(istasyon);
              }}
            >
              <StationPin currentType={istasyon.currentType} secili={bu} />
            </Marker>
          );
        })}
      </MapView>

      {/* Faz 9: üstte arama çubuğu -- bilinen istasyonlar arasında isme göre
          arayıp sonuca dokunarak haritada gösterip rota oluşturabiliyoruz. */}
      <SafeAreaView
        style={styles.aramaKatman}
        edges={['top', 'left', 'right']}
        pointerEvents="box-none"
      >
        <SearchField
          value={arama}
          onChangeText={setArama}
          onFocus={() => setAramaModu(true)}
          placeholder="İstasyon ara"
          accessibilityLabel="İstasyon ara"
        />

        {/* Soket tipi filtreleri: arama sonuçları açıkken yer kaplamasınlar. */}
        {arama.trim().length === 0 ? (
          <View style={styles.tipSatiri}>
            {SARJ_TIPLERI.map((tip) => {
              const aktif = seciliTipler.has(tip);
              const { renk, soft } = TIP_RENK[tip];
              return (
                <Pressable
                  key={tip}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: aktif }}
                  accessibilityLabel={`${tip} soketi olan istasyonları göster`}
                  onPress={() => tipSec(tip)}
                  style={({ pressed }) => [
                    styles.tipHap,
                    { backgroundColor: aktif ? renk : soft, borderColor: renk },
                    pressed && styles.tipHapBasili,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={TIP_IKON[tip]}
                    size={14}
                    color={aktif ? colors.onInk : renk}
                  />
                  <Text style={[styles.tipHapYazi, { color: aktif ? colors.onInk : renk }]}>
                    {tip}
                  </Text>
                </Pressable>
              );
            })}

            {/* Misafirin geçici hesabını silip giriş ekranına geçiş. Çip
                satırının sağ ucunda duruyor:
                boş alan zaten orada ve üst blok tek bir şerit gibi okunuyor.
                Arama açıkken çiplerle birlikte gizleniyor — o sırada sonuç
                listesi bu alanı zaten kaplıyor. */}
            {isGuest ? (
              <GlassSurface radius={radius.pill} strong style={styles.misafirHap}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Giriş yap veya hesap oluştur"
                  onPress={misafirdenCik}
                  style={({ pressed }) => [styles.misafirHapIci, pressed && styles.basiliSaydam]}
                >
                  <Text style={styles.misafirHapYazi}>Giriş yap</Text>
                </Pressable>
              </GlassSurface>
            ) : null}
          </View>
        ) : null}

        {/* Alt çekmecenin durumundan bağımsız, Rota ekranıyla aynı sağ-üst
            yerleşim. Çekmece sürüklenince kontroller artık hareket etmiyor. */}
        <MapControls
          onRecenter={() => void konumaDon()}
          onZoomIn={yakinlas}
          onZoomOut={uzaklas}
          style={styles.kontroller}
        />
      </SafeAreaView>

      {/* Bu üç hap da ekranın altında duruyor -- tıpkı çekmece gibi. Çekmece
          zaten yakındaki istasyonları gösterirken bunlar aynı yere denk
          gelip üst üste binmesin diye `nearestStations` boşken gösteriliyor. */}
      {/* Alan çok genişken arama yapmıyoruz (kota + okunabilirlik); kullanıcıya
          nedenini söylüyoruz, sessizce boş harita göstermiyoruz. */}
      {tooWide && !secili && nearestStations.length === 0 ? (
        <SafeAreaView style={styles.bilgiSarmal} edges={['bottom']} pointerEvents="none">
          <View style={styles.bilgiHap}>
            <Text style={typeScale.caption}>İstasyonları görmek için yakınlaş</Text>
          </View>
        </SafeAreaView>
      ) : null}

      {istasyonlarYukleniyor && !secili && nearestStations.length === 0 ? (
        <SafeAreaView style={styles.bilgiSarmal} edges={['bottom']} pointerEvents="none">
          <View style={styles.bilgiHap}>
            <ActivityIndicator size="small" color={colors.inkSoft} />
            <Text style={typeScale.caption}>İstasyonlar yükleniyor</Text>
          </View>
        </SafeAreaView>
      ) : null}

      {/* İstasyon yükleme hatası: internet yokken harita sessizce boş
          kalmasın diye kırmızı hap. StationsScreen/RouteScreen de gösteriyor. */}
      {istasyonHatasi && !istasyonlarYukleniyor && !secili && nearestStations.length === 0 ? (
        <SafeAreaView style={styles.bilgiSarmal} edges={['bottom']} pointerEvents="none">
          <View style={styles.hataHap}>
            <MaterialCommunityIcons name="alert-circle-outline" size={16} color={colors.danger} />
            <Text style={styles.hataHapMetni}>{istasyonHatasi}</Text>
          </View>
        </SafeAreaView>
      ) : null}

      {/* Faz 9: kullanıcının gerçek konumuna en yakın istasyonlar, harita
          hangi çerçeveyi gösterirse göstersin -- sürüklenerek açılıp kapanan
          bir çekmecede. Seçili kart açıkken gizleniyor, ikisi aynı anda
          bottomda kalabalık ederdi. */}
      {cekmeceVar ? (
        <BottomDrawer
          peekHeight={CEKMECE_PEEK}
          expandedHeight={cekmeceYuksekligi}
          expanded={cekmeceAcik}
          onExpandedChange={setCekmeceAcik}
          minimized={cekmeceKucuk}
          onMinimizedChange={setCekmeceKucuk}
          minimizedHeight={CEKMECE_KUCUK}
          // Listede bir istasyon kartı açılınca çekmece yalnız kartı gösterecek
          // ara yüksekliğe oturuyor; tam açık liste yüksekliğine sıçramıyor.
          // Kart kapanınca önceki basamağına kendiliğinden dönüyor.
          snapHeight={acikId !== null ? ISTASYON_KARTI_CEKMECE : null}
          peekLabel={`${nearestStations.length} istasyon yakında`}
        >
          <ScrollView
            contentContainerStyle={styles.cekmeceListe}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {nearestStations.map(({ station, distanceMeters }) => (
              <StationListItem
                key={station.id}
                station={station}
                distanceM={distanceMeters}
                distanceKind="straight"
                expanded={acikId === station.id}
                onToggle={(s) => setAcikId((onceki) => (onceki === s.id ? null : s.id))}
                onOpenDetail={(s) => navigation.navigate('StationDetail', { station: s })}
                // Zaten haritadayız: yeni ekrana gitmek yerine çekmeceyi
                // kapatıp haritayı o istasyona götürüyor ve kartını açıyor.
                onShowOnMap={(s) => {
                  setCekmeceAcik(false);
                  istasyonSec(s);
                }}
                onCreateRoute={rotaOlustur}
              />
            ))}
            {nearestStations.some(({ station }) => station.source === 'tomtom') ? (
              // Liste TomTom+OCM+Google karışık olabilir (bkz. StationSource);
              // atıf yalnız listede gerçekten TomTom kaynaklı istasyon varsa
              // gösteriliyor — Madde 17.3.
              <Text style={styles.tomtomAtfi}>{tomtomAtfi}</Text>
            ) : null}
          </ScrollView>
        </BottomDrawer>
      ) : null}

      {secili ? (
        <IstasyonKarti station={secili} onClose={() => setSecili(null)} onRoute={rotaOlustur} />
      ) : null}

      {aramaOverlay}
    </View>
  );
}

const styles = StyleSheet.create({
  dolu: { flex: 1, backgroundColor: colors.paper },
  yukleniyor: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paper,
  },
  safe: { flex: 1, backgroundColor: colors.paper },
  // Harita üstünde tam ekran arama katmanı.
  aramaOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.paper,
  },

  izinGovde: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    gap: spacing.lg,
  },
  izinAciklama: { ...typeScale.bodySoft, maxWidth: 340 },
  hata: { ...typeScale.small, color: colors.danger },
  izinButonlar: { gap: spacing.md, marginTop: spacing.xs },

  /**
   * Çip satırının sağ ucu. Eskiden yüzen kontrol katmanındaydı ve orada
   * ikinci bir üst güvenli-alan payı yiyordu — hap, çiplerin ~59pt altında
   * haritanın ortasında boşlukta duruyordu (kullanıcı: "konumu yanlış
   * yerde"). Zemin/kenarlık/gölge `GlassSurface`'te; burada yalnız yerleşim.
   */
  misafirHap: {
    marginLeft: 'auto',
    height: TIP_HAP_YUKSEKLIGI,
    justifyContent: 'center',
  },
  /**
   * Metin hapının dokunma alanı `hapIci` gibi MUTLAK olamaz: mutlak konumlu
   * çocuk kabına genişlik VERMİYOR, dolayısıyla hap yalnız kendi yatay iç
   * boşluğu kadar kalıp "Giriş yap" yazısı dışarı taşıyordu (kullanıcı geri
   * bildirimi: "giriş yap yazısı ortada kalmış", 2026-09-10). Sabit ölçülü
   * yüzeylerde (`beniBul` 44x44, `BackButton`) `hapIci` doğru; genişliğini
   * İÇERİĞİNDEN alan yüzeylerde dokunma alanı akışta kalmalı ve yatay
   * boşluğu kendisi taşımalı.
   */
  misafirHapIci: {
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  misafirHapYazi: { ...typeScale.small, color: colors.ink, fontWeight: '600' },
  /** Cam yüzeyin içindeki dokunma alanı — yüzeyi tamamen doldurur. */
  hapIci: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Cam üstünde basılı geri bildirimi: opak zemin yerine hafif sönme. */
  basiliSaydam: { opacity: 0.55 },

  kartSarmal: {
    position: 'absolute',
    left: 0,
    right: 0,
    // Cam sekme çubuğu (absolute) kartın alt kısmını — "Detay/Kapat" — örtüyordu
    // (kullanıcı: "kartın bir kısmı gözükmüyor", 2026-09-10). Çubuğun üstünde bitir.
    bottom: TAB_BAR_KAPLAMA,
    padding: spacing.lg,
  },
  kartUst: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  kartAd: { flex: 1, gap: 2 },
  soketler: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  fiyat: { ...typeScale.small, marginTop: spacing.md },
  rotaButonu: { marginTop: spacing.lg },
  kartButonlar: { marginTop: spacing.sm },
  kartKapat: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSunken,
    alignItems: 'center',
    justifyContent: 'center',
  },

  bilgiSarmal: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  bilgiHap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    ...elevation.floating,
  },

  // Arama + filtrelerin altında sabit sağ-üst harita kontrolleri.
  aramaKatman: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },
  kontroller: { alignSelf: 'flex-end' },

  // Tam ekran istasyon araması (RouteScreen yer seçimiyle aynı dil).
  aramaUst: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  aramaBasligiIc: { flex: 1 },
  aramaKapatTus: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aramaBolumBaslik: {
    ...typeScale.small,
    color: colors.inkSoft,
    fontWeight: '600',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xs,
  },
  tamAramaListe: { flex: 1, marginTop: spacing.sm },
  tamAramaSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  tamAramaAyrac: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator },
  tamAramaIkon: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tamAramaMetin: { flex: 1, gap: 2 },
  tamAramaBos: { alignItems: 'center', paddingVertical: spacing.xxl },
  aramaSatiriBasili: { backgroundColor: colors.surfaceSunken },

  tipSatiri: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  tipHap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    height: TIP_HAP_YUKSEKLIGI,
    borderRadius: radius.pill,
    borderWidth: 1,
    ...elevation.floating,
  },
  tipHapBasili: { opacity: 0.8 },
  tipHapYazi: { ...typeScale.small, fontWeight: '700' },

  // `BottomDrawer`ın gövdesi kendi kaydırmasını getirmiyor (çocuğu ne
  // verirse o) -- listeyi burada bir ScrollView'a sarıyoruz.
  // Alt boşluk cam sekme çubuğunu (absolute) hesaba katıyor: son kart
  // çubuğun arkasında kalmasın.
  cekmeceListe: {
    paddingHorizontal: spacing.lg,
    paddingBottom: TAB_BAR_KAPLAMA + spacing.lg,
    gap: spacing.md,
  },
  tomtomAtfi: {
    ...typeScale.caption,
    color: colors.inkMuted,
    textAlign: 'center',
  },

  hataHap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    maxWidth: '85%',
    borderRadius: radius.pill,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  hataHapMetni: { ...typeScale.caption, color: colors.danger, flexShrink: 1 },
});
