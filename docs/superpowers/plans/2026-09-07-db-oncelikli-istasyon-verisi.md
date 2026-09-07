# DB Öncelikli İstasyon Verisi — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** İstasyon verisini uygulamanın her yerinde (harita, İstasyonlar listesi, en yakın çekmecesi, rota koridoru) canlı TomTom aramasından değil, `provinceStations/{il}` Firestore önbelleğinden bellek deposuyla okumak — böylece harita kaydırma gecikmesi biter ve il/ilçe listesi Türkiye'nin tamamını kapsar.

**Architecture:** Yeni bir `stationRepository` (il belgesini bir kez okur, yoksa canlı ızgaraya düşer) + `stationStore` (Zustand, il başına önbellek, oturum boyunca) katmanı. Ekranların hook'ları (`useAreaStations`, `useLiveLocation`, `useRouteStations`, `useProvinceStations`) bu depodan okuyup istemcide (viewport / 5 km / koridor / il-ilçe) süzüyor. `provinceForPoint` + yeni `provincesForBounds` / `provincesForPolyline` saf yardımcıları hangi il(ler)in yükleneceğini söylüyor. Canlı TomTom/OCM yalnızca taranmamış il yedeği ve canlı doluluk için kalıyor.

**Tech Stack:** React Native + Expo SDK 57, TypeScript, Zustand, Firebase JS SDK v12 (`firebase/firestore`), Vitest + react-test-renderer.

**Spec:** [`docs/superpowers/specs/2026-09-07-db-oncelikli-istasyon-verisi-tasarim.md`](../specs/2026-09-07-db-oncelikli-istasyon-verisi-tasarim.md)

## Global Constraints

- **Sürüm yükseltme yok.** RN 0.86.3 / React 19.2.3 / TS 6.0.3 — Expo SDK 57 matrisinden. Yeni paket gerekirse `npx expo install <paket>`, `npm install <paket>@latest` değil. Bu planda yeni bağımlılık yok.
- **`@/` takma adı `src/`'ye işaret eder.** Import'lar `@/services/...`, `@/hooks/...`, `@/store/...`, `@/data/...`, `@/utils/...`, `@/types` biçiminde.
- **Ekranlar dış servisleri doğrudan çağırmaz.** `firebase/*`, `expo-location`, API istekleri yalnızca `src/services/` içinde. Ekranlar veriyi `@/hooks`, tipleri `@/types` üzerinden alır. Firestore okuması yalnızca `src/services/`.
- **Tipleri Mirza tanımlar (`src/types/`).** Bu plan `src/types/` DOSYALARINI DEĞİŞTİRMEZ; yalnızca `src/data/`, `src/services/`, `src/store/`, `src/hooks/` ekler/değiştirir ve `src/screens/MapScreen.tsx` + `src/screens/StationsScreen.tsx`'i (Selim'in alanı, kullanıcı yönlendirdi) düzenler.
- **Ekran dosyalarına hex renk yazma.** Renk/boşluk `@/theme`'den.
- **Yorumlar Türkçe, tanımlayıcılar İngilizce** (mevcut kod düzeni).
- **State için Zustand** (`src/store/authStore.ts`, `src/store/vehicleStore.ts` deseni).
- **Bitmeden önce** `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test` — dördü de temiz.
- **Commit mesajlarına `Co-Authored-By: Claude` satırı EKLENMEZ.**
- **Test komutu:** `npm test` (Vitest, `vitest run`). Tek dosya: `npx vitest run tests/<ad>.test.ts`.

---

## Dosya Yapısı

| Dosya | Sorumluluk | Durum |
| --- | --- | --- |
| `src/data/turkeyProvinces.ts` | Statik il verisi + saf coğrafi yardımcılar (`provinceForPoint` zaten var; `provincesForBounds`, `provincesForPolyline` eklenecek) | Değiştir |
| `src/services/regionSearch.ts` | Canlı 3×3 ızgara araması; grid-only kısmı `liveGridSearch` olarak dışa açılacak | Değiştir |
| `src/services/stationRepository.ts` | Tek "il istasyonlarını getir" kapısı: Firestore önbelleği → yoksa canlı ızgara | **Yeni** |
| `src/services/provinceStationsCache.ts` | Düşük seviyeli `getDoc(provinceStations/{il})` okuması | Değişmez (repo bunu kullanır) |
| `src/store/stationStore.ts` | Zustand: il başına istasyon önbelleği (`ensureProvince`, `getStations`, `invalidate`) | **Yeni** |
| `src/hooks/useProvinceStations.ts` | İl seçili liste — artık depodan | Değiştir |
| `src/hooks/useAreaStations.ts` | Harita çerçevesi → gereken iller → viewport'a süzülmüş + en yakın N istasyon | **Yeni** |
| `src/hooks/useLiveLocation.ts` | En yakın istasyonlar (çekmece) — artık depodan | Değiştir |
| `src/services/routeStations.ts` | `findStationsAlongRoute` — artık depodan (örnekleme/arama yerine il yükleme + koridor süzme) | Değiştir |
| `src/screens/MapScreen.tsx` | `useStations` → `useAreaStations` | Değiştir |
| `src/screens/StationsScreen.tsx` | "Yakınım" dalı `useStations` yerine GPS'ten il türetip `useProvinceStations` yoluna | Değiştir |
| `src/hooks/index.ts`, `src/store/index.ts`, `src/services/index.ts` | Barrel dışa aktarımları | Değiştir |
| `tests/provinceGeo.test.ts`, `tests/stationRepository.test.ts`, `tests/stationStore.test.ts` | Yeni testler | **Yeni** |
| `tests/hooks.test.ts` | `useLiveLocation` / `useAreaStations` / `useRouteStations` testleri | Değiştir |
| `kararlar.md` | Karar kaydı + sahiplik/durum güncellemesi | Değiştir |

---

## Task 1: `provincesForBounds` + `provincesForPolyline` saf yardımcıları

**Files:**
- Modify: `src/data/turkeyProvinces.ts` (dosya sonuna ekle, mevcut `provinceForPoint`'in altına)
- Test: `tests/provinceGeo.test.ts` (yeni)

**Interfaces:**
- Consumes: `TURKEY_PROVINCES` (mevcut), `provinceForPoint` (mevcut)
- Produces:
  - `provincesForBounds(bounds: { minLat: number; maxLat: number; minLon: number; maxLon: number }): string[]`
  - `provincesForPolyline(points: { latitude: number; longitude: number }[]): string[]`

- [ ] **Step 1: Testi yaz** — `tests/provinceGeo.test.ts`

```ts
import { expect, test } from 'vitest';
import {
  provinceForPoint,
  provincesForBounds,
  provincesForPolyline,
} from '@/data/turkeyProvinces';

test('provinceForPoint Ankara merkezini Ankara döndürür', () => {
  expect(provinceForPoint({ latitude: 39.92077, longitude: 32.85411 })).toBe('Ankara');
});

test('provinceForPoint Türkiye dışını (Rodos) null döndürür', () => {
  expect(provinceForPoint({ latitude: 36.16, longitude: 27.92 })).toBeNull();
});

test('provincesForBounds tek ili içine alan küçük çerçeve o ili döndürür', () => {
  const list = provincesForBounds({
    minLat: 39.85,
    maxLat: 39.99,
    minLon: 32.78,
    maxLon: 32.92,
  });
  expect(list).toContain('Ankara');
});

test('provincesForBounds il sınırına oturan çerçeve birden çok il döndürür', () => {
  // İstanbul / Kocaeli sınırı civarı
  const list = provincesForBounds({
    minLat: 40.9,
    maxLat: 41.1,
    minLon: 29.3,
    maxLon: 29.9,
  });
  expect(list).toContain('İstanbul');
  expect(list).toContain('Kocaeli');
});

test('provincesForPolyline rota kutusunu kapsayan illeri döndürür', () => {
  // Serdivan (Sakarya) -> Kadıköy (İstanbul) kaba iki nokta
  const list = provincesForPolyline([
    { latitude: 40.7594, longitude: 30.3444 },
    { latitude: 40.99, longitude: 29.03 },
  ]);
  expect(list).toContain('Sakarya');
  expect(list).toContain('İstanbul');
  expect(list).toContain('Kocaeli');
});

test('provincesForBounds boş/ters çerçevede boş dizi döndürür', () => {
  expect(provincesForBounds({ minLat: 10, maxLat: 11, minLon: 10, maxLon: 11 })).toEqual([]);
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/provinceGeo.test.ts`
Expected: FAIL — `provincesForBounds`/`provincesForPolyline` export edilmiyor.

- [ ] **Step 3: Yardımcıları ekle** — `src/data/turkeyProvinces.ts`, `provinceForPoint` fonksiyonunun hemen altına

```ts
/**
 * Görünen harita çerçevesiyle (ya da herhangi bir enlem/boylam kutusuyla)
 * `boundingBox`'ı KESİŞEN illerin adları. Sınır bölgesinde 2–4 il çıkabilir;
 * çağıran taraf hepsini yükleyip sonucu istemcide süzüyor.
 */
export function provincesForBounds(bounds: {
  minLat: number;
  maxLat: number;
  minLon: number;
  maxLon: number;
}): string[] {
  const { minLat, maxLat, minLon, maxLon } = bounds;
  const out: string[] = [];
  for (const p of TURKEY_PROVINCES) {
    const b = p.boundingBox;
    // İki dikdörtgen kesişiyor mu?
    if (b.south <= maxLat && b.north >= minLat && b.west <= maxLon && b.east >= minLon) {
      out.push(p.name);
    }
  }
  return out;
}

/**
 * Bir polyline'ın (rota) sınır kutusunu kapsayan iller — rota koridoru
 * aramasının hangi il belgelerini yükleyeceğini bulmak için.
 */
export function provincesForPolyline(
  points: { latitude: number; longitude: number }[],
): string[] {
  if (points.length === 0) return [];
  let minLat = points[0].latitude;
  let maxLat = points[0].latitude;
  let minLon = points[0].longitude;
  let maxLon = points[0].longitude;
  for (const pt of points) {
    if (pt.latitude < minLat) minLat = pt.latitude;
    if (pt.latitude > maxLat) maxLat = pt.latitude;
    if (pt.longitude < minLon) minLon = pt.longitude;
    if (pt.longitude > maxLon) maxLon = pt.longitude;
  }
  return provincesForBounds({ minLat, maxLat, minLon, maxLon });
}
```

- [ ] **Step 4: Testi çalıştır, geçtiğini gör**

Run: `npx vitest run tests/provinceGeo.test.ts`
Expected: PASS (6 test).

- [ ] **Step 5: Kapılar + commit**

```bash
npm run typecheck && npx eslint src/data tests/provinceGeo.test.ts && npx prettier --check src/data/turkeyProvinces.ts tests/provinceGeo.test.ts
git add src/data/turkeyProvinces.ts tests/provinceGeo.test.ts
git commit -m "feat(data): provincesForBounds + provincesForPolyline saf yardımcıları"
```

---

## Task 2: `stationRepository.loadProvince` + `regionSearch.liveGridSearch`

**Files:**
- Modify: `src/services/regionSearch.ts` (grid-only kısmı `liveGridSearch` olarak dışa aç; `searchProvince` onu kullansın)
- Create: `src/services/stationRepository.ts`
- Modify: `src/services/index.ts` (export ekle)
- Test: `tests/stationRepository.test.ts` (yeni)

**Interfaces:**
- Consumes: `getCachedProvinceStations(name)` (mevcut `@/services/provinceStationsCache`), `TURKEY_PROVINCES` (`@/data/turkeyProvinces`), `Station` (`@/types`)
- Produces:
  - `liveGridSearch(province: Province): Promise<Station[]>` — `regionSearch.ts`'ten (canlı 3×3 ızgara, önbellek KONTROLÜ YOK)
  - `loadProvince(name: string): Promise<{ stations: Station[]; source: 'cache' | 'live' }>` — `stationRepository.ts`'ten

- [ ] **Step 1: `regionSearch.ts`'te grid-only fonksiyonu ayır**

`src/services/regionSearch.ts` içinde `searchProvince`'i şu ikisiyle değiştir (üstteki `ilIzgarasi`, `dedupe`, sabitler AYNEN kalır):

```ts
/**
 * Bir ilin ızgara noktalarındaki istasyonlar — CANLI TomTom, önbellek
 * kontrolü YOK. `stationRepository.loadProvince` bunu, Firestore önbelleği
 * boş çıktığında yedek olarak çağırıyor.
 */
export async function liveGridSearch(province: Province): Promise<Station[]> {
  const noktalar = ilIzgarasi(province);

  const sonuclar = await Promise.all(
    noktalar.map((nokta) =>
      searchStations(nokta, MAX_SEARCH_RADIUS_M).then(
        (liste): { liste: Station[]; hata?: unknown } => ({ liste }),
        (hata: unknown) => ({ liste: [] as Station[], hata }),
      ),
    ),
  );

  const basarisiz = sonuclar.filter((s) => s.hata !== undefined);
  if (basarisiz.length === sonuclar.length && sonuclar.length > 0) {
    throw basarisiz[0].hata;
  }

  return dedupe(sonuclar.flatMap((s) => s.liste));
}

/**
 * Geriye uyum: önce Firestore önbelleği, yoksa canlı ızgara. Yeni kod
 * `stationRepository.loadProvince` kullanmalı; bu yalnızca eski çağıranlar
 * için duruyor.
 */
export async function searchProvince(province: Province): Promise<Station[]> {
  const onbellek = await getCachedProvinceStations(province.name).catch(() => null);
  if (onbellek) return onbellek;
  return liveGridSearch(province);
}
```

- [ ] **Step 2: `stationRepository.ts`'i oluştur** — `src/services/stationRepository.ts`

```ts
import { getCachedProvinceStations } from '@/services/provinceStationsCache';
import { liveGridSearch } from '@/services/regionSearch';
import { TURKEY_PROVINCES } from '@/data/turkeyProvinces';
import type { Station } from '@/types';

/**
 * "Bir ilin istasyonlarını getir" için tek kapı.
 *
 * 1. `provinceStations/{il}` Firestore belgesini oku (bakım script'i
 *    dolduruyor — bkz. kararlar.md "İl/ilçe bölge araması").
 * 2. Belge yoksa (henüz taranmamış il) ya da okuma patlarsa: canlı 3×3
 *    ızgaraya düş. 81 il tarandığında bu dal tamamen ölür.
 *
 * `source` çağırana veriyi nereden aldığını söylüyor — depo bunu "canlı
 * geldi, kısa süre sonra tekrar dene" gibi kararlar için kullanabilir.
 */
export async function loadProvince(
  name: string,
): Promise<{ stations: Station[]; source: 'cache' | 'live' }> {
  const province = TURKEY_PROVINCES.find((p) => p.name === name);
  if (!province) return { stations: [], source: 'cache' };

  const cached = await getCachedProvinceStations(name).catch(() => null);
  if (cached) return { stations: cached, source: 'cache' };

  return { stations: await liveGridSearch(province), source: 'live' };
}
```

- [ ] **Step 3: Testi yaz** — `tests/stationRepository.test.ts`

```ts
import { afterEach, expect, test, vi } from 'vitest';
import type { Station } from '@/types';

vi.mock('@/services/provinceStationsCache', () => ({ getCachedProvinceStations: vi.fn() }));
vi.mock('@/services/regionSearch', () => ({ liveGridSearch: vi.fn() }));

import { getCachedProvinceStations } from '@/services/provinceStationsCache';
import { liveGridSearch } from '@/services/regionSearch';
import { loadProvince } from '@/services/stationRepository';

const st = (id: string): Station => ({ id, coords: { latitude: 40, longitude: 30 } }) as Station;

afterEach(() => vi.resetAllMocks());

test('belge varsa önbellekten döner, canlı aramaya gitmez', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue([st('a')]);
  const r = await loadProvince('Ankara');
  expect(r).toEqual({ stations: [st('a')], source: 'cache' });
  expect(liveGridSearch).not.toHaveBeenCalled();
});

test('belge yoksa canlı ızgaraya düşer', async () => {
  vi.mocked(getCachedProvinceStations).mockResolvedValue(null);
  vi.mocked(liveGridSearch).mockResolvedValue([st('b')]);
  const r = await loadProvince('Ankara');
  expect(r).toEqual({ stations: [st('b')], source: 'live' });
});

test('önbellek okuması patlarsa canlı ızgaraya düşer', async () => {
  vi.mocked(getCachedProvinceStations).mockRejectedValue(new Error('permission'));
  vi.mocked(liveGridSearch).mockResolvedValue([st('c')]);
  const r = await loadProvince('Ankara');
  expect(r.source).toBe('live');
});

test('bilinmeyen il adı boş liste döndürür', async () => {
  const r = await loadProvince('Atlantis');
  expect(r).toEqual({ stations: [], source: 'cache' });
});
```

- [ ] **Step 4: `src/services/index.ts`'e export ekle**

`chargingStations` bloğunun altına:

```ts
export { loadProvince } from '@/services/stationRepository';
export { liveGridSearch, searchProvince } from '@/services/regionSearch';
```

- [ ] **Step 5: Testi çalıştır**

Run: `npx vitest run tests/stationRepository.test.ts`
Expected: PASS (4 test).

- [ ] **Step 6: Kapılar + commit**

```bash
npm run typecheck && npx eslint src/services tests/stationRepository.test.ts && npx prettier --check "src/services/**" tests/stationRepository.test.ts
git add src/services tests/stationRepository.test.ts
git commit -m "feat(services): stationRepository.loadProvince — il önbelleği tek kapı"
```

---

## Task 3: `stationStore` (Zustand, il başına önbellek)

**Files:**
- Create: `src/store/stationStore.ts`
- Modify: `src/store/index.ts`
- Test: `tests/stationStore.test.ts` (yeni)

**Interfaces:**
- Consumes: `loadProvince` (`@/services/stationRepository`), `Station` (`@/types`)
- Produces:
  - `useStationStore` — Zustand hook; state: `{ provinces: Record<string, ProvinceEntry> }`
  - `type ProvinceEntry = { status: 'loading' } | { status: 'ready'; stations: Station[]; source: 'cache' | 'live'; loadedAt: number } | { status: 'error'; message: string }`
  - `ensureProvince(name: string): Promise<void>` — yüklü/yükleniyor değilse `loadProvince` çağırır, sonucu store'a yazar. Aynı anda iki çağrı tek isteğe iner.
  - `getStations(names: string[]): Station[]` — verilen illerin `ready` olanlarının birleşimi, `id` ile tekilleştirilmiş
  - `invalidateProvince(name: string): void` — bir ili store'dan siler (sonraki `ensureProvince` yeniden yükler)

- [ ] **Step 1: Testi yaz** — `tests/stationStore.test.ts`

```ts
import { afterEach, expect, test, vi } from 'vitest';
import type { Station } from '@/types';

vi.mock('@/services/stationRepository', () => ({ loadProvince: vi.fn() }));

import { loadProvince } from '@/services/stationRepository';
import {
  ensureProvince,
  getStations,
  invalidateProvince,
  useStationStore,
} from '@/store/stationStore';

const st = (id: string): Station => ({ id, coords: { latitude: 40, longitude: 30 } }) as Station;

afterEach(() => {
  vi.resetAllMocks();
  useStationStore.setState({ provinces: {} });
});

test('ensureProvince ili yükleyip ready duruma alır', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: [st('a')], source: 'cache' });
  await ensureProvince('Ankara');
  expect(useStationStore.getState().provinces.Ankara).toMatchObject({
    status: 'ready',
    stations: [st('a')],
    source: 'cache',
  });
});

test('aynı anda iki ensureProvince tek loadProvince isteği yapar', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: [], source: 'cache' });
  await Promise.all([ensureProvince('Ankara'), ensureProvince('Ankara')]);
  expect(loadProvince).toHaveBeenCalledTimes(1);
});

test('zaten ready olan ili tekrar yüklemez', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: [], source: 'cache' });
  await ensureProvince('Ankara');
  await ensureProvince('Ankara');
  expect(loadProvince).toHaveBeenCalledTimes(1);
});

test('getStations birden çok ilin birleşimini id ile tekilleştirir', async () => {
  vi.mocked(loadProvince)
    .mockResolvedValueOnce({ stations: [st('a'), st('b')], source: 'cache' })
    .mockResolvedValueOnce({ stations: [st('b'), st('c')], source: 'cache' });
  await ensureProvince('Ankara');
  await ensureProvince('Kırıkkale');
  const ids = getStations(['Ankara', 'Kırıkkale']).map((s) => s.id).sort();
  expect(ids).toEqual(['a', 'b', 'c']);
});

test('loadProvince patlarsa error duruma geçer', async () => {
  vi.mocked(loadProvince).mockRejectedValue(new Error('offline'));
  await ensureProvince('Ankara');
  expect(useStationStore.getState().provinces.Ankara.status).toBe('error');
});

test('invalidateProvince ili siler, sonraki ensureProvince yeniden yükler', async () => {
  vi.mocked(loadProvince).mockResolvedValue({ stations: [], source: 'cache' });
  await ensureProvince('Ankara');
  invalidateProvince('Ankara');
  expect(useStationStore.getState().provinces.Ankara).toBeUndefined();
  await ensureProvince('Ankara');
  expect(loadProvince).toHaveBeenCalledTimes(2);
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/stationStore.test.ts`
Expected: FAIL — `@/store/stationStore` yok.

- [ ] **Step 3: `stationStore.ts`'i oluştur** — `src/store/stationStore.ts`

```ts
import { create } from 'zustand';
import { loadProvince } from '@/services/stationRepository';
import type { Station } from '@/types';

/**
 * İl başına istasyon önbelleği — oturum boyunca bellekte.
 *
 * `vehicleStore`/`authStore`'dan farkı: tek merkezi dinleyici yok. İller
 * GEREKTİKÇE yükleniyor (`ensureProvince`), bir kez yüklenince oturum
 * boyunca duruyor. Amaç: harita bir il içinde kaydırılırken sıfır ağ
 * isteği (bkz. spec — kaydırma gecikmesi).
 */
export type ProvinceEntry =
  | { status: 'loading' }
  | { status: 'ready'; stations: Station[]; source: 'cache' | 'live'; loadedAt: number }
  | { status: 'error'; message: string };

interface StationState {
  provinces: Record<string, ProvinceEntry>;
}

export const useStationStore = create<StationState>(() => ({ provinces: {} }));

/** Aynı ili aynı anda iki ekran isterse tek istek atılsın diye. */
const inFlight = new Map<string, Promise<void>>();

export async function ensureProvince(name: string): Promise<void> {
  const mevcut = useStationStore.getState().provinces[name];
  if (mevcut && mevcut.status !== 'error') return;

  const zatenVar = inFlight.get(name);
  if (zatenVar) return zatenVar;

  useStationStore.setState((s) => ({ provinces: { ...s.provinces, [name]: { status: 'loading' } } }));

  const istek = loadProvince(name)
    .then(({ stations, source }) => {
      useStationStore.setState((s) => ({
        provinces: {
          ...s.provinces,
          [name]: { status: 'ready', stations, source, loadedAt: Date.now() },
        },
      }));
    })
    .catch((hata: unknown) => {
      useStationStore.setState((s) => ({
        provinces: {
          ...s.provinces,
          [name]: { status: 'error', message: hata instanceof Error ? hata.message : 'bilinmeyen hata' },
        },
      }));
    })
    .finally(() => inFlight.delete(name));

  inFlight.set(name, istek);
  return istek;
}

export function getStations(names: string[]): Station[] {
  const { provinces } = useStationStore.getState();
  const byId = new Map<string, Station>();
  for (const name of names) {
    const entry = provinces[name];
    if (entry?.status === 'ready') {
      for (const station of entry.stations) byId.set(station.id, station);
    }
  }
  return [...byId.values()];
}

export function invalidateProvince(name: string): void {
  inFlight.delete(name);
  useStationStore.setState((s) => {
    const kopya = { ...s.provinces };
    delete kopya[name];
    return { provinces: kopya };
  });
}
```

- [ ] **Step 4: `src/store/index.ts`'e export ekle**

```ts
export {
  ensureProvince,
  getStations,
  invalidateProvince,
  useStationStore,
  type ProvinceEntry,
} from '@/store/stationStore';
```

- [ ] **Step 5: Testi çalıştır**

Run: `npx vitest run tests/stationStore.test.ts`
Expected: PASS (6 test).

- [ ] **Step 6: Kapılar + commit**

```bash
npm run typecheck && npx eslint src/store tests/stationStore.test.ts && npx prettier --check "src/store/**" tests/stationStore.test.ts
git add src/store tests/stationStore.test.ts
git commit -m "feat(store): stationStore — il başına istasyon önbelleği"
```

---

## Task 4: `useProvinceStations` — depodan oku

**Files:**
- Modify: `src/hooks/useProvinceStations.ts` (tamamen yeniden yaz; dışa açılan `ProvinceSelection` tipi ve dönüş şekli `{ stations, loading, error }` AYNEN kalır)
- Test: `tests/hooks.test.ts` (yeni test bloğu ekle)

**Interfaces:**
- Consumes: `ensureProvince`, `getStations`, `useStationStore` (`@/store`), `TURKEY_PROVINCES` (`@/data/turkeyProvinces`)
- Produces: `useProvinceStations(selection: ProvinceSelection): { stations: Station[]; loading: boolean; error: string | null }` (imza değişmedi), `type ProvinceSelection = { province: string; districts: string[] } | null` (değişmedi)

- [ ] **Step 1: Testi yaz** — `tests/hooks.test.ts` dosyasının SONUNA ekle

Dosyanın başındaki mock bloğuna (varsa) dokunma; en üste şunu ekle:

```ts
vi.mock('@/store/stationStore', () => ({
  ensureProvince: vi.fn(),
  getStations: vi.fn(() => []),
  useStationStore: Object.assign(vi.fn(() => ({ provinces: {} })), {
    getState: vi.fn(() => ({ provinces: {} })),
    setState: vi.fn(),
  }),
}));
```

ve dosyanın sonuna:

```ts
import { useProvinceStations } from '@/hooks/useProvinceStations';
import { ensureProvince, getStations } from '@/store/stationStore';

test('useProvinceStations seçili il için ensureProvince çağırır ve depodan liste verir', async () => {
  vi.mocked(getStations).mockReturnValue([station]);
  vi.mocked(ensureProvince).mockResolvedValue(undefined);
  const hook = await renderHook(
    (sel: { province: string; districts: string[] } | null) => useProvinceStations(sel),
    { province: 'Ankara', districts: [] },
  );
  expect(ensureProvince).toHaveBeenCalledWith('Ankara');
  expect(hook.result.stations).toEqual([station]);
});

test('useProvinceStations seçim null ise boş döner, ensureProvince çağırmaz', async () => {
  vi.mocked(ensureProvince).mockClear();
  const hook = await renderHook(
    (sel: { province: string; districts: string[] } | null) => useProvinceStations(sel),
    null,
  );
  expect(hook.result.stations).toEqual([]);
  expect(ensureProvince).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/hooks.test.ts -t useProvinceStations`
Expected: FAIL — hook hâlâ `regionSearch.searchProvince` kullanıyor.

- [ ] **Step 3: `useProvinceStations.ts`'i yeniden yaz**

```ts
import { useEffect } from 'react';
import { ensureProvince, getStations, useStationStore } from '@/store/stationStore';
import { TURKEY_PROVINCES } from '@/data/turkeyProvinces';
import type { Station } from '@/types';

/** Bir il seçimi. Boş `districts` = ilin tamamı. */
export type ProvinceSelection = { province: string; districts: string[] } | null;

const NO_STATIONS: Station[] = [];

/**
 * Seçilen ilin istasyonları — artık `stationStore`'dan (Firestore önbelleği,
 * yoksa canlı ızgara). İl/ilçe süzmesi ve sıralama ÇAĞIRAN EKRANDA
 * (`StationsScreen`) kalıyor; bu hook yalnızca "o ilin tüm istasyonları"nı
 * veriyor.
 */
export function useProvinceStations(selection: ProvinceSelection): {
  stations: Station[];
  loading: boolean;
  error: string | null;
} {
  const provinceName = selection?.province ?? null;
  const known = provinceName !== null && TURKEY_PROVINCES.some((p) => p.name === provinceName);

  useEffect(() => {
    if (provinceName && known) void ensureProvince(provinceName);
  }, [provinceName, known]);

  // Store değişince yeniden render olmak için abone ol.
  const entry = useStationStore((s) => (provinceName ? s.provinces[provinceName] : undefined));

  if (!provinceName || !known) {
    return { stations: NO_STATIONS, loading: false, error: null };
  }
  return {
    stations: entry?.status === 'ready' ? getStations([provinceName]) : NO_STATIONS,
    loading: !entry || entry.status === 'loading',
    error: entry?.status === 'error' ? entry.message : null,
  };
}
```

- [ ] **Step 4: Testi çalıştır**

Run: `npx vitest run tests/hooks.test.ts -t useProvinceStations`
Expected: PASS (2 test).

- [ ] **Step 5: Tüm test dosyası + kapılar**

Run: `npm test` — hepsi geçmeli (eski `useProvinceStations` testi yoktu; başka test kırılmamalı).
Run: `npm run typecheck && npm run lint`

- [ ] **Step 6: Commit**

```bash
git add src/hooks/useProvinceStations.ts tests/hooks.test.ts
git commit -m "feat(hooks): useProvinceStations artık stationStore'dan okuyor"
```

---

## Task 5: `useAreaStations` + `MapScreen` bağlantısı

**Files:**
- Create: `src/hooks/useAreaStations.ts`
- Modify: `src/hooks/index.ts` (export)
- Modify: `src/screens/MapScreen.tsx` (satır 18 import, satır 145-152 kullanım)
- Test: `tests/hooks.test.ts` (yeni test bloğu)

**Interfaces:**
- Consumes: `provincesForBounds` (`@/data/turkeyProvinces`), `ensureProvince`/`getStations`/`useStationStore` (`@/store`), `distanceMeters` (`@/utils/geo`), `MAX_SEARCH_RADIUS_M` (`@/services`)
- Produces:
  - `filterToViewport(stations: Station[], region: Region, limit: number): Station[]` — saf, dışa açık (test için)
  - `useAreaStations(region: Region | null): { stations: Station[]; loading: boolean; tooWide: boolean; error: string | null }` — `useStations` ile AYNI dönüş anahtarları
  - `type Region = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number }` (react-native-maps'in `Region`'ıyla yapısal uyumlu)

- [ ] **Step 1: Testi yaz** — `tests/hooks.test.ts` sonuna

```ts
import { filterToViewport, useAreaStations } from '@/hooks/useAreaStations';

const gridStations = [
  { id: 'ic', coords: { latitude: 40.0, longitude: 30.0 } },
  { id: 'kenar', coords: { latitude: 40.09, longitude: 30.09 } },
  { id: 'disari', coords: { latitude: 41.0, longitude: 31.0 } },
] as Station[];

test('filterToViewport çerçeve dışını atar, merkeze yakınlığa göre sıralar', () => {
  const region = { latitude: 40, longitude: 30, latitudeDelta: 0.2, longitudeDelta: 0.2 };
  const out = filterToViewport(gridStations, region, 10).map((s) => s.id);
  expect(out).toEqual(['ic', 'kenar']);
});

test('filterToViewport limit uygular', () => {
  const region = { latitude: 40, longitude: 30, latitudeDelta: 0.2, longitudeDelta: 0.2 };
  expect(filterToViewport(gridStations, region, 1).map((s) => s.id)).toEqual(['ic']);
});

test('useAreaStations çok geniş çerçevede tooWide=true, yükleme yok', async () => {
  vi.mocked(ensureProvince).mockClear();
  const wide = { latitude: 39, longitude: 35, latitudeDelta: 8, longitudeDelta: 8 };
  const hook = await renderHook((r: typeof wide | null) => useAreaStations(r), wide);
  expect(hook.result.tooWide).toBe(true);
  expect(ensureProvince).not.toHaveBeenCalled();
});

test('useAreaStations normal çerçevede kesişen iller için ensureProvince çağırır', async () => {
  vi.mocked(ensureProvince).mockClear();
  vi.mocked(getStations).mockReturnValue(gridStations);
  const region = { latitude: 39.92, longitude: 32.85, latitudeDelta: 0.1, longitudeDelta: 0.1 };
  await renderHook((r: typeof region | null) => useAreaStations(r), region);
  expect(ensureProvince).toHaveBeenCalledWith('Ankara');
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/hooks.test.ts -t useAreaStations`
Expected: FAIL — `@/hooks/useAreaStations` yok.

- [ ] **Step 3: `useAreaStations.ts`'i oluştur**

```ts
import { useEffect, useMemo } from 'react';
import { provincesForBounds } from '@/data/turkeyProvinces';
import { ensureProvince, getStations, useStationStore } from '@/store/stationStore';
import { MAX_SEARCH_RADIUS_M } from '@/services';
import { distanceMeters } from '@/utils/geo';
import type { Station } from '@/types';

export type Region = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

/** Haritada aynı anda çizilecek en fazla pin — İstanbul 1400 istasyon, hepsi çizilemez. */
const MAX_PINS = 150;

/** 1 derece enlem ≈ 111 km; çerçevenin yarısı yaklaşık yarıçap. */
function isTooWide(region: Region): boolean {
  return (region.latitudeDelta * 111_000) / 2 > MAX_SEARCH_RADIUS_M;
}

function boundsOf(region: Region) {
  const halfLat = region.latitudeDelta / 2;
  const halfLon = region.longitudeDelta / 2;
  return {
    minLat: region.latitude - halfLat,
    maxLat: region.latitude + halfLat,
    minLon: region.longitude - halfLon,
    maxLon: region.longitude + halfLon,
  };
}

/**
 * Verilen istasyonlardan yalnızca çerçeveye düşenleri, merkeze uzaklığa göre
 * sıralı ve en fazla `limit` tane. Saf — test edilebilir.
 */
export function filterToViewport(stations: Station[], region: Region, limit: number): Station[] {
  const b = boundsOf(region);
  const center = { latitude: region.latitude, longitude: region.longitude };
  return stations
    .filter(
      (s) =>
        s.coords.latitude >= b.minLat &&
        s.coords.latitude <= b.maxLat &&
        s.coords.longitude >= b.minLon &&
        s.coords.longitude <= b.maxLon,
    )
    .map((s) => ({ s, d: distanceMeters(center, s.coords) }))
    .sort((a, b2) => a.d - b2.d)
    .slice(0, limit)
    .map((x) => x.s);
}

/**
 * Harita çerçevesindeki istasyonlar — `stationStore`'dan.
 *
 * `onRegionChangeComplete` yeni bir çerçeve verdiğinde: çerçeveyle kesişen
 * iller `ensureProvince` ile yüklenir (zaten yüklüyse ağ yok), sonra pin'ler
 * depodan istemcide süzülür. Aynı il içinde kaydırma = ağ yok, anlık.
 *
 * Dönüş anahtarları `useStations` ile aynı: `MapScreen` swap'i tek satır.
 */
export function useAreaStations(region: Region | null): {
  stations: Station[];
  loading: boolean;
  tooWide: boolean;
  error: string | null;
} {
  const tooWide = region !== null && isTooWide(region);

  const provinceNames = useMemo(() => {
    if (!region || tooWide) return [] as string[];
    return provincesForBounds(boundsOf(region));
  }, [region, tooWide]);

  useEffect(() => {
    for (const name of provinceNames) void ensureProvince(name);
  }, [provinceNames]);

  const provinces = useStationStore((s) => s.provinces);

  return useMemo(() => {
    if (!region || tooWide) {
      return { stations: [], loading: false, tooWide, error: null };
    }
    const entries = provinceNames.map((n) => provinces[n]);
    const anyLoading = entries.some((e) => !e || e.status === 'loading');
    const anyReady = entries.some((e) => e?.status === 'ready');
    const firstError = entries.find((e) => e?.status === 'error');

    const stations = anyReady
      ? filterToViewport(getStations(provinceNames), region, MAX_PINS)
      : [];

    return {
      stations,
      loading: anyLoading && !anyReady,
      tooWide,
      error: !anyReady && firstError?.status === 'error' ? firstError.message : null,
    };
  }, [region, tooWide, provinceNames, provinces]);
}
```

- [ ] **Step 4: `src/hooks/index.ts`'e export ekle**

`useStations` satırının altına:

```ts
export { useAreaStations, type Region } from '@/hooks/useAreaStations';
```

- [ ] **Step 5: `MapScreen.tsx`'i bağla**

Satır 18: `useStations` → `useAreaStations`:
```ts
import { useAuth, useAreaStations, useLiveLocation, useLocation } from '@/hooks';
```

Satır 144-152'yi şununla değiştir (artık `yaricapM`/`merkez` hesabına gerek yok; `useAreaStations` çerçeveyi doğrudan alıyor):
```ts
  const {
    stations,
    loading: istasyonlarYukleniyor,
    tooWide,
    error: istasyonHatasi,
  } = useAreaStations(cerceve);
```

`yaricapM` ve `merkez` `const`'larını sil (başka yerde kullanılmıyorsa — dosyada ara: yalnızca `useStations` çağrısında geçiyordu).

- [ ] **Step 6: Testleri + kapılar**

Run: `npx vitest run tests/hooks.test.ts` — hepsi geçmeli
Run: `npm run typecheck && npm run lint && npm run format:check`

- [ ] **Step 7: Commit**

```bash
git add src/hooks/useAreaStations.ts src/hooks/index.ts src/screens/MapScreen.tsx tests/hooks.test.ts
git commit -m "feat(hooks): useAreaStations — harita pin'leri stationStore'dan, kaydırma gecikmesi yok"
```

---

## Task 6: `useLiveLocation` — depodan oku

**Files:**
- Modify: `src/hooks/useLiveLocation.ts` (veri kaynağı `searchStations` → depo; 300 m / 2 dk eşik ve kuşak mantığı AYNEN kalır)
- Test: `tests/hooks.test.ts` (mevcut `useLiveLocation` testini güncelle)

**Interfaces:**
- Consumes: `provinceForPoint` (`@/data/turkeyProvinces`), `ensureProvince`/`getStations`/`useStationStore` (`@/store`), `distanceMeters` (`@/utils/geo`)
- Produces: `useLiveLocation(coords: Coords | null): { nearestStations: NearbyStation[]; loading: boolean; error: string | null }` (imza + `NearbyStation` değişmedi)

- [ ] **Step 1: Mevcut testi güncelle** — `tests/hooks.test.ts` içindeki `useLiveLocation` testi

`vi.mock('@/services/chargingStations', ...)` içindeki `searchStations` artık kullanılmıyor; testte `getStations` / `ensureProvince` mock'ları (Task 4'te eklendi) yeterli. Mevcut `useLiveLocation` testini şununla değiştir:

```ts
test('useLiveLocation GPS ilinin istasyonlarını 5 km içine süzüp mesafeye göre sıralar', async () => {
  vi.mocked(ensureProvince).mockResolvedValue(undefined);
  vi.mocked(getStations).mockReturnValue([
    { id: 'yakin', coords: { latitude: 40.001, longitude: 30.001 } },
    { id: 'uzak', coords: { latitude: 41, longitude: 31 } },
  ] as Station[]);
  const hook = await renderHook(() => useLiveLocation({ latitude: 40, longitude: 30 }), undefined);
  expect(hook.result.nearestStations.map((n) => n.station.id)).toEqual(['yakin']);
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/hooks.test.ts -t useLiveLocation`
Expected: FAIL — hook hâlâ `searchStations` çağırıyor.

- [ ] **Step 3: `useLiveLocation.ts`'i güncelle**

`import { searchStations } from '@/services/chargingStations';` satırını sil. Şunları ekle:
```ts
import { provinceForPoint } from '@/data/turkeyProvinces';
import { ensureProvince, getStations } from '@/store/stationStore';
```

`toUserMessage` importu kalabilir. `useEffect` içindeki `void (async () => { ... })()` bloğunda `searchStations(merkez, SEARCH_RADIUS_M)` çağrısını şununla değiştir:

```ts
    void (async () => {
      try {
        const il = provinceForPoint(merkez);
        if (!il) {
          if (canlıRef.current && kusak === kusakRef.current) {
            setSnapshot({ center: merkez, list: [] });
            setError(null);
          }
          return;
        }
        await ensureProvince(il);
        const bulunan = getStations([il]).filter(
          (s) => distanceMeters(merkez, s.coords) <= SEARCH_RADIUS_M,
        );
        if (canlıRef.current && kusak === kusakRef.current) {
          setSnapshot({ center: merkez, list: bulunan });
          setError(null);
        }
      } catch (hata) {
        if (canlıRef.current && kusak === kusakRef.current) {
          setError(toUserMessage(hata));
          sonAramaRef.current = null;
          setSnapshot((önceki) => önceki ?? { center: merkez, list: [] });
        }
      }
    })();
```

(300 m / 2 dk eşik kontrolü, `kusakRef`, `sonAramaRef`, `tick` timer'ı ve `nearestStations` `useMemo`'su AYNEN kalıyor.)

- [ ] **Step 4: Testi çalıştır**

Run: `npx vitest run tests/hooks.test.ts -t useLiveLocation`
Expected: PASS.

- [ ] **Step 5: Tüm testler + kapılar**

Run: `npm test && npm run typecheck && npm run lint`

- [ ] **Step 6: Commit**

```bash
git add src/hooks/useLiveLocation.ts tests/hooks.test.ts
git commit -m "feat(hooks): useLiveLocation en yakın istasyonları stationStore'dan alıyor"
```

---

## Task 7: `findStationsAlongRoute` — depodan oku

**Files:**
- Modify: `src/services/routeStations.ts` (`findStationsAlongRoute` gövdesi: örnekleme + `searchStations` yerine il yükleme + koridor süzme. `sampleAlongRoute`, `cumulativeDistances`, `DEFAULT_CORRIDOR_M` ve dosya içi sabitler kalır — `sampleAlongRoute` ayrı export'lu ve test ediliyor.)
- Test: `tests/hooks.test.ts` (mevcut `useRouteStations` testleri `findStationsAlongRoute`'u zaten mock'luyor — dokunma) + `tests/services.test.ts` (yeni `findStationsAlongRoute` testi)

**Interfaces:**
- Consumes: `provincesForPolyline` (`@/data/turkeyProvinces`), `ensureProvince`/`getStations` (`@/store`), `distanceToPolylineMeters`/`progressAlongPolyline`/`distanceMeters` (`@/utils/geo` — mevcut)
- Produces: `findStationsAlongRoute(route: Route, corridorMeters?: number): Promise<RouteStation[]>` (imza değişmedi)

- [ ] **Step 1: Testi yaz** — `tests/services.test.ts` sonuna

```ts
import { findStationsAlongRoute } from '@/services/routeStations';

vi.mock('@/store/stationStore', () => ({
  ensureProvince: vi.fn(),
  getStations: vi.fn(),
}));

import { ensureProvince, getStations } from '@/store/stationStore';

test('findStationsAlongRoute koridor dışını eler, yol boyunca sıralar', async () => {
  vi.mocked(ensureProvince).mockResolvedValue(undefined);
  vi.mocked(getStations).mockReturnValue([
    { id: 'basta', coords: { latitude: 40.0, longitude: 30.0 } },
    { id: 'sonda', coords: { latitude: 40.0, longitude: 30.5 } },
    { id: 'uzak', coords: { latitude: 40.5, longitude: 30.25 } },
  ] as Station[]);
  const route = {
    id: 'route-0',
    points: [
      { latitude: 40, longitude: 30 },
      { latitude: 40, longitude: 30.5 },
    ],
    encodedPolyline: 'x',
    distanceMeters: 1000,
    durationSeconds: 60,
  };
  const out = await findStationsAlongRoute(route as never, 1000);
  expect(out.map((r) => r.station.id)).toEqual(['basta', 'sonda']);
});
```

- [ ] **Step 2: Testi çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/services.test.ts -t findStationsAlongRoute`
Expected: FAIL — hâlâ `searchStations` çağırıyor (mock edilmemiş / boş).

- [ ] **Step 3: `routeStations.ts`'i güncelle**

Üst importları değiştir:
```ts
import { provincesForPolyline } from '@/data/turkeyProvinces';
import { ensureProvince, getStations } from '@/store/stationStore';
import { distanceToPolylineMeters, progressAlongPolyline } from '@/utils/geo';
import type { Route, RouteStation, Station } from '@/types';
```
(`import { searchStations } from '@/services/chargingStations';` ve `Coords`/`distanceMeters` importları — `cumulativeDistances`/`sampleAlongRoute` hâlâ `distanceMeters` kullanıyorsa onu bırak. `searchStations` importunu SİL. `SAMPLE_SPACING_M`, `SEARCH_RADIUS_M`, `MAX_SAMPLE_POINTS` sabitleri artık kullanılmıyorsa sil.)

`findStationsAlongRoute` gövdesini şununla değiştir:
```ts
export async function findStationsAlongRoute(
  route: Route,
  corridorMeters: number = DEFAULT_CORRIDOR_M,
): Promise<RouteStation[]> {
  if (route.points.length === 0) return [];

  const cumulative = cumulativeDistances(route.points);

  // Örnek noktalarda TomTom'a sormak yerine: rotanın geçtiği illerin
  // önbelleklerini yükleyip koridora düşenleri istemcide süzüyoruz.
  const iller = provincesForPolyline(route.points);
  await Promise.all(iller.map((il) => ensureProvince(il)));
  const adaylar = getStations(iller);

  const koridorda: RouteStation[] = [];
  for (const istasyon of adaylar) {
    const sapma = distanceToPolylineMeters(istasyon.coords, route.points);
    if (sapma > corridorMeters) continue;
    koridorda.push({
      station: istasyon,
      detourMeters: Math.round(sapma),
      progressMeters: Math.round(progressAlongPolyline(istasyon.coords, route.points, cumulative)),
    });
  }

  return koridorda.sort((a, b) => a.progressMeters - b.progressMeters);
}
```

Dosyanın başındaki JSDoc'u güncelle: "önce rota boyunca örnek noktalarda istasyon aranıyor" → "rotanın geçtiği iller `stationStore`'dan yükleniyor, koridora düşenler istemcide süzülüyor".

- [ ] **Step 4: Testleri çalıştır**

Run: `npx vitest run tests/services.test.ts` — `sampleAlongRoute` testi hâlâ geçmeli (fonksiyon duruyor), yeni test de.
Run: `npx vitest run tests/hooks.test.ts` — `useRouteStations` testleri `findStationsAlongRoute`'u mock'ladığı için etkilenmez.

- [ ] **Step 5: Kapılar + commit**

```bash
npm run typecheck && npm run lint && npm run format:check
git add src/services/routeStations.ts tests/services.test.ts
git commit -m "feat(services): rota koridoru istasyonları stationStore'dan — canlı örnekleme kalktı"
```

---

## Task 8: `StationsScreen` "yakınım" dalı + temizlik + docs

**Files:**
- Modify: `src/screens/StationsScreen.tsx` (satır 26 import, satır 116-136 veri seçimi)
- Modify: `kararlar.md`
- Test: yok (manuel — aşağıda)

**Interfaces:**
- Consumes: `provinceForPoint` (`@/data/turkeyProvinces`), `useProvinceStations` (mevcut)

- [ ] **Step 1: `StationsScreen.tsx` — "yakınım" dalını ile çevir**

Satır 26 import'undan `useStations` çıkar, `provinceForPoint` ekle:
```ts
import { useLocation, useProvinceStations } from '@/hooks';
import { provinceForPoint } from '@/data/turkeyProvinces';
```

Satır 116-136 arasını (iki ayrı veri kaynağı bloğu) şununla değiştir:
```ts
  const [bolge, setBolge] = useState<ProvinceSelection>(null);

  // İl seçilmemişse kullanıcının konumundan ilini türetip aynı yoldan
  // gidiyoruz — "yakınım" da artık DB önbelleğinden okuyor, canlı aramadan
  // değil. Mesafe sütunu zaten `coords`'tan hesaplanıyor.
  const etkinBolge: ProvinceSelection = bolge
    ? bolge
    : coords
      ? (() => {
          const il = provinceForPoint(coords);
          return il ? { province: il, districts: [] } : null;
        })()
      : null;

  const { stations, loading, error } = useProvinceStations(etkinBolge);
```

`yakindakiler`/`yakinYukleniyor`/`yakinHata`/`bolgedekiler`/`bolgeYukleniyor`/`bolgeHata` ve `stations = bolge ? ...` üçlü ifadelerini sil — artık tek kaynak var. Aşağıdaki `mesafeli`/`gosterilen` `useMemo`'ları `stations`'a bağlı, dokunma.

`gosterilen` içindeki il filtresi (`if (bolge && normalize(station.province) !== normalize(bolge.province)) return false;`) — belge zaten il-atamalı olduğu için gereksiz ama zararsız; bırak. İlçe filtresi (`seciliIlceler`) `bolge?.districts`'e bakıyor, `etkinBolge` değil — düzelt: `const seciliIlceler = etkinBolge?.districts.map(normalize) ?? [];` ve `if (etkinBolge && normalize(station.province ?? '') !== normalize(etkinBolge.province)) return false;`.

Boş durum metnindeki `bolge` referanslarını `etkinBolge` yap (kullanıcıya "X'de istasyon yok" derken).

- [ ] **Step 2: `npm run typecheck` — `StationsScreen` temiz derlenmeli**

Run: `npm run typecheck`
Expected: PASS. (Hata verirse: `coords` `Coords | null`, `provinceForPoint` `Coords` bekliyor — yukarıdaki IIFE `coords` truthy dalında çağırıyor, sorun olmamalı.)

- [ ] **Step 3: `kararlar.md`'yi güncelle**

"Sonraki Adım" bölümünden önce yeni alt bölüm ekle:
```markdown
### DB öncelikli istasyon verisi — okuma tarafı (2026-09-07, Selim yönlendirdi)

`docs/superpowers/specs/2026-09-07-db-oncelikli-istasyon-verisi-tasarim.md`
uygulandı. Harita, İstasyonlar listesi, en yakın çekmecesi ve rota koridoru
artık canlı TomTom aramasından değil `provinceStations/{il}` Firestore
önbelleğinden okuyor (`stationRepository` → `stationStore` → hook'lar,
istemcide süzme). Canlı TomTom yalnızca taranmamış il yedeği
(`liveGridSearch`) ve canlı doluluk için kalıyor.

- Harita bir il içinde kaydırılırken sıfır ağ isteği (kaydırma gecikmesi
  çözüldü).
- Yeni: `src/services/stationRepository.ts`, `src/store/stationStore.ts`,
  `src/hooks/useAreaStations.ts`, `provincesForBounds`/`provincesForPolyline`
  (`src/data/turkeyProvinces.ts`).
- `MapScreen`/`StationsScreen` Selim'in alanı; kullanıcı yönlendirdi.
```

"Sahiplik" tablosundaki `src/data/` satırına not düş: `provinceForPoint`/
`provincesForBounds`/`provincesForPolyline` saf coğrafi yardımcıları da
burada.

"Durum" tablosunu güncelle: Faz 7/8/9/10 satırlarını gerçeğe çek (servis +
UI bitti, doğrulama bekliyor).

- [ ] **Step 4: Tüm kapılar**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```
Dördü de temiz olmalı.

- [ ] **Step 5: Manuel doğrulama notu (simülatör — sonraki oturum)**

Bunlar bu planın parçası DEĞİL, sonraki oturumda simülatörde denenecek:
- Harita: bir il içinde hızlı kaydır → pin'ler gecikmesiz. İl sınırını geç → yeni il yüklenirken kısa "yükleniyor", sonra dolu.
- İstasyonlar: il seçmeden aç → yakındakiler DB'den. İl seç → o ilin tam listesi.
- Rota: Serdivan → İzmit → koridorda istasyonlar (canlı aramasız, anında).
- Taranmamış 5 ilden biri (ör. Uşak, TomTom taraması bitene kadar) → canlı ızgaraya düşüyor, boş değil.

- [ ] **Step 6: Commit**

```bash
git add src/screens/StationsScreen.tsx kararlar.md
git commit -m "feat(ui): StationsScreen 'yakınım' dalı da stationStore'dan; kararlar.md"
```

---

## Self-Review

**1. Spec coverage:**
- Spec §1 (veri modeli değişmiyor) → Task 2 belgeyi olduğu gibi okuyor. ✓
- Spec §2 (`stationStore`) → Task 3. ✓
- Spec §3 (`stationRepository`) → Task 2. ✓
- Spec §4 (il çözümleme: `provinceForPoint` var, `provincesForBounds`/`provincesForPolyline` ekle) → Task 1. ✓
- Spec §5 ekran bağlantıları: `MapScreen` → Task 5; `StationsScreen` → Task 8; en yakın çekmece → Task 6; rota koridoru → Task 7; `StationDetailScreen` değişmez (planda yok — doğru). ✓
- Spec §6 canlı kalan yollar: `liveGridSearch` yedek (Task 2), doluluk dokunulmuyor (planda yok — doğru), `searchStations`/`useStations` silinmiyor ama ekranlar çağırmıyor (Task 5/8 `useStations` kullanımını kaldırıyor). ✓
- Spec §7 Firestore kuralları: değişiklik yok — planda task yok, doğru. ✓
- Spec §8 tarama operasyonu: kod dışı, planda yok — doğru. ✓
- Spec §9 testler: Task 1/2/3 saf + repo + store testleri; Task 5 `filterToViewport`; Task 6/7 hook/servis testleri. ✓
- Spec §10 aşamalı devreye alma: `loadProvince` taranmamış ilde `liveGridSearch`'e düşüyor (Task 2) — kod 5 il bitmeden merge edilebilir. ✓

**2. Placeholder taraması:** Her adımda gerçek kod/test var. "TODO"/"benzer şekilde"/"uygun hata yönetimi" yok. ✓

**3. Tip tutarlılığı:**
- `loadProvince(name): Promise<{ stations: Station[]; source: 'cache' | 'live' }>` — Task 2 tanımlıyor, Task 3 `ensureProvince` tüketiyor. ✓
- `ProvinceEntry` — Task 3 tanımlıyor, Task 4/5 `status` alanlarını (`'loading'`/`'ready'`/`'error'`, `stations`, `message`) okuyor. ✓
- `ensureProvince(name: string): Promise<void>`, `getStations(names: string[]): Station[]`, `invalidateProvince(name: string): void` — Task 3 tanımlıyor, Task 4/5/6/7 aynı imzalarla çağırıyor. ✓
- `provincesForBounds({minLat,maxLat,minLon,maxLon})` — Task 1 tanımlıyor, Task 5 `boundsOf` ile aynı şekli veriyor. ✓
- `provincesForPolyline(points)` — Task 1 tanımlıyor, Task 7 `route.points` ile çağırıyor (`Coords[]` ⊂ `{latitude,longitude}[]`). ✓
- `filterToViewport(stations, region, limit)` — Task 5 tanımlıyor + test ediyor. ✓
- `useAreaStations(region): { stations, loading, tooWide, error }` — `useStations` dönüş anahtarlarıyla aynı; Task 5 `MapScreen` swap'i o anahtarları bekliyor. ✓
- `useProvinceStations` / `useLiveLocation` / `useRouteStations` / `findStationsAlongRoute` imzaları Task 4/6/7'de KORUNUYOR — çağıran ekranlar/testler kırılmıyor. ✓

---

## Execution Handoff

**Plan complete and saved to `docs/superpowers/plans/2026-09-07-db-oncelikli-istasyon-verisi.md`. Two execution options:**

**1. Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**
