import { act } from 'react-test-renderer';
import { afterEach, expect, test, vi } from 'vitest';
import { deferred, renderHook } from './helpers';
import { useNavGuide } from '@/hooks/useNavGuide';
import { useCompassHeading } from '@/hooks/useCompassHeading';
import { useLocation } from '@/hooks/useLocation';
import { findStationsAlongRoute } from '@/services/routeStations';
import type { Route, RouteStation } from '@/types';

vi.mock('@/hooks/useLocation', () => ({ useLocation: vi.fn() }));
vi.mock('@/hooks/useCompassHeading', () => ({ useCompassHeading: vi.fn(() => null) }));
vi.mock('@/services/routeStations', () => ({ findStationsAlongRoute: vi.fn() }));

const rota: Route = {
  id: 'r',
  points: [
    { latitude: 40, longitude: 30.0 },
    { latitude: 40, longitude: 31.0 },
  ],
  encodedPolyline: 'x',
  distanceMeters: 85000,
  durationSeconds: 3600,
  steps: [
    {
      maneuver: { type: 'depart', location: { latitude: 40, longitude: 30 } },
      name: 'A',
      distanceMeters: 42000,
      durationSeconds: 1800,
    },
    {
      maneuver: { type: 'turn', modifier: 'right', location: { latitude: 40, longitude: 30.5 } },
      name: 'B',
      distanceMeters: 43000,
      durationSeconds: 1800,
    },
    {
      maneuver: { type: 'arrive', location: { latitude: 40, longitude: 31 } },
      name: '',
      distanceMeters: 0,
      durationSeconds: 0,
    },
  ],
};

const konum = (
  o: Partial<{
    coords: unknown;
    heading: number | null;
    speed: number | null;
    status: 'checking' | 'granted' | 'denied';
  }>,
) => ({
  coords: 'coords' in o ? o.coords : { latitude: 40, longitude: 30.01 },
  heading: o.heading ?? 90,
  speed: o.speed ?? null,
  status: o.status ?? 'granted',
  live: true,
  error: null,
  canAskAgain: true,
  request: vi.fn(),
  refresh: vi.fn(),
});

afterEach(() => vi.resetAllMocks());

test('rota başındaki konum → phase guiding, sıradaki manevra B', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(hook.result.phase).toBe('guiding');
  expect(hook.result.nextManeuver?.streetName).toBe('B');
  // Rotadayken yön ROTANIN gittiği yön (doğu ≈ 90°), konum okumasının `heading` alanından değil.
  expect(hook.result.heading).toBeCloseTo(90, 0);
  await hook.unmount();
});

test('rotadayken (guiding) kamera yönü rotadan gelir: pusula ve GPS yönü ne derse desin', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useCompassHeading).mockReturnValue(200);

  // Duruyor ve pusula telefonun baktığı yönü (200°) söylüyor: araçta ilgisiz.
  // Harita GİDİLECEK yöne (rota doğuya gidiyor, ≈90°) dönmeli.
  vi.mocked(useLocation).mockReturnValue(konum({ heading: 45 }) as never);
  const duran = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(duran.result.phase).toBe('guiding');
  expect(duran.result.heading).toBeCloseTo(90, 0);
  await duran.unmount();

  // Hareket halinde de aynı: rota geometrisi GPS gidiş yönünden kararlı.
  vi.mocked(useLocation).mockReturnValue(konum({ heading: 45, speed: 10 }) as never);
  const suren = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(suren.result.heading).toBeCloseTo(90, 0);
  await suren.unmount();
});

test('varışta (arrived) kamera rotanın yönünde kalır, pusulaya sallanmaz', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useCompassHeading).mockReturnValue(200);
  const varis = { latitude: 40, longitude: 30.9999 };

  vi.mocked(useLocation).mockReturnValue(konum({ coords: varis, heading: 45 }) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(hook.result.phase).toBe('arrived');
  expect(hook.result.heading).toBeCloseTo(90, 0);
  await hook.unmount();
});

test('rotadayken hareketli araç rotaya TERS gidiyorsa GPS gidiş yönü kazanır', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useCompassHeading).mockReturnValue(null);
  vi.mocked(useLocation).mockReturnValue(konum({ heading: 270, speed: 10 }) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(hook.result.phase).toBe('guiding');
  expect(hook.result.heading).toBe(270);
  await hook.unmount();
});

// "Rotaya git" bağlantısı: rotanın ~100 m güneyinde duruyoruz; pusula 200° diyor ama
// gidilecek yer (rotadaki en yakın nokta) KUZEYDE. Harita pusulaya değil oraya dönmeli.
test('rotaya git aşamasında dururken kamera rotadaki en yakın noktaya döner (pusulaya değil)', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useCompassHeading).mockReturnValue(200);
  vi.mocked(useLocation).mockReturnValue(
    konum({ coords: { latitude: 39.9991, longitude: 30.0 }, heading: 45 }) as never,
  );
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(hook.result.phase).toBe('toRoute');
  expect(hook.result.heading).toBeCloseTo(0, 0);
  await hook.unmount();
});

test('hedefe çok yakın konum → phase arrived, nextManeuver null', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(
    konum({ coords: { latitude: 40, longitude: 30.9999 } }) as never,
  );
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(hook.result.phase).toBe('arrived');
  expect(hook.result.nextManeuver).toBeNull();
  await hook.unmount();
});

test('stationsVisible false olsa da istasyonlar bir kez yükleniyor', async () => {
  // Çekmece kapalıyken de haritada pin ve tutamaçta "N istasyon önünde"
  // gösteriliyor; liste görünürlüğü yalnız 30 sn'lik tazelemeyi kapatıyor.
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(findStationsAlongRoute).toHaveBeenCalledTimes(1);
  await hook.unmount();
});

test('çekmece açılıp kapanmak yeni istek atmaz', async () => {
  // `stationsVisible` yalnız 30 sn'lik tazelemeyi açıp kapatıyor; istek
  // effect'inin bağımlılığı DEĞİL. Aksi hâlde her açma/kapama bir OSRM
  // `/table` çağrısı ve tutamaçta "aranıyor…" titremesi olurdu.
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const hook = await renderHook(
    (acik: boolean) => useNavGuide(rota, undefined, acik),
    false as boolean,
  );
  expect(findStationsAlongRoute).toHaveBeenCalledTimes(1);
  await hook.rerender(true);
  await hook.rerender(false);
  expect(findStationsAlongRoute).toHaveBeenCalledTimes(1);
  await hook.unmount();
});

test('tek sapma okuması phase değiştirmez (sönümleme)', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(
    konum({ coords: { latitude: 40.01, longitude: 30.5 } }) as never,
  ); // ~1.1 km dik
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  // İlk okumada henüz offRoute değil (sönümleme penceresi dolmadı).
  expect(hook.result.phase).toBe('guiding');
  await hook.unmount();
});

test('hasFix: coords varken true, yokken false', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const varFix = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(varFix.result.hasFix).toBe(true);
  await varFix.unmount();

  vi.mocked(useLocation).mockReturnValue(konum({ coords: null }) as never);
  const yokFix = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(yokFix.result.hasFix).toBe(false);
  await yokFix.unmount();
});

test('locationStatus: useLocation().status ı yansıtır', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({ coords: null, status: 'denied' }) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(hook.result.locationStatus).toBe('denied');
  await hook.unmount();
});

test('stationsLoading: istek sürerken true, çözülünce false', async () => {
  const bekleyen = deferred<RouteStation[]>();
  vi.mocked(findStationsAlongRoute).mockReturnValue(bekleyen.promise);
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, true), undefined);
  expect(hook.result.stationsLoading).toBe(true);
  await act(async () => {
    bekleyen.resolve([]);
    await bekleyen.promise;
  });
  expect(hook.result.stationsLoading).toBe(false);
  await hook.unmount();
});

// 40. enlemde 1° boylam ≈ 85 km; 80 m dik ≈ 0,00072° enlem.
const SEKSEN_M_DIK = { latitude: 40.00072, longitude: 30.01 };

test('rotaya hiç oturmadan yakında (otopark/orman yolu) → toRoute; sönümleme dolsa da offRoute değil', async () => {
  vi.useFakeTimers();
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({ coords: SEKSEN_M_DIK }) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(hook.result.phase).toBe('toRoute');
  expect(hook.result.offsetMeters).toBeGreaterThan(60);
  expect(hook.result.offsetMeters).toBeLessThan(100);
  expect(hook.result.nextManeuver).toBeNull();
  await act(async () => {
    vi.advanceTimersByTime(6000);
  });
  expect(hook.result.phase).toBe('toRoute');
  await hook.unmount();
  vi.useRealTimers();
});

test('rotaya oturduktan sonra 80 m sapma → sönümleme sonrası offRoute', async () => {
  vi.useFakeTimers();
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), 0);
  expect(hook.result.phase).toBe('guiding');
  vi.mocked(useLocation).mockReturnValue(konum({ coords: SEKSEN_M_DIK }) as never);
  await hook.rerender(1);
  expect(hook.result.phase).toBe('guiding');
  await act(async () => {
    vi.advanceTimersByTime(6000);
  });
  expect(hook.result.phase).toBe('offRoute');
  await hook.unmount();
  vi.useRealTimers();
});

test('rotaya uzak (>300 m) başlangıç → toRoute değil, sönümleme sonrası offRoute', async () => {
  vi.useFakeTimers();
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(
    konum({ coords: { latitude: 40.01, longitude: 30.5 } }) as never,
  ); // ~1,1 km dik
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  await act(async () => {
    vi.advanceTimersByTime(6000);
  });
  expect(hook.result.phase).toBe('offRoute');
  await hook.unmount();
  vi.useRealTimers();
});

// --- Konumdan başlamayan rota (Yol Tarifi'nde başlangıç elle seçildi: Avcılar → İzmit) ---

/** Rotanın son noktasına boylamca yakın ama ~55 km kuzeyde: başka şehirde duran kullanıcı. */
const UZAKTA_SONA_YAKIN = { latitude: 40.5, longitude: 30.99 };

test('konumdan başlamayan rota + rotadan çok uzak → toRoute kalır, sönümleme dolsa da offRoute (yeniden hesap) olmaz', async () => {
  vi.useFakeTimers();
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(
    konum({ coords: { latitude: 40.5, longitude: 30.5 } }) as never,
  ); // ~55 km dik
  const hook = await renderHook(() => useNavGuide(rota, undefined, false, false), undefined);
  expect(hook.result.phase).toBe('toRoute');
  expect(hook.result.offsetMeters).toBeGreaterThan(50_000);
  await act(async () => {
    vi.advanceTimersByTime(20_000);
  });
  expect(hook.result.phase).toBe('toRoute');
  await hook.unmount();
  vi.useRealTimers();
});

test('konumdan başlayan rotada (varsayılan) aynı uzaklık hâlâ offRoute — eski davranış korunur', async () => {
  vi.useFakeTimers();
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(
    konum({ coords: { latitude: 40.5, longitude: 30.5 } }) as never,
  );
  const hook = await renderHook(() => useNavGuide(rota, undefined, false, true), undefined);
  await act(async () => {
    vi.advanceTimersByTime(6000);
  });
  expect(hook.result.phase).toBe('offRoute');
  await hook.unmount();
  vi.useRealTimers();
});

test('konumdan başlamayan rotada kullanıcı rotaya OTURDUKTAN sonra sapınca offRoute olur', async () => {
  vi.useFakeTimers();
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(
    konum({ coords: { latitude: 40.5, longitude: 30.5 } }) as never,
  );
  const hook = await renderHook(() => useNavGuide(rota, undefined, false, false), 0);
  expect(hook.result.phase).toBe('toRoute');
  vi.mocked(useLocation).mockReturnValue(konum({}) as never); // rotanın üstüne geldi
  await hook.rerender(1);
  expect(hook.result.phase).toBe('guiding');
  vi.mocked(useLocation).mockReturnValue(konum({ coords: SEKSEN_M_DIK }) as never);
  await hook.rerender(2);
  await act(async () => {
    vi.advanceTimersByTime(6000);
  });
  expect(hook.result.phase).toBe('offRoute');
  await hook.unmount();
  vi.useRealTimers();
});

test('rotadan çok uzaktaki konum rotanın son noktasına oturunca "Vardınız" DEMEZ', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({ coords: UZAKTA_SONA_YAKIN }) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false, false), undefined);
  expect(hook.result.phase).not.toBe('arrived');
  await hook.unmount();
});

test('hedefe fiilen yaklaşınca (≤ 40 m) varış, rota nasıl başlamış olursa olsun', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(
    konum({ coords: { latitude: 40, longitude: 30.9997 } }) as never,
  );
  const hook = await renderHook(() => useNavGuide(rota, undefined, false, false), undefined);
  expect(hook.result.phase).toBe('arrived');
  await hook.unmount();
});

test('toRoute + rotadan çok uzak: kalan yol rotanın TAMAMI, ilerleme 0, oturan nokta rotanın başı', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({ coords: UZAKTA_SONA_YAKIN }) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false, false), undefined);
  expect(hook.result.phase).toBe('toRoute');
  expect(hook.result.progressMeters).toBe(0);
  expect(hook.result.snapped).toEqual(rota.points[0]);
  // Eskiden rotanın son noktasına oturup "kalan 0 m" yazıyordu.
  expect(hook.result.remainingMeters).toBeGreaterThan(80_000);
  await hook.unmount();
});
