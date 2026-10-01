import type { Coords, MapRegion } from '@/types';

/** `MapView.getMapBoundaries()` cevabı. */
export interface HaritaSinirlari {
  northEast: Coords;
  southWest: Coords;
}

/**
 * Haritanın GERÇEKTE gösterdiği sınırlardan bölge (`onRegionChangeComplete`
 * ile aynı biçim: merkez + açıklık).
 *
 * Neden gerekli: açılıştaki ilk odaklanma animasyonsuz (`duration: 0`) ve
 * harita ilk kez boşa çıkmadan verilirse Google haritası yeni bölgeyi
 * BİLDİRMİYOR — gelen tek olay açılış çerçevesi (Türkiye geneli) oluyor.
 * Uygulama çerçeveyi o sanınca il balonu moduna düşüyor: sokak seviyesinde
 * pin yok, "İstasyonları görmek için yakınlaş" çipi var; haritayı kaydırınca
 * düzeliyor (simülatörde 6 açılışın 4'ünde, 2026-10-01). `HomeMap` odaklanmadan
 * sonra haritaya sınırlarını sorup durumu bununla eşitliyor.
 */
export function sinirlardanBolge({ northEast, southWest }: HaritaSinirlari): MapRegion {
  return {
    latitude: (northEast.latitude + southWest.latitude) / 2,
    longitude: (northEast.longitude + southWest.longitude) / 2,
    latitudeDelta: Math.abs(northEast.latitude - southWest.latitude),
    longitudeDelta: Math.abs(northEast.longitude - southWest.longitude),
  };
}

/** İki bölge pratikte aynı mı (~1 m)? Aynıysa durumu yeniden yazmaya gerek yok. */
export function ayniBolge(a: MapRegion | null, b: MapRegion): boolean {
  if (!a) return false;
  const ESIK = 1e-5;
  return (
    Math.abs(a.latitude - b.latitude) < ESIK &&
    Math.abs(a.longitude - b.longitude) < ESIK &&
    Math.abs(a.latitudeDelta - b.latitudeDelta) < ESIK &&
    Math.abs(a.longitudeDelta - b.longitudeDelta) < ESIK
  );
}
