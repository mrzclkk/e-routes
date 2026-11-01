/**
 * Sürüşteki konum okunun hareketi — saf hesaplar, Vitest'te çalışır.
 *
 * Ok, GPS okumaları arasında zıplamasın diye bir önceki gösterilen durumdan
 * yeni hedefe kısa bir sürede kayar (`KonumOku`). Süre kameranın takip
 * animasyonuyla AYNI (`NavScreen` → `animateCamera({ duration: 400 })`): ok
 * önde gidip kamera yetişmesin, ikisi birlikte ilerlesin.
 */
import type { SurusTakibi } from '@/utils/surusKamerasi';

export const OK_ANIMASYON_MS = 400;

export type OkDurumu = { latitude: number; longitude: number; yon: number };

/** Başlangıç ve bitiş arasında yumuşak (ease-in-out) ilerleme; `t` 0–1 aralığına kırpılır. */
export function yumusat(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
}

/**
 * İki yön (derece, 0–360) arasında EN KISA dönüşle ara değer. 350° → 10°
 * giderken 340° dönmek yerine 20° dönülür; sonuç 0–360 aralığında.
 */
export function yonuAra(baslangic: number, bitis: number, t: number): number {
  const fark = ((((bitis - baslangic) % 360) + 540) % 360) - 180;
  return (((baslangic + fark * t) % 360) + 360) % 360;
}

/** `t` 0–1: konum doğrusal, yön en kısa yoldan ara değer alır. */
export function okuAra(baslangic: OkDurumu, hedef: OkDurumu, t: number): OkDurumu {
  return {
    latitude: baslangic.latitude + (hedef.latitude - baslangic.latitude) * t,
    longitude: baslangic.longitude + (hedef.longitude - baslangic.longitude) * t,
    yon: yonuAra(baslangic.yon, hedef.yon, t),
  };
}

/** İki durum aynı mı — aynıysa animasyon boşuna kare üretmesin. */
export function okAyni(a: OkDurumu, b: OkDurumu): boolean {
  return a.latitude === b.latitude && a.longitude === b.longitude && a.yon === b.yon;
}

/**
 * Okun EKRANA göre dönüşü (derece, saat yönünde; 0 = ekranda yukarı).
 *
 * Ok `flat` DEĞİL, ekrana dönük (billboard) çiziliyor: Android'de `flat` +
 * `rotation` harita gidiş yönüne dönükken ok yukarı bakmıyor, ekrana göre dönmüş
 * kalıyordu (yönü 90° olan araçta ok sağa bakıyordu; iOS'ta doğruydu). Billboard'ta
 * `rotation` iki platformda da ekrana göredir; dönüşü burada kendimiz hesaplıyoruz:
 *
 * - `heading`: harita gidiş yönüne döndürülüyor, ok hep yukarı (0).
 * - `follow`: harita kuzeye kilitli, ok gidiş yönüne döner.
 * - `none`: takip kapalı, kamera olduğu yerde; ok = gidiş yönü − kamera yönü.
 *   Kamera yönü bilinmiyorsa (henüz ölçülmedi) harita kuzeye dönük sayılır.
 */
export function okEkranYonu(
  kip: SurusTakibi,
  gidisYonu: number,
  kameraYonu: number | undefined,
): number {
  if (kip === 'heading') return 0;
  const fark = kip === 'follow' ? gidisYonu : gidisYonu - (kameraYonu ?? 0);
  return ((fark % 360) + 360) % 360;
}
