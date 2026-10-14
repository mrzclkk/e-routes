import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Uygulama teması: yalnız ELLE seçim (Tercihler → Görünüm). Sistem temasını
 * İZLEMEZ — telefon koyu olsa da varsayılan açık kalır (kullanıcı kararı,
 * 2026-10-14). Bu yüzden native tarafta `userInterfaceStyle: light` ve Android
 * açık tema kilidi bilerek duruyor; koyu tema tamamen JS katmanında.
 *
 * Cihazda kalıcı, hesaba bağlı değil (misafirde de çalışsın). Okuma async
 * olduğu için koyu seçili kullanıcıda ilk karede kısa bir açık tema görülebilir.
 */
export type ThemeMode = 'light' | 'dark';

export interface ThemeModeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

export const useThemeMode = create<ThemeModeState>()(
  persist(
    (set) => ({
      mode: 'light',
      setMode: (mode) => set({ mode }),
    }),
    {
      name: 'theme-mode:v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ mode }) => ({ mode }),
    },
  ),
);
