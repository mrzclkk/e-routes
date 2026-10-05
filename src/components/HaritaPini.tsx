import { Marker, type MapMarkerProps } from 'react-native-maps';
import { useIlkCizimIzleme } from '@/components/ilkCizimIzleme';

type Props = Omit<MapMarkerProps, 'tracksViewChanges' | 'title' | 'description'>;

/**
 * Özel görünümlü harita pini — `react-native-maps` `Marker`'ı yerine bunu
 * kullan. Bitmap bir kez alınır (sürekli izleme pahalı: iOS'ta her kare
 * yeniden bitmap = ana iş parçacığı yükü ~3,5×, bkz. `useIlkCizimIzleme`);
 * ilk çizimin tam yerleşimle olması için de aynı hook. Görünüm değişince
 * `key` değişmeli (`kararlar.md` → "marker bitmap tuzağı").
 *
 * `title`/`description` BİLEREK kabul edilmiyor: Google haritası başlığı olan
 * pine dokunulunca kendi bilgi balonunu açıyor (Android'de her dokunuşta
 * `showInfoWindow`, iOS'ta da aynı). Balon bizim tasarımımızın dışında, uzun
 * adlarda ekrandan taşıyor ve yanındaki pinleri örtüp dokunulmaz yapıyordu —
 * varış bayrağına dokununca yanındaki rota üstü istasyon seçilemiyordu
 * (emülatör + simülatör, 2026-10-01). Ad zaten panelde yazıyor; pinin kendi
 * etiketi gerekiyorsa görünümün içine çizilir (bkz. `StationMarker.label`).
 */
export default function HaritaPini(props: Props) {
  const izle = useIlkCizimIzleme();
  return <Marker {...props} tracksViewChanges={izle} />;
}
