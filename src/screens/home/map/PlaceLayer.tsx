import HaritaPini from '@/components/HaritaPini';
import YerPini from '@/components/YerPini';
import type { PlaceResult } from '@/services';

/**
 * Seçilen yerin (arama sonucu yer kartı) haritadaki işareti — `MapView` çocuğu.
 * Eskiden yer kartı açılınca harita yere kayıyor ama orada hiçbir şey çizilmiyordu
 * (spec "büyük gri yer pini" der; uygulanmamıştı — Android son kontrol H6).
 *
 * `key` görünümü kapsar: pin bitmap'i bir kez alınıyor (`HaritaPini`), ad
 * değişirse pin baştan kurulmalı. `zIndex` istasyon pinlerinin (0/1) üstünde,
 * durak/varış pinlerinin (2/3) altında.
 */
export default function PlaceLayer({ place }: { place: PlaceResult }) {
  return (
    <HaritaPini
      key={`yer:${place.id}:${place.name}`}
      coordinate={place.coords}
      anchor={{ x: 0.5, y: 0.5 }}
      zIndex={1}
    >
      <YerPini ad={place.name} />
    </HaritaPini>
  );
}
