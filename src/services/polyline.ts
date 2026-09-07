import type { Coords } from '@/types';

/**
 * Google'ın kodlanmış polyline biçimini çözer.
 *
 * Routes API rotanın geometrisini koordinat dizisi olarak değil, sıkıştırılmış
 * tek bir metin olarak döndürüyor ("_p~iF~ps|U_ulLnnqC..."). Haritaya çizmek
 * için diziye açmak gerekiyor.
 *
 * Kütüphane eklemek yerine burada yazıldı: algoritma otuz satır ve tek bir iş
 * yapıyor; buna karşılık her bağımlılık Expo sürüm matrisinde takip edilecek
 * bir kalem daha demek.
 *
 * Biçim şöyle çalışıyor: her koordinat bir ÖNCEKİNE göre fark olarak
 * saklanıyor (ardışık noktalar birbirine yakın olduğu için farklar küçük),
 * fark 1e5 ile çarpılıp tam sayıya çevriliyor, sonra 5 bitlik parçalara
 * bölünüp her parçaya 63 ekleniyor — böylece sonuç yazdırılabilir ASCII
 * oluyor. Son parça dışındakilerin 6. biti 1 yapılıyor ki nerede bittiği
 * belli olsun.
 *
 * Kaynak biçim tanımı: Google "Encoded Polyline Algorithm Format".
 */
export function decodePolyline(encoded: string): Coords[] {
  const points: Coords[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    // Her koordinat için önce enlem farkı, sonra boylam farkı okunuyor.
    for (let coord = 0; coord < 2; coord += 1) {
      let result = 0;
      let shift = 0;
      let byte: number;

      do {
        if (index >= encoded.length || shift > 30) throw new Error('Geçersiz rota geometrisi.');
        // 63 ('?') çıkarılıyor: kodlarken eklenmişti.
        byte = encoded.charCodeAt(index) - 63;
        if (byte < 0 || byte > 63) throw new Error('Geçersiz rota geometrisi.');
        index += 1;
        // Alt 5 bit veri; 6. bit "devam ediyor" bayrağı.
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);

      // Negatif sayılar için zigzag kodlaması: en düşük bit işaret bitiydi.
      const delta = result & 1 ? ~(result >> 1) : result >> 1;
      if (coord === 0) lat += delta;
      else lng += delta;
    }

    if (Math.abs(lat / 1e5) > 90 || Math.abs(lng / 1e5) > 180)
      throw new Error('Geçersiz rota geometrisi.');
    points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }

  return points;
}
