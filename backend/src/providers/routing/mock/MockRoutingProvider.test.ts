import { describe, expect, it } from 'vitest';
import { MockRoutingProvider } from './MockRoutingProvider.ts';

describe('MockRoutingProvider', () => {
  it('builds a route whose polyline starts and ends at the requested points', async () => {
    const provider = new MockRoutingProvider();
    const origin = { coordinate: { lat: 41.01, lon: 28.95 }, label: 'İstanbul' };
    const destination = { coordinate: { lat: 39.93, lon: 32.85 }, label: 'Ankara' };

    const route = await provider.buildRoute(origin, destination);

    expect(route.polyline[0]).toEqual(origin.coordinate);
    expect(route.polyline.at(-1)).toEqual(destination.coordinate);
    expect(route.distanceKm).toBeGreaterThan(300);
    expect(route.estimatedDurationMin).toBeGreaterThan(0);
  });

  it('falls back to interpolation for points far from any known corridor', async () => {
    const provider = new MockRoutingProvider();
    const origin = { coordinate: { lat: 37.0, lon: 35.3 }, label: 'Adana' };
    const destination = { coordinate: { lat: 37.87, lon: 41.13 }, label: 'Diyarbakır' };

    const route = await provider.buildRoute(origin, destination);

    expect(route.polyline.length).toBeGreaterThan(2);
    expect(route.distanceKm).toBeGreaterThan(0);
  });

  it('is deterministic for the same input', async () => {
    const provider = new MockRoutingProvider();
    const origin = { coordinate: { lat: 41.01, lon: 28.95 }, label: 'İstanbul' };
    const destination = { coordinate: { lat: 39.93, lon: 32.85 }, label: 'Ankara' };

    const first = await provider.buildRoute(origin, destination);
    const second = await provider.buildRoute(origin, destination);

    expect(first).toEqual(second);
  });
});
