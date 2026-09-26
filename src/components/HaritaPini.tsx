import { Marker, type MapMarkerProps } from 'react-native-maps';
import { useIlkCizimIzleme } from '@/components/ilkCizimIzleme';

type Props = Omit<MapMarkerProps, 'tracksViewChanges'>;

/**
 * Özel görünümlü harita pini — `react-native-maps` `Marker`'ı yerine bunu
 * kullan. Bitmap bir kez alınır (sürekli izleme pahalı); Android'de ilk
 * çizimin tam yerleşimle olması için `useIlkCizimIzleme`. Görünüm değişince
 * `key` değişmeli (`kararlar.md` → "marker bitmap tuzağı").
 */
export default function HaritaPini(props: Props) {
  const izle = useIlkCizimIzleme();
  return <Marker {...props} tracksViewChanges={izle} />;
}
