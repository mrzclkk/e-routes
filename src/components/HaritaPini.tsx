import { Marker, type MapMarkerProps } from 'react-native-maps';
import { useIlkCizimIzleme } from '@/components/ilkCizimIzleme';

type Props = Omit<MapMarkerProps, 'tracksViewChanges'>;

/**
 * Özel görünümlü harita pini — `react-native-maps` `Marker`'ı yerine bunu
 * kullan. Bitmap bir kez alınır (sürekli izleme pahalı: iOS'ta her kare
 * yeniden bitmap = ana iş parçacığı yükü ~3,5×, bkz. `useIlkCizimIzleme`);
 * ilk çizimin tam yerleşimle olması için de aynı hook. Görünüm değişince
 * `key` değişmeli (`kararlar.md` → "marker bitmap tuzağı").
 */
export default function HaritaPini(props: Props) {
  const izle = useIlkCizimIzleme();
  return <Marker {...props} tracksViewChanges={izle} />;
}
