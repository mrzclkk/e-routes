import { distanceMeters } from '@/utils/geo';
import type { Coords, Route } from '@/types';

/**
 * Balonun, ekranda aynı yere düşen bir pinden en az ne kadar uzakta olacağı —
 * rotanın kapladığı alanın oranı olarak. Metre değil oran: rota ekrana
 * sığdırıldığı (`fitCoordinates`) için aynı oran, rota 2 km de olsa 200 km de
 * olsa ekranda aynı boşluğa denk geliyor. 30 m gibi sabit bir değer şehir içi
 * rotada bile balonun (~63 dp) yanında hiçbir şey ayırmıyordu.
 *
 * Ölçü: Pixel 9 (411 dp) yol tarifi ekranında rota görünür harita genişliğinin
 * ~%75'ini dolduruyor; balon (~63 dp geniş) ile durak pini (~30 dp) çakışmasın
 * diye merkezleri en az ~47 dp ayrık olmalı → 47 / (0,75 × 411) ≈ 0,15; payla 0,18.
 */
export const BALON_ENGEL_ORANI = 0.18;

/** Noktaların kapladığı alanın uzun kenarı (metre). */
function kapsamMetre(noktalar: readonly Coords[]): number {
  let enlemMin = Infinity;
  let enlemMax = -Infinity;
  let boylamMin = Infinity;
  let boylamMax = -Infinity;
  for (const n of noktalar) {
    if (n.latitude < enlemMin) enlemMin = n.latitude;
    if (n.latitude > enlemMax) enlemMax = n.latitude;
    if (n.longitude < boylamMin) boylamMin = n.longitude;
    if (n.longitude > boylamMax) boylamMax = n.longitude;
  }
  const yukseklik = distanceMeters(
    { latitude: enlemMin, longitude: boylamMin },
    { latitude: enlemMax, longitude: boylamMin },
  );
  const genislik = distanceMeters(
    { latitude: enlemMin, longitude: boylamMin },
    { latitude: enlemMin, longitude: boylamMax },
  );
  return Math.max(yukseklik, genislik);
}

/**
 * Rota üstü süre balonunun ("8 dk · En hızlı") duracağı nokta. Saf: `RouteLayer`
 * kullanır.
 *
 * Hedef, rota noktalarının `oran`'ıncı dilimi (seçili ~%40, alternatif ~%60 —
 * iki balon çakışmasın). O nokta bir `engel`in (eklenen durak, başlangıç,
 * varış) yanına düşüyorsa balon rotanın üstünde, hedefe İNDEKSTE en yakın temiz
 * noktaya kayar: önce bir sonraki, sonra bir önceki, genişleyerek. Engel
 * yoksa ya da hedef temizse sonuç eski davranışla aynı.
 *
 * Her nokta engellerden `kapsam × BALON_ENGEL_ORANI` uzakta değilse (çok kısa
 * rota, çok sayıda durak) en uzak kalan nokta seçilir — bir yer seçmeden
 * dönmez.
 *
 * Rota noktası yoksa `null`.
 */
export function sureBalonuNoktasi(
  rota: Pick<Route, 'points'>,
  oran: number,
  engeller: readonly Coords[],
): Coords | null {
  const noktalar = rota.points;
  if (noktalar.length === 0) return null;
  const hedef = Math.min(noktalar.length - 1, Math.max(0, Math.round(noktalar.length * oran)));
  if (engeller.length === 0) return noktalar[hedef];

  const esik = kapsamMetre(noktalar) * BALON_ENGEL_ORANI;
  // Engellere en yakın uzaklık; bu noktada balon kimseyle çakışmıyor mu?
  const engeleUzaklik = (n: Coords) =>
    engeller.reduce((enAz, e) => Math.min(enAz, distanceMeters(n, e)), Infinity);

  let enIyi = noktalar[hedef];
  let enIyiUzaklik = -1;
  // `hedef`, sonra +1, −1, +2, −2 …: hedefe indeksçe en yakın temiz nokta.
  for (let adim = 0; adim < noktalar.length; adim++) {
    for (const i of adim === 0 ? [hedef] : [hedef + adim, hedef - adim]) {
      if (i < 0 || i >= noktalar.length) continue;
      const uzaklik = engeleUzaklik(noktalar[i]);
      if (uzaklik >= esik) return noktalar[i];
      if (uzaklik > enIyiUzaklik) {
        enIyi = noktalar[i];
        enIyiUzaklik = uzaklik;
      }
    }
  }
  return enIyi;
}
