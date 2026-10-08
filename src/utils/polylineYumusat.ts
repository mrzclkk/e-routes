import type { Coords } from '@/types';

/**
 * Rota çizgisinin köşelerini küçük yaylarla yuvarlar — YALNIZ GÖSTERİM için.
 *
 * OSRM geometrisi kavşaklarda gerçek yolun köşelerini taşıyor (90° dönüşler);
 * haritada bu "testere dişi" bir çizgi gibi görünüyordu (2026-10-08, kullanıcı:
 * "dönüşleri keskin gösterme, ovalleştir"). Google/Apple Haritalar çizgiyi
 * yuvarlak çiziyor. Kütüphanenin çizgi birleşimi (`lineJoin`) zaten `round`:
 * sorun çizim değil, köşenin kendisi — bu yüzden geometri yumuşatılıyor.
 *
 * Yöntem: yeterince keskin her köşe (dönüş açısı ≥ `ESIK_DERECE`) için köşeden
 * her iki yana `yaricap` metre (en çok komşu parçanın yarısı kadar) geri
 * gidilir ve iki nokta arası ikinci dereceden Bezier yayıyla (kontrol noktası
 * köşenin kendisi) çizilir. Yay köşeyi KESER, çizgiyi yoldan birkaç metre içeri
 * çeker — bu yüzden ilerleme/sapma/mesafe hesapları ORİJİNAL noktalardan
 * yapılmalı, yumuşatılmış kopya yalnız `<Polyline coordinates>` içindir.
 *
 * İlk ve son nokta aynen kalır. Doğrusala yakın köşeler (viraj noktaları) ve çok
 * kısa parçalar dokunulmadan geçer. Karmaşıklık O(n); şehirlerarası rotada
 * (10–40 bin nokta) birkaç ms.
 */

/** Varsayılan yuvarlama yarıçapı (metre): sokak ölçeğinde (zoom ~17) ~15 px. */
export const YUMUSATMA_YARICAPI_M = 16;
/** Bu açıdan (derece) hafif dönüşler olduğu gibi kalır: yol eğrisinin kendi noktaları. */
const ESIK_DERECE = 25;
/** Bu mesafeden yakın ardışık noktalar tek nokta sayılır (sıfır uzunluklu parça). */
const AYNI_NOKTA_M = 0.5;
/** Yay başına en az / en çok ara nokta aralığı: açı büyüdükçe daha çok örnek. */
const ORNEK_BASINA_DERECE = 18;
const EN_COK_ORNEK = 8;

const METRE_ENLEM = 111_320;
const RADYAN = Math.PI / 180;

export function yumusatPolyline(
  points: readonly Coords[],
  yaricap: number = YUMUSATMA_YARICAPI_M,
): Coords[] {
  const n = points.length;
  if (n < 3 || yaricap <= 0) return points.slice();

  const out: Coords[] = [points[0]];
  // Her köşe, komşu parçaların YARISINA kadar keser (`la / 2`, `lb / 2`): iki köşe
  // aynı parçayı paylaşınca yayları üst üste binmez. Metre dönüşümü köşe başına:
  // rota boyunca enlem değişse de her köşenin kendi `cos(enlem)`'i kullanılır.
  for (let i = 1; i < n - 1; i++) {
    const A = points[i - 1];
    const V = points[i];
    const B = points[i + 1];
    const kos = Math.cos(V.latitude * RADYAN);
    const ax = (A.longitude - V.longitude) * METRE_ENLEM * kos;
    const ay = (A.latitude - V.latitude) * METRE_ENLEM;
    const bx = (B.longitude - V.longitude) * METRE_ENLEM * kos;
    const by = (B.latitude - V.latitude) * METRE_ENLEM;
    const la = Math.hypot(ax, ay);
    const lb = Math.hypot(bx, by);
    if (la < AYNI_NOKTA_M || lb < AYNI_NOKTA_M) {
      out.push(V);
      continue;
    }
    // Dönüş açısı: (V−A) ile (B−V) arası. İki vektör V'den çıkıyor: a=A−V, b=B−V →
    // aralarındaki açı φ ise dönüş = 180° − φ.
    const cosPhi = (ax * bx + ay * by) / (la * lb);
    const phi = Math.acos(Math.max(-1, Math.min(1, cosPhi))) / RADYAN;
    const donus = 180 - phi;
    if (donus < ESIK_DERECE) {
      out.push(V);
      continue;
    }
    const d = Math.min(yaricap, la / 2, lb / 2);
    // Kesim noktaları: V'den A'ya / B'ye `d` metre.
    const p1 = { x: (ax / la) * d, y: (ay / la) * d };
    const p2 = { x: (bx / lb) * d, y: (by / lb) * d };
    const ornek = Math.max(2, Math.min(EN_COK_ORNEK, Math.ceil(donus / ORNEK_BASINA_DERECE)));
    const enlemMetre = (m: number) => V.latitude + m / METRE_ENLEM;
    const boylamMetre = (m: number) => V.longitude + m / (METRE_ENLEM * kos);
    for (let k = 0; k <= ornek; k++) {
      const t = k / ornek;
      const u = 1 - t;
      // Kontrol noktası V (başlangıç noktasına göre (0,0)).
      const x = u * u * p1.x + t * t * p2.x;
      const y = u * u * p1.y + t * t * p2.y;
      out.push({ latitude: enlemMetre(y), longitude: boylamMetre(x) });
    }
  }
  out.push(points[n - 1]);
  return out;
}
