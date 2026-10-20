import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { karanlikHaritaZemini } from '@/theme/mapStyle';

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
 *
 * `anahtar`: harita `key` ile baştan kurulduğunda (HomeMap `surum`, sürüşten
 * dönüşte Android) yeni harita da önce yer tutucu çizer; perde o kurulum için
 * yeniden kapanmalı. Hangi kurulumun yüklendiği/süresinin dolduğu saklanıp
 * render'da karşılaştırılıyor (effect içinde senkron `setState` yok).
 */
export function useHaritaYuklendi(anahtar: number = 0): {
  yuklendi: boolean;
  onMapLoaded: () => void;
} {
  const [yuklenen, setYuklenen] = useState<number | null>(null);
  const [suresiDolan, setSuresiDolan] = useState<number | null>(null);
  useEffect(() => {
    const id = setTimeout(() => setSuresiDolan(anahtar), EN_GEC_MS);
    return () => clearTimeout(id);
  }, [anahtar]);
  const onMapLoaded = useCallback(() => setYuklenen(anahtar), [anahtar]);
  return { yuklendi: yuklenen === anahtar || suresiDolan === anahtar, onMapLoaded };
}

// Perde yalnız koyu haritada görünür (koyu tema ya da gece sürüşü); rengi harita
// zemininin kendisi, tema paletinin `paper`'ı değil — yüklenince ton sıçramasın.
export default function HaritaPerdesi({ gorunur }: { gorunur: boolean }) {
  if (!gorunur) return null;
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: karanlikHaritaZemini }]}
    />
  );
}
