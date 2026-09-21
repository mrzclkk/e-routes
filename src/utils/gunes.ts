import type { Coords } from '@/types';

/**
 * Güneşin ufka göre yüksekliği — sürüş ekranının gece temasına geçmesi için.
 *
 * Neden saat aralığı DEĞİL: Türkiye'de gün batımı yazın ~20:30, kışın ~16:45.
 * Sabit bir eşik (ör. "20:00'dan sonra gece") aralarındaki dört saatlik
 * farkta yanılırdı — kışın karanlıkta açık tema, yazın aydınlıkta koyu tema.
 *
 * Hesap düşük hassasiyetli standart güneş konumu formülü (NOAA'nın yayımladığı
 * yaklaşım): dakika mertebesinde doğru, ki bu iş için fazlasıyla yeterli —
 * temanın bir-iki dakika erken ya da geç dönmesinin kimseye zararı yok.
 * Saf: girdi tarih + koordinat, başka hiçbir şey okumuyor.
 */

const DER = Math.PI / 180;
/** J2000.0 (2000-01-01 12:00 UTC) epoch'unun Unix saniyesi. */
const J2000_UNIX = 946_728_000;

/**
 * Güneşin merkez yüksekliği, derece. Negatif = ufkun altında.
 * `-0.833` kırılma + güneş diskinin yarıçapı için geleneksel batış eşiği.
 */
export function gunesYuksekligi(tarih: Date, konum: Coords): number {
  // J2000'den bu yana geçen gün.
  const n = (tarih.getTime() / 1000 - J2000_UNIX) / 86_400;

  const ortalamaBoylam = 280.46 + 0.985_647_4 * n;
  const ortalamaAnomali = (357.528 + 0.985_600_3 * n) * DER;
  // Ekliptik boylam: ortalama boylam + merkez denklemi.
  const ekliptik =
    (ortalamaBoylam + 1.915 * Math.sin(ortalamaAnomali) + 0.02 * Math.sin(2 * ortalamaAnomali)) *
    DER;
  const egiklik = (23.439 - 0.000_000_4 * n) * DER;

  // Ekliptikten ekvatoral koordinatlara.
  const sagAcilim = Math.atan2(Math.cos(egiklik) * Math.sin(ekliptik), Math.cos(ekliptik)) / DER;
  const sapma = Math.asin(Math.sin(egiklik) * Math.sin(ekliptik));

  // Yerel yıldız zamanı → saat açısı.
  const gmstSaat = 18.697_374_558 + 24.065_709_824_419_08 * n;
  const yerelYildizDerece = gmstSaat * 15 + konum.longitude;
  const saatAcisi = (yerelYildizDerece - sagAcilim) * DER;

  const enlem = konum.latitude * DER;
  const yukseklik = Math.asin(
    Math.sin(enlem) * Math.sin(sapma) + Math.cos(enlem) * Math.cos(sapma) * Math.cos(saatAcisi),
  );
  return yukseklik / DER;
}

/** Güneş battı mı (ufkun altında). Sürüş ekranı koyu temaya bunda geçiyor. */
export function geceMi(tarih: Date, konum: Coords): boolean {
  return gunesYuksekligi(tarih, konum) < -0.833;
}
