import { afterEach, expect, test, vi } from 'vitest';
import { renderHook } from './helpers';
import { useNavGuide } from '@/hooks/useNavGuide';
import { useLocation } from '@/hooks/useLocation';
import { findStationsAlongRoute } from '@/services/routeStations';
import { cumulativeAlong, projectOntoPolyline, projectOntoPolylineNear } from '@/utils/geo';
import { progressOnRoute, routeMetrics } from '@/utils/navGuide';
import type { Coords, Route, RouteStep } from '@/types';

vi.mock('@/hooks/useLocation', () => ({ useLocation: vi.fn() }));
vi.mock('@/hooks/useCompassHeading', () => ({ useCompassHeading: vi.fn(() => null) }));
vi.mock('@/services/routeStations', () => ({ findStationsAlongRoute: vi.fn() }));

afterEach(() => vi.resetAllMocks());

/**
 * ÇIKMAZ YAN YOL: ana yoldan (J) kuzeye ~445 m'lik bir yan yola girilip (S ucu)
 * AYNI yoldan geri dönülüyor, sonra ana yola devam. OSRM bir durağı böyle
 * üretir (benzin istasyonu otoparkı): gidiş ve dönüş geometrisi birebir aynı.
 */
const P0: Coords = { latitude: 40, longitude: 30.0 };
const J: Coords = { latitude: 40, longitude: 30.01 };
const S: Coords = { latitude: 40.004, longitude: 30.01 };
const E: Coords = { latitude: 40, longitude: 30.02 };
const yanYol = [P0, J, S, J, E];
const kum = cumulativeAlong(yanYol);
const ucIlerleme = kum[2]; // S: yan yolun ucu (duraktaki dönüş noktası)

/** Yan yolun ORTASI: hem gidişte hem dönüşte buradan geçilir. */
const ORTA: Coords = { latitude: 40.002, longitude: 30.01 };

test('ipucu yok → eskisi gibi: eşitlikte İLK (gidiş) segment', () => {
  const ipucsuz = projectOntoPolylineNear(ORTA, yanYol, kum, null);
  const eski = projectOntoPolyline(ORTA, yanYol, kum);
  expect(ipucsuz.progressMeters).toBeCloseTo(eski.progressMeters, 6);
  expect(ipucsuz.progressMeters).toBeLessThan(ucIlerleme);
});

test('ipucu gidişte → yan yolun ortasında GİDİŞ ilerlemesi kalır', () => {
  const p = projectOntoPolylineNear(ORTA, yanYol, kum, kum[1] + 150);
  expect(p.progressMeters).toBeLessThan(ucIlerleme);
});

test('ipucu uçtan sonra → aynı noktada DÖNÜŞ ilerlemesi (uç geçildi)', () => {
  const p = projectOntoPolylineNear(ORTA, yanYol, kum, ucIlerleme + 5);
  expect(p.progressMeters).toBeGreaterThan(ucIlerleme);
  // Dönüşün ortası: uçtan ~222 m sonra.
  expect(p.progressMeters).toBeCloseTo(ucIlerleme + (ucIlerleme - kum[1]) / 2, -1);
});

test('yan yolun ucunda dönüş: ilerleme gidişten dönüşe KESİNTİSİZ geçer, geri sıçramaz', () => {
  // Yan yolu gidiş + dönüş boyunca 20 m'lik adımlarla sür; her okuma bir öncekinin
  // ilerlemesini ipucu alır (hook'un yaptığı gibi).
  let ipucu: number | null = null;
  let onceki = -Infinity;
  const enlemAdimi = 20 / 111_320;
  const adimlar: number[] = [];
  for (let lat = 40; lat < 40.004; lat += enlemAdimi) adimlar.push(lat); // gidiş
  for (let lat = 40.004; lat >= 40; lat -= enlemAdimi) adimlar.push(lat); // dönüş
  for (const lat of adimlar) {
    const p = projectOntoPolylineNear({ latitude: lat, longitude: 30.01 }, yanYol, kum, ipucu);
    // Geriye en fazla birkaç metre (GPS/ölçek gürültüsü); asla yüzlerce metre değil.
    expect(p.progressMeters).toBeGreaterThanOrEqual(onceki - 1);
    onceki = p.progressMeters;
    ipucu = p.progressMeters;
  }
  // Sonunda dönüş bacağının sonuna (J'ye) yaklaştı.
  expect(onceki).toBeGreaterThan(kum[3] - 30);
});

test('ipucu çok uzak ama aday tek (ışınlanma / yeniden hesap / tünel çıkışı) → ipucu yok sayılır', () => {
  // E'ye yakın bir nokta: tek aday var. İpucu rotanın başını gösterse de E'de çıkar.
  const noktaE: Coords = { latitude: 40, longitude: 30.0195 };
  const p = projectOntoPolylineNear(noktaE, yanYol, kum, 10);
  expect(p.progressMeters).toBeGreaterThan(kum[3]);
  expect(p.progressMeters).toBeCloseTo(projectOntoPolyline(noktaE, yanYol, kum).progressMeters, 6);
});

test('perpendicularMeters en yakın segmente göredir (sapma kararı değişmez)', () => {
  const yanda: Coords = { latitude: 40.002, longitude: 30.0101 }; // yan yoldan ~85 m doğuda
  const yeni = projectOntoPolylineNear(yanda, yanYol, kum, ucIlerleme + 5);
  const eski = projectOntoPolyline(yanda, yanYol, kum);
  expect(yeni.perpendicularMeters).toBeCloseTo(eski.perpendicularMeters, 6);
});

// ─────────────────────────── navGuide + hook ───────────────────────────

const adim = (
  type: string,
  name: string,
  distanceMeters: number,
  modifier?: string,
): RouteStep => ({
  maneuver: { type, modifier, location: { latitude: 40, longitude: 30 } },
  name,
  distanceMeters,
  durationSeconds: 1,
});

/** Yan yoldaki durak: bacak 0 yan yolun ucunda biter (`arrive`), bacak 1 aynı yoldan döner. */
const durakliRota: Route = {
  id: 'yan-yol',
  points: yanYol,
  encodedPolyline: 'x',
  distanceMeters: kum[4],
  durationSeconds: 600,
  steps: [
    adim('depart', 'Ana Yol', kum[1] + 1),
    adim('turn', 'Yan Yol', ucIlerleme - kum[1], 'left'),
    adim('arrive', 'Yan Yol', 0, 'right'), // ara durak: yan yolun ucu
    adim('depart', 'Yan Yol', 0),
    adim('turn', 'Ana Yol', kum[3] - ucIlerleme, 'right'),
    adim('turn', 'Çıkış', kum[4] - kum[3], 'left'),
    adim('arrive', '', 0),
  ],
};

test('progressOnRoute ipucu alır: dönüş bacağında ilerleme gidiş bacağına SIÇRAMAZ', () => {
  const m = routeMetrics(durakliRota);
  const gidis = progressOnRoute(durakliRota, ORTA, m, null);
  const donus = progressOnRoute(durakliRota, ORTA, m, ucIlerleme + 5);
  expect(gidis.progressMeters).toBeLessThan(donus.progressMeters);
});

test('hook: yan yoldaki durağa gidip dönerken banner durağı gösterir, dönüşte çıkış manevrasına geçer', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  const konumAyarla = (coords: Coords) =>
    vi.mocked(useLocation).mockReturnValue({
      coords,
      heading: 0,
      speed: 10,
      status: 'granted',
      live: true,
      error: null,
      canAskAgain: true,
      request: vi.fn(),
      refresh: vi.fn(),
    } as never);

  konumAyarla({ latitude: 40, longitude: 30.0 });
  const hook = await renderHook(() => useNavGuide(durakliRota, undefined, false), undefined);

  const gor = async (coords: Coords) => {
    konumAyarla(coords);
    await hook.rerender(undefined);
    return hook.result;
  };

  // Ana yolda J'ye, oradan yan yola gir.
  await gor({ latitude: 40, longitude: 30.009 });
  await gor({ latitude: 40.0005, longitude: 30.01 });
  // Yan yolun ortasından DUR'a (S) doğru: ilerleme gidiş bacağında olmalı.
  const gidisOrta = await gor({ latitude: 40.002, longitude: 30.01 });
  expect(gidisOrta.nextManeuver?.type).toBe('arrive');
  const durakYakin = await gor({ latitude: 40.0035, longitude: 30.01 });
  expect(durakYakin.nextManeuver?.type).toBe('arrive');
  expect(durakYakin.nextManeuver!.distanceMeters).toBeLessThan(80);

  // Durak (uç) ve dönüş: yan yolun ortasından geri geçerken ilerleme dönüş bacağında kalır.
  await gor({ latitude: 40.004, longitude: 30.01 });
  const donusOrta = await gor({ latitude: 40.002, longitude: 30.01 });
  expect(donusOrta.progressMeters).toBeGreaterThan(ucIlerleme);
  expect(donusOrta.nextManeuver?.type).not.toBe('arrive');
  // Dönüş bacağının ortası: sıradaki manevra J'deki "Çıkış" dönüşü, ~222 m ileride.
  expect(donusOrta.nextManeuver?.streetName).toBe('Çıkış');
  expect(donusOrta.nextManeuver!.distanceMeters).toBeGreaterThan(150);
  expect(donusOrta.nextManeuver!.distanceMeters).toBeLessThan(300);

  await hook.unmount();
});
