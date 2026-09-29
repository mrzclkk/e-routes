import { vi } from 'vitest';
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
vi.mock('@/services/firebase', () => ({ getFirebaseAuth: vi.fn(), getDb: vi.fn() }));
// `@/services` barrel'ı `location.ts`'i yüklüyor; o da `expo-location` ile
// `react-native`'i (platforma göre mesaj). Gerçek `react-native` Vitest'te
// ayrıştırılamıyor (Flow). Kendi taklidini kuran test dosyası bunları ezer.
vi.mock('expo-location', () => ({ Accuracy: { High: 4 } }));
// `AppState`: `stationStore`'un hata sonrası "uygulama öne gelince yeniden
// dene" aboneliği için (bkz. o dosya). Zengin taklit kuran dosya bunu ezer.
vi.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  AppState: { addEventListener: vi.fn(() => ({ remove: vi.fn() })) },
}));
