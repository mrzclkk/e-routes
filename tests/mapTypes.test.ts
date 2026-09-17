import { expect, test } from 'vitest';
import { zoomForViewport, type MapViewport } from '@/types';

const vp = (longitudeDelta: number, widthPt = 402): MapViewport => ({
  region: { latitude: 40.76, longitude: 30.34, latitudeDelta: longitudeDelta, longitudeDelta },
  widthPt,
});

test('zoom 10 çerçevesi ~10 verir', () => {
  // genişlik 402 pt, z=10 → boylam deltası = 402·360 / (256·1024)
  const delta = (402 * 360) / (256 * 2 ** 10);
  expect(zoomForViewport(vp(delta))).toBeCloseTo(10, 5);
});

test('uzaklaştıkça zoom düşer, sınırlar 0..21', () => {
  expect(zoomForViewport(vp(1))).toBeLessThan(zoomForViewport(vp(0.1)));
  expect(zoomForViewport(vp(1000))).toBe(0);
  expect(zoomForViewport(vp(1e-9))).toBe(21);
});
