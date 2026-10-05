import { useEffect, useState } from 'react';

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
 * iOS'ta AYNI desen başka bir nedenle ŞART (ölçüldü, 2026-10-01): `react-native-maps`
 * 1.27.2 iOS'ta `tracksViewChanges={false}` değerini yutuyor. Prop, marker
 * haritaya EKLENMEDEN önce geldiğinde `AIRGoogleMapMarker` içindeki gerçek
 * marker henüz yok (nil) ve değer kayboluyor; sonra marker varsayılan `true`
 * ile kuruluyor ve izleme SONSUZA DEK açık kalıyordu: her özel pin her karede
 * yeniden bitmap'e çevriliyordu (28 sn'de ana iş parçacığı 6,9 sn CPU, boşta
 * bile %20+). Burada `false`, marker eklendikten SONRAKİ render'da ikinci kez
 * gönderiliyor ve bu kez uygulanıyor (28 sn'de 2,1 sn, bitmap 1,9 sn → 5 ms).
 * Kütüphaneyi yamamak da aynı sonucu verdi ama bağımlılığa dokunmuyoruz.
 *
 * Bunun bedeli: izleme kapandıktan sonra pin görünümü yerinde YENİLENMEZ. Pinin
 * görüntüsünü değiştiren her girdi (süre, etiket, seçili durum…) `Marker`
 * `key`'inde olmalı (yeni örnek, yeni izleme).
 */
export function useIlkCizimIzleme(): boolean {
  const [izle, setIzle] = useState(true);
  useEffect(() => {
    if (!izle) return undefined;
    // Effect içinde senkron setState yok (React Compiler kuralı): zamanlayıcı.
    const id = setTimeout(() => setIzle(false), 0);
    return () => clearTimeout(id);
  }, [izle]);
  return izle;
}
