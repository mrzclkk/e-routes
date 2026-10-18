import type { MapType } from '@/types';

/**
 * Haritanın üstünde yüzen cam kontroller (DC/HPC/AC çipleri, sağdaki kapsül,
 * durum çipi) bu harita tipinde KOYU cam + açık yazı mı kullanmalı? — saf,
 * Vitest'te çalışır.
 *
 * Neden: iOS 26'daki gerçek Liquid Glass arkasındaki görüntüye göre kendiliğinden
 * açılıp koyulaşıyor. Standart harita hep açık (`acikHaritaStili`) → açık cam +
 * koyu yazı sorunsuz. Uydu/hibritte görüntü KESTİRİLEMEZ (deniz koyu, çatılar
 * açık): koyu bölgede cam koyulaşıyor, sabit koyu mürekkep yazı kayboluyordu
 * (kullanıcı bildirdi, 2026-10-18: "arka plan karanlık olunca gözükmüyor").
 * Tek doğru çözüm luminansı tahmin etmek değil, uydu/hibritte camı baştan koyu
 * sabitlemek: koyu cam açık görüntünün üstünde de, koyu görüntünün üstünde de
 * açık yazıyı okutur (Apple Haritalar'ın uydu modundaki yaklaşımı).
 *
 * Yalnız iOS: Android yüzeyi zaten OPAK (`Glass.android.tsx`), arka planla
 * kontrastı sabit; orada değişiklik gerekmiyor.
 */
export function haritaCamiKoyu(mapType: MapType, platform: string): boolean {
  return platform === 'ios' && mapType !== 'standard';
}
