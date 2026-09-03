import { describe, expect, it } from 'vitest';
import { handleStationsSearch, parseBboxFromParams } from './stationsSearch.ts';
import { MockStationProvider } from '../providers/stations/mock/MockStationProvider.ts';

describe('parseBboxFromParams', () => {
  it('parses four numeric query params into a bbox', () => {
    const params = new URLSearchParams('minLat=40.9&minLon=28.5&maxLat=41.1&maxLon=29.5');
    expect(parseBboxFromParams(params)).toEqual({
      minLat: 40.9, minLon: 28.5, maxLat: 41.1, maxLon: 29.5,
    });
  });

  it('returns null when a param is missing or non-numeric', () => {
    expect(parseBboxFromParams(new URLSearchParams('minLat=40.9'))).toBeNull();
  });
});

describe('handleStationsSearch', () => {
  it('wraps the provider result in a StationsSearchResponse envelope', async () => {
    const provider = new MockStationProvider();
    const response = await handleStationsSearch(
      { minLat: 40.9, minLon: 28.4, maxLat: 41.2, maxLon: 29.5 },
      provider,
    );
    expect(response.partial).toBe(false);
    expect(response.degradedProviders).toEqual([]);
    expect(response.stations.length).toBeGreaterThan(0);
  });

  it('marks the response partial when the provider reports a degraded source', async () => {
    const provider = {
      searchStations: async () => ({ stations: [], degradedProviders: ['ocm'] }),
      getStationById: async () => {
        throw new Error('unused in this test');
      },
    };
    const response = await handleStationsSearch(
      { minLat: 0, minLon: 0, maxLat: 1, maxLon: 1 },
      provider,
    );
    expect(response.partial).toBe(true);
    expect(response.degradedProviders).toEqual(['ocm']);
  });
});
