import { useEffect, useRef, useState } from 'react';
import HaritaPini from '@/components/HaritaPini';
import type { Coords } from '@/types';
import { OK_ANIMASYON_MS, okAyni, okuAra, yumusat, type OkDurumu } from '@/utils/konumOku';

/**
 * Okun görseli: iki yüzlü (sol açık, sağ koyu) gradyanlı mavi ok, beyaz kenar,
 * yönsüz yumuşak gölge ve hafif hale. 72x72 pt tuval, 1x/2x/3x. Üretici:
 * `scripts/konumOkuUret.py` — renk/gölge ayarı orada, resim yeniden üretilir.
 */
const OK_RESMI = require('../../assets/konum-oku.png');

type Props = {
  /** Okun durduğu yer — sürüşte kameranın baktığı nokta (ekran merkezinde kalır). */
  konum: Coords;
  /** Okun EKRANA göre dönüşü (derece, saat yönünde; 0 = yukarı), bkz. `okEkranYonu`. */
  yon: number;
};

/**
 * Sürüş ekranındaki canlı konum işareti: Google Haritalar'daki gibi, gidiş
 * yönünü gösteren gölgeli ok (eski mavi nokta yöne bakmıyordu).
 *
 * - Ekrana dönük (billboard) + `rotation`: `rotation` EKRANA göredir; çağıran dönüşü
 *   hesaplar (`okEkranYonu`): harita gidiş yönüne dönükken ok hep yukarı bakar,
 *   kuzeye kilitli kipte ok gidiş yönüne döner. `flat` KULLANILMIYOR: Android'de
 *   `flat` + `rotation` harita yöne dönükken ok yukarı bakmıyor, ekrana göre dönmüş
 *   kalıyordu (yönü 90° olan araçta ok sağa bakıyordu); billboard iki platformda da
 *   aynı davranıyor ve 45° eğimli kamerada ok basık değil, net görünüyor. Gölge ve
 *   hale resmin içinde ve YÖNSÜZ (merkezden simetrik): yönlü bir gölge okla
 *   birlikte dönerdi.
 * - Görsel `Marker.image` ile veriliyor, `View` çizilip bitmap'e alınmıyor:
 *   gradyan/gölge `View` ile çizilemiyor (projede SVG/gradyan kütüphanesi yok)
 *   ve `image` marker'ın ilk çizim yarışına (`useIlkCizimIzleme` notu) girmiyor.
 * - Konum ve yön GPS okumaları arasında kısa sürede kayar (`OK_ANIMASYON_MS`,
 *   kameranın takip animasyonuyla aynı süre). Gelen her yeni hedef, o an
 *   GÖSTERİLEN durumdan başlar — animasyon ortasında kesilince ok geri sıçramaz.
 *
 * Animasyon bu bileşenin KENDİ durumunda: her karede yalnız bu işaret yeniden
 * çizilir, `NavScreen` değil.
 */
export default function KonumOku({ konum, yon }: Props) {
  const [gorunen, setGorunen] = useState<OkDurumu>(() => ({
    latitude: konum.latitude,
    longitude: konum.longitude,
    yon,
  }));
  // Son gösterilen durum: yeni animasyon buradan başlar. Yalnız effect/zamanlayıcıda
  // okunup yazılıyor (render'da değil).
  const sonGorunen = useRef(gorunen);

  useEffect(() => {
    const baslangic = sonGorunen.current;
    const hedef: OkDurumu = { latitude: konum.latitude, longitude: konum.longitude, yon };
    if (okAyni(baslangic, hedef)) return undefined;
    const t0 = Date.now();
    let kare = 0;
    const adim = () => {
      const t = Math.min(1, (Date.now() - t0) / OK_ANIMASYON_MS);
      const simdi = okuAra(baslangic, hedef, yumusat(t));
      sonGorunen.current = simdi;
      setGorunen(simdi);
      if (t < 1) kare = requestAnimationFrame(adim);
    };
    kare = requestAnimationFrame(adim);
    return () => cancelAnimationFrame(kare);
  }, [konum.latitude, konum.longitude, yon]);

  return (
    <HaritaPini
      coordinate={{ latitude: gorunen.latitude, longitude: gorunen.longitude }}
      image={OK_RESMI}
      rotation={gorunen.yon}
      anchor={{ x: 0.5, y: 0.5 }}
      // Rota çizgisinin ve istasyon pinlerinin üstünde.
      zIndex={10}
      // Dokununca Google kamerayı işarete kaydırıyor; ok zaten kameranın merkezinde.
      tappable={false}
    />
  );
}
