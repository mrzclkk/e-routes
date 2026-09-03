import { fetchStationsInBbox } from '../client';

describe('fetchStationsInBbox', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('parses a successful response into StationsSearchResponse', async () => {
    const mockResponse = { stations: [], partial: false, degradedProviders: [] };
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    }) as unknown as typeof fetch;

    const result = await fetchStationsInBbox({
      minLat: 40.9, minLon: 28.5, maxLat: 41.1, maxLon: 29.5,
    });

    expect(result).toEqual(mockResponse);
  });

  it('throws when the response is not ok', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 500 }) as unknown as typeof fetch;

    await expect(
      fetchStationsInBbox({ minLat: 0, minLon: 0, maxLat: 1, maxLon: 1 }),
    ).rejects.toThrow('500');
  });
});
