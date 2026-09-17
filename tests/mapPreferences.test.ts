import { beforeEach, expect, test, vi } from 'vitest';
import { useMapPreferences } from '@/store/mapPreferences';

const bellekDepo = vi.hoisted(() => {
  const map = new Map<string, string>();
  return {
    map,
    getItem: vi.fn((key: string) => Promise.resolve(map.get(key) ?? null)),
    setItem: vi.fn((key: string, value: string) => {
      map.set(key, value);
      return Promise.resolve();
    }),
    removeItem: vi.fn((key: string) => {
      map.delete(key);
      return Promise.resolve();
    }),
  };
});

vi.mock('@react-native-async-storage/async-storage', () => ({ default: bellekDepo }));

beforeEach(() => {
  bellekDepo.map.clear();
  vi.clearAllMocks();
  useMapPreferences.setState({ mapType: 'standard', showsTraffic: false });
});

test('setMapType sonrası depoda kalıcı', async () => {
  useMapPreferences.getState().setMapType('hybrid');
  await vi.waitFor(() => {
    expect(bellekDepo.map.get('map-preferences:v1')).toContain('"mapType":"hybrid"');
  });
});

test('rehydrate sonrası aynı değer geri okunur', async () => {
  bellekDepo.map.set(
    'map-preferences:v1',
    JSON.stringify({ state: { mapType: 'hybrid', showsTraffic: true }, version: 0 }),
  );
  await useMapPreferences.persist.rehydrate();
  expect(useMapPreferences.getState().mapType).toBe('hybrid');
  expect(useMapPreferences.getState().showsTraffic).toBe(true);
});

test('bozuk JSON → varsayılan standard, çökmez', async () => {
  bellekDepo.map.set('map-preferences:v1', '{bozuk json');
  await useMapPreferences.persist.rehydrate();
  expect(useMapPreferences.getState().mapType).toBe('standard');
});
