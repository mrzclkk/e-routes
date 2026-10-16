import { expect, test, vi } from 'vitest';
import { fetchJson } from '@/services/http';
import { computeRoutes } from '@/services/routing';

vi.mock('@/config/env', () => ({ env: { osrmUrl: 'https://osrm.test' } }));
vi.mock('@/services/http', () => ({ fetchJson: vi.fn() }));

// Google'ın yayınladığı örnek polyline (3 nokta).
const GEOM = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';

const step = (name: string, dist: number, dur: number) => ({
  maneuver: { type: 'turn', modifier: 'right', location: [30.1, 40.1] },
  name,
  distance: dist,
  duration: dur,
});

const okBody = (routes: unknown[]) => ({
  ok: true,
  status: 200,
  body: { code: 'Ok', routes },
});

test('OSRM /route: alternatifleri gerçek süreye göre sıralar, id yeniden verilir', async () => {
  vi.mocked(fetchJson).mockResolvedValue(
    okBody([
      { geometry: GEOM, distance: 100, duration: 400, legs: [{ steps: [] }] },
      { geometry: GEOM, distance: 200, duration: 300, legs: [{ steps: [] }] },
    ]),
  );
  const p = { latitude: 41, longitude: 29 };
  const q = { latitude: 39, longitude: 32 };
  const routes = await computeRoutes(p, q);
  expect(routes.map((r) => r.durationSeconds)).toEqual([300, 400]);
  expect(routes.map((r) => r.id)).toEqual(['route-0', 'route-1']);
  expect(routes[0].points.length).toBeGreaterThanOrEqual(2);
  expect(routes[0].encodedPolyline).toBe(GEOM);
});

test('waypoints verilince ARADA sıralanır ve alternatives=false gönderilir', async () => {
  const mock = vi
    .mocked(fetchJson)
    .mockResolvedValue(
      okBody([{ geometry: GEOM, distance: 100, duration: 100, legs: [{ steps: [] }] }]),
    );
  await computeRoutes({ latitude: 41, longitude: 29 }, { latitude: 39, longitude: 32 }, [
    { latitude: 40, longitude: 30 },
  ]);
  const url = mock.mock.calls[0][0] as string;
  // origin ; waypoint ; destination -- sırayla, OSRM'in beklediği lon,lat.
  expect(url).toContain('/route/v1/driving/29,41;30,40;32,39');
  expect(url).toContain('alternatives=false');
});

test('lon,lat sırası + steps=true + geometries=polyline; Google başlık yok', async () => {
  const mock = vi
    .mocked(fetchJson)
    .mockResolvedValue(
      okBody([{ geometry: GEOM, distance: 100, duration: 100, legs: [{ steps: [] }] }]),
    );
  await computeRoutes({ latitude: 41, longitude: 29 }, { latitude: 39, longitude: 32 });
  const url = mock.mock.calls[0][0] as string;
  expect(url).toContain('/route/v1/driving/29,41;32,39');
  expect(url).toContain('alternatives=3');
  expect(url).toContain('steps=true');
  expect(url).toContain('geometries=polyline');
  expect(url).toContain('overview=full');
  const init = mock.mock.calls[0][1] as RequestInit | undefined;
  const headers = JSON.stringify(init?.headers ?? {});
  expect(headers).not.toMatch(/goog/i);
});

test('legs içindeki bütün steps düzleştirilir, maneuver.location çevrilir', async () => {
  vi.mocked(fetchJson).mockResolvedValue(
    okBody([
      {
        geometry: GEOM,
        distance: 100,
        duration: 100,
        legs: [
          { steps: [step('A Sk.', 40, 5), step('B Cd.', 60, 8)] },
          { steps: [step('C Blv.', 30, 4)] },
        ],
      },
    ]),
  );
  const routes = await computeRoutes(
    { latitude: 41, longitude: 29 },
    { latitude: 39, longitude: 32 },
  );
  expect(routes[0].steps.map((s) => s.name)).toEqual(['A Sk.', 'B Cd.', 'C Blv.']);
  expect(routes[0].steps[0].maneuver.location).toEqual({ latitude: 40.1, longitude: 30.1 });
  expect(routes[0].steps[0].distanceMeters).toBe(40);
});

test('code: NoRoute (HTTP 200) → sürülebilir rota yok mesajı', async () => {
  vi.mocked(fetchJson).mockResolvedValue({ ok: true, status: 200, body: { code: 'NoRoute' } });
  await expect(
    computeRoutes({ latitude: 41, longitude: 29 }, { latitude: 39, longitude: 32 }),
  ).rejects.toThrow(/sürülebilir bir rota/);
});

test('code: NoSegment → yola oturmuyor mesajı', async () => {
  vi.mocked(fetchJson).mockResolvedValue({ ok: true, status: 200, body: { code: 'NoSegment' } });
  await expect(
    computeRoutes({ latitude: 41, longitude: 29 }, { latitude: 39, longitude: 32 }),
  ).rejects.toThrow(/yola oturmuyor/);
});

test('HTTP 503 → bağlantı mesajı', async () => {
  vi.mocked(fetchJson).mockResolvedValue({ ok: false, status: 503, body: {} });
  await expect(
    computeRoutes({ latitude: 41, longitude: 29 }, { latitude: 39, longitude: 32 }),
  ).rejects.toThrow(/bağlantını kontrol/);
});

test('code: Ok ama routes boş → sürülebilir rota yok', async () => {
  vi.mocked(fetchJson).mockResolvedValue(okBody([]));
  await expect(
    computeRoutes({ latitude: 41, longitude: 29 }, { latitude: 39, longitude: 32 }),
  ).rejects.toThrow(/sürülebilir bir rota/);
});

test('geometrisi çözülemeyen rota atlanır, geçerli olan kalır', async () => {
  vi.mocked(fetchJson).mockResolvedValue(
    okBody([
      { geometry: '_', distance: 100, duration: 50, legs: [{ steps: [] }] },
      { geometry: GEOM, distance: 200, duration: 400, legs: [{ steps: [] }] },
    ]),
  );
  const routes = await computeRoutes(
    { latitude: 41, longitude: 29 },
    { latitude: 39, longitude: 32 },
  );
  expect(routes.map((r) => r.durationSeconds)).toEqual([400]);
});

test('ağ hatasında tek kez yeniden dener; OSRM cevabı (NoRoute) tekrarlanmaz', async () => {
  const mock = vi.mocked(fetchJson);
  mock.mockReset();
  mock
    .mockRejectedValueOnce(new TypeError('Network request failed'))
    .mockResolvedValueOnce(
      okBody([{ geometry: GEOM, distance: 100, duration: 100, legs: [{ steps: [] }] }]),
    );
  const p = { latitude: 41, longitude: 29 };
  const q = { latitude: 39, longitude: 32 };
  const routes = await computeRoutes(p, q);
  expect(routes).toHaveLength(1);
  expect(mock).toHaveBeenCalledTimes(2);

  mock.mockReset();
  mock.mockResolvedValue({ ok: true, status: 200, body: { code: 'NoRoute', routes: [] } });
  await expect(computeRoutes(p, q)).rejects.toThrow();
  expect(mock).toHaveBeenCalledTimes(1);
});

// Konut sokağı 25 km/s (6,94 m/s); ana cadde 40 km/s ortalama (ışıklar dahil, 11,1 m/s).
const sokak = (name: string, m: number) => step(name, m, m / 6.94);
const cadde = (name: string, m: number) => step(name, m, m / 11.1);
const SOKAK_SURE = 2600 / 6.94; // 374,6 sn

const ayni = { latitude: 41, longitude: 29 };
const hedef = { latitude: 39, longitude: 32 };

test('ana yol önceliği: en hızlı arayol ağırlıklıysa makul ana yol alternatifi İŞARETLENİR', async () => {
  vi.mocked(fetchJson).mockResolvedValue(
    okBody([
      // En hızlı: 2,6 km, hepsi sokak.
      {
        geometry: GEOM,
        distance: 2600,
        duration: SOKAK_SURE,
        legs: [{ steps: [sokak('182. Sokak', 2600)] }],
      },
      // Alternatif: 3,3 km ana cadde, %8 daha yavaş.
      {
        geometry: GEOM,
        distance: 3300,
        duration: SOKAK_SURE * 1.08,
        legs: [{ steps: [cadde('Çark Caddesi', 3300)] }],
      },
    ]),
  );
  const [hizli, ana] = await computeRoutes(ayni, hedef);
  // Sıra süreye göre: route-0 = en hızlı sözleşmesi bozulmaz.
  expect(hizli.id).toBe('route-0');
  expect(hizli.durationSeconds).toBeLessThan(ana.durationSeconds);
  expect(hizli.arayolMetre).toBe(2600);
  expect(ana.arayolMetre).toBe(0);
  expect(hizli.anaYolOnerisi).toBeUndefined();
  expect(ana.anaYolOnerisi).toBe(true);
});

test('ana yol önceliği: iki rota da ana yolsa hiçbiri işaretlenmez', async () => {
  vi.mocked(fetchJson).mockResolvedValue(
    okBody([
      { geometry: GEOM, distance: 3000, duration: 270, legs: [{ steps: [cadde('A Cd.', 3000)] }] },
      { geometry: GEOM, distance: 3300, duration: 297, legs: [{ steps: [cadde('B Cd.', 3300)] }] },
    ]),
  );
  const routes = await computeRoutes(ayni, hedef);
  expect(routes.some((r) => r.anaYolOnerisi)).toBe(false);
});

test('ana yol önceliği: ana yol alternatifi çok daha yavaşsa (süre sınırı) işaretlenmez', async () => {
  vi.mocked(fetchJson).mockResolvedValue(
    okBody([
      {
        geometry: GEOM,
        distance: 2600,
        duration: SOKAK_SURE,
        legs: [{ steps: [sokak('182. Sokak', 2600)] }],
      },
      {
        geometry: GEOM,
        distance: 4500,
        duration: SOKAK_SURE * 1.8,
        legs: [{ steps: [cadde('Çark Caddesi', 4500)] }],
      },
    ]),
  );
  const routes = await computeRoutes(ayni, hedef);
  expect(routes.some((r) => r.anaYolOnerisi)).toBe(false);
});

test('ana yol önceliği: tek rota (ya da ara duraklı istek) işaretlenmez', async () => {
  vi.mocked(fetchJson).mockResolvedValue(
    okBody([
      {
        geometry: GEOM,
        distance: 2600,
        duration: SOKAK_SURE,
        legs: [{ steps: [sokak('182. Sokak', 2600)] }],
      },
    ]),
  );
  const routes = await computeRoutes(ayni, hedef, [{ latitude: 40, longitude: 30 }]);
  expect(routes).toHaveLength(1);
  expect(routes[0].anaYolOnerisi).toBeUndefined();
  expect(routes[0].arayolMetre).toBe(2600);
});
