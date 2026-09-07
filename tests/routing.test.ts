import { expect, test, vi } from 'vitest';
import { fetchJson } from '@/services/http';
import { computeRoutes } from '@/services/routing';
vi.mock('@/config/env', () => ({ env: {}, requireEnv: () => 'test-key' }));
vi.mock('@/services/http', () => ({ fetchJson: vi.fn() }));

test('ignores unusable routes and orders alternatives by actual travel time', async () => {
  const polyline = { encodedPolyline: '_p~iF~ps|U_ulLnnqC_mqNvxq`@' };
  vi.mocked(fetchJson).mockResolvedValue({
    ok: true,
    status: 200,
    body: {
      routes: [
        { distanceMeters: 100, duration: '100s', polyline },
        { distanceMeters: 200, duration: '50.5s', polyline },
        { distanceMeters: 300, duration: 'garbage', polyline },
        { distanceMeters: 300, duration: '30s', polyline: { encodedPolyline: '_' } },
      ],
    },
  });
  const point = { latitude: 40, longitude: 30 };
  const routes = await computeRoutes(point, point);
  expect(routes.map((route) => route.durationSeconds)).toEqual([50.5, 100]);
});
