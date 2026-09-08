import { create } from 'zustand';
import type { Station } from '@/types';

/**
 * İstasyon görünürlük tercihleri — oturum boyunca, ekranlar arası ortak.
 *
 * Şu an tek şey: EPDK'nın "Özel" (`access: 'restricted'`) işaretlediği
 * istasyonları göster/gizle. Varsayılan GİZLİ — uygulama "halka açık şarj
 * noktası bul" vaadinde, özel otoparklar/şantiye istasyonları listeyi
 * şişiriyordu (bkz. kararlar.md → "EPDK geocode-eşleştirme").
 *
 * `access` alanı olmayan ya da `unknown` olan istasyonlar HER ZAMAN görünür —
 * yalnızca kesin `restricted` olanlar gizleniyor.
 */
interface StationFilterState {
  showRestricted: boolean;
  setShowRestricted: (value: boolean) => void;
}

export const useStationFilters = create<StationFilterState>((set) => ({
  showRestricted: false,
  setShowRestricted: (value) => set({ showRestricted: value }),
}));

/** `access` süzmesi — `restricted` olanları, tercih kapalıysa eler. */
export function passesAccessFilter(station: Station, showRestricted: boolean): boolean {
  return showRestricted || station.access !== 'restricted';
}
