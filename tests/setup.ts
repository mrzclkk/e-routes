import { vi } from 'vitest';
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
vi.mock('@/services/firebase', () => ({ getFirebaseAuth: vi.fn(), getDb: vi.fn() }));
vi.mock('expo-location', () => ({ Accuracy: { High: 4 } }));
