import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useColors } from '@/theme/useTheme';

/** Harita hiç `onMapLoaded` vermezse (çevrimdışı, SDK sorunu) perde en geç bu kadar durur. */
const EN_GEC_MS = 12_000;

/**
 * Haritanın ilk karoları gelene kadar KOYU temada zemini boyamak için.
 *
 * Google Haritalar yüklenmemiş karoları kendi açık gri/bej yer tutucusuyla
 * çiziyor ve `customMapStyle` buna etki etmiyor: koyu temada açılışta ve il
 * değişiminde ekranın tamamı açık gri parlıyordu. Perde, harita ilk kez
 * yüklenene kadar (ya da `EN_GEC_MS` dolana kadar — harita hiç yüklenmese bile
 * kullanıcı sonsuza dek boş bir ekran görmesin) tema zeminini gösterir.
 * Dokunuşu yutmaz.
 */
export function useHaritaYuklendi(): { yuklendi: boolean; onMapLoaded: () => void } {
  const [yuklendi, setYuklendi] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setYuklendi(true), EN_GEC_MS);
    return () => clearTimeout(id);
  }, []);
  const onMapLoaded = useCallback(() => setYuklendi(true), []);
  return { yuklendi, onMapLoaded };
}

export default function HaritaPerdesi({ gorunur }: { gorunur: boolean }) {
  const colors = useColors();
  if (!gorunur) return null;
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.paper }]}
    />
  );
}
