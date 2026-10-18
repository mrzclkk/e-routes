import { afterEach, expect, test, vi } from 'vitest';
import { act } from 'react-test-renderer';
import { deferred, renderHook } from './helpers';
import type { MapViewport, Route, Station, StationAvailabilitySummary } from '@/types';
import { computeRoutes } from '@/services/routing';
import { findStationsAlongRoute } from '@/services/routeStations';
import { fetchAvailability } from '@/services/chargingStations';
import { loadProvince, loadProvinceFromCache } from '@/services/stationRepository';
import { resetStationStore } from '@/store/stationStore';
import { useStationFilters } from '@/store/stationFilters';
import { useRoutes } from '@/hooks/useRoutes';
import { useRouteStations } from '@/hooks/useRouteStations';
import { useStationAvailability } from '@/hooks/useStationAvailability';
import { useLiveLocation } from '@/hooks/useLiveLocation';
import { useProvinceStations } from '@/hooks/useProvinceStations';
import { useMapStations } from '@/hooks/useMapStations';
import { useYakinIstasyonlar } from '@/hooks/useYakinIstasyonlar';
import { buildStationIndex } from '@/services/stationClusters';
import { useUnifiedSearch } from '@/hooks/useUnifiedSearch';
import { searchPlaces } from '@/services/providers/tomtom';

vi.mock('@/services/routing', () => ({ computeRoutes: vi.fn() }));
// Gerçek kümeleme, yalnız çağrı sayısı izleniyor (indeks yeniden kurulumu testi).
vi.mock('@/services/stationClusters', async (asil) => {
  const gercek = await asil<typeof import('@/services/stationClusters')>();
  return { ...gercek, buildStationIndex: vi.fn(gercek.buildStationIndex) };
});
vi.mock('@/services/routeStations', () => ({
  DEFAULT_CORRIDOR_M: 1000,
  findStationsAlongRoute: vi.fn(),
}));
vi.mock('@/services/chargingStations', () => ({
  MAX_SEARCH_RADIUS_M: 25000,
  fetchAvailability: vi.fn(),
}));
// stationStore GERÇEK; yalnızca en alttaki repo çağrısını (Firestore) mock'luyoruz.
vi.mock('@/services/stationRepository', () => ({
  loadProvince: vi.fn(),
  loadProvinceFromCache: vi.fn(),
}));
vi.mock('@/services/providers/tomtom', () => ({
  fetchCopyrightCaption: vi.fn(),
  searchPlaces: vi.fn(),
}));
// `useUnifiedSearch` `@/services` barrel'ından okuyor, o da `externalMaps`'i
// (Linking/Platform) içeri alıyor — Vitest react-native kaynağını
// ayrıştıramıyor (tests/externalMaps.test.ts ile aynı desen).
vi.mock('react-native', () => ({
  Linking: { openURL: vi.fn() },
  Platform: { OS: 'ios' },
  // `stationStore`'un "uygulama öne gelince yeniden dene" aboneliği için.
  AppState: { addEventListener: vi.fn(() => ({ remove: vi.fn() })) },
}));

const coords = { latitude: 40, longitude: 30 };
const route: Route = {
  id: 'route-0',
  points: [coords],
  encodedPolyline: 'a',
  distanceMeters: 100,
  durationSeconds: 30,
  steps: [],
};
const station = { id: 'one', availabilityId: 'live-one', coords } as Station;
afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
  resetStationStore();
});

test('clearing a pending route prevents it from reappearing', async () => {
  const pending = deferred<Route[]>();
  vi.mocked(computeRoutes).mockReturnValue(pending.promise);
  const hook = await renderHook(() => useRoutes(), undefined);
  let search!: Promise<boolean>;
  await act(async () => {
    search = hook.result.search(coords, coords);
  });
  await act(async () => {
    hook.result.clear();
  });
  expect(hook.result.loading).toBe(false);
  await act(async () => {
    pending.resolve([route]);
    await search;
  });
  expect(hook.result.selected).toBeNull();
  expect(await search).toBe(false);
  await hook.unmount();
});

test('useRoutes: ana yol önerisi varsa o varsayılan seçilir, yoksa en hızlı', async () => {
  const hizli = { ...route, id: 'route-0' };
  const ana = { ...route, id: 'route-1', anaYolOnerisi: true };
  vi.mocked(computeRoutes).mockResolvedValue([hizli, ana]);
  const hook = await renderHook(() => useRoutes(), undefined);
  await act(async () => {
    await hook.result.search(coords, coords);
  });
  expect(hook.result.selected?.id).toBe('route-1');
  // Kullanıcı en hızlıyı seçebiliyor: öneri yalnız VARSAYILAN.
  await act(async () => {
    hook.result.select('route-0');
  });
  expect(hook.result.selected?.id).toBe('route-0');

  vi.mocked(computeRoutes).mockResolvedValue([hizli, { ...route, id: 'route-1' }]);
  await act(async () => {
    await hook.result.search(coords, coords);
  });
  expect(hook.result.selected?.id).toBe('route-0');
  await hook.unmount();
});

test('a new geometry with the same route id triggers a fresh station search', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  const hook = await renderHook((value: Route | null) => useRouteStations(value), route);
  const pending = deferred<[]>();
  vi.mocked(findStationsAlongRoute).mockReturnValue(pending.promise);
  await hook.rerender({
    ...route,
    encodedPolyline: 'b',
    points: [{ latitude: 41, longitude: 29 }],
  });
  expect(findStationsAlongRoute).toHaveBeenCalledTimes(2);
  expect(hook.result.loading).toBe(true);
  await hook.rerender(null);
  await act(async () => {
    pending.resolve([]);
  });
  expect(hook.result).toEqual({ stations: [], loading: false, error: null });
  await hook.unmount();
});

test('connectorTypes değişince yeniden arar', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  const hook = await renderHook(
    (conn: string[] | undefined) => useRouteStations(route, conn as never),
    ['CCS2'],
  );
  expect(findStationsAlongRoute).toHaveBeenCalledWith(route, { connectorTypes: ['CCS2'] });
  await hook.rerender(['CCS2', 'Type 2']);
  expect(findStationsAlongRoute).toHaveBeenLastCalledWith(route, {
    connectorTypes: ['CCS2', 'Type 2'],
  });
  await hook.unmount();
});

test('a late availability response cannot overwrite another station', async () => {
  const first = deferred<StationAvailabilitySummary | null>();
  const second = deferred<StationAvailabilitySummary | null>();
  vi.mocked(fetchAvailability)
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise);
  const hook = await renderHook((s: Station | null) => useStationAvailability(s), station);
  await hook.rerender({ ...station, id: 'two', availabilityId: 'live-two' });
  const summary = { total: 4, available: 2, occupied: 2, unknown: 0 };
  await act(async () => {
    second.resolve(summary);
  });
  await act(async () => {
    first.resolve({ ...summary, available: 4 });
  });
  expect(hook.result.summary).toEqual(summary);
  await hook.rerender(null);
  expect(hook.result.summary).toBeNull();
  await hook.unmount();
});

test('useLiveLocation GPS ilinin istasyonlarını 5 km içine süzüp mesafeye göre sıralar', async () => {
  vi.mocked(loadProvince).mockResolvedValue({
    stations: [
      { id: 'yakin', coords: { latitude: 40.001, longitude: 30.001 } },
      { id: 'uzak', coords: { latitude: 41, longitude: 31 } },
    ] as Station[],
    source: 'cache',
  });
  const hook = await renderHook(() => useLiveLocation({ latitude: 40, longitude: 30 }), undefined);
  await act(async () => {
    await Promise.resolve();
  });
  expect(hook.result.nearestStations.map((n) => n.station.id)).toEqual(['yakin']);
  await hook.unmount();
});

test('useLiveLocation il yüklemesi hata verince hatayı gösterir, kısa süre sonra kendiliğinden yeniden dener (D1)', async () => {
  vi.useFakeTimers();
  vi.mocked(loadProvince)
    .mockRejectedValueOnce(new Error('fetch failed'))
    .mockResolvedValue({
      stations: [{ id: 'yakin', coords: { latitude: 40.001, longitude: 30.001 } }] as Station[],
      source: 'cache',
    });

  const hook = await renderHook(() => useLiveLocation({ latitude: 40, longitude: 30 }), undefined);
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  expect(hook.result.error).toBeTruthy();
  expect(hook.result.nearestStations).toEqual([]);

  // `RETRY_SOON_MS` (5 sn) + biraz pay — hem hook'un kendi zamanlayıcısı hem
  // `stationStore`'un 3 sn'lik backoff'u bu aralıkta ateşlenmiş olmalı.
  await act(async () => {
    await vi.advanceTimersByTimeAsync(6_000);
  });

  expect(hook.result.error).toBeNull();
  expect(hook.result.nearestStations.map((n) => n.station.id)).toEqual(['yakin']);
  await hook.unmount();
});

// Emülatör testi 2026-09-29: canlı yedekle yüklenen il sonradan Firestore'dan
// doğrulanınca liste, kullanıcı hareket etmeden / 2 dk geçmeden güncellenmeliydi.
test('useLiveLocation canlı yedekle yüklenen il Firestore ile yükseltilince listeyi kendiliğinden günceller', async () => {
  vi.useFakeTimers();
  vi.mocked(loadProvince).mockResolvedValue({
    stations: [{ id: 'uzak', coords: { latitude: 40.03, longitude: 30.03 } }] as Station[],
    source: 'live',
    degraded: true,
  });
  vi.mocked(loadProvinceFromCache).mockResolvedValue([
    { id: 'yakin', coords: { latitude: 40.001, longitude: 30.001 } },
    { id: 'uzak', coords: { latitude: 40.03, longitude: 30.03 } },
  ] as Station[]);

  const hook = await renderHook(() => useLiveLocation({ latitude: 40, longitude: 30 }), undefined);
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  expect(hook.result.nearestStations.map((n) => n.station.id)).toEqual(['uzak']);

  await act(async () => {
    await vi.advanceTimersByTimeAsync(3_000);
  });
  expect(hook.result.nearestStations.map((n) => n.station.id)).toEqual(['yakin', 'uzak']);
  await hook.unmount();
});

test('useLiveLocation retry() eşiği sıfırlayıp elle yeniden dener', async () => {
  vi.mocked(loadProvince)
    .mockRejectedValueOnce(new Error('fetch failed'))
    .mockResolvedValueOnce({
      stations: [{ id: 'yakin', coords: { latitude: 40.001, longitude: 30.001 } }] as Station[],
      source: 'cache',
    });

  const hook = await renderHook(() => useLiveLocation({ latitude: 40, longitude: 30 }), undefined);
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  expect(hook.result.error).toBeTruthy();

  await act(async () => {
    hook.result.retry();
    await Promise.resolve();
    await Promise.resolve();
  });

  expect(hook.result.error).toBeNull();
  expect(hook.result.nearestStations.map((n) => n.station.id)).toEqual(['yakin']);
  await hook.unmount();
});

test('useProvinceStations seçili il için depoyu yükler ve liste verir', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: [station], source: 'cache' });
  const hook = await renderHook(
    (sel: { province: string; districts: string[] } | null) => useProvinceStations(sel),
    { province: 'Ankara', districts: [] },
  );
  await act(async () => {
    await Promise.resolve();
  });
  expect(loadProvince).toHaveBeenCalledWith('Ankara');
  expect(hook.result.stations).toEqual([station]);
  await hook.unmount();
});

test('useProvinceStations seçim null ise boş döner, depoyu yüklemez', async () => {
  const hook = await renderHook(
    (sel: { province: string; districts: string[] } | null) => useProvinceStations(sel),
    null,
  );
  expect(hook.result.stations).toEqual([]);
  expect(loadProvince).not.toHaveBeenCalled();
  await hook.unmount();
});

/** Sakarya (Serdivan) içinde, ~100 m arayla iki istasyon. */
const sakaryaStations = [
  { id: 'a', coords: { latitude: 40.76, longitude: 30.34 } },
  { id: 'b', coords: { latitude: 40.7605, longitude: 30.3405 } },
] as Station[];

/** Verilen zoom'da, merkezde, 402 pt genişlikte çerçeve. */
function sakaryaCercevesi(zoom: number): MapViewport {
  const longitudeDelta = (402 * 360) / (256 * 2 ** zoom);
  return {
    region: { latitude: 40.76, longitude: 30.34, latitudeDelta: longitudeDelta, longitudeDelta },
    widthPt: 402,
  };
}

test('useMapStations zoom 10da iki yakın istasyonu tek kümede döner', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: sakaryaStations, source: 'cache' });
  const viewport = sakaryaCercevesi(10);
  const hook = await renderHook((v: MapViewport | null) => useMapStations(v), viewport);
  await act(async () => {
    await Promise.resolve();
  });
  expect(loadProvince).toHaveBeenCalledWith('Sakarya');
  expect(hook.result.scope).toBe('stations');
  const kume = hook.result.items.find((o) => o.kind === 'cluster');
  expect(kume && kume.kind === 'cluster' && kume.count).toBe(2);
  await hook.unmount();
});

test('useMapStations zoom 17de kümeleme yapmaz, iki ayrı istasyon döner', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: sakaryaStations, source: 'cache' });
  const viewport = sakaryaCercevesi(17);
  const hook = await renderHook((v: MapViewport | null) => useMapStations(v), viewport);
  await act(async () => {
    await Promise.resolve();
  });
  expect(hook.result.items.every((o) => o.kind === 'station')).toBe(true);
  expect(hook.result.items.map((o) => o.id).sort()).toEqual(['a', 'b']);
  await hook.unmount();
});

test('useMapStations source (rota koridoru) verilince tek sayı rozeti verir, il yüklemez', async () => {
  // Aynı iki yakın istasyon: il verisiyle zoom 10'da supercluster kümesiydi (yukarıdaki test).
  // Koridorda üst üste bindikleri için tek rozet, sayısı 2 (ayrıntı: stationClusters testleri).
  const viewport = sakaryaCercevesi(10);
  const hook = await renderHook(
    (v: MapViewport | null) => useMapStations(v, { source: sakaryaStations }),
    viewport,
  );
  expect(hook.result.items).toHaveLength(1);
  const [rozet] = hook.result.items;
  expect(rozet.kind === 'cluster' && rozet.count).toBe(2);
  expect(loadProvince).not.toHaveBeenCalled();
  await hook.unmount();
});

test('useMapStations source (rota koridoru) yakınlaşınca iki istasyonu da ayrı pin verir', async () => {
  const viewport = sakaryaCercevesi(17);
  const hook = await renderHook(
    (v: MapViewport | null) => useMapStations(v, { source: sakaryaStations }),
    viewport,
  );
  expect(hook.result.items.every((o) => o.kind === 'station')).toBe(true);
  expect(hook.result.items.map((o) => o.id).sort()).toEqual(['a', 'b']);
  await hook.unmount();
});

test('useMapStations mesafe filtresi: konumdan uzaktaki il istasyonları gizlenir, koridorda (source) uygulanmaz', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: sakaryaStations, source: 'cache' });
  // Konum ~50 km batıda (İzmit tarafı); istasyonlar Serdivan'da. Filtre 10 km.
  const uzakKonum = { latitude: 40.76, longitude: 29.75 };
  useStationFilters.getState().setMaxDistanceKm(10);
  try {
    const viewport = sakaryaCercevesi(17);
    const ilHook = await renderHook(
      (v: MapViewport | null) => useMapStations(v, { distanceOrigin: uzakKonum }),
      viewport,
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(ilHook.result.items).toHaveLength(0);
    await ilHook.unmount();

    // Aynı istasyonlar rota koridoru olarak: mesafe filtresi yok sayılır.
    const koridorHook = await renderHook(
      (v: MapViewport | null) =>
        useMapStations(v, { source: sakaryaStations, distanceOrigin: uzakKonum }),
      viewport,
    );
    expect(koridorHook.result.items.map((o) => o.id).sort()).toEqual(['a', 'b']);
    await koridorHook.unmount();

    // Konum yakındaysa il istasyonları görünür.
    const yakinHook = await renderHook(
      (v: MapViewport | null) =>
        useMapStations(v, { distanceOrigin: { latitude: 40.761, longitude: 30.341 } }),
      viewport,
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(yakinHook.result.items.map((o) => o.id).sort()).toEqual(['a', 'b']);
    await yakinHook.unmount();
  } finally {
    useStationFilters.getState().reset();
  }
});

test('useMapStations source (rota koridoru) listesini SÜZMEZ: çağıran filtreyi kendisi uygular', async () => {
  // Sürüşte eklenmiş duraklar filtreye takılsa da çizilmeli; süzme `passesRouteStationFilters`le
  // çağıranda (planlayıcı, NavScreen). Burada uygulansaydı durak pini kaybolurdu.
  useStationFilters.getState().setMinPowerKw(150);
  try {
    const hook = await renderHook(
      (v: MapViewport | null) => useMapStations(v, { source: sakaryaStations }),
      sakaryaCercevesi(17),
    );
    expect(hook.result.items.map((o) => o.id).sort()).toEqual(['a', 'b']);
    await hook.unmount();
  } finally {
    useStationFilters.getState().reset();
  }
});

test('useYakinIstasyonlar: filtre kapalıyken boş, il yüklenmez', async () => {
  const hook = await renderHook(
    (k: { latitude: number; longitude: number } | null) => useYakinIstasyonlar(k),
    { latitude: 40.76, longitude: 30.34 },
  );
  expect(hook.result.items).toEqual([]);
  expect(hook.result.loading).toBe(false);
  expect(loadProvince).not.toHaveBeenCalled();
  await hook.unmount();
});

test('useYakinIstasyonlar: km seçilince konumun ilini yükler, yarıçaptakileri yakından uzağa verir', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: sakaryaStations, source: 'cache' });
  useStationFilters.getState().setMaxDistanceKm(5);
  try {
    // a = (40.76, 30.34), b ~70 m kuzeydoğuda; konum a'nın ~10 m yanı.
    const hook = await renderHook(
      (k: { latitude: number; longitude: number } | null) => useYakinIstasyonlar(k),
      { latitude: 40.76, longitude: 30.3401 },
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(loadProvince).toHaveBeenCalledWith('Sakarya');
    expect(hook.result.items.map((x) => x.station.id)).toEqual(['a', 'b']);
    expect(hook.result.items[0].distanceM).toBeLessThan(hook.result.items[1].distanceM);
    expect(hook.result.loading).toBe(false);
    await hook.unmount();

    // Konum yoksa (izin yok) hiçbir şey yüklenmez, liste boş.
    vi.mocked(loadProvince).mockClear();
    const konumsuz = await renderHook(
      (k: { latitude: number; longitude: number } | null) => useYakinIstasyonlar(k),
      null,
    );
    expect(konumsuz.result.items).toEqual([]);
    expect(loadProvince).not.toHaveBeenCalled();
    await konumsuz.unmount();
  } finally {
    useStationFilters.getState().reset();
  }
});

test('useMapStations aynı iller içinde kaydırınca kümeleme indeksini yeniden kurmaz', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: sakaryaStations, source: 'cache' });
  const ilk = sakaryaCercevesi(12);
  const hook = await renderHook((v: MapViewport | null) => useMapStations(v), ilk);
  await act(async () => {
    await Promise.resolve();
  });
  const kurulum = vi.mocked(buildStationIndex).mock.calls.length;
  // Hafif kaydırma: yeni `region` nesnesi, aynı il (Sakarya) kümesi.
  await hook.rerender({ ...ilk, region: { ...ilk.region, latitude: 40.761 } });
  await hook.rerender({ ...ilk, region: { ...ilk.region, longitude: 30.341 } });
  expect(vi.mocked(buildStationIndex).mock.calls.length).toBe(kurulum);
  await hook.unmount();
});

test('useMapStations statusOnly: pin/küme hesaplamaz ama durum aynı', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: sakaryaStations, source: 'cache' });
  const cerceve = sakaryaCercevesi(12);
  vi.mocked(buildStationIndex).mockClear();
  const hook = await renderHook(
    (v: MapViewport | null) => useMapStations(v, { statusOnly: true }),
    cerceve,
  );
  await act(async () => {
    await Promise.resolve();
  });
  expect(hook.result.items).toEqual([]);
  expect(hook.result.scope).toBe('stations');
  expect(hook.result.loading).toBe(false);
  // Boş havuzla bile kurulmuyor olmalı ya da yalnız boş diziyle kuruluyor.
  for (const [liste] of vi.mocked(buildStationIndex).mock.calls) expect(liste).toHaveLength(0);
  await hook.unmount();
});

test('useUnifiedSearch: searchPlaces 350 ms sonra döner, loading kapanır, charging yer gelmez, il yüklenir', async () => {
  vi.useFakeTimers();
  vi.mocked(loadProvince).mockResolvedValue({ stations: [], source: 'cache' });
  const near = { latitude: 40.76, longitude: 30.34 };
  const yerler = [
    { id: 'sehir', name: 'Sakarya', address: '', coords: near, kind: 'city' },
    { id: 'sarj', name: 'Sakarya Şarj', address: '', coords: near, kind: 'charging' },
  ] as Awaited<ReturnType<typeof searchPlaces>>;
  const bekleyen = deferred<typeof yerler>();
  vi.mocked(searchPlaces).mockReturnValue(bekleyen.promise);

  const hook = await renderHook(
    ({ query, near: n }: { query: string; near: typeof near | null }) => useUnifiedSearch(query, n),
    { query: 'sakarya', near },
  );
  expect(hook.result.loading).toBe(true);
  expect(loadProvince).toHaveBeenCalledWith('Sakarya');

  await act(async () => {
    await vi.advanceTimersByTimeAsync(350);
  });
  bekleyen.resolve(yerler);
  await act(async () => {
    await Promise.resolve();
  });

  expect(hook.result.loading).toBe(false);
  expect(hook.result.sections.places.map((p) => p.id)).toEqual(['place:sehir']);
  await hook.unmount();
});
