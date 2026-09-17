import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { PROVIDER_GOOGLE, type EdgePadding, type Region } from 'react-native-maps';
import { useMapPreferences } from '@/hooks';
import { acikHaritaStili } from '@/theme/mapStyle';
import { ODAK_ZOOM, useHome } from '@/screens/home/HomeContext';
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
  /** Katmanlar: istasyonlar, rota, pinler. */
  children?: ReactNode;
};

/**
 * V2 ana ekranın haritası — Google zemini (kullanıcı kararı), tam ekran.
 *
 * Harita tipi ve trafik `useMapPreferences`'tan; uydu/hibritte özel stil
 * verilmez (Google uydu karolarında stil yok sayılıyor ama POI ayarı karışıyor).
 */
export default function HomeMap({ padding, onPanStart, onPress, children }: Props) {
  const { mapRef, location, mapReady, onRegionChange, onMapLayout, onMapReady } = useHome();
  const mapType = useMapPreferences((s) => s.mapType);
  const showsTraffic = useMapPreferences((s) => s.showsTraffic);
  const { coords, live, status } = location;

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

  return (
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
      mapPadding={padding}
      // İzin verilmemişken `showsUserLocation` iOS izin penceresini kendiliğinden
      // açardı — kullanıcı nedenini okumadan. İzin akışı sayfadaki kartın işi.
      showsUserLocation={status === 'granted'}
      showsMyLocationButton={false}
      showsCompass={false}
      toolbarEnabled={false}
    >
      {children}
    </MapView>
  );
}
