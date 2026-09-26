import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Harita pininin `tracksViewChanges` değeri (fark listesi S5, N5) —
 * `HaritaPini` kullanır.
 *
 * Android'de (yeni mimari) `react-native-maps` pini, görünümün ilk alt öğesi
 * yerleştiği anda — yerleşim geçişinin ORTASINDA — bitmap'e çeviriyor; daire,
 * şimşek glifi, uç ve etiket henüz yerleşmemiş oluyor. `false` ile başlayan
 * pin bir daha çizilmediği için yarım daire, ikonsuz pin, yazısız rota
 * etiketi kalıyordu. Çözüm: izleme AÇIK başlar, bir sonraki render'da kapanır;
 * kütüphane kapanışta son bir kez çiziyor ve bu ikinci commit ilkinin
 * yerleşimi bittikten sonra uygulandığı için çizim tam yerleşimle oluyor.
 *
 * iOS'ta bitmap başka yoldan alınıyor ve sorun yok — izleme hiç açılmaz.
 * Görünüm değişikliği yine `Marker` `key`'iyle (yeni örnek, yeni izleme).
 */
export function useIlkCizimIzleme(): boolean {
  const [izle, setIzle] = useState(Platform.OS === 'android');
  useEffect(() => {
    if (!izle) return undefined;
    // Effect içinde senkron setState yok (React Compiler kuralı): zamanlayıcı.
    const id = setTimeout(() => setIzle(false), 0);
    return () => clearTimeout(id);
  }, [izle]);
  return izle;
}
