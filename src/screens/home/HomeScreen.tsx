import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Platform, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconCircle, ListRow, ListSection, LoadingOverlay, SheetHeader } from '@/components';
import { useMapStations, useVehicles } from '@/hooks';
import { stationToPlace, type PlaceResult } from '@/services';
import { retryErroredProvinces } from '@/store/stationStore';
import { env } from '@/config/env';
import HomeMap from '@/screens/home/HomeMap';
import { HomeProvider, useHome, useHomeViewport } from '@/screens/home/HomeContext';
import MapChrome, { type MapStatus } from '@/screens/home/MapChrome';
import MapSheet from '@/screens/home/MapSheet';
import QuickFindBar, { QUICK_FIND_BAR_HEIGHT } from '@/screens/home/QuickFindBar';
import { SheetProvider, useSheet } from '@/screens/home/SheetContext';
import HomePanel from '@/screens/home/panels/HomePanel';
import CategoryPanel from '@/screens/home/panels/CategoryPanel';
import DirectionsPanel from '@/screens/home/panels/DirectionsPanel';
import PlacePanel from '@/screens/home/panels/PlacePanel';
import SearchPanel from '@/screens/home/panels/SearchPanel';
import RouteStationsPanel from '@/screens/home/panels/RouteStationsPanel';
import StationListPanel from '@/screens/home/panels/StationListPanel';
import StationPanel from '@/screens/home/panels/StationPanel';
import RouteLayer from '@/screens/home/map/RouteLayer';
import PlaceLayer from '@/screens/home/map/PlaceLayer';
import StationLayer from '@/screens/home/map/StationLayer';
import { useRoutePlanner } from '@/screens/home/useRoutePlanner';
import { useRotaOnizlemeTakibi } from '@/screens/home/useRotaOnizlemeTakibi';
import { useGeriTusu } from '@/navigation/useGeriTusu';
import { durakDurumu } from '@/utils/durakDurumu';
import { anaEkranGeriEylemi } from '@/utils/geriTusu';
import type { RootStackParamList } from '@/navigation/types';
import { aktifYer, type PanelEntry } from '@/utils/sheetPanels';
import type { ConnectorType, Coords, Station, StationCategory } from '@/types';
import { spacing } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';

/**
 * V2 tek ana ekran (spec K4): tam ekran harita + yüzen kontroller + tek kalıcı
 * alt sayfa. v1'in Harita / İstasyonlar / Rota / Profil sekmelerinin bütün
 * işlevi bu ekranın sayfa panellerine ve modal sayfalara taşındı.
 */
export default function HomeScreen() {
  // Anahtar olmadan derlenmişse Google Maps SDK'sı binary'de yok; haritayı
  // yine de çizersek uygulama çöker. `.env` olmayan yeni klonda en sık durum.
  if (!env.googleMapsConfigured) return <HaritaYapilandirilmamis />;
  return (
    <HomeProvider>
      <SheetProvider>
        <HomeIcerik />
      </SheetProvider>
    </HomeProvider>
  );
}

function HomeIcerik() {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { location, setTrackingMode, focusCoords } = useHome();
  const { state, top, dispatch, metrics } = useSheet();
  const { defaultVehicle } = useVehicles();
  const planner = useRoutePlanner();
  // Rota önizlemesinde kullanıcı ilerlemeye başlayınca kamera canlı konuma bağlanır.
  const rotaTakibi = useRotaOnizlemeTakibi(
    planner.routes.length > 0 ? planner.routes : null,
    planner.origin === null,
  );
  // Rota üstü istasyon pinlerini haritada geçici gizleme (DirectionsPanel çipi).
  const [corridorVisible, setCorridorVisible] = useState(true);

  // Sürüş ekranı (ikinci bir Google harita görünümü) açılıp kapanınca Android'de
  // bu haritadaki rota katmanının işaretçileri ve çizgilerinin bir kısmı kayboluyor
  // ve kendiliğinden geri gelmiyor (bayrak, süre balonu, durak pini, çizginin yarısı;
  // sürüş kamerası öncesi sürümde de var, emülatörde görüldü; iOS'ta görülmedi).
  // Ekrana dönüş geçişi BİTİNCE (`transitionEnd`) YALNIZ Android'de katman çizimini baştan
  // kuruyoruz (`katmanSurumu`). `focus` olayı geçişin BAŞINDA tetiklenir: o sırada
  // harita hâlâ örtülü, özel işaretçi görünümleri resme çevrilemiyor ve Google'ın
  // varsayılan kırmızı damlası çiziliyordu (emülatörde görüldü). Dinleyici
  // geri çağrısında `setState`: effect gövdesinde senkron çağrı değil (React Compiler kuralı).
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  //
  // Sürüşten dönüşte ayrıca HARİTANIN KENDİSİ baştan kurulur (`haritaSurumu` → `HomeMap
  // surum`): yeniden bağlanan harita tipini (uydu/hibrit) unutuyor ve sonradan eklenen
  // rota çizgileri yol tarifi kapanınca silinmiyor, ekranda artık çizgi kalıyordu
  // (2026-10-18, Android emülatörü). Yalnız sürüşten dönüşte: sayfa (formSheet)
  // kapanışlarında harita yerinde kalıyor, boşuna yeniden kurulmasın.
  const [rotaKatmaniSurumu, setRotaKatmaniSurumu] = useState(0);
  const [haritaSurumu, setHaritaSurumu] = useState(0);
  const surusYiginda = useRef(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const durumDinleyici = navigation.addListener('state', (olay) => {
      if (olay.data.state?.routes.some((r) => r.name === 'Navigation')) {
        surusYiginda.current = true;
      }
    });
    const gecisDinleyici = navigation.addListener('transitionEnd', (olay) => {
      if (olay.data.closing) return;
      setRotaKatmaniSurumu((s) => s + 1);
      if (surusYiginda.current) {
        surusYiginda.current = false;
        setHaritaSurumu((s) => s + 1);
      }
    });
    return () => {
      durumDinleyici();
      gecisDinleyici();
    };
  }, [navigation]);

  // Kullanıcı haritayı elle kaydırdı: yalnız konum takibi kapanır. Sayfa
  // (çekmece) ETKİLENMEZ — eskiden kapsüle iniyordu (`mapGesture`), harita payı
  // da aynı anda değişip haritayı sıçratıyordu; telefonda "haritayı kaydırınca
  // ortalık karışıyor" diye bildirildi (2026-10-01, kullanıcı kararı).
  const { kaydirildi: rotaTakibiVazgec } = rotaTakibi;
  const haritaKaydirildi = useCallback(() => {
    setTrackingMode('none');
    rotaTakibiVazgec();
  }, [setTrackingMode, rotaTakibiVazgec]);

  /** Kart üstündeki "Yol tarifi": bu yeri/istasyonu varış yapıp yol tarifi panelini açar. */
  const yolTarifiIcin = useCallback(
    (destination: PlaceResult) => {
      planner.setDestination(destination);
      dispatch({ type: 'replaceTop', panel: { kind: 'directions' } });
    },
    [planner, dispatch],
  );

  const haritayaUzunBasildi = useCallback(
    (coords: Coords) => {
      planner.longPressDestination(coords);
      dispatch({ type: 'replaceTop', panel: { kind: 'directions' } });
    },
    [planner, dispatch],
  );

  const istasyonAc = useCallback(
    (station: Station) => {
      dispatch({ type: 'push', panel: { kind: 'station', station } });
      focusCoords(station.coords);
    },
    [dispatch, focusCoords],
  );

  /** Yol tarifini kapatmak rotayı da siler — panelin ✕'i ve Android geri tuşu aynı yol. */
  const yolTarifiniKapat = useCallback(() => {
    planner.clear();
    dispatch({ type: 'pop' });
  }, [planner, dispatch]);

  // Android geri tuşu (fark listesi S1): en üstteki panel ✕ ile aynı şekilde
  // kapanır, sonra sayfa kapsüle iner; ikisi de yoksa varsayılan (çıkış).
  // Konum izni okunurken sayfa henüz çizilmedi — o arada görünmez bir
  // basamak değişikliği yutmasın, varsayılana bıraksın.
  const geriTusu = useCallback(() => {
    if (location.status === 'checking') return false;
    switch (anaEkranGeriEylemi(state)) {
      case 'paneliKapat':
        if (top.panel.kind === 'directions') yolTarifiniKapat();
        else dispatch({ type: 'pop' });
        return true;
      case 'sayfayiIndir':
        dispatch({ type: 'setDetent', detent: 'collapsed' });
        return true;
      case null:
        return false;
    }
  }, [location.status, state, top.panel.kind, yolTarifiniKapat, dispatch]);
  useGeriTusu(geriTusu);

  // Harita üstündeki istasyon katmanı: kategori paneli açıksa o kategoriye
  // süzülmüş, değilse 'all' (yalnızca kullanıcının filtreleri — B7).
  const haritaKategorisi = top.panel.kind === 'category' ? top.panel.category : 'all';
  const seciliIstasyonId = top.panel.kind === 'station' ? top.panel.station.id : null;
  // Aramadan seçilen yerin kartı yığındaysa haritada o yer işaretlenir (spec: büyük gri yer pini).
  const seciliYer = aktifYer(state);

  const renderPanel = useCallback(
    (entry: PanelEntry) => {
      switch (entry.panel.kind) {
        case 'home':
          return <HomePanel />;
        case 'search': {
          const { mode } = entry.panel;
          return (
            <SearchPanel
              mode={mode}
              onDirections={mode === 'explore' ? yolTarifiIcin : undefined}
              onPick={
                mode === 'explore'
                  ? undefined
                  : (secim) => {
                      const yer =
                        secim.kind === 'station' ? stationToPlace(secim.station) : secim.place;
                      if (mode === 'origin') planner.setOrigin(yer);
                      else if (mode === 'destination') planner.setDestination(yer);
                      else planner.addStop(yer);
                      dispatch({ type: 'pop' });
                    }
              }
            />
          );
        }
        case 'station': {
          const istasyon = entry.panel.station;
          // Rota (varış) varken kartta "Durağa ekle": istasyon ara durak olur, rota
          // yeniden hesaplanır ve kart kapanıp yol tarifi paneline dönülür. Rota
          // yokken karo çıkmaz — "Yol tarifi" zaten varışı belirliyor.
          const durum = durakDurumu(
            istasyon.id,
            planner.stops.map((d) => d.id),
            planner.destination?.id,
          );
          const durak =
            planner.destination && durum !== 'varis'
              ? {
                  eklendi: durum === 'eklendi',
                  onEkle: () => {
                    planner.addStopFromStation(istasyon);
                    dispatch({ type: 'pop' });
                  },
                }
              : undefined;
          return (
            <StationPanel
              station={istasyon}
              onDirections={(s) => yolTarifiIcin(stationToPlace(s))}
              durak={durak}
            />
          );
        }
        case 'place':
          return <PlacePanel place={entry.panel.place} onDirections={yolTarifiIcin} />;
        case 'directions':
          return (
            <DirectionsPanel
              planner={planner}
              corridorVisible={corridorVisible}
              onToggleCorridor={() => setCorridorVisible((v) => !v)}
              onClose={yolTarifiniKapat}
            />
          );
        case 'routeStations':
          return <RouteStationsPanel planner={planner} />;
        case 'category':
          return (
            <CategoryPanel
              category={entry.panel.category}
              center={entry.panel.center}
              onSelectStation={istasyonAc}
            />
          );
        case 'stationList':
          return <StationListPanel onSelectStation={istasyonAc} />;
      }
    },
    [planner, corridorVisible, yolTarifiIcin, dispatch, istasyonAc, yolTarifiniKapat],
  );

  // İzin durumu okunana kadar bekliyoruz: kart "izin gerekli" deyip sonra
  // kaybolmasın.
  if (location.status === 'checking') {
    return (
      <View style={styles.dolu}>
        <LoadingOverlay visible label="Konum kontrol ediliyor…" />
      </View>
    );
  }

  // Haritanın açıkta kalan dikdörtgeni: Google logosu ve her ortalama buna göre.
  // Büyük basamakta ORTA yükseklik veriliyor — logo sayfanın arkasında kalabilir,
  // ortada asılı kalmasın (v1 `mapPadding` kuralı, kararlar.md).
  const altPay = top.detent === 'collapsed' ? metrics.snapPoints[0] : metrics.snapPoints[1];

  return (
    <View style={styles.dolu}>
      <HomeMap
        padding={{ top: insets.top, right: 0, bottom: altPay, left: 0 }}
        onPanStart={haritaKaydirildi}
        onLongPress={haritayaUzunBasildi}
        // Yol tarifi açıkken kamera rotaya/varışa bakıyor; geç gelen ilk konum onu ezmesin.
        focusOnFirstFix={planner.destination === null}
        surum={haritaSurumu}
      >
        {planner.destination ? (
          <RouteLayer
            katmanSurumu={rotaKatmaniSurumu}
            planner={planner}
            showCorridorStations={corridorVisible}
            selectedStationId={seciliIstasyonId}
            onSelectStation={istasyonAc}
          />
        ) : (
          <>
            <StationLayer
              category={haritaKategorisi}
              vehicleConnectors={defaultVehicle?.connectorTypes}
              selectedStationId={seciliIstasyonId}
              onSelectStation={istasyonAc}
            />
            {/* Rota modunda varış pinini `RouteLayer` çiziyor; yer pini yalnız o yokken. */}
            {seciliYer ? <PlaceLayer place={seciliYer} /> : null}
          </>
        )}
      </HomeMap>
      <QuickFindBar />
      <HaritaDurumu
        rotaModu={planner.destination !== null}
        kategori={haritaKategorisi}
        vehicleConnectors={defaultVehicle?.connectorTypes}
      />
      <MapSheet renderPanel={renderPanel} />
    </View>
  );
}

/**
 * Sol üst durum çipi (spec K5, Apple'ın hava durumu yeri): yükleniyor /
 * yakınlaş / hata. Rota modunda gösterilmiyor — DirectionsPanel kendi
 * durumunu (yükleniyor/hata) panelin içinde gösteriyor. `StationLayer`
 * aynı hook'u pinler için tam çağırıyor; burada `statusOnly` — havuz ve
 * kümeleme indeksi ikinci kez kurulmuyor (kategori/il değişiminde ~100 ms).
 *
 * AYRI bileşen (performans, 2026-09-30): harita çerçevesine abone olan tek
 * yer burası; `HomeIcerik`'te dururken her kaydırma bitişi bütün ana ekranı
 * (harita, sayfa, açık panel) yeniden çizdiriyordu.
 */
function HaritaDurumu({
  rotaModu,
  kategori,
  vehicleConnectors,
}: {
  rotaModu: boolean;
  kategori: StationCategory;
  vehicleConnectors: readonly ConnectorType[] | undefined;
}) {
  const viewport = useHomeViewport();
  const { loading, error, scope } = useMapStations(viewport, {
    category: kategori,
    vehicleConnectors,
    statusOnly: true,
  });
  const durum: MapStatus = rotaModu
    ? null
    : error
      ? // Tek satırlık çip: tam mesaj ("Bağlantını kontrol edip tekrar dene…")
        // kesiliyordu (uygulama denetimi 2026-09-28, D2). Dokununca hata
        // durumundaki bütün iller hemen yeniden denenir.
        { text: 'İnternet yok · Tekrar dene', tone: 'danger', onPress: retryErroredProvinces }
      : loading
        ? { text: 'İstasyonlar yükleniyor', tone: 'loading' }
        : scope === 'provinces'
          ? { text: 'İstasyonları görmek için yakınlaş', tone: 'info' }
          : null;
  // Durum çipi `QuickFindBar`'ın altına iner — ikisi de sayfanın üst
  // kenarında, üst üste binmesinler.
  return <MapChrome status={durum} topOffset={QUICK_FIND_BAR_HEIGHT + spacing.sm} />;
}

function HaritaYapilandirilmamis() {
  const styles = useStyles();
  const { type: typeScale } = useTheme();
  // Anahtar ve derleme komutu platforma göre ayrı: Android'de iOS adımlarını
  // göstermek geliştiriciyi yanlış anahtarı doldurmaya yönlendiriyordu.
  const android = Platform.OS === 'android';
  const anahtar = android ? 'GOOGLE_MAPS_API_KEY_ANDROID' : 'GOOGLE_MAPS_API_KEY_IOS';
  const komut = android ? 'npm run android' : 'npm run ios';
  return (
    <SafeAreaView style={styles.dolu} edges={['top', 'left', 'right']}>
      <View style={styles.govde}>
        <SheetHeader layout="large" title="Harita yapılandırılmamış" />
        <Text style={typeScale.bodySoft}>
          Google Maps anahtarı olmadan derlendiği için harita gösterilemiyor.
        </Text>
        <ListSection footer="Anahtar derleme zamanında okunuyor; sunucuyu yeniden başlatmak yetmez.">
          <ListRow
            leading={<IconCircle icon="doc" tone="neutral" />}
            title="1. .env.example dosyasını .env olarak kopyala"
            titleLines={2}
          />
          <ListRow
            leading={<IconCircle icon="doc" tone="neutral" />}
            title={`2. ${anahtar} satırını doldur`}
            titleLines={2}
          />
          <ListRow
            leading={<IconCircle icon="doc" tone="neutral" />}
            title={`3. ${komut} ile yeniden derle`}
            titleLines={2}
          />
        </ListSection>
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c) => ({
  dolu: { flex: 1, backgroundColor: c.groupedBackground },
  govde: { paddingHorizontal: spacing.lg, gap: spacing.lg },
}));
