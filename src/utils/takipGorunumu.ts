import { distanceMeters } from '@/utils/geo';
import type { Coords } from '@/types';

/**
 * Harita şu an "takip görünümünde" mi? — saf, Vitest'te çalışır.
 *
 * Konum tuşunun iki işi var: kullanıcıyı konumuna GERİ getirmek ve konumdayken
 * takip kipini değiştirmek (ana ekranda takip → pusula, sürüşte gidiş yönü →
 * kuzey). Takip kipi açık görünürken harita konumdan kaymışsa (istasyona
 * odaklanma, algılanmayan bir döndürme/eğme/çift dokunuş, Google'ın pine
 * dokununca kamerayı pine kaydırması) ilk dokunuş kipi değiştiriyor, konuma
 * dönmek ikinci dokunuşu istiyordu (kullanıcı bildirdi, 2026-10-18). Tuş önce
 * buna bakar: görünümde değilse yalnız geri getirir, kipi değiştirmez.
 *
 * Eşikler cömert: sürüşte kamera araca 400 ms'lik animasyonla yetişiyor, hızlı
 * giderken birkaç on metre geride olabilir — bu "kaymış" sayılırsa tuş kip
 * değiştirmek için yine iki dokunuş isterdi.
 */
export type KameraDurumu = {
  center: Coords;
  zoom?: number;
  heading?: number;
  pitch?: number;
};

export const TAKIP_ESIGI = { pt: 60, zoom: 0.5, yonDerece: 20, egimDerece: 10 } as const;

/** Web Mercator: bu enlem ve zoom'da 1 pt kaç metre (256 pt'lik karo). */
export function metrePerPt(enlem: number, zoom: number): number {
  return (156543.03392 * Math.cos((enlem * Math.PI) / 180)) / 2 ** zoom;
}

/** İki açı arasındaki en kısa fark (0–180°). */
function aciFarki(a: number, b: number): number {
  return Math.abs(((((a - b) % 360) + 540) % 360) - 180);
}

/**
 * `kamera`: haritanın şu anki kamerası (`getCamera`). `hedef`: takip kipinin
 * istediği kamera — yalnız verilen alanlar karşılaştırılır (ana ekran yalnız
 * merkezi verir; sürüş merkez + zoom + yön + eğimi).
 */
export function takipGorunumunde(
  kamera: KameraDurumu,
  hedef: KameraDurumu,
  esik: typeof TAKIP_ESIGI = TAKIP_ESIGI,
): boolean {
  const zoom = kamera.zoom ?? hedef.zoom;
  if (zoom !== undefined) {
    const kaymaPt =
      distanceMeters(kamera.center, hedef.center) / metrePerPt(hedef.center.latitude, zoom);
    if (kaymaPt > esik.pt) return false;
  }
  if (
    hedef.zoom !== undefined &&
    kamera.zoom !== undefined &&
    Math.abs(kamera.zoom - hedef.zoom) > esik.zoom
  ) {
    return false;
  }
  if (
    hedef.heading !== undefined &&
    kamera.heading !== undefined &&
    aciFarki(kamera.heading, hedef.heading) > esik.yonDerece
  ) {
    return false;
  }
  if (
    hedef.pitch !== undefined &&
    kamera.pitch !== undefined &&
    Math.abs(kamera.pitch - hedef.pitch) > esik.egimDerece
  ) {
    return false;
  }
  return true;
}
