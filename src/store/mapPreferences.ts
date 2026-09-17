import { create } from 'zustand';
import type { MapType } from '@/types';

/**
 * Harita görünüm tercihleri (Harita Modları sayfası). Phase 0'da bellek içi;
 * Mirza A4'te AsyncStorage'a kalıcı olur — imza değişmez.
 */
export interface MapPreferencesState {
  mapType: MapType;
  showsTraffic: boolean;
  setMapType: (mapType: MapType) => void;
  setShowsTraffic: (showsTraffic: boolean) => void;
}

export const useMapPreferences = create<MapPreferencesState>((set) => ({
  mapType: 'standard',
  showsTraffic: false,
  setMapType: (mapType) => set({ mapType }),
  setShowsTraffic: (showsTraffic) => set({ showsTraffic }),
}));
