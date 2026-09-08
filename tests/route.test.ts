import { expect, test } from 'vitest';
import { compareRouteStations, formatDetourLabel, type RouteStation, type Station } from '@/types';

const stub = (o: Partial<RouteStation> & { id: string; power?: number | null }): RouteStation => ({
  station: { id: o.id, maxPowerKw: o.power ?? null } as Station,
  progressMeters: o.progressMeters ?? 0,
  perpendicularMeters: o.perpendicularMeters ?? 0,
  detour: o.detour ?? { addedSeconds: 0, addedMeters: 0, approximate: false },
  connectorMatch: o.connectorMatch ?? 'unknown',
});

test('formatDetourLabel: kesin ve belirsiz', () => {
  expect(formatDetourLabel({ addedMeters: 4200, addedSeconds: 360, approximate: false })).toBe(
    '+4,2 km · +6 dk sapma',
  );
  expect(formatDetourLabel({ addedMeters: 800, addedSeconds: 90, approximate: true })).toBe(
    '~+800 m · +2 dk sapma',
  );
});

test('compareRouteStations: progress artan', () => {
  const a = stub({ id: 'a', progressMeters: 100 });
  const b = stub({ id: 'b', progressMeters: 50 });
  expect(
    [a, b].sort((x, y) => compareRouteStations(x, y, 'progress')).map((s) => s.station.id),
  ).toEqual(['b', 'a']);
});

test('compareRouteStations: detour eklenen süreye göre artan', () => {
  const a = stub({ id: 'a', detour: { addedSeconds: 300, addedMeters: 0, approximate: false } });
  const b = stub({ id: 'b', detour: { addedSeconds: 120, addedMeters: 0, approximate: false } });
  expect(
    [a, b].sort((x, y) => compareRouteStations(x, y, 'detour')).map((s) => s.station.id),
  ).toEqual(['b', 'a']);
});

test('compareRouteStations: power yüksekten düşüğe, bilinmeyen sona', () => {
  const a = stub({ id: 'a', power: 50 });
  const b = stub({ id: 'b', power: 150 });
  const c = stub({ id: 'c', power: null });
  const sirali = [a, b, c]
    .sort((x, y) => compareRouteStations(x, y, 'power'))
    .map((s) => s.station.id);
  expect(sirali).toEqual(['b', 'a', 'c']);
});
