import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { MapType } from '@/types';

/**
 * Harita görünüm tercihleri (Harita Modları sayfası) — cihazda kalıcı,
 * hesaba bağlı değil (misafirde de çalışsın). Yalnız değerler saklanır,
 * eylemler değil (`partialize`).
 */
export interface MapPreferencesState {
  mapType: MapType;
  showsTraffic: boolean;
  setMapType: (mapType: MapType) => void;
  setShowsTraffic: (showsTraffic: boolean) => void;
}

export const useMapPreferences = create<MapPreferencesState>()(
  persist(
    (set) => ({
      mapType: 'standard',
      showsTraffic: false,
      setMapType: (mapType) => set({ mapType }),
      setShowsTraffic: (showsTraffic) => set({ showsTraffic }),
    }),
    {
      name: 'map-preferences:v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ mapType, showsTraffic }) => ({ mapType, showsTraffic }),
    },
  ),
);
