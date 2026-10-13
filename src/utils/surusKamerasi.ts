import type { Coords } from '@/types';

/** Sürüş kamerasının yakınlığı — sokak ölçeği. */
export const SURUS_ZOOM = 17;
/** Gidiş yönü kipinde kamera eğimi (Apple sürüş görünümü). */
export const SURUS_EGIMI = 45;

/**
 * Sürüş ekranındaki konum tuşunun kipi — ana ekrandaki `TrackingMode` ile
 * AYNI üç değer ve aynı simgeler (`location` / `locationFill` /
 * `locationHeading`), tek fark kamera yönünün kaynağı:
 *
 * - `none`: takip kapalı (kullanıcı haritayı elle kaydırdı).
 * - `heading`: konumu takip et, harita GİDİŞ YÖNÜNE dönük ve eğik. Rotadayken
 *   yön rotadan geliyor (`guide.heading`); pusula kullanılmıyor.
 * - `follow`: konumu takip et, harita KUZEYE kilitli ve düz.
 */
export type SurusTakibi = 'none' | 'follow' | 'heading';

export type SurusKamerasi = {
  center: Coords;
  heading: number;
  pitch: number;
  zoom: number;
};

/**
 * Takip kipinde kameranın alacağı durum. `none` çağrılmaz: takip kapalıyken
 * kamera kullanıcınındır, çağıran önce bunu eler.
 *
 * `gidisYonu` yalnız `heading` kipinde kullanılıyor; `follow` kuzeye (0) ve
 * düze (eğim 0) çekiyor — kuzeye kilitli bir haritada eğim, yolun "ileriye"
 * değil "kuzeye" doğru kısaldığı yanıltıcı bir görüntü verirdi.
 */
export function surusKamerasi(
  kip: Exclude<SurusTakibi, 'none'>,
  merkez: Coords,
  gidisYonu: number,
): SurusKamerasi {
  if (kip === 'follow') {
    return { center: merkez, heading: 0, pitch: 0, zoom: SURUS_ZOOM };
  }
  return { center: merkez, heading: gidisYonu, pitch: SURUS_EGIMI, zoom: SURUS_ZOOM };
}

/**
 * Konum tuşuna basınca sıradaki kip: kapalıyken ya da kuzeye kilitliyken
 * gidiş yönüne, gidiş yönündeyken kuzeye. Kapalıdan ilk basış ana ekrandaki
 * gibi takibi AÇAR — ama sürüşte "konumuma dön" demek gidiş yönüne dönmektir.
 */
export function sonrakiSurusTakibi(simdi: SurusTakibi): Exclude<SurusTakibi, 'none'> {
  return simdi === 'heading' ? 'follow' : 'heading';
}
