import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import MapView, {
  PROVIDER_GOOGLE,
  type EdgePadding,
  type LongPressEvent,
  type Region,
} from 'react-native-maps';
import { HaritaPerdesi, useHaritaYuklendi } from '@/components';
import { useCompassHeading, useMapPreferences } from '@/hooks';
import { acikHaritaStili, haritaRenkSemasi, karanlikHaritaStili } from '@/theme/mapStyle';
import { useTheme } from '@/theme/useTheme';
import { ODAK_ZOOM, useHome } from '@/screens/home/HomeContext';
import { ayniBolge, sinirlardanBolge } from '@/screens/home/haritaBolgesi';
import { takipKamerasi } from '@/screens/home/takipKamerasi';
import { yumusakAraDeger } from '@/utils/gecis';
import { motion } from '@/theme';
import type { Coords } from '@/types';
import type { ReactNode } from 'react';

/** İlk odaklanmadan sonra haritanın gerçek bölgesinin okunduğu anlar (ms). */
const ODAK_ESITLEME_MS = [400, 1500];

/** Konum yokken haritanın açılacağı yer: Türkiye'nin tamamı. */
const TURKIYE: Region = { latitude: 39.0, longitude: 35.0, latitudeDelta: 12, longitudeDelta: 12 };

type Props = {
  /** UI'ın haritayı kapattığı alan (üst güvenli alan, alt sayfa). */
  padding: EdgePadding;
  /** Kullanıcı haritayı elle kaydırmaya başladı — sayfa küçülsün (Apple). */
  onPanStart?: () => void;
  /** Boş haritaya dokunuş. */
  onPress?: () => void;
  /** Uzun basış — yol tarifinde hedef seçimi (Google/Apple deseni). */
  onLongPress?: (coords: Coords) => void;
  /**
   * `false`: ilk konum geldiğinde kamera kullanıcıya ÇEKİLMEZ. Yol tarifi
   * açıkken veriliyor — konum sonradan gelince (izin yeni verildi, ilk GPS
   * sabiti gecikti) odaklanma, rotaya sığdırılmış kamerayı eziyordu (Android
   * emülatöründe görüldü, 2026-10-01). Varsayılan `true`.
   */
  focusOnFirstFix?: boolean;
  /**
   * Android: değişince harita görünümü SIFIRDAN kurulur (`key`), son bölgeye döner.
   * Sürüş ekranından dönünce react-native-maps 1.27.2'nin yeniden bağlanan haritası
   * harita tipini unutuyor ve sonradan eklenen çizgileri bir daha silemiyor
   * (`HomeScreen` sürüşten dönüşte artırır). iOS'ta hiç artmaz.
   */
  surum?: number;
  /** Katmanlar: istasyonlar, rota, pinler. */
  children?: ReactNode;
};

/**
 * Pusula yönüyle takip — YALNIZ bu mod açıkken monte edilir: magnetometre
 * aboneliği pil harcıyor, hook'lar koşullu çağrılamadığı için ayrı bileşen.
 * `useCompassHeading` 2°'lik eşiği kendi içinde uyguluyor (titreme yok).
 *
 * Bu kipte kamerayı YALNIZ bu bileşen taşır: her pusula ya da konum
 * değişiminde merkez + yön TEK `animateCamera` çağrısında. Eskiden yalnız
 * `{ heading }` veriyordu; yeni mimaride eksik alan (merkez) haritanın o anki,
 * animasyon ortası değerinden dolduğu için konuma dönüş animasyonunu yarıda
 * kesiyordu — telefonda pusula sürekli güncellendiğinden konum tuşu ilk
 * dokunuşta kullanıcıyı konumuna getiremiyordu (2026-10-18; NavScreen'deki
 * 2026-10-13 hatasının aynısı). Pusula yoksa (simülatör, magnetometresiz
 * cihaz) yalnız merkez taşınır, harita yine de takip eder.
 */
function PusulaTakibi() {
  const { mapRef, location } = useHome();
  const yon = useCompassHeading();
  const lat = location.coords?.latitude;
  const lon = location.coords?.longitude;
  useEffect(() => {
    if (lat === undefined || lon === undefined) return;
    const center = { latitude: lat, longitude: lon };
    mapRef.current?.animateCamera(yon === null ? { center } : { center, heading: yon }, {
      duration: 200,
    });
  }, [yon, lat, lon, mapRef]);
  return null;
}

/**
 * Haritanın alt payını hedefe YUMUŞAKÇA götürür (2026-10-01, kullanıcı
 * bildirdi: "çekmeceyi kaydırınca harita bir anda atıyor").
 *
 * Alt pay sayfanın basamağına bağlı; `mapPadding` değişince Google haritası
 * görünür merkezi animasyonsuz kaydırıyor — küçük↔orta arasında tek karede
 * ~150 pt sıçrama. `react-native-maps`'te payı animasyonla verme yolu yok
 * (iOS'ta yerel `UIView.animate` gerekir); bu yüzden payı JS'te kare kare
 * ilerletiyoruz: her kare birkaç pt'lik kayma, göze sürekli hareket.
 *
 * "Hareketi azalt" açıksa geçiş tek adımda (animasyon yok).
 */
function useYumusakPay(hedef: number): number {
  const azHareket = useReducedMotion();
  const [pay, setPay] = useState(hedef);
  // Animasyonun o anki değeri: yarıda kesilirse yenisi buradan başlar.
  const suankiRef = useRef(hedef);

  useEffect(() => {
    const bas = suankiRef.current;
    if (bas === hedef) return undefined;
    const sure = azHareket ? 0 : motion.duration.slow;
    const t0 = performance.now();
    let id = 0;
    const adim = () => {
      const oran = sure === 0 ? 1 : (performance.now() - t0) / sure;
      const deger = Math.round(yumusakAraDeger(bas, hedef, oran));
      suankiRef.current = deger;
      setPay(deger);
      if (oran < 1) id = requestAnimationFrame(adim);
    };
    id = requestAnimationFrame(adim);
    return () => cancelAnimationFrame(id);
  }, [hedef, azHareket]);

  return pay;
}

/**
 * V2 ana ekranın haritası — Google zemini (kullanıcı kararı), tam ekran.
 *
 * Harita tipi ve trafik `useMapPreferences`'tan; uydu/hibritte özel stil
 * verilmez (Google uydu karolarında stil yok sayılıyor ama POI ayarı karışıyor).
 */
export default function HomeMap({
  padding,
  onPanStart,
  onPress,
  onLongPress,
  focusOnFirstFix = true,
  surum = 0,
  children,
}: Props) {
  const { mapRef, location, mapReady, trackingMode, onRegionChange, onMapLayout, onMapReady } =
    useHome();
  const mapType = useMapPreferences((s) => s.mapType);
  const showsTraffic = useMapPreferences((s) => s.showsTraffic);
  const { dark } = useTheme();
  // Sürüşten dönüşte harita `key={surum}` ile yeniden kurulur; perde yeni kurulumu da beklesin.
  const harita = useHaritaYuklendi(surum);
  const { coords, live, status } = location;
  const altPay = useYumusakPay(padding.bottom ?? 0);

  // İlk konuma en fazla İKİ odaklanma: önbellekten gelen (bayat olabilir)
  // değere hızlı önizleme, gerçek GPS sabiti gelince bir kez daha. Tek kilit
  // bayat önbellek konumunda takılı bırakıyordu (kararlar.md, 2026-09-07).
  // Sonrası kullanıcının "konum" tuşunun işi — elle kaydırırken altından çekmiyoruz.
  const onizlemeKilidi = useRef(false);
  const canliKilit = useRef(false);
  /** Haritanın en son bildirdiği (ya da eşitlemeyle okunan) bölge. */
  const sonBolgeRef = useRef<Region | null>(null);
  const esitlemeZamanlayicilari = useRef<ReturnType<typeof setTimeout>[]>([]);
  const bolgeBildir = useCallback(
    (bolge: Region) => {
      sonBolgeRef.current = bolge;
      onRegionChange(bolge);
    },
    [onRegionChange],
  );
  const bolgeyiEsitle = useCallback(async () => {
    const sinirlar = await mapRef.current?.getMapBoundaries().catch(() => null);
    if (!sinirlar) return;
    const bolge = sinirlardanBolge(sinirlar);
    if (!ayniBolge(sonBolgeRef.current, bolge)) bolgeBildir(bolge);
  }, [mapRef, bolgeBildir]);
  // Yeniden kurulan harita (`surum` > 0) Türkiye görünümüyle açılır; eski bölgeye dön.
  const haritaHazir = useCallback(() => {
    onMapReady();
    const bolge = sonBolgeRef.current;
    if (surum > 0 && bolge) mapRef.current?.animateToRegion(bolge, 0);
  }, [onMapReady, surum, mapRef]);
  useEffect(() => {
    if (!mapReady || !coords) return;
    const kilit = live ? canliKilit : onizlemeKilidi;
    if (kilit.current) return;
    kilit.current = true;
    // Kilit yine de tüketiliyor: yol tarifi kapandıktan sonra harita kullanıcının
    // altından çekilmesin (sonrası "konum" tuşunun işi).
    if (!focusOnFirstFix) return;
    mapRef.current?.animateCamera({ center: coords, zoom: ODAK_ZOOM }, { duration: 0 });
    // Bu animasyonsuz odaklanmanın bölge olayı güvenilir gelmiyor (bkz.
    // `sinirlardanBolge`); haritaya sorup durumu kendimiz eşitliyoruz. İki
    // deneme: gecikmiş açılış olayı ilk eşitlemeyi ezerse ikincisi düzeltir.
    for (const gecikme of ODAK_ESITLEME_MS) {
      esitlemeZamanlayicilari.current.push(setTimeout(() => void bolgeyiEsitle(), gecikme));
    }
  }, [mapReady, coords, live, mapRef, bolgeyiEsitle, focusOnFirstFix]);

  // Zamanlayıcılar odaklanma effect'inin temizliğine BAĞLI DEĞİL: `coords` her
  // GPS okumasında değiştiği için o temizlik eşitlemeyi çalışmadan iptal ederdi.
  useEffect(() => {
    const zamanlayicilar = esitlemeZamanlayicilari.current;
    return () => zamanlayicilar.forEach(clearTimeout);
  }, []);

  // Takip açıkken her yeni konum okumasında kamera kayar; pusuladan takibe
  // dönünce kuzeye de çevrilir (karar `takipKamerasi`'nda — saf, testli).
  // Nesne kimliği her render'da değiştiği için koordinatlara bağlanıyoruz.
  const lat = coords?.latitude;
  const lon = coords?.longitude;
  const oncekiModRef = useRef(trackingMode);
  useEffect(() => {
    const onceki = oncekiModRef.current;
    oncekiModRef.current = trackingMode;
    const kamera = takipKamerasi(
      onceki,
      trackingMode,
      lat === undefined || lon === undefined ? null : { latitude: lat, longitude: lon },
    );
    if (kamera) mapRef.current?.animateCamera(kamera, { duration: 500 });
  }, [trackingMode, lat, lon, mapRef]);

  return (
    <>
      {trackingMode === 'heading' ? <PusulaTakibi /> : null}
      <MapView
        key={surum}
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        userInterfaceStyle={haritaRenkSemasi}
        style={StyleSheet.absoluteFill}
        initialRegion={TURKIYE}
        mapType={mapType}
        customMapStyle={
          mapType === 'standard' ? (dark ? karanlikHaritaStili : acikHaritaStili) : undefined
        }
        showsTraffic={showsTraffic}
        onLayout={(e) => onMapLayout(e.nativeEvent.layout.width)}
        onMapReady={haritaHazir}
        onMapLoaded={harita.onMapLoaded}
        onRegionChangeComplete={bolgeBildir}
        onPanDrag={onPanStart}
        onPress={onPress}
        onLongPress={
          onLongPress
            ? (olay: LongPressEvent) => onLongPress(olay.nativeEvent.coordinate)
            : undefined
        }
        mapPadding={{ ...padding, bottom: altPay }}
        // İzin verilmemişken `showsUserLocation` iOS izin penceresini kendiliğinden
        // açardı — kullanıcı nedenini okumadan. İzin akışı sayfadaki kartın işi.
        showsUserLocation={status === 'granted'}
        showsMyLocationButton={false}
        showsCompass={false}
        toolbarEnabled={false}
      >
        {/* Pinler bitmap: tema değişince `key` ile yeniden kurulur (marker bitmap tuzağı). */}
        <Fragment key={dark ? 'koyu' : 'acik'}>{children}</Fragment>
      </MapView>
      <HaritaPerdesi gorunur={dark && !harita.yuklendi} />
    </>
  );
}
