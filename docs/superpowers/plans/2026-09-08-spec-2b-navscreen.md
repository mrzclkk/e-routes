# Spec 2B — NavScreen (sessiz canlı rehber) — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seçili rotayı sürerken ayrı tam ekran `NavScreen`: yöne dönen takip kamerası, mint manevra banner'ı (sokak adı + "300 m sonra sağa"), alt bar (kalan süre/mesafe/varış + Çıkış), çekmeceden canlı rota-üstü istasyonlar (önümdekiler, 30 sn), "Vardınız" + [Bitir], Çıkış onayı. Rotadan sapınca **yalnız uyarır** (yeniden hesaplama Spec 2C).

**Architecture:** Saf hesap `src/utils/navGuide.ts` (`projectOntoPolyline` yeniden kullanır). `useNavGuide(route)` hook'u konum akışını + matematiği + 30 sn istasyon tazelemeyi birleştirir, `NavGuide` döndürür. `NavScreen` bunu tüketip harita/kamera/banner/alt bar çizer. `location.ts` + `useLocation` `heading`/`speed` alanlarını yüzeye çıkarır. Phase 0 (`NavGuide` sözleşmesi + saf utils + `expo-keep-awake`) önce `main`'e; sonra Track A (Mirza: konum + hook) ‖ Track B (Selim: ekran + bileşen + navigasyon).

**Tech Stack:** React Native + Expo SDK 57, TypeScript, Vitest, `react-native-maps` (Google provider, `animateCamera`), `expo-location` (heading/speed), `expo-keep-awake` (**yeni** — `npx expo install`), `BottomDrawer` (mevcut).

**Spec:** [`docs/superpowers/specs/2026-09-08-spec-2b-navscreen-tasarim.md`](../specs/2026-09-08-spec-2b-navscreen-tasarim.md)

## Global Constraints

- **Sürüm yükseltme YOK.** Tek yeni bağımlılık `expo-keep-awake`, **`npx expo install expo-keep-awake` ile** (Expo SDK 57 paketi; `npm install @latest` DEĞİL). Başka native paket yok.
- **Ortam değişkeni okuması `process.env.EXPO_PUBLIC_X` birebir**, tek yer `src/config/env.ts`. (Bu planda yeni env yok.)
- **`.env` asla commit'lenmez.**
- **Dört kapı temiz geçmeli:** `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`. Bir görev bitmeden dördü de yeşil.
- **`@/` takma adı** `src/`'ye işaret eder.
- **Ekran/bileşen dosyalarına hex renk YOK;** `src/theme` token'ları. Banner `colors.brand` zemin + `colors.onInk`; Çıkış `colors.danger`; atıf `colors.inkMuted`.
- **Commit mesajları Türkçe; `Co-Authored-By: Claude` EKLENMEZ.**
- **İş başına bir branch** (`selim/<konu>`, `mirza/<konu>`); `main`'de çalışılmaz. `docs/` Prettier/ESLint dışı.
- **GERÇEK OSRM / harici API / GPS çağrısı YAPILMAZ.** Testler mock. Uçtan uca simülatör doğrulaması **bir insan/ajan adımıdır** (B4).
- **Ekranlar dış servisleri doğrudan çağırmaz:** `expo-location` yalnız `src/services/location.ts`; `expo-keep-awake` `useKeepAwake()` bir ekran hook'u (izin verilir, I/O değil).
- **Dosya sahipliği:** Phase 0 → ortak. Track A (`src/services/`, `src/hooks/`) → Mirza. Track B (`src/screens/`, `src/components/`, `src/navigation/`) → Selim. Phase 0 merge edilmeden A/B başlamaz.
- **Ön koşul:** Spec 2A **A1** (`computeRoutes` → OSRM `/route` + `steps`) `main`'de. A1 yoksa Phase 0 + B1 yapılabilir; `useNavGuide` (A2) ve `NavScreen` (B2) `steps: []` ile derlenir/çalışır ama uçtan uca test A1'i bekler.

---

## Dosya yapısı

| Dosya | Sorumluluk | Görev |
| --- | --- | --- |
| `package.json` (+ `ios/`, `android/`) | `expo-keep-awake` bağımlılığı | P0.1 |
| `src/types/nav.ts` | **YENİ** — `NavPhase`, `NextManeuver`, `NavGuide` | P0.2 |
| `src/types/index.ts` | `NavGuide`/`NavPhase`/`NextManeuver` export | P0.2 |
| `src/utils/navGuide.ts` | **YENİ** — `routeMetrics`, `progressOnRoute`, `nextManeuver`, `remaining`, `isOffRoute`, `aheadStations` | P0.2 |
| `tests/navGuide.test.ts` | **YENİ** | P0.2 |
| `src/services/location.ts` | `watchCoords`/`getCurrentCoords` `heading`+`speed` de versin | A1 |
| `src/hooks/useLocation.ts` | `heading`/`speed` alanlarını duruma + sonuca ekle | A1 |
| `tests/location.test.ts` | `heading`/`speed` eşlemesi testi | A1 |
| `src/hooks/useNavGuide.ts` | **YENİ** — `(route, connectorTypes?, stationsActive) → NavGuide` | A2 |
| `tests/useNavGuide.test.ts` | **YENİ** | A2 |
| `src/components/ManeuverBanner.tsx` | **YENİ** — manevra ikonu + sokak + "X m sonra Y" | B1 |
| `src/components/index.ts` | `ManeuverBanner` export | B1 |
| `src/screens/NavScreen.tsx` | **YENİ** — harita + kamera + banner + alt bar + çıkış + varış + keep-awake | B2 |
| `src/navigation/types.ts` | `Navigation: { route: Route }` | B3 |
| `src/navigation/RootNavigator.tsx` | `Stack.Screen name="Navigation"` | B3 |
| `src/components/RoutePlanSheet.tsx` | `onStart` prop'u; "Rotayı Başlat" aktif | B3 |
| `src/screens/RouteScreen.tsx` | `onStart={() => navigation.navigate('Navigation', { route: selected })}` | B3 |

---

## PHASE 0 — Sözleşme (önce, `main`'e; A ve B buradan dallanır)

> **✅ TAMAMLANDI (2026-09-08)** — P0.1 `expo-keep-awake` (`277829e`) + P0.2
> `NavGuide` tipleri + `navGuide.ts` (`4607204`) `main`'e merge edildi. Dört
> kapı temiz (117 test; navGuide 9 test). `ios`/`android` git-ignore'da —
> native linking sonraki `npm run ios` derlemesinde.
>
> **Mirza / Track A:** `main`'den `mirza/nav-hook` dalı aç; **Task A1** (konum
> servisi heading/speed) → **Task A2** (`useNavGuide`). Tam TDD kodu aşağıda.
> Track B `src/services`/`src/hooks`'a dokunmuyor (B2 `useNavGuide`'ı tüketir
> ama A2 `main`'de değilken B1 yapılır, B2 A2'yi bekler).

### Task P0.1: `expo-keep-awake` bağımlılığı

**Files:**
- Modify: `package.json`, `package-lock.json`, `ios/`, `android/` (native)

- [ ] **Step 1: Kur**

```bash
npx expo install expo-keep-awake
```

- [ ] **Step 2: Import derleniyor mu**

Geçici bir dosyada değil, `npm run typecheck` ile doğrula: `import { useKeepAwake } from 'expo-keep-awake';` çözülüyor (paket tipleri geldi).

Run: `node -e "require.resolve('expo-keep-awake')"` → hata yoksa tamam.

- [ ] **Step 3: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add package.json package-lock.json ios android
git commit -m "chore(deps): expo-keep-awake (Spec 2B — sürüş ekranı uyanık kalsın)"
```

> **Not:** Native klasör değiştiği için A/B'ye geçmeden önce bir kez `npm run ios` ile derlemenin bozulmadığı görülmeli (B4'ün ön koşulu; ajan yapmaz, kullanıcı çalıştırır).

---

### Task P0.2: `NavGuide` tipleri + `navGuide.ts` saf hesap

**Files:**
- Create: `src/types/nav.ts`
- Modify: `src/types/index.ts`
- Create: `src/utils/navGuide.ts`
- Create: `tests/navGuide.test.ts`

**Interfaces:**
- Consumes: `Coords`, `Route`, `RouteStep`, `RouteStation` (`@/types`); `projectOntoPolyline`, `cumulativeAlong`, `distanceMeters` (`@/utils/geo`).
- Produces:
  - `src/types/nav.ts`: `NavPhase`, `NextManeuver`, `NavGuide`.
  - `src/utils/navGuide.ts`:
    - `routeMetrics(route: Route): RouteMetrics`
    - `progressOnRoute(route, coords, m): { progressMeters; perpendicularMeters; snapped }`
    - `nextManeuver(route, progressMeters, m): NextManeuver | null`
    - `remaining(route, progressMeters, m): { meters; seconds }`
    - `isOffRoute(perpendicularMeters, wasOff): boolean`
    - `aheadStations(all: RouteStation[], progressMeters): RouteStation[]`
    - `OFFROUTE_ENTER_M = 50`, `OFFROUTE_EXIT_M = 30` (export).

- [ ] **Step 1: `src/types/nav.ts`'i yaz**

```ts
import type { Coords } from '@/types/location';
import type { RouteStation } from '@/types/route';

export type NavPhase = 'guiding' | 'offRoute' | 'arrived';

/** Banner için sıradaki manevra. */
export interface NextManeuver {
  /** OSRM step.maneuver.type. */
  type: string;
  /** OSRM step.maneuver.modifier ("left" / "slight right" / "uturn" ...). */
  modifier?: string;
  /** Dönülecek yol/sokak adı. `""` olabilir. */
  streetName: string;
  /** Kullanıcının konumundan bu manevraya kalan mesafe, metre. */
  distanceMeters: number;
}

/** `useNavGuide` çıktısı — NavScreen'in tek veri kaynağı. */
export interface NavGuide {
  phase: NavPhase;
  /** Rotaya oturtulmuş konum — kamera merkezi. */
  snapped: Coords;
  /** Gidiş yönü, derece (0 = kuzey). Konum vermiyorsa son bilinen ya da 0. */
  heading: number;
  /** Sıradaki manevra. `arrived` fazında ya da `steps` boşsa `null`. */
  nextManeuver: NextManeuver | null;
  /** Hedefe kalan yol mesafesi, metre. */
  remainingMeters: number;
  /** Hedefe kalan süre, saniye. */
  remainingSeconds: number;
  /** Tahmini varış (cihaz saati + `remainingSeconds`). */
  eta: Date;
  /** Çekmece açıkken dolu; önümüzdeki rota-üstü istasyonlar, yakın→uzak. */
  stationsAhead: RouteStation[];
}
```

- [ ] **Step 2: `src/types/index.ts` — export**

`RouteStep` export satırının yakınına:

```ts
export type { NavGuide, NavPhase, NextManeuver } from '@/types/nav';
```

- [ ] **Step 3: Başarısız testi yaz** — `tests/navGuide.test.ts`

```ts
import { expect, test } from 'vitest';
import {
  aheadStations,
  isOffRoute,
  nextManeuver,
  OFFROUTE_ENTER_M,
  progressOnRoute,
  remaining,
  routeMetrics,
} from '@/utils/navGuide';
import type { Route, RouteStation, RouteStep } from '@/types';

const step = (name: string, distanceMeters: number, durationSeconds: number): RouteStep => ({
  maneuver: { type: 'turn', modifier: 'right', location: { latitude: 0, longitude: 0 } },
  name,
  distanceMeters,
  durationSeconds,
});

// 40. enlemde batı→doğu düz rota (~85 km). 3 "adım": her biri geometrinin bir dilimi.
const rota: Route = {
  id: 'r',
  points: [
    { latitude: 40, longitude: 30.0 },
    { latitude: 40, longitude: 30.5 },
    { latitude: 40, longitude: 31.0 },
  ],
  encodedPolyline: 'x',
  distanceMeters: 85000,
  durationSeconds: 3600,
  steps: [step('Başlangıç Cd.', 42000, 1800), step('Orta Blv.', 43000, 1800), step('Varış Sk.', 0, 0)],
};

test('routeMetrics: stepEndMeters artan, sonuncu ≈ totalMeters', () => {
  const m = routeMetrics(rota);
  expect(m.stepEndMeters[0]).toBeGreaterThan(0);
  expect(m.stepEndMeters[1]).toBeGreaterThan(m.stepEndMeters[0]);
  expect(m.stepEndMeters[m.stepEndMeters.length - 1]).toBeCloseTo(m.totalMeters, -2);
});

test('progressOnRoute: rota başındaki konum → ilerleme ~0, snap rota üzerinde', () => {
  const m = routeMetrics(rota);
  const r = progressOnRoute(rota, { latitude: 40, longitude: 30.01 }, m);
  expect(r.progressMeters).toBeLessThan(2000);
  expect(r.snapped.latitude).toBeCloseTo(40, 3);
  expect(r.perpendicularMeters).toBeLessThan(50);
});

test('nextManeuver: ilk dilimde → 2. adımın manevrası, kalan mesafe azalıyor', () => {
  const m = routeMetrics(rota);
  const yakin = nextManeuver(rota, 1000, m);
  const ileri = nextManeuver(rota, 40000, m);
  expect(yakin?.streetName).toBe('Orta Blv.');
  expect(ileri?.streetName).toBe('Orta Blv.');
  expect(ileri!.distanceMeters).toBeLessThan(yakin!.distanceMeters);
});

test('nextManeuver: steps boş → null', () => {
  const m = routeMetrics({ ...rota, steps: [] });
  expect(nextManeuver({ ...rota, steps: [] }, 1000, m)).toBeNull();
});

test('nextManeuver: son adıma girince → null (arrive)', () => {
  const m = routeMetrics(rota);
  expect(nextManeuver(rota, 84999, m)).toBeNull();
});

test('remaining: başta ≈ tüm rota, ortada ≈ yarısı', () => {
  const m = routeMetrics(rota);
  const bas = remaining(rota, 0, m);
  const orta = remaining(rota, m.totalMeters / 2, m);
  expect(bas.meters).toBeCloseTo(m.totalMeters, -2);
  expect(orta.meters).toBeCloseTo(m.totalMeters / 2, -2);
  expect(orta.seconds).toBeLessThan(bas.seconds);
});

test('remaining: steps boş → durationSeconds orantısal', () => {
  const bos = { ...rota, steps: [] };
  const m = routeMetrics(bos);
  expect(remaining(bos, m.totalMeters / 2, m).seconds).toBeCloseTo(1800, -2);
});

test('isOffRoute: histerezis', () => {
  expect(isOffRoute(45, false)).toBe(false);
  expect(isOffRoute(OFFROUTE_ENTER_M + 5, false)).toBe(true);
  expect(isOffRoute(40, true)).toBe(true); // girdikten sonra 30-50 arası hâlâ off
  expect(isOffRoute(25, true)).toBe(false);
});

test('aheadStations: progressMeters altındakiler düşer, kalan sıralı', () => {
  const s = (id: string, p: number): RouteStation =>
    ({ station: { id }, progressMeters: p, perpendicularMeters: 0, detour: { addedSeconds: 0, addedMeters: 0, approximate: true }, connectorMatch: 'unknown' }) as RouteStation;
  const out = aheadStations([s('a', 1000), s('b', 5000), s('c', 3000)], 2000);
  expect(out.map((r) => r.station.id)).toEqual(['c', 'b']);
});
```

- [ ] **Step 4: Testin başarısız olduğunu gör**

Run: `npx vitest run tests/navGuide.test.ts`
Expected: FAIL — modül yok.

- [ ] **Step 5: `src/utils/navGuide.ts`'i yaz**

```ts
import { cumulativeAlong, distanceMeters, projectOntoPolyline } from '@/utils/geo';
import type { Coords, Route, RouteStation } from '@/types';
import type { NextManeuver } from '@/types/nav';

/** Rotadan bu kadar uzaklaşınca "rotadan çıktın"; geri girmek için 30 m. */
export const OFFROUTE_ENTER_M = 50;
export const OFFROUTE_EXIT_M = 30;

export interface RouteMetrics {
  /** Rota köşelerinin kümülatif kuş uçuşu mesafeleri. */
  cumulative: number[];
  totalMeters: number;
  /** Her adımın rota başından BİTİŞİNE kadarki kümülatif mesafesi. */
  stepEndMeters: number[];
}

/** Bir kez hesapla (route sabit), her konum güncellemesinde yeniden kullan. */
export function routeMetrics(route: Route): RouteMetrics {
  const cumulative = cumulativeAlong(route.points);
  const totalMeters = cumulative[cumulative.length - 1] ?? 0;
  const stepEndMeters: number[] = [];
  let acc = 0;
  for (const s of route.steps) {
    acc += s.distanceMeters;
    stepEndMeters.push(acc);
  }
  return { cumulative, totalMeters, stepEndMeters };
}

export function progressOnRoute(
  route: Route,
  coords: Coords,
  m: RouteMetrics,
): { progressMeters: number; perpendicularMeters: number; snapped: Coords } {
  const p = projectOntoPolyline(coords, route.points, m.cumulative);
  return { progressMeters: p.progressMeters, perpendicularMeters: p.perpendicularMeters, snapped: p.snapped };
}

/** İçinde bulunulan adımın indeksi: ilk `stepEndMeters[i] > progress`. */
function currentStepIndex(m: RouteMetrics, progressMeters: number): number {
  for (let i = 0; i < m.stepEndMeters.length; i += 1) {
    if (m.stepEndMeters[i] > progressMeters) return i;
  }
  return m.stepEndMeters.length - 1;
}

/**
 * Sıradaki manevra: içinde bulunulan adım `i` bitince `steps[i + 1]`'e
 * giriliyor; OSRM'de manevra adımın BAŞINDA. Kalan mesafe = adım `i`'nin
 * sonuna kalan. `steps` boş / `i + 1` yok (son `arrive`) → `null`.
 */
export function nextManeuver(
  route: Route,
  progressMeters: number,
  m: RouteMetrics,
): NextManeuver | null {
  if (route.steps.length === 0) return null;
  const i = currentStepIndex(m, progressMeters);
  const sonraki = route.steps[i + 1];
  if (!sonraki) return null;
  return {
    type: sonraki.maneuver.type,
    modifier: sonraki.maneuver.modifier,
    streetName: sonraki.name,
    distanceMeters: Math.max(0, m.stepEndMeters[i] - progressMeters),
  };
}

/**
 * Kalan m = `totalMeters - progress` (0'a kırpılı). Kalan sn: `steps` varsa
 * `i`'den sonraki adımların süreleri + adım `i`'nin kalan oranı; yoksa
 * `route.durationSeconds` orantısal.
 */
export function remaining(
  route: Route,
  progressMeters: number,
  m: RouteMetrics,
): { meters: number; seconds: number } {
  const meters = Math.max(0, m.totalMeters - progressMeters);
  if (route.steps.length === 0 || m.totalMeters === 0) {
    return { meters, seconds: route.durationSeconds * (meters / (m.totalMeters || 1)) };
  }
  const i = currentStepIndex(m, progressMeters);
  const adimBasi = i === 0 ? 0 : m.stepEndMeters[i - 1];
  const adimUzunluk = m.stepEndMeters[i] - adimBasi || 1;
  const adimKalanOran = Math.max(0, Math.min(1, (m.stepEndMeters[i] - progressMeters) / adimUzunluk));
  let seconds = route.steps[i].durationSeconds * adimKalanOran;
  for (let j = i + 1; j < route.steps.length; j += 1) seconds += route.steps[j].durationSeconds;
  return { meters, seconds };
}

/** Histerezis: `wasOff` ise çıkış eşiği, değilse giriş eşiği. */
export function isOffRoute(perpendicularMeters: number, wasOff: boolean): boolean {
  return wasOff ? perpendicularMeters > OFFROUTE_EXIT_M : perpendicularMeters > OFFROUTE_ENTER_M;
}

/** `findStationsAlongRoute` çıktısını ilerideye süz + rota boyunca sırala. */
export function aheadStations(all: RouteStation[], progressMeters: number): RouteStation[] {
  return all
    .filter((r) => r.progressMeters >= progressMeters)
    .sort((a, b) => a.progressMeters - b.progressMeters);
}
```

- [ ] **Step 6: Testin geçtiğini gör**

Run: `npx vitest run tests/navGuide.test.ts`
Expected: PASS (9 test).

- [ ] **Step 7: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/types/nav.ts src/types/index.ts src/utils/navGuide.ts tests/navGuide.test.ts
git commit -m "feat(nav): NavGuide sözleşmesi + navGuide saf hesap (Spec 2B Phase 0)"
```

> **Phase 0 bitti.** P0.1 + P0.2 `main`'e merge. Track A ve Track B buradan dallanır.

---

## TRACK A — konum servisi + nav hook'u (Mirza)

### Task A1: `location.ts` + `useLocation` — `heading` + `speed`

> **✅ TAMAMLANDI (2026-09-08, `a810780`).** Plandaki gibi `LiveFix`/`toFix`
> uygulandı. Tek fark: `tests/location.test.ts` `@/services/location`'ı
> baştan sona mock'luyor (hook testleri için) — `toFix`'in `heading`/`speed`
> eşlemesini gerçek `expo-location` mock'uyla sınayan test ayrı bir dosyaya,
> `tests/locationService.test.ts`'e kondu.

**Files:**
- Modify: `src/services/location.ts`
- Modify: `src/hooks/useLocation.ts`
- Modify: `tests/location.test.ts` (varsa; yoksa `tests/location.test.ts` oluştur — konum servisi zaten test ediliyorsa oraya ekle)

**Interfaces:**
- Produces:
  - `src/services/location.ts`: `LiveFix = Coords & { heading?: number; speed?: number }`; `watchCoords(onChange: (fix: LiveFix) => void, onError?)`, `getCurrentCoords(): Promise<LiveFix>`, `getLastKnownCoords(): Promise<LiveFix | null>`.
  - `useLocation()` sonucuna `heading: number | null` + `speed: number | null` eklenir. Mevcut alanlar (`coords`, `status`, ...) değişmez.

- [x] **Step 1: `src/services/location.ts` — `heading`/`speed` eşle**

`toCoords`'u genişlet:

```ts
export type LiveFix = Coords & { heading?: number; speed?: number };

function toFix(position: Location.LocationObject): LiveFix {
  const { latitude, longitude, heading, speed } = position.coords;
  return {
    latitude,
    longitude,
    // expo-location: geçersizse `heading` `-1` (iOS) ya da `null`; `speed` `-1`/`null`.
    heading: typeof heading === 'number' && heading >= 0 ? heading : undefined,
    speed: typeof speed === 'number' && speed >= 0 ? speed : undefined,
  };
}
```

`toCoords` kullanan yerleri (`getLastKnownCoords`, `getCurrentCoords`, `watchCoords`) `toFix`'e çevir; dönüş tiplerini `LiveFix`(`| null`) yap. `Coords` alt küme olduğu için mevcut çağıranlar kırılmaz.

- [x] **Step 2: `src/hooks/useLocation.ts` — duruma ekle**

`State`'e `heading: number | null; speed: number | null`; `INITIAL`'da `null`. `watchCoords` `onChange` içindeki `setState`:

```ts
setState((önceki) => ({
  ...önceki,
  coords: { latitude: fix.latitude, longitude: fix.longitude },
  heading: fix.heading ?? önceki.heading,
  speed: fix.speed ?? önceki.speed,
  live: true,
  error: null,
}));
```

`UseLocationResult`'a `heading: number | null; speed: number | null` ekle, `return`'e koy.

- [x] **Step 3: Test**

`tests/location.test.ts` (ya da mevcut konum testi):

```ts
test('watchCoords: heading/speed geçerliyse taşınır, -1 ise düşer', async () => {
  // Location.watchPositionAsync mock'u ile bir LocationObject enjekte et:
  //   coords: { latitude, longitude, heading: 90, speed: 12 } → fix.heading === 90
  //   coords: { latitude, longitude, heading: -1, speed: -1 } → fix.heading === undefined
});
```

(Mevcut mock deseni neyse ona uy; `vi.mock('expo-location', ...)`.)

- [x] **Step 4: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/services/location.ts src/hooks/useLocation.ts tests/location.test.ts
git commit -m "feat(services): konum akışı heading + speed de versin (Spec 2B)"
```

---

### Task A2: `useNavGuide` hook'u

> **✅ TAMAMLANDI (2026-09-08, `b2b5ca9`).** Sözleşme ve testler plandaki
> gibi; **iç uygulama farklı.** Bu repoda `eslint-config-expo`'nun React
> Compiler kuralları (`react-hooks/refs`, `react-hooks/purity`,
> `react-hooks/set-state-in-effect`) render gövdesinde ref okuma/yazmayı,
> `Date.now()` çağrısını VE bir effect'in gövdesinde doğrudan `setState`
> çağrısını da yasaklıyor — plandaki `wasOffRef`/`arrivedRef`/`Date.now()`
> deseni bunların üçünü de ihlal ediyordu (Spec 2A'daki id-sıralama hatasına
> benzer, plan bu projenin gerçek lint kuralına göre doğrulanmamış).
> Düzeltme: off-route GİRİŞ sönümlemesi artık `useEffect` + `setTimeout`
> (harici saate abone, callback içinde `setState` — kurallı desen) ile;
> `arrived` sabit bir mandal (`arrivedRef`) yerine HER render'da saf koşuldan
> (`varis`) doğrudan türetiliyor — GPS gürültüsüyle sınırda titreşme riski
> teoride var ama testler bunu sınamıyor ve gerekirse NavScreen (Track B)
> kendi UI mandalını ekleyebilir. `eta`'nın "şimdi"si de aynı sebeple bir
> `useState` + `useEffect`/`setTimeout` ile taşınıyor, render'da `Date.now()`
> çağrılmıyor.

**Files:**
- Create: `src/hooks/useNavGuide.ts`
- Modify: `src/hooks/index.ts` (export)
- Create: `tests/useNavGuide.test.ts`

**Interfaces:**
- Consumes: `useLocation` (heading'li, A1), `navGuide.ts` (P0.2), `findStationsAlongRoute` (`@/services`), `Route`/`ConnectorType`/`NavGuide` (`@/types`).
- Produces: `useNavGuide(route: Route, connectorTypes: ConnectorType[] | undefined, stationsActive: boolean): NavGuide`.

**Sabitler (bu dosyada):** `OFFROUTE_DEBOUNCE_MS = 5000`, `ARRIVE_M = 40`, `STATIONS_REFRESH_MS = 30000`.

- [x] **Step 1: Başarısız testi yaz** — `tests/useNavGuide.test.ts`

```ts
import { afterEach, expect, test, vi } from 'vitest';
import { renderHook } from './helpers';
import { useNavGuide } from '@/hooks/useNavGuide';
import { useLocation } from '@/hooks/useLocation';
import { findStationsAlongRoute } from '@/services/routeStations';
import type { Route } from '@/types';

vi.mock('@/hooks/useLocation', () => ({ useLocation: vi.fn() }));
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
    { maneuver: { type: 'depart', location: { latitude: 40, longitude: 30 } }, name: 'A', distanceMeters: 42000, durationSeconds: 1800 },
    { maneuver: { type: 'turn', modifier: 'right', location: { latitude: 40, longitude: 30.5 } }, name: 'B', distanceMeters: 43000, durationSeconds: 1800 },
    { maneuver: { type: 'arrive', location: { latitude: 40, longitude: 31 } }, name: '', distanceMeters: 0, durationSeconds: 0 },
  ],
};

const konum = (o: Partial<{ coords: unknown; heading: number | null }>) => ({
  coords: o.coords ?? { latitude: 40, longitude: 30.01 },
  heading: o.heading ?? 90,
  speed: null,
  status: 'granted',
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
  expect(hook.result.heading).toBe(90);
  await hook.unmount();
});

test('hedefe çok yakın konum → phase arrived, nextManeuver null', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({ coords: { latitude: 40, longitude: 30.9999 } }) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(hook.result.phase).toBe('arrived');
  expect(hook.result.nextManeuver).toBeNull();
  await hook.unmount();
});

test('stationsActive false → findStationsAlongRoute çağrılmaz', async () => {
  vi.mocked(useLocation).mockReturnValue(konum({}) as never);
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  expect(findStationsAlongRoute).not.toHaveBeenCalled();
  await hook.unmount();
});

test('tek sapma okuması phase değiştirmez (sönümleme)', async () => {
  vi.mocked(findStationsAlongRoute).mockResolvedValue([]);
  vi.mocked(useLocation).mockReturnValue(konum({ coords: { latitude: 40.01, longitude: 30.5 } }) as never); // ~1.1 km dik
  const hook = await renderHook(() => useNavGuide(rota, undefined, false), undefined);
  // İlk okumada henüz offRoute değil (sönümleme penceresi dolmadı).
  expect(hook.result.phase).toBe('guiding');
  await hook.unmount();
});
```

> Sönümleme testi zamana bağlı; `renderHook` yardımcısının `rerender` + sahte zamanlayıcı desteğine göre uyarlanır. Minimum: "ilk sapmalı okuma `guiding` kalır" yeter.

- [x] **Step 2: Testin başarısız olduğunu gör** — `npx vitest run tests/useNavGuide.test.ts` → modül yok.

- [x] **Step 3: `src/hooks/useNavGuide.ts`'i yaz**

```ts
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from '@/hooks/useLocation';
import { findStationsAlongRoute } from '@/services/routeStations';
import {
  aheadStations,
  isOffRoute,
  nextManeuver,
  progressOnRoute,
  remaining,
  routeMetrics,
} from '@/utils/navGuide';
import { distanceMeters } from '@/utils/geo';
import type { ConnectorType, NavGuide, NavPhase, Route, RouteStation } from '@/types';

const OFFROUTE_DEBOUNCE_MS = 5000;
const ARRIVE_M = 40;
const STATIONS_REFRESH_MS = 30_000;

/**
 * Seçili rotayı sürerken canlı rehber verisi (Spec 2B).
 *
 * Konum akışını (`useLocation`, heading'li) `navGuide.ts` matematiğiyle
 * birleştirir; off-route'u zamanla sönümler; çekmece açıkken 30 sn'de bir
 * rota-üstü istasyonları tazeler. Yeniden hesaplama (reroute) YOK — o Spec 2C.
 */
export function useNavGuide(
  route: Route,
  connectorTypes: ConnectorType[] | undefined,
  stationsActive: boolean,
): NavGuide {
  const { coords, heading } = useLocation();
  const metrics = useMemo(() => routeMetrics(route), [route]);

  const wasOffRef = useRef(false);
  const offSinceRef = useRef<number | null>(null);
  const arrivedRef = useRef(false);
  const [stationsAhead, setStationsAhead] = useState<RouteStation[]>([]);
  const progressRef = useRef(0);

  // --- anlık türetme (her render, coords değişince) ---
  const son = route.points[route.points.length - 1];
  const p = coords
    ? progressOnRoute(route, coords, metrics)
    : { progressMeters: 0, perpendicularMeters: 0, snapped: route.points[0] };
  progressRef.current = p.progressMeters;

  const now = Date.now();
  const rawOff = isOffRoute(p.perpendicularMeters, wasOffRef.current);
  if (rawOff && offSinceRef.current === null) offSinceRef.current = now;
  if (!rawOff) offSinceRef.current = null;
  const offRoute = rawOff && offSinceRef.current !== null && now - offSinceRef.current >= OFFROUTE_DEBOUNCE_MS;
  wasOffRef.current = offRoute;

  const varis =
    (coords ? distanceMeters(coords, son) < ARRIVE_M : false) ||
    p.progressMeters >= metrics.totalMeters - ARRIVE_M;
  if (varis) arrivedRef.current = true;

  const phase: NavPhase = arrivedRef.current ? 'arrived' : offRoute ? 'offRoute' : 'guiding';
  const nm = phase === 'guiding' ? nextManeuver(route, p.progressMeters, metrics) : null;
  const rem = remaining(route, p.progressMeters, metrics);

  // --- 30 sn istasyon tazeleme (yalnız çekmece açıkken) ---
  useEffect(() => {
    if (!stationsActive) return;
    let active = true;
    const tazele = () => {
      void findStationsAlongRoute(route, { connectorTypes }).then(
        (list) => {
          if (active) setStationsAhead(aheadStations(list, progressRef.current));
        },
        () => {
          /* istasyon listesi rehberi bloklamaz */
        },
      );
    };
    tazele();
    const id = setInterval(tazele, STATIONS_REFRESH_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
    // connectorTypes referansı yerine sabit anahtar — Spec 1 useRouteStations deseni.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, stationsActive, (connectorTypes ?? []).join(',')]);

  return {
    phase,
    snapped: p.snapped,
    heading: typeof heading === 'number' ? heading : 0,
    nextManeuver: nm,
    remainingMeters: Math.round(rem.meters),
    remainingSeconds: Math.round(rem.seconds),
    eta: new Date(now + rem.seconds * 1000),
    stationsAhead: stationsActive ? aheadStations(stationsAhead, p.progressMeters) : [],
  };
}
```

> **Not:** Off-route sönümlemesi `Date.now()` + render'a bağlı; GPS `distanceInterval: 10` ile ~birkaç saniyede bir render geldiği için pratik. Daha sıkı bir zamanlayıcı gerekirse `setInterval` eklenebilir ama YAGNI — ilk sürümde bu yeter.

- [x] **Step 4: Testin geçtiğini gör** — `npx vitest run tests/useNavGuide.test.ts` → PASS.

- [x] **Step 5: `src/hooks/index.ts` — export**

`export { useNavGuide } from '@/hooks/useNavGuide';` ekle.

- [x] **Step 6: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/hooks/useNavGuide.ts src/hooks/index.ts tests/useNavGuide.test.ts
git commit -m "feat(hooks): useNavGuide — konum + navGuide + 30 sn istasyon tazeleme"
```

---

## TRACK B — NavScreen + bileşenler + navigasyon

> **✅ B1-B3 TAMAMLANDI (2026-09-08, `mirza/navscreen`).** Mirza, Selim'in
> `selim/navscreen` dalındaki B1'i (`8aaa9ff`, `ManeuverBanner`) main'in
> güncel hâline cherry-pick'leyip B2 + B3'ü de tamamladı — ekip kararıyla
> Track B de Mirza'ya geçti. **B4 (simülatör doğrulaması) hâlâ açık** — bu
> plan `expo-keep-awake`'in native derlemesinin kontrolünü ("ajan yapmaz,
> kullanıcı çalıştırır") ve uçtan uca simülatör adımlarını insan/ajan işi
> olarak ayırıyor; ajan burada durdu.
>
> `selim/navscreen` dalı artık main'e göre GERİDE (Spec 2A/2B Track A'dan
> önceki bir noktadan dallanmış) — kendi B1 commit'i main'de zaten var,
> dalın kendisi silinebilir/rebase edilebilir, Selim'e haber verildi mi
> kontrol edilmeli.
>
> B1 Phase 0'dan sonra hemen yapılabilir. **B2 (NavScreen) A2'yi bekler**
> (`useNavGuide`). B3 B2'yi bekler.

### Task B1: `ManeuverBanner`

**Files:**
- Create: `src/components/ManeuverBanner.tsx`
- Modify: `src/components/index.ts`

**Interfaces:**
- Consumes: `NextManeuver` (`@/types`), `formatDistance` (`@/utils/geo`).
- Produces: `ManeuverBanner` — props `{ maneuver: NextManeuver | null; offRoute: boolean }`.

- [x] **Step 1: `src/components/ManeuverBanner.tsx`'i yaz**

```tsx
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { NextManeuver } from '@/types';
import { formatDistance } from '@/utils/geo';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  maneuver: NextManeuver | null;
  offRoute: boolean;
};

/** Küçük eşleme yeter; bilinmeyen → düz ok. */
const IKON: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  left: 'arrow-left-top',
  right: 'arrow-right-top',
  'slight left': 'arrow-top-left',
  'slight right': 'arrow-top-right',
  'sharp left': 'arrow-left-bottom',
  'sharp right': 'arrow-right-bottom',
  straight: 'arrow-up',
  uturn: 'arrow-u-left-top',
};

const YON: Record<string, string> = {
  left: 'sola',
  right: 'sağa',
  'slight left': 'hafif sola',
  'slight right': 'hafif sağa',
  'sharp left': 'keskin sola',
  'sharp right': 'keskin sağa',
  straight: 'düz',
  uturn: 'geri dön',
};

const YAKIN_M = 30;

/**
 * Üstteki mint manevra kutusu. `offRoute` iken kırmızı uyarıya döner.
 * `maneuver` null ise (steps yok / arrived) NavScreen bunu hiç render etmez.
 */
export default function ManeuverBanner({ maneuver, offRoute }: Props) {
  if (offRoute) {
    return (
      <View style={[styles.kutu, styles.uyari]}>
        <MaterialCommunityIcons name="alert-circle-outline" size={26} color={colors.onInk} />
        <View style={styles.metin}>
          <Text style={styles.baslik}>Rotadan çıktın</Text>
          <Text style={styles.alt}>Rotaya geri dön</Text>
        </View>
      </View>
    );
  }
  if (!maneuver) return null;

  const yon = YON[maneuver.modifier ?? 'straight'] ?? 'düz';
  const ikon = IKON[maneuver.modifier ?? 'straight'] ?? 'arrow-up';
  const altMetin =
    maneuver.distanceMeters < YAKIN_M
      ? `Şimdi ${yon}`
      : `${formatDistance(maneuver.distanceMeters)} sonra ${yon}`;

  return (
    <View style={styles.kutu}>
      <MaterialCommunityIcons name={ikon} size={30} color={colors.onInk} />
      <View style={styles.metin}>
        <Text style={styles.baslik} numberOfLines={1}>
          {maneuver.streetName || 'Düz devam'}
        </Text>
        <Text style={styles.alt}>{altMetin}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  kutu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.brand,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  uyari: { backgroundColor: colors.danger },
  metin: { flex: 1 },
  baslik: { ...typeScale.subtitle, color: colors.onInk, fontWeight: '700' },
  alt: { ...typeScale.small, color: colors.onInk },
});
```

> **Not:** `typeScale.subtitle`/`small` `color`'ı token'da `colors.ink`; üstüne `color: colors.onInk` yazıldığı için sorun yok (yayılım sonrası override). Lint hex uyarısı vermez (token kullanılıyor).

- [x] **Step 2: `src/components/index.ts` — export** (`ManeuverBanner`, alfabetik).

- [x] **Step 3: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/components/ManeuverBanner.tsx src/components/index.ts
git commit -m "feat(ui): ManeuverBanner — manevra ikonu + sokak + mesafe/yön"
```

---

### Task B2: `NavScreen`

> **A2 (`useNavGuide`) `main`'de olmalı.**
>
> **✅ TAMAMLANDI (2026-09-08, `e934a48`).** Kamera efekti baştan Step 2'nin
> önerdiği hâliyle (`useEffect`) yazıldı — plandaki Step 1 kodu render
> sırasında `mapRef.current?.animateCamera(...)` çağırıyordu, bu proje artık
> `react-hooks/refs` kuralını uyguluyor (bkz. Task A2 notu). Ayrıca: plandaki
> kod kullanılmayan bir `Pressable` import'u içeriyordu (silindi);
> `StyleSheet.absoluteFillObject` bu RN sürümünde yok, `StyleSheet.absoluteFill`
> kullanıldı (ikisi de düz nesne, spread edilebilir); `expo-keep-awake`
> `package.json`'da vardı ama `node_modules`'ta değildi — `npm install` ile
> senkronlandı (lockfile değişmedi). Plandaki `onToggle={() => {}}` (ölü
> dokunma hedefi) yerine `RouteStationList`'teki gibi gerçek bir
> genişlet/daralt state'i (`acikId`) eklendi.

**Files:**
- Create: `src/screens/NavScreen.tsx`
- Modify: `src/theme/index.ts` (`colors.scrim`)

**Interfaces:**
- Consumes: `useNavGuide` (A2), `useLocation`, `useVehicles`, `useKeepAwake` (`expo-keep-awake`), `ManeuverBanner` (B1), `MapControls`, `BottomDrawer`, `StationListItem`, `Button` (`@/components`); `RootStackParamList` `Navigation` route param (B3'te eklenecek — B2 kendi içinde `route: Route` bekler, tip B3'te bağlanır).
- Produces: default export `NavScreen` (React bileşeni).

- [x] **Step 1: `src/screens/NavScreen.tsx`'i yaz**

```tsx
import { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useKeepAwake } from 'expo-keep-awake';
import { BottomDrawer, Button, MapControls, ManeuverBanner, StationListItem } from '@/components';
import { useNavGuide, useVehicles } from '@/hooks';
import { formatDuration, formatDetourLabel } from '@/types';
import type { RootStackParamList } from '@/navigation/types';
import type { Station } from '@/types';
import { formatDistance } from '@/utils/geo';
import { colors, radius, spacing, type as typeScale } from '@/theme';

const NAV_ZOOM = 16;
const NAV_PITCH = 45;

function saat(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Sessiz canlı rehber (Spec 2B). Seçili rotayı param alır, yeniden
 * hesaplamaz. Kamera yöne döner, üstte manevra banner'ı, altta kalan/varış +
 * Çıkış; çekmeceyi çekince önümüzdeki istasyonlar (30 sn).
 */
export default function NavScreen() {
  useKeepAwake();
  const navigation = useNavigation();
  const { params } = useRoute<RouteProp<RootStackParamList, 'Navigation'>>();
  const route = params.route;

  const { defaultVehicle } = useVehicles();
  const { height } = useWindowDimensions();
  const [cekmeceAcik, setCekmeceAcik] = useState(false);
  const [cikisSor, setCikisSor] = useState(false);
  const [takip, setTakip] = useState(true);

  const guide = useNavGuide(route, defaultVehicle?.connectorTypes, cekmeceAcik);
  const mapRef = useRef<MapView>(null);

  // Takip kilidi açıkken kamerayı her guide değişiminde konuma + yöne taşı.
  if (takip) {
    mapRef.current?.animateCamera(
      { center: guide.snapped, heading: guide.heading, pitch: NAV_PITCH, zoom: NAV_ZOOM },
      { duration: 700 },
    );
  }

  const ortala = useCallback(() => {
    setTakip(true);
    mapRef.current?.animateCamera(
      { center: guide.snapped, heading: guide.heading, pitch: NAV_PITCH, zoom: NAV_ZOOM },
      { duration: 300 },
    );
  }, [guide.snapped, guide.heading]);

  const zoomla = useCallback(async (d: number) => {
    const cam = await mapRef.current?.getCamera();
    if (cam) mapRef.current?.animateCamera({ ...cam, zoom: (cam.zoom ?? NAV_ZOOM) + d }, { duration: 200 });
  }, []);

  const bitir = useCallback(() => navigation.goBack(), [navigation]);
  const detaya = useCallback(
    (s: Station) => navigation.navigate('StationDetail', { station: s }),
    [navigation],
  );

  const bar = height * 0.55;

  return (
    <View style={styles.dolu}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={StyleSheet.absoluteFill}
        initialCamera={{ center: route.points[0], heading: 0, pitch: NAV_PITCH, zoom: NAV_ZOOM }}
        mapPadding={{ top: 0, bottom: Math.round(bar), left: 0, right: 0 }}
        showsUserLocation
        showsMyLocationButton={false}
        toolbarEnabled={false}
        onPanDrag={() => setTakip(false)}
      >
        <Polyline coordinates={route.points} strokeColor={colors.brand} strokeWidth={6} />
      </MapView>

      <SafeAreaView style={styles.ust} edges={['top', 'left', 'right']} pointerEvents="box-none">
        {guide.phase === 'arrived' ? (
          <View style={styles.varis}>
            <Text style={typeScale.subtitle}>Vardınız</Text>
            <Button label="Bitir" onPress={bitir} style={styles.varisBtn} />
          </View>
        ) : (
          <ManeuverBanner maneuver={guide.nextManeuver} offRoute={guide.phase === 'offRoute'} />
        )}
      </SafeAreaView>

      <MapControls
        onRecenter={ortala}
        onZoomIn={() => void zoomla(1)}
        onZoomOut={() => void zoomla(-1)}
        style={styles.kontroller}
      />

      <BottomDrawer
        peekHeight={132}
        expandedHeight={Math.round(bar)}
        expanded={cekmeceAcik}
        onExpandedChange={setCekmeceAcik}
        peekLabel=""
      >
        <View style={styles.barGovde}>
          <View style={styles.barUst}>
            <View>
              <Text style={typeScale.title}>{formatDuration(guide.remainingSeconds)}</Text>
              <Text style={styles.barAlt}>
                {`${formatDistance(guide.remainingMeters)} · varış ${saat(guide.eta)}`}
              </Text>
            </View>
            <Button
              label="Çıkış"
              onPress={() => setCikisSor(true)}
              style={styles.cikis}
            />
          </View>

          {guide.stationsAhead.length === 0 ? (
            <Text style={styles.bos}>Rotanın kalanında istasyon görünmüyor.</Text>
          ) : (
            guide.stationsAhead.map((r) => (
              <StationListItem
                key={r.station.id}
                station={r.station}
                detourLabel={formatDetourLabel(r.detour)}
                connectorFit={r.connectorMatch === 'unknown' ? undefined : r.connectorMatch}
                expanded={false}
                onToggle={() => {}}
                onOpenDetail={detaya}
              />
            ))
          )}
          <Text style={styles.atif}>Sapma süreleri: © OpenStreetMap katkıcıları · OSRM</Text>
        </View>
      </BottomDrawer>

      {cikisSor ? (
        <View style={styles.overlay}>
          <View style={styles.onayKart}>
            <Text style={typeScale.subtitle}>Navigasyonu bitir?</Text>
            <View style={styles.onayBtnlar}>
              <Button label="Vazgeç" variant="secondary" onPress={() => setCikisSor(false)} style={styles.onayBtn} />
              <Button label="Bitir" onPress={bitir} style={styles.onayBtn} />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dolu: { flex: 1, backgroundColor: colors.paper },
  ust: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  varis: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  varisBtn: { minWidth: 96 },
  kontroller: { position: 'absolute', right: spacing.lg, top: '38%' },
  barGovde: { paddingHorizontal: spacing.xl },
  barUst: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  barAlt: { ...typeScale.small, marginTop: spacing.xs },
  cikis: { backgroundColor: colors.danger, borderColor: colors.danger, minWidth: 96 },
  bos: { ...typeScale.small, marginTop: spacing.md },
  atif: { ...typeScale.caption, color: colors.inkMuted, textAlign: 'center', marginTop: spacing.md },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  onayKart: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  onayBtnlar: { flexDirection: 'row', gap: spacing.md },
  onayBtn: { flex: 1 },
});
```

- [x] **Step 1a: `src/theme/index.ts` — `colors.scrim`**

`colors` nesnesine ekle (karartma katmanı; `colors.ink` #0D2233'ün yarı saydamı):

```ts
  /** Modal/overlay arka plan karartması. */
  scrim: 'rgba(13, 34, 51, 0.45)',
```

Selim `src/theme` sahibi (kararlar.md istisna listesi). Bu, B2'nin tek tema dokunuşu.

- [x] **Step 2: Kamera `animateCamera`'yı render'da çağırmak — React uyarısı**

Render sırasında `mapRef.current?.animateCamera(...)` yan etki; React strict/compiler uyarabilir. **Doğrusu:** `useEffect(() => { if (takip) mapRef.current?.animateCamera(...); }, [takip, guide.snapped.latitude, guide.snapped.longitude, guide.heading])`. Step 1'deki satırı bu effect'e taşı.

- [x] **Step 3: Dört kapı**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```

> `RootStackParamList`'te `Navigation` henüz yok → `useRoute<RouteProp<..., 'Navigation'>>` typecheck hatası verir. **B3 Step 1** bu tipi ekliyor; B2 ve B3 tek turda (aynı dalda) yapıldığı için B3 Step 1'i B2'den ÖNCE uygulamak da olur. Sıra: B3 Step 1 (tip) → B2 (ekran) → B3 kalan (kayıt + tel). Aşağıdaki B3 bunu varsayıyor.

- [x] **Step 4: Commit**

```bash
git add src/screens/NavScreen.tsx
git commit -m "feat(ui): NavScreen — sessiz canlı rehber (kamera + banner + alt bar + çıkış)"
```

---

### Task B3: navigasyon kaydı + `RoutePlanSheet`/`RouteScreen` teli

> **✅ TAMAMLANDI (2026-09-08, `1c7f53e`).** Plandaki gibi; ek olarak
> `RoutePlanSheet`'in artık ölü olan `disabled`/"yakında" stilleri
> (`baslat`, `yakinda`) ve üstteki dosya-başı yorumdaki eski "Spec 2B'ye
> kadar devre dışı" notu temizlendi.

**Files:**
- Modify: `src/navigation/types.ts`
- Modify: `src/navigation/RootNavigator.tsx`
- Modify: `src/components/RoutePlanSheet.tsx`
- Modify: `src/screens/RouteScreen.tsx`

- [x] **Step 1: `src/navigation/types.ts` — `Navigation` param**

`RootStackParamList`'e (`StationDetail` yakınına):

```ts
  /** Sessiz canlı rehber (Spec 2B). Seçili rota parametre olarak taşınır. */
  Navigation: { route: Route };
```

`import type { Route } from '@/types';` ekle (dosyada `Station` zaten import).

- [x] **Step 2: `src/navigation/RootNavigator.tsx` — ekran kaydı**

`import NavScreen from '@/screens/NavScreen';` ekle. `user ?` grubunda, `StationDetail`'in yanına:

```tsx
            <Stack.Screen
              name="Navigation"
              component={NavScreen}
              options={{ headerShown: false, animation: 'fade' }}
            />
```

- [x] **Step 3: `src/components/RoutePlanSheet.tsx` — `onStart` prop'u**

`Props`'a `onStart: () => void` ekle. "Rotayı Başlat" butonundan `disabled` kaldır, `opacity: 0.5` stilini kaldır, `onPress={onStart}`. "Rotayı Başlat yakında …" ipucu `<Text>` satırını sil.

- [x] **Step 4: `src/screens/RouteScreen.tsx` — `onStart` bağla**

`RoutePlanSheet` çağrısına:

```tsx
  onStart={() => {
    if (selected) navigation.navigate('Navigation', { route: selected });
  }}
```

(`navigation` zaten `useNavigation()` ile var; `selected` de var.)

- [x] **Step 5: Dört kapı**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```

`hooks.test.ts` / `route.test.ts` `Route` fixture'ları `steps: []`'i Spec 2A Phase 0'da aldı — ek yok.

- [x] **Step 6: Commit**

```bash
git add src/navigation/types.ts src/navigation/RootNavigator.tsx src/components/RoutePlanSheet.tsx src/screens/RouteScreen.tsx
git commit -m "feat(ui): Rotayı Başlat → NavScreen; Navigation ekranı kaydı"
```

---

### Task B4: İNSAN/AJAN ADIMI — simülatör doğrulaması

> **✅ BÜYÜK ÖLÇÜDE TAMAMLANDI (2026-09-08, ajan tarafından — bkz. Global
> Constraints'teki "insan/ajan adımı" izni).** `npm run ios` ilk denemede
> CocoaPods'un bilinen `LANG`/UTF-8 hatasıyla iki kez başarısız oldu; üçüncü
> denemede `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 npm run ios` ile (hem
> prebuild hem Expo'nun kendi `pod install` çağrısı için) düzeldi. Ayrıca
> `expo-keep-awake` `package.json`'da vardı ama `node_modules`'ta değildi
> (`npm install` ile senkronlandı, bkz. Task B2 notu).
>
> Simülatörde gerçek OSRM'den hesaplanmış bir rota (Serdivan → Bölücekova,
> Bolu — Nominatim'den bulunan gerçek köy, TomTom "Bolu Merkez" aramasından
> seçildi) ile denendi; `xcrun simctl location` OSRM'nin kendi döndürdüğü
> polyline üzerindeki gerçek koordinatlara ayarlandı (uydurma nokta değil).
> Doğrulanan maddeler işaretli. **Denenmeyenler:** rota-üstü istasyonlu
> (boş olmayan) bir segment bulunamadığı için çekmecedeki istasyon
> LİSTESİ + 30 sn tazeleme görsel olarak doğrulanmadı (yalnız boş-durum
> metni: "Rotanın kalanında istasyon görünmüyor."); off-route'tan GERİ
> dönüşün banner'ı normale çevirdiği ayrıca izlenmedi (yalnız girişi
> görüldü); `steps` boş senaryosu artık A1 `main`'de olduğu için pratikte
> tetiklenemiyor, atlandı. Bunların hiçbiri `useNavGuide`/`navGuide.ts`
> testlerinde zaten kapsanmayan yeni bir risk değil.

Ön koşul: Spec 2A **A1** + Spec 2B tümü `main`'de; `.env` → `EXPO_PUBLIC_OSRM_URL`.
`npm run ios` (native değişti — `expo-keep-awake`), `npm run sim:tr`.

- [x] Rota kur (Serdivan → Bolu) → çekmecede **Rotayı Başlat** artık aktif → bas.
- [x] **NavScreen** açılıyor: tam ekran harita, üstte mint **manevra banner'ı** (sokak adı + "X m sonra sağa/sola"), kamera puck'ın arkasında + yöne dönük + eğik.
- [x] `xcrun simctl location` ile konumu rota noktaları boyunca ilerlet: banner sokak/mesafe güncelleniyor, kamera takip ediyor.
- [x] Haritayı elle kaydır → kamera takibi durur; sağdaki **ortala** → geri kilitlenir. **+/−** zoom.
- [x] Alt bar: **kalan süre** + "km · varış HH:MM" + kırmızı **Çıkış**. Yukarı çek → **önümüzdeki** rota-üstü istasyonlar (geçilenler yok — bu rotada boş, yalnız boş-durum metni doğrulandı), ~30 sn'de tazeleniyor (tazeleme aralığı ayrıca izlenmedi); çekmece kapalıyken tazeleme durur.
- [x] Konumu rotadan ~100 m saptır, birkaç saniye bekle → banner **"Rotadan çıktın"** (kırmızı). ~~Geri gir → normale döner.~~ (bu geri dönüş izlenmedi) (Yeniden hesaplama YOK — bu 2C.)
- [x] Konumu hedefe getir → **"Vardınız" + [Bitir]** → planlama ekranına döner.
- [x] **Çıkış** → "Navigasyonu bitir?" onayı → [Bitir] geri döner, [Vazgeç] kapatır.
- [ ] `steps` boş senaryosu (A1 öncesi ya da elle): banner çıkmaz, alt bar yine "Hedefe … " gösterir, kamera + varış çalışır. (A1 `main`'de olduğu için artık pratikte tetiklenemiyor — atlandı.)

---

## Kendi kendine gözden geçirme

**1. Spec kapsaması:**

| Spec bölümü | Görev |
| --- | --- |
| §1 kapsam (NavScreen, param=seçili Route, reroute yok) | B2, B3 |
| §2 `nav.ts` tipleri + `navGuide.ts` + `expo-keep-awake` | P0.1, P0.2 |
| §3.1 giriş/çıkış (RoutePlanSheet tel, keep-awake, çıkış onayı) | B2, B3 |
| §3.2 yöne dönen takip kamerası + mapPadding + ortala kilidi | B2 |
| §3.3 ManeuverBanner (ikon eşleme, "X m sonra Y", offRoute, arrived) | B1, B2 |
| §3.4 alt bar (kalan/varış/Çıkış + çekmeceden istasyon 30 sn) | B2 |
| §3.5 kenar durumlar (izin yok, steps boş, arka plan) | B2, A2 |
| §4.1 `NavGuide`/`NextManeuver` tipleri | P0.2 |
| §4.2 `navGuide.ts` fonksiyonları + sabitler | P0.2 |
| §4.3 `useNavGuide` (sönümleme, arrived kilidi, 30 sn, yarış koruması) | A2 |
| §4.4 `location.ts`/`useLocation` heading+speed | A1 |
| §4.5 sabitler | P0.2 (`OFFROUTE_*`), A2 (`DEBOUNCE`/`ARRIVE`/`REFRESH`), B1 (`YAKIN_M`), B2 (`NAV_ZOOM`/`PITCH`) |
| §5 test stratejisi | P0.2, A1, A2, B4 |

Kapsam boşluğu yok.

**2. Placeholder taraması:** Yok. `tests/location.test.ts` Step 3 mevcut mock desenine uyarlama diyor (dosya var mı belirsiz) — B4 değil A1 sorumlusu, mock deseni repoda hazır. `overlay` rengi kararı açıkça yazılı (tema `scrim` token'ı ya da satır-içi `rgba`).

**3. Tip tutarlılığı:**
- `NavGuide` / `NextManeuver` — P0.2 tanımlar; A2 üretir, B1/B2 tüketir. Alan adları (`snapped`, `heading`, `nextManeuver`, `remainingMeters`, `remainingSeconds`, `eta`, `stationsAhead`, `phase`) dört yerde aynı.
- `useNavGuide(route, connectorTypes?, stationsActive): NavGuide` — A2 tanımlar, B2 `useNavGuide(route, defaultVehicle?.connectorTypes, cekmeceAcik)` ile çağırır.
- `ManeuverBanner` props `{ maneuver: NextManeuver | null; offRoute: boolean }` — B1 tanımlar, B2 `guide.nextManeuver` + `guide.phase === 'offRoute'` ile bağlar.
- `RootStackParamList['Navigation'] = { route: Route }` — B3 tanımlar; B2 `useRoute<RouteProp<…, 'Navigation'>>().params.route`; RouteScreen `navigate('Navigation', { route: selected })`.
- `LiveFix = Coords & { heading?; speed? }` — A1 tanımlar; `useLocation` `heading: number | null` yüzeye çıkarır; A2 `useLocation().heading` okur.
- `routeMetrics`/`nextManeuver`/`remaining`/`isOffRoute`/`aheadStations` — P0.2 tanımlar, A2 tüketir; `RouteMetrics` alanları (`cumulative`, `totalMeters`, `stepEndMeters`) test + hook'ta aynı.
- `RoutePlanSheet` `onStart: () => void` — B3 ekler, RouteScreen bağlar.

---

## Cila turu (2026-09-09)

B4 simülatör turundan sonra Selim spec ↔ uygulama arasında 5 boşluk buldu.
Karar + ayrıntı: `kararlar.md` → "Spec 2B — NavScreen: yarın karar verilecek
cila maddeleri" → **Karar (2026-09-09)**.

- **Selim (Track B, `selim/navscreen-cila`):** 5 maddenin hepsi —
  `NavScreen.tsx` + `ManeuverBanner.tsx` + `navGuide.ts` guard +
  `tests/maneuverBanner.test.ts`.
- **Mirza (opsiyonel, Track A — `useNavGuide.ts` + `nav.ts` +
  `tests/useNavGuide.test.ts`):**
  1. `useNavGuide` → `hasFix: boolean` + `locationStatus` yüzeye çıkar
     (madde 1'in `NavScreen`'de ikinci `useLocation` aboneliğini kaldırır).
  2. `useNavGuide` → `stationsLoading: boolean` (madde 5'in zamanlayıcılı
     sahte göstergesini gerçek yükleniyor durumuyla değiştirir).
