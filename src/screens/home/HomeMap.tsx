import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import MapView, {
  PROVIDER_GOOGLE,
  type EdgePadding,
  type LongPressEvent,
  type Region,
} from 'react-native-maps';
import { useCompassHeading, useMapPreferences } from '@/hooks';
import { acikHaritaStili } from '@/theme/mapStyle';
import { ODAK_ZOOM, useHome } from '@/screens/home/HomeContext';
import { yumusakAraDeger } from '@/utils/gecis';
import { motion } from '@/theme';
import type { Coords } from '@/types';
import type { ReactNode } from 'react';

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
  /** Katmanlar: istasyonlar, rota, pinler. */
  children?: ReactNode;
};

/**
 * Pusula yönüyle takip — YALNIZ bu mod açıkken monte edilir: magnetometre
 * aboneliği pil harcıyor, hook'lar koşullu çağrılamadığı için ayrı bileşen.
 * `useCompassHeading` 2°'lik eşiği kendi içinde uyguluyor (titreme yok).
 */
function PusulaTakibi() {
  const { mapRef } = useHome();
  const yon = useCompassHeading();
  useEffect(() => {
    if (yon === null) return;
    mapRef.current?.animateCamera({ heading: yon }, { duration: 200 });
  }, [yon, mapRef]);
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
export default function HomeMap({ padding, onPanStart, onPress, onLongPress, children }: Props) {
  const { mapRef, location, mapReady, trackingMode, onRegionChange, onMapLayout, onMapReady } =
    useHome();
  const mapType = useMapPreferences((s) => s.mapType);
  const showsTraffic = useMapPreferences((s) => s.showsTraffic);
  const { coords, live, status } = location;
  const altPay = useYumusakPay(padding.bottom ?? 0);

  // İlk konuma en fazla İKİ odaklanma: önbellekten gelen (bayat olabilir)
  // değere hızlı önizleme, gerçek GPS sabiti gelince bir kez daha. Tek kilit
  // bayat önbellek konumunda takılı bırakıyordu (kararlar.md, 2026-09-07).
  // Sonrası kullanıcının "konum" tuşunun işi — elle kaydırırken altından çekmiyoruz.
  const onizlemeKilidi = useRef(false);
  const canliKilit = useRef(false);
  useEffect(() => {
    if (!mapReady || !coords) return;
    const kilit = live ? canliKilit : onizlemeKilidi;
    if (kilit.current) return;
    kilit.current = true;
    mapRef.current?.animateCamera({ center: coords, zoom: ODAK_ZOOM }, { duration: 0 });
  }, [mapReady, coords, live, mapRef]);

  // Takip açıkken her yeni konum okumasında kamera kayar (zoom/yön değişmez).
  // Nesne kimliği her render'da değiştiği için koordinatlara bağlanıyoruz.
  const lat = coords?.latitude;
  const lon = coords?.longitude;
  const oncekiModRef = useRef(trackingMode);
  useEffect(() => {
    const onceki = oncekiModRef.current;
    oncekiModRef.current = trackingMode;
    if (trackingMode === 'none' || lat === undefined || lon === undefined) return;
    // Takip AZ ÖNCE açıldıysa konum tuşu yakınlaştırmalı odaklanmayı zaten
    // başlattı; burada ikinci bir `animateCamera` onu yarıda kesip zoom'u
    // uygulatmıyordu (v1 kuralı: kamera animasyonu sürerken ikinci çağrı yok,
    // kararlar.md 2026-09-15). Takip bir SONRAKİ konum okumasında devam eder.
    if (onceki === 'none') return;
    mapRef.current?.animateCamera({ center: { latitude: lat, longitude: lon } }, { duration: 500 });
  }, [trackingMode, lat, lon, mapRef]);

  return (
    <>
      {trackingMode === 'heading' ? <PusulaTakibi /> : null}
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        initialRegion={TURKIYE}
        mapType={mapType}
        customMapStyle={mapType === 'standard' ? acikHaritaStili : undefined}
        showsTraffic={showsTraffic}
        onLayout={(e) => onMapLayout(e.nativeEvent.layout.width)}
        onMapReady={onMapReady}
        onRegionChangeComplete={onRegionChange}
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
        {children}
      </MapView>
    </>
  );
}
