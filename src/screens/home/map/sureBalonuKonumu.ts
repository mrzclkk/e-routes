import {
  decimateIndices,
  decimatePolyline,
  distanceMeters,
  distanceToPolylineMeters,
} from '@/utils/geo';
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

/** Balon adayı olarak denenen en çok nokta sayısı (rota başına). */
const ADAY_SAYISI = 80;
/** Karşılaştırılan öbür rotaların seyreltilmiş nokta sayısı. */
const DIGER_ROTA_NOKTA = 250;
/**
 * İki balon arası en az mesafe (kapsam oranı). Balon yol adıyla ~90 dp geniş
 * (pin ~30 dp): pinler için `BALON_ENGEL_ORANI` yetiyordu, balonlar birbirine
 * binmesin diye daha geniş. 90 / (0,75 × 411) ≈ 0,29; payla 0,3.
 */
export const BALON_BALON_ORANI = 0.3;
/** Başlangıç/varış pinlerinin yanına balon konmasın: uçlardan bu oran kadar içeride. */
const UC_PAYI_ORANI = 0.08;
/** Balonlar sığmazsa: en çok ayrışanın bu oranından azı "belirgin ayrışma" sayılmaz. */
const BELIRGIN_AYRISMA_ORANI = 0.1;
/**
 * Balon, tüm rotaların kapladığı alanın sağ/sol kenarından bu oran kadar içeride
 * olsun: balon (~90 dp) pinin ÜSTÜNDE ortalı durur, kenara denk gelen nokta
 * ekranın dışında yarım kalıyordu (iOS'ta "…lu Cad…", 2026-10-08).
 */
const YAN_KENAR_PAYI_ORANI = 0.07;
/** Rotalar bu orandan az ayrışıyorsa (neredeyse aynı yol) ayrışma yerine oran-ıncı dilim. */
const AYRISMA_ESIGI_ORANI = 0.01;

/**
 * Rota üstü süre balonunun, rotanın ÖTEKİ rotalardan en çok ayrıştığı yere
 * konması. Alternatiflerin çoğu yolun büyük kısmını paylaşıyor; balonlar
 * ortak kısma düşünce hangi balonun hangi çizgiye ait olduğu belli olmuyordu
 * (İzmit → İstanbul, 4 rota; 2026-10-08, kullanıcı bildirdi). Ayrışan kısımda
 * balonun hangi çizgide durduğu açık.
 *
 * Adaylar rotanın noktalarından seyreltilmiş (en çok `ADAY_SAYISI`); her
 * adayın öteki rotalara (seyreltilmiş) uzaklığı hesaplanır, en uzak aday
 * seçilir. `engeller` (durak/uç pinleri ve ÖNCE yerleştirilmiş balonlar)
 * `BALON_ENGEL_ORANI` kadar uzaktaysa; hiçbiri uygun değilse en çok ayrışan.
 * Öteki rota yoksa ya da rotalar neredeyse aynıysa `sureBalonuNoktasi`
 * (orta dilim) kullanılır.
 *
 * Rota noktası yoksa `null`.
 */
export function ayrismaBalonNoktasi(
  rota: Pick<Route, 'points'>,
  digerleri: readonly Pick<Route, 'points'>[],
  engeller: readonly Coords[],
  oncekiBalonlar: readonly Coords[] = [],
): Coords | null {
  const noktalar = rota.points;
  if (noktalar.length === 0) return null;
  const ortaDilim = () => sureBalonuNoktasi(rota, 0.5, [...engeller, ...oncekiBalonlar]);
  const oteki = digerleri
    .filter((d) => d.points.length > 1)
    .map((d) => decimatePolyline(d.points, DIGER_ROTA_NOKTA));
  if (oteki.length === 0) return ortaDilim();

  const kapsam = kapsamMetre(noktalar);
  const uc = Math.floor(noktalar.length * UC_PAYI_ORANI);
  // `Math.min(...)` değil döngü: şehirlerarası rota on binlerce nokta, spread çağrı yığınını aşar.
  let boylamMin = Infinity;
  let boylamMax = -Infinity;
  for (const liste of [noktalar, ...oteki]) {
    for (const n of liste) {
      if (n.longitude < boylamMin) boylamMin = n.longitude;
      if (n.longitude > boylamMax) boylamMax = n.longitude;
    }
  }
  const yanPay = (boylamMax - boylamMin) * YAN_KENAR_PAYI_ORANI;
  const adaylar = decimateIndices(noktalar.length, ADAY_SAYISI)
    .filter((i) => i >= uc && i < noktalar.length - uc)
    .filter(
      (i) =>
        noktalar[i].longitude >= boylamMin + yanPay && noktalar[i].longitude <= boylamMax - yanPay,
    )
    .map((i) => {
      const nokta = noktalar[i];
      const ayrisma = oteki.reduce(
        (enAz, diger) => Math.min(enAz, distanceToPolylineMeters(nokta, diger)),
        Infinity,
      );
      return { nokta, ayrisma };
    })
    .sort((a, b) => b.ayrisma - a.ayrisma);

  if (adaylar.length === 0 || adaylar[0].ayrisma < kapsam * AYRISMA_ESIGI_ORANI) {
    return ortaDilim();
  }
  const pinEsigi = kapsam * BALON_ENGEL_ORANI;
  const balonEsigi = kapsam * BALON_BALON_ORANI;
  const pindenUzak = (a: { nokta: Coords }) =>
    engeller.every((e) => distanceMeters(a.nokta, e) >= pinEsigi);
  const balondanUzak = (a: { nokta: Coords }) =>
    oncekiBalonlar.every((b) => distanceMeters(a.nokta, b) >= balonEsigi);
  const pinTemiz = adaylar.filter(pindenUzak);
  const havuz = pinTemiz.length > 0 ? pinTemiz : adaylar;
  const tamTemiz = havuz.find(balondanUzak);
  if (tamTemiz) return tamTemiz.nokta;
  // Hiçbir aday önceki balonlardan yeterince uzak değil (rotalar yan yana gidiyor):
  // yine de belirgin ayrışanlar arasında önceki balonlardan EN uzak olanı seç.
  const belirgin = havuz.filter((a) => a.ayrisma >= havuz[0].ayrisma * BELIRGIN_AYRISMA_ORANI);
  const balonaUzaklik = (a: { nokta: Coords }) =>
    oncekiBalonlar.reduce((enAz, b) => Math.min(enAz, distanceMeters(a.nokta, b)), Infinity);
  return belirgin.reduce((en, a) => (balonaUzaklik(a) > balonaUzaklik(en) ? a : en)).nokta;
}
