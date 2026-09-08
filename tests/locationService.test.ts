import { beforeEach, expect, test, vi } from 'vitest';
import * as Location from 'expo-location';
import { watchCoords } from '@/services/location';
import type { LiveFix } from '@/services/location';

vi.mock('expo-location', () => ({ Accuracy: { High: 4 }, watchPositionAsync: vi.fn() }));

beforeEach(() => {
  vi.mocked(Location.watchPositionAsync).mockReset();
});

test('watchCoords: heading/speed geçerliyse taşınır, -1 ise düşer', async () => {
  let onUpdate!: (position: unknown) => void;
  vi.mocked(Location.watchPositionAsync).mockImplementation((_options, callback) => {
    onUpdate = callback as typeof onUpdate;
    return Promise.resolve({ remove: vi.fn() } as never);
  });

  const gelenler: LiveFix[] = [];
  await watchCoords((fix) => gelenler.push(fix));

  onUpdate({ coords: { latitude: 40, longitude: 30, heading: 90, speed: 12 } });
  onUpdate({ coords: { latitude: 40, longitude: 30, heading: -1, speed: -1 } });

  expect(gelenler[0]).toEqual({ latitude: 40, longitude: 30, heading: 90, speed: 12 });
  expect(gelenler[1].heading).toBeUndefined();
  expect(gelenler[1].speed).toBeUndefined();
});
