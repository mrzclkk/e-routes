import { describe, expect, it } from 'vitest';
import { MockStationProvider } from './MockStationProvider.ts';

describe('MockStationProvider', () => {
  it('returns only stations inside the given bbox', async () => {
    const provider = new MockStationProvider();
    const result = await provider.searchStations({
      minLat: 40.9,
      maxLat: 41.2,
      minLon: 28.4,
      maxLon: 29.5,
    });

    expect(result.stations.length).toBeGreaterThan(0);
    for (const station of result.stations) {
      expect(station.location.lat).toBeGreaterThanOrEqual(40.9);
      expect(station.location.lat).toBeLessThanOrEqual(41.2);
    }
    expect(result.degradedProviders).toEqual([]);
  });

  it('returns an empty list for a bbox with no stations', async () => {
    const provider = new MockStationProvider();
    const result = await provider.searchStations({
      minLat: 0, maxLat: 1, minLon: 0, maxLon: 1,
    });
    expect(result.stations).toEqual([]);
  });

  it('throws a NOT_FOUND ProviderError for an unknown id', async () => {
    const provider = new MockStationProvider();
    await expect(provider.getStationById('does-not-exist')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('resolves a known id to its station', async () => {
    const provider = new MockStationProvider();
    const { stations } = await provider.searchStations({
      minLat: -90, maxLat: 90, minLon: -180, maxLon: 180,
    });
    const first = stations[0];
    if (first === undefined) {
      throw new Error('test setup: en az bir mock istasyon bekleniyordu');
    }
    await expect(provider.getStationById(first.id)).resolves.toEqual(first);
  });
});
