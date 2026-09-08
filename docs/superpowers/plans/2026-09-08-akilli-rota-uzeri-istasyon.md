# Akıllı rota-üzeri istasyon araması — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rota planlama görünümündeki "rota üzerindeki istasyonlar" listesini, kuş uçuşu mesafe yerine **gerçek sapma süresi** (OSRM ile ölçülen) + **araç soket uyumu** ile sıralayan/eleyen bir boru hattına çevirmek.

**Architecture:** İki aşamalı. Aşama 1 istemcide: rotaya dik mesafesi ≤ 600 m olan istasyonlar aday. Aşama 2: belirsiz bölgedeki (150–600 m dik) adayların gerçek "rotadan sap → istasyon → dön" ek süresi self-host **OSRM `/table`** ile ölçülür; gidiş-dönüş > 10 dk olanlar listeden düşer. Sonuç yol boyunca sıralı döner. OSRM erişilemezse hepsi "2×dik" kaba tahminine düşer (liste yine gelir, "~" işaretli).

**Tech Stack:** React Native + Expo SDK 57, TypeScript, Vitest, Zustand (mevcut `stationStore`/`stationFilters`), self-host OSRM (`osrm.cihatsengun.com`, OpenStreetMap yol verisi).

**Spec:** [`docs/superpowers/specs/2026-09-08-akilli-rota-uzeri-istasyon-tasarim.md`](../specs/2026-09-08-akilli-rota-uzeri-istasyon-tasarim.md)

## DURUM — nerede kaldık (2026-09-08)

Yeni bir oturum bu planı açtığında ilk buraya baksın.

| Aşama | Durum | Nerede |
| --- | --- | --- |
| **Phase 0** (P0.1 geo, P0.2 `RouteStation` şekli, P0.3 `opts` imzası) | ✅ **bitti, `main`'de** | `main` @ `e22b78a` — `git log --oneline` → "Spec 1 Phase 0" |
| **Track B** (B1 hook, B2 kart, B3 ekran) | ✅ **bitti, dalda** | `origin/selim/rota-uzeri-istasyon` — `main`'in 4 commit önünde. Dört kapı temiz. |
| **Track A** (A1 `routeMatrix.ts`, A2 `routeStations.ts` yeniden yazım) | ✅ **bitti, dalda** | `mirza/rota-uzeri-istasyon` — `main`'in 2 commit önünde (`a7161ea`, `eeb7c4c`). Dört kapı temiz, 107 test. |

**Sıradaki iş — birleştirme (insan kararı bekliyor):** Track B dalı `main`'e
TEK BAŞINA merge EDİLMEZ, A2'siz `routeStations.ts` mekanik stub kalırdı.
Doğru sıra: **`mirza/rota-uzeri-istasyon` → `main`** (A1+A2, tamam); sonra
`selim/rota-uzeri-istasyon` dalını güncel `main` üzerine `rebase` → merge →
**B3 Step 5** (insan simülatör doğrulaması — gerçek OSRM, gerçek rota).

**Track A ↔ Track B teması:** yok denecek kadar az. A1 yeni dosya + `env.ts`/
`.env.example`. A2 `routeStations.ts`'i **tamamen** yeniden yazıyor (P0.3 stub'ı
üzerine yazılır, sorun değil) ve `tests/services.test.ts`'ten eski
`findStationsAlongRoute` testlerini siliyor (A2 Step 5). `FindRouteStationsOptions`
tipi P0.3'te tanımlı; A2 dosyayı tam yeniden yazdığı için aynı tipi tekrar
tanımlaması sorun çıkarmaz.

## Global Constraints

- **Sürüm yükseltme YOK.** Yeni bağımlılık yok; RN/React/TS sürümleri Expo SDK 57 matrisinden. (`kararlar.md` → "Bu projeye özgü tuzaklar")
- **Ortam değişkeni okuması `process.env.EXPO_PUBLIC_X` birebir**, dinamik erişim yok, tek yer `src/config/env.ts`. Yeni: `EXPO_PUBLIC_OSRM_URL`.
- **`.env` asla commit'lenmez;** `.env.example` güncellenir (değer değil, satır).
- **Dört kapı temiz geçmeli:** `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`. Bir görev bitmeden dördü de yeşil olmalı.
- **`@/` takma adı** `src/`'ye işaret eder.
- **Ekran/bileşen dosyalarına hex renk yazma;** `src/theme` token'ları. "Uygun" rozeti için `colors.brandSoft` zemin + `colors.brand` metin (mevcut rozet deseni).
- **Commit mesajlarına `Co-Authored-By: Claude` EKLENMEZ.** Türkçe commit mesajı.
- **İş başına bir branch** (`selim/<konu>` veya `mirza/<konu>`); `main`'de çalışılmaz. `docs/` Prettier/ESLint dışı.
- **GERÇEK OSRM / Google API çağrısı YAPILMAZ.** Tüm testler mock `fetch` / mock modül. Uçtan uca simülatör doğrulaması **bir insan adımıdır** (B3 son adım) — ajan yapmaz, kullanıcıya bildirir.
- **Dosya sahipliği:** Phase 0 → ortak (önce). Track A (`src/services/`, `src/config/`) → Mirza. Track B (`src/hooks/useRouteStations.ts`, `src/screens/`, `src/components/`) → Selim. Phase 0 merge edilmeden A/B başlamaz; sonrası paralel, çakışmasız.

---

## Dosya yapısı

| Dosya | Sorumluluk | Görev |
| --- | --- | --- |
| `src/utils/geo.ts` | `projectOntoPolyline` (dik+ilerleme+snap tek geçiş), `cumulativeAlong` | P0.1 |
| `src/types/route.ts` | `RouteStation` yeni şekil + `formatDetourLabel` + `compareRouteStations` | P0.2 |
| `src/config/env.ts` | `osrmUrl` okuması | A1 |
| `.env.example` | `EXPO_PUBLIC_OSRM_URL=` satırı | A1 |
| `src/services/routeMatrix.ts` | **YENİ** — OSRM `/table` sarmalayıcı, `from` gruplama, oturum önbelleği | A1 |
| `src/services/routeStations.ts` | **YENİDEN YAZ** — iki aşamalı boru hattı | A2 |
| `src/services/index.ts` | (değişmez — `findStationsAlongRoute`, `DEFAULT_CORRIDOR_M` hâlâ export) | A2 (doğrula) |
| `src/hooks/useRouteStations.ts` | Yeni imza `(route, connectorTypes?)`, access filtresi servise taşındı | B1 |
| `src/components/RouteStationList.tsx` | Sıra `compareRouteStations`, `formatDetourLabel`, boş-durum metni | B2 |
| `src/components/StationListItem.tsx` | `detourLabel?` + `connectorFit?` prop'ları | B2 |
| `src/screens/RouteScreen.tsx` | `useVehicles().defaultVehicle?.connectorTypes` → hook; OSM/OSRM atıfı | B3 |
| `tests/services.test.ts` | (eski `findStationsAlongRoute` testleri buradan silinir) | A2 |
| `tests/routeMatrix.test.ts` | **YENİ** | A1 |
| `tests/routeStations.test.ts` | **YENİ** | A2 |
| `tests/route.test.ts` | **YENİ** — `formatDetourLabel` + `compareRouteStations` | P0.2 |
| `tests/hooks.test.ts` | `useRouteStations` testleri güncellenir | B1 |

---

## PHASE 0 — Sözleşme (önce, `main`'e merge; A ve B buradan dallanır)

> **✅ TAMAMLANDI (2026-09-08).** P0.1 (`64f8999`) + P0.2 (`c535815`) + P0.3
> (imza sözleşmesi) `main`'e fast-forward merge edildi. Dört kapı temiz. Track A
> (Mirza) ve Track B (Selim) artık `main`'den dallanıp paralel ilerleyebilir.
>
> **P0.3 — neden eklendi:** B1 ve A2 ikisi de `findStationsAlongRoute` imzasını
> `(route, opts)` şekline çeviriyordu; hangisi önce merge edilirse diğerinin
> dosyası `main`'de derlenmezdi (karşılıklı bağımlılık). Çözüm: imzayı +
> `FindRouteStationsOptions` tipini + `useRouteStations`'ın çağrısını
> **mekanik** olarak Phase 0'da değiştirmek. Gövdeler değişmedi: `routeStations.ts`
> hâlâ stub `detour`/`connectorMatch` döndürüyor (A2 doldurur), `useRouteStations`
> hâlâ `corridorMeters` parametreli (B1 `connectorTypes`'a çevirir). Yani A2 Step 3
> ve B1 Step 3 artık "imza zaten `opts`" varsayımıyla başlıyor; A2'nin
> `FindRouteStationsOptions` tanımı P0.3'tekiyle birebir aynı (yeniden tanım
> değil, dosya tam yeniden yazıldığı için sorunsuz).

### Task P0.1: `projectOntoPolyline` + `cumulativeAlong` (geo.ts)

**Files:**
- Modify: `src/utils/geo.ts` (dosya sonuna ekle)
- Test: `tests/services.test.ts` (mevcut geo testlerinin yanına)

**Interfaces:**
- Consumes: mevcut `distanceMeters`, private `projectToSegment` (aynı dosyada).
- Produces:
  - `projectOntoPolyline(point: Coords, polyline: Coords[], cumulative?: number[]): { progressMeters: number; perpendicularMeters: number; snapped: Coords }`
  - `cumulativeAlong(polyline: Coords[]): number[]` — ilk eleman `0`, `[i]` = ilk `i` köşenin kuş uçuşu toplam mesafesi.

- [ ] **Step 1: Başarısız testi yaz**

`tests/services.test.ts` içine, `progressAlongPolyline` testinin yakınına ekle. Üstteki import satırına `projectOntoPolyline, cumulativeAlong` ekle (`from '@/utils/geo'`).

```ts
test('cumulativeAlong: ilk eleman 0, artan', () => {
  const c = cumulativeAlong([
    { latitude: 40, longitude: 30 },
    { latitude: 40, longitude: 30.01 },
    { latitude: 40, longitude: 30.03 },
  ]);
  expect(c[0]).toBe(0);
  expect(c[1]).toBeGreaterThan(500);
  expect(c[2]).toBeGreaterThan(c[1]);
});

test('projectOntoPolyline: dik mesafe + ilerleme + snap tek geçişte', () => {
  const rota = [
    { latitude: 40, longitude: 30.0 },
    { latitude: 40, longitude: 30.1 },
  ];
  const r = projectOntoPolyline({ latitude: 40.001, longitude: 30.05 }, rota);
  expect(r.perpendicularMeters).toBeGreaterThan(100);
  expect(r.perpendicularMeters).toBeLessThan(120);
  expect(r.snapped.longitude).toBeCloseTo(30.05, 3);
  expect(r.snapped.latitude).toBeCloseTo(40, 4);
  const toplam = cumulativeAlong(rota)[1];
  expect(r.progressMeters).toBeGreaterThan(toplam * 0.4);
  expect(r.progressMeters).toBeLessThan(toplam * 0.6);
});

test('projectOntoPolyline: polyline ötesindeki nokta son köşeye snap', () => {
  const rota = [
    { latitude: 40, longitude: 30.0 },
    { latitude: 40, longitude: 30.1 },
  ];
  const r = projectOntoPolyline({ latitude: 40, longitude: 30.5 }, rota);
  expect(r.snapped.longitude).toBeCloseTo(30.1, 4);
});
```

- [ ] **Step 2: Testin başarısız olduğunu gör**

Run: `npx vitest run tests/services.test.ts -t projectOntoPolyline`
Expected: FAIL — `projectOntoPolyline is not a function`.

- [ ] **Step 3: Uygulamayı yaz**

`src/utils/geo.ts` sonuna ekle:

```ts
/** Polyline köşelerinin kümülatif kuş uçuşu mesafeleri. İlk eleman 0. */
export function cumulativeAlong(polyline: Coords[]): number[] {
  const out: number[] = [0];
  for (let i = 1; i < polyline.length; i += 1) {
    out.push(out[i - 1] + distanceMeters(polyline[i - 1], polyline[i]));
  }
  return out;
}

/**
 * Bir noktayı polyline'a projekte eder: rotaya dik en kısa mesafe, rota
 * başından itibaren ilerleme ve rota üzerindeki en yakın nokta — TEK geçişte.
 *
 * `distanceToPolylineMeters` + `progressAlongPolyline` ayrı iki geçiş; rota
 * üzerindeki istasyon araması her istasyon için ikisini de istiyor.
 */
export function projectOntoPolyline(
  point: Coords,
  polyline: Coords[],
  cumulative: number[] = cumulativeAlong(polyline),
): { progressMeters: number; perpendicularMeters: number; snapped: Coords } {
  if (polyline.length === 0) {
    return { progressMeters: 0, perpendicularMeters: Number.POSITIVE_INFINITY, snapped: point };
  }
  if (polyline.length === 1) {
    return {
      progressMeters: 0,
      perpendicularMeters: distanceMeters(point, polyline[0]),
      snapped: polyline[0],
    };
  }

  let nearest = Number.POSITIVE_INFINITY;
  let progressMeters = 0;
  let snapped = polyline[0];
  for (let i = 1; i < polyline.length; i += 1) {
    const a = polyline[i - 1];
    const b = polyline[i];
    const { distance, fraction } = projectToSegment(point, a, b);
    if (distance < nearest) {
      nearest = distance;
      progressMeters = cumulative[i - 1] + fraction * (cumulative[i] - cumulative[i - 1]);
      snapped = {
        latitude: a.latitude + fraction * (b.latitude - a.latitude),
        longitude: a.longitude + fraction * (b.longitude - a.longitude),
      };
    }
  }
  return { progressMeters, perpendicularMeters: nearest, snapped };
}
```

- [ ] **Step 4: Testin geçtiğini gör**

Run: `npx vitest run tests/services.test.ts`
Expected: PASS (yeni 3 test + mevcutlar).

- [ ] **Step 5: Kapılar + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/utils/geo.ts tests/services.test.ts
git commit -m "feat(geo): projectOntoPolyline + cumulativeAlong (Spec 1 Phase 0)"
```

---

### Task P0.2: `RouteStation` yeni şekil + biçimleyiciler + mekanik yeşil derleme

**Files:**
- Modify: `src/types/route.ts`
- Modify: `src/services/routeStations.ts` (yalnız mekanik: alan adı + stub — gövde A2'de değişir)
- Modify: `src/components/RouteStationList.tsx` (yalnız `detourMeters` → `perpendicularMeters` okuması)
- Test: `tests/route.test.ts` (YENİ)

**Interfaces:**
- Produces:
  - `RouteStation` (aşağıdaki şekil).
  - `formatDetourLabel(detour: RouteStation['detour']): string` — `"+4,2 km · +6 dk sapma"`, `approximate` ise `"~"` öneki.
  - `compareRouteStations(a: RouteStation, b: RouteStation, sort: 'progress' | 'detour' | 'power'): number` — sıralama karşılaştırıcısı. `power`: `maxPowerKw` null olanlar sona.

- [ ] **Step 1: Başarısız testi yaz** — `tests/route.test.ts`

```ts
import { expect, test } from 'vitest';
import { compareRouteStations, formatDetourLabel, type RouteStation } from '@/types';
import type { Station } from '@/types';

const stub = (o: Partial<RouteStation> & { id: string; power?: number | null }): RouteStation => ({
  station: { id: o.id, maxPowerKw: o.power ?? null } as Station,
  progressMeters: o.progressMeters ?? 0,
  perpendicularMeters: o.perpendicularMeters ?? 0,
  detour: o.detour ?? { addedSeconds: 0, addedMeters: 0, approximate: false },
  connectorMatch: o.connectorMatch ?? 'unknown',
});

test('formatDetourLabel: kesin ve belirsiz', () => {
  expect(
    formatDetourLabel({ addedMeters: 4200, addedSeconds: 360, approximate: false }),
  ).toBe('+4,2 km · +6 dk sapma');
  expect(
    formatDetourLabel({ addedMeters: 800, addedSeconds: 90, approximate: true }),
  ).toBe('~+800 m · +2 dk sapma');
});

test('compareRouteStations: progress artan', () => {
  const a = stub({ id: 'a', progressMeters: 100 });
  const b = stub({ id: 'b', progressMeters: 50 });
  expect([a, b].sort((x, y) => compareRouteStations(x, y, 'progress')).map((s) => s.station.id)).toEqual(['b', 'a']);
});

test('compareRouteStations: detour eklenen süreye göre artan', () => {
  const a = stub({ id: 'a', detour: { addedSeconds: 300, addedMeters: 0, approximate: false } });
  const b = stub({ id: 'b', detour: { addedSeconds: 120, addedMeters: 0, approximate: false } });
  expect([a, b].sort((x, y) => compareRouteStations(x, y, 'detour')).map((s) => s.station.id)).toEqual(['b', 'a']);
});

test('compareRouteStations: power yüksekten düşüğe, bilinmeyen sona', () => {
  const a = stub({ id: 'a', power: 50 });
  const b = stub({ id: 'b', power: 150 });
  const c = stub({ id: 'c', power: null });
  const sirali = [a, b, c].sort((x, y) => compareRouteStations(x, y, 'power')).map((s) => s.station.id);
  expect(sirali).toEqual(['b', 'a', 'c']);
});
```

- [ ] **Step 2: Testin başarısız olduğunu gör**

Run: `npx vitest run tests/route.test.ts`
Expected: FAIL — `formatDetourLabel` / `compareRouteStations` export yok.

- [ ] **Step 3: `src/types/route.ts`'i güncelle**

`RouteStation` interface'ini şununla değiştir:

```ts
/**
 * Rota koridorunda bulunan bir istasyon (Spec 1 — akıllı sürüm).
 *
 * `progressMeters` yol boyunca sıralama için. `perpendicularMeters` kuş uçuşu
 * dik mesafe (aday geçidi). `detour` bu istasyona uğrayıp rotaya dönmenin
 * yolculuğa kattığı GERÇEK ek (OSRM `/table`'dan; erişilemezse `approximate`
 * kaba tahmin). `connectorMatch` seçili araca soket uyumu.
 */
export interface RouteStation {
  station: Station;
  /** Rota başından bu noktaya kadar (kümülatif kuş uçuşu) mesafe, metre. */
  progressMeters: number;
  /** İstasyonun rotaya dik (kuş uçuşu) en kısa mesafesi, metre. */
  perpendicularMeters: number;
  /** Bu istasyona uğrayıp rotaya dönmenin yolculuğa kattığı ek (gidiş-dönüş). */
  detour: {
    addedSeconds: number;
    addedMeters: number;
    /** true = kaba tahmin (2×dik); false = OSRM `/table`'dan ölçüldü. */
    approximate: boolean;
  };
  /** Seçili araca göre soket uyumu. Araç yoksa `'unknown'`. */
  connectorMatch: 'match' | 'mismatch' | 'unknown';
}
```

Dosya sonuna (`formatDuration`'ın altına) ekle:

```ts
import { formatDistance } from '@/utils/geo';

/** "+4,2 km · +6 dk sapma" — `approximate` ise "~" öneki. */
export function formatDetourLabel(detour: RouteStation['detour']): string {
  const dk = Math.max(1, Math.round(detour.addedSeconds / 60));
  const on = detour.approximate ? '~' : '';
  return `${on}+${formatDistance(detour.addedMeters)} · +${dk} dk sapma`;
}

/** Rota istasyon listesi sıralama karşılaştırıcısı. */
export function compareRouteStations(
  a: RouteStation,
  b: RouteStation,
  sort: 'progress' | 'detour' | 'power',
): number {
  if (sort === 'progress') return a.progressMeters - b.progressMeters;
  if (sort === 'detour') return a.detour.addedSeconds - b.detour.addedSeconds;
  // power: bilinmeyen güç hangi yönde olursa olsun sona
  const ag = a.station.maxPowerKw;
  const bg = b.station.maxPowerKw;
  if (ag === null && bg === null) return 0;
  if (ag === null) return 1;
  if (bg === null) return -1;
  return bg - ag;
}
```

`import` satırını dosyanın en üstündeki importlarla birleştir (ayrı bir `import` bloğu yeterli; `route.ts` zaten `@/utils/geo`'ya bağımlı değildi ama bağımlılık döngüsü yok — `geo.ts` yalnız `@/types`'e bağlı, `route.ts` `@/types/route` alt modülü).

- [ ] **Step 4: `src/types/index.ts` — yeni export'lar**

`export type { Route, RouteStation } from '@/types/route';` satırının yanına:

```ts
export { formatDuration, formatDetourLabel, compareRouteStations } from '@/types/route';
```

(`formatDuration` zaten başka yerden export ediliyorsa tekrar etme — dosyayı oku, yoksa ekle.)

- [ ] **Step 5: `src/services/routeStations.ts` — mekanik uyum (gövde A2'de)**

`koridorda.push({ ... })` bloğunda `detourMeters:` alanını `perpendicularMeters:` yap ve iki stub alan ekle:

```ts
    koridorda.push({
      station: istasyon,
      perpendicularMeters: Math.round(sapma),
      progressMeters: Math.round(progressAlongPolyline(istasyon.coords, route.points, cumulative)),
      detour: { addedSeconds: 0, addedMeters: 0, approximate: true },
      connectorMatch: 'unknown',
    });
```

Dönüş sıralaması `a.progressMeters - b.progressMeters` — değişmez.

- [ ] **Step 6: `src/components/RouteStationList.tsx` — alan adı**

- Sıralama `case 'detour':` içinde `a.detourMeters - b.detourMeters` → `a.perpendicularMeters - b.perpendicularMeters` (gövde B2'de `compareRouteStations`'a taşınacak).
- `renderItem` içinde `distanceM={item.detourMeters}` → `distanceM={item.perpendicularMeters}`.

- [ ] **Step 7: Kapılar + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/types/route.ts src/types/index.ts src/services/routeStations.ts src/components/RouteStationList.tsx tests/route.test.ts
git commit -m "feat(types): RouteStation yeni şekil + formatDetourLabel/compareRouteStations (Spec 1 Phase 0)"
```

> **Phase 0 bitti.** P0.1 + P0.2 `main`'e merge edilir. Track A ve Track B buradan dallanır ve paralel ilerler.

---

## TRACK A — hesap çekirdeği (Mirza)

### Task A1: `routeMatrix.ts` — OSRM `/table` sarmalayıcı + `env.osrmUrl`

**Files:**
- Modify: `src/config/env.ts` (`env` nesnesine bir alan)
- Modify: `.env.example`
- Create: `src/services/routeMatrix.ts`
- Test: `tests/routeMatrix.test.ts`

**Interfaces:**
- Consumes: `env.osrmUrl` (string | undefined), global `fetch`.
- Produces:
  - `interface MatrixLeg { seconds: number; meters: number; snapMeters: number }`
  - `routeMatrixLegs(pairs: { from: Coords; to: Coords }[]): Promise<(MatrixLeg | null)[]>` — girdi sırasında; aynı `from` gruplanır → grup başına bir `/table` GET; önbellekte olan çift API'ye gitmez; bir grup patlarsa o elemanlar `null`; **hepsi** patlarsa fonksiyon fırlatır.
  - `_clearRouteMatrixCache(): void` — yalnız test.

- [x] **Step 1: `env.osrmUrl` ekle**

`src/config/env.ts`, `env` nesnesinde `googleDirectionsApiKey` satırının altına:

```ts
  /**
   * Self-host OSRM taban URL'si (rota-üzeri istasyon sapma hesabı, Spec 1).
   * OpenStreetMap yol verisi; istek başına ücretsiz. `kararlar.md` →
   * "Rota-üzeri istasyon". Boşsa `routeMatrix` sessizce heuristic'e düşer.
   */
  osrmUrl: process.env.EXPO_PUBLIC_OSRM_URL,
```

`.env.example` sonuna:

```
# Rota-üzeri istasyon sapma hesabı (Spec 1) — self-host OSRM, OpenStreetMap.
EXPO_PUBLIC_OSRM_URL=https://osrm.cihatsengun.com
```

- [x] **Step 2: Başarısız testi yaz** — `tests/routeMatrix.test.ts`

```ts
import { afterEach, expect, test, vi } from 'vitest';
import { routeMatrixLegs, _clearRouteMatrixCache } from '@/services/routeMatrix';

vi.mock('@/config/env', () => ({ env: { osrmUrl: 'https://osrm.test' } }));

afterEach(() => {
  vi.unstubAllGlobals();
  _clearRouteMatrixCache();
});

const okTable = (durs: (number | null)[], dists: (number | null)[], snaps: number[]) => ({
  ok: true,
  json: async () => ({
    code: 'Ok',
    durations: [[0, ...durs]],
    distances: [[0, ...dists]],
    destinations: [{ distance: 0 }, ...snaps.map((d) => ({ distance: d }))],
  }),
});

test('aynı from gruplanır → tek fetch, lon,lat sırası, girdi sırası korunur', async () => {
  const fetchMock = vi.fn(async (url: string) => {
    expect(url).toContain('/table/v1/driving/29,41;29.1,41.05;29.2,41.1');
    expect(url).toContain('sources=0');
    expect(url).toContain('annotations=duration,distance');
    return okTable([120, 300], [1500, 4000], [10, 20]);
  });
  vi.stubGlobal('fetch', fetchMock);

  const legs = await routeMatrixLegs([
    { from: { latitude: 41, longitude: 29 }, to: { latitude: 41.05, longitude: 29.1 } },
    { from: { latitude: 41, longitude: 29 }, to: { latitude: 41.1, longitude: 29.2 } },
  ]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(legs).toEqual([
    { seconds: 120, meters: 1500, snapMeters: 10 },
    { seconds: 300, meters: 4000, snapMeters: 20 },
  ]);
});

test('durations hücresi null → o çift null', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => okTable([null], [null], [5])));
  const legs = await routeMatrixLegs([
    { from: { latitude: 41, longitude: 29 }, to: { latitude: 42, longitude: 30 } },
  ]);
  expect(legs[0]).toBeNull();
});

test('ikinci çağrı önbellekten — fetch yok', async () => {
  const fetchMock = vi.fn(async () => okTable([120], [1500], [10]));
  vi.stubGlobal('fetch', fetchMock);
  const pair = { from: { latitude: 41, longitude: 29 }, to: { latitude: 41.05, longitude: 29.1 } };
  await routeMatrixLegs([pair]);
  await routeMatrixLegs([pair]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('tüm gruplar patlarsa fırlatır', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 502, json: async () => ({}) })));
  await expect(
    routeMatrixLegs([{ from: { latitude: 41, longitude: 29 }, to: { latitude: 42, longitude: 30 } }]),
  ).rejects.toThrow(/OSRM HTTP 502/);
});

test('bir grup patlar, diğeri geçerse → patlayan null, geçen dolu', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      url.includes('/driving/29,41;')
        ? okTable([120], [1500], [10])
        : { ok: false, status: 500, json: async () => ({}) },
    ),
  );
  const legs = await routeMatrixLegs([
    { from: { latitude: 41, longitude: 29 }, to: { latitude: 41.05, longitude: 29.1 } },
    { from: { latitude: 41.5, longitude: 30 }, to: { latitude: 41.6, longitude: 30.1 } },
  ]);
  expect(legs[0]).toEqual({ seconds: 120, meters: 1500, snapMeters: 10 });
  expect(legs[1]).toBeNull();
});
```

- [x] **Step 3: Testin başarısız olduğunu gör**

Run: `npx vitest run tests/routeMatrix.test.ts`
Expected: FAIL — modül yok.

- [x] **Step 4: `src/services/routeMatrix.ts`'i yaz**

```ts
import { env } from '@/config/env';
import type { Coords } from '@/types';

/**
 * OSRM `/table` sarmalayıcı — rota noktasından istasyona sürüş süresi/mesafesi
 * (Spec 1, sapma hesabı aşama 2). Self-host OSRM (`env.osrmUrl`), OpenStreetMap
 * yol verisi, istek başına ücretsiz. Sağlayıcı bu dosyada izole: başka bir
 * routing motoruna geçiş tek dosya.
 */

export interface MatrixLeg {
  seconds: number;
  meters: number;
  /** `to` koordinatının OSRM'nin bulduğu en yakın yola snap mesafesi (m). */
  snapMeters: number;
}

interface OsrmTableResponse {
  code: string;
  durations?: (number | null)[][];
  distances?: (number | null)[][];
  destinations?: { distance: number }[];
}

/** ~1 m çözünürlük — önbellek anahtarı için. */
const roundKey = (c: Coords) => `${c.latitude.toFixed(5)},${c.longitude.toFixed(5)}`;
const pairKey = (from: Coords, to: Coords) => `${roundKey(from)}->${roundKey(to)}`;

/** OSRM `lon,lat` istiyor; bizim `Coords` `{latitude, longitude}`. */
const toLonLat = (c: Coords) => `${c.longitude},${c.latitude}`;

/** Oturum boyunca; aynı rota / alternatif geçişleri yeniden istek atmıyor. */
const cache = new Map<string, MatrixLeg | null>();

async function tableForGroup(from: Coords, tos: Coords[]): Promise<(MatrixLeg | null)[]> {
  const coords = [from, ...tos].map(toLonLat).join(';');
  const url = `${env.osrmUrl}/table/v1/driving/${coords}?sources=0&annotations=duration,distance`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
  const body = (await res.json()) as OsrmTableResponse;
  if (body.code !== 'Ok' || !body.durations || !body.distances) {
    throw new Error(`OSRM code ${body.code}`);
  }

  // sources=0 → tek satır. j=0 kaynağın kendisi; istasyon i → sütun i+1.
  return tos.map((_, i) => {
    const seconds = body.durations?.[0]?.[i + 1] ?? null;
    const meters = body.distances?.[0]?.[i + 1] ?? null;
    if (seconds === null || meters === null) return null;
    const snapMeters = body.destinations?.[i + 1]?.distance ?? 0;
    return { seconds, meters, snapMeters };
  });
}

/**
 * `pairs[i].from` → `pairs[i].to` sürüş bacakları, girdi sırasında.
 *
 * Aynı `from`'lu çiftler tek `/table` çağrısında gruplanır. Önbellekte olan
 * çiftler gruptan düşülür. Bir grubun isteği patlarsa o grubun elemanları
 * `null`; **hepsi** patlarsa fonksiyon fırlatır (çağıran heuristic'e düşer).
 */
export async function routeMatrixLegs(
  pairs: { from: Coords; to: Coords }[],
): Promise<(MatrixLeg | null)[]> {
  const result: (MatrixLeg | null)[] = new Array(pairs.length).fill(null);
  const groups = new Map<string, number[]>();

  pairs.forEach((p, i) => {
    const cached = cache.get(pairKey(p.from, p.to));
    if (cached !== undefined) {
      result[i] = cached;
      return;
    }
    const gk = roundKey(p.from);
    const list = groups.get(gk);
    if (list) list.push(i);
    else groups.set(gk, [i]);
  });

  if (groups.size === 0) return result;

  const settled = await Promise.allSettled(
    [...groups.values()].map(async (idxs) => {
      const from = pairs[idxs[0]].from;
      const legs = await tableForGroup(
        from,
        idxs.map((i) => pairs[i].to),
      );
      idxs.forEach((i, k) => {
        result[i] = legs[k];
        cache.set(pairKey(pairs[i].from, pairs[i].to), legs[k]);
      });
    }),
  );

  if (settled.length > 0 && settled.every((s) => s.status === 'rejected')) {
    throw (settled[0] as PromiseRejectedResult).reason;
  }
  return result;
}

/** Yalnız test. */
export function _clearRouteMatrixCache(): void {
  cache.clear();
}
```

- [x] **Step 5: Testin geçtiğini gör**

Run: `npx vitest run tests/routeMatrix.test.ts`
Expected: PASS (5 test).

- [x] **Step 6: Kapılar + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/config/env.ts .env.example src/services/routeMatrix.ts tests/routeMatrix.test.ts
git commit -m "feat(services): routeMatrix — OSRM /table sarmalayıcı + oturum önbelleği"
```

---

### Task A2: `routeStations.ts` — iki aşamalı boru hattı (yeniden yaz)

**Files:**
- Modify (yeniden yaz): `src/services/routeStations.ts`
- Modify: `tests/services.test.ts` (eski `findStationsAlongRoute` testlerini + kullanılmayan `stationStore` mock'unu sil)
- Create: `tests/routeStations.test.ts`
- Verify (değişmez): `src/services/index.ts` — `export { DEFAULT_CORRIDOR_M, findStationsAlongRoute } from '@/services/routeStations';` hâlâ geçerli.

**Interfaces:**
- Consumes:
  - `routeMatrixLegs` (A1), `MatrixLeg` (A1).
  - `projectOntoPolyline`, `cumulativeAlong` (P0.1).
  - `RouteStation` (P0.2).
  - Mevcut: `provincesForPolyline` (`@/data/turkeyProvinces`), `ensureProvince`/`getStations` (`@/store/stationStore`), `passesAccessFilter`/`useStationFilters` (`@/store/stationFilters`), `UserError` (`@/services/errors`).
- Produces:
  - `DEFAULT_CORRIDOR_M = 600` (export — `useRouteStations` varsayılanı).
  - `interface FindRouteStationsOptions { corridorMeters?: number; connectorTypes?: ConnectorType[] }`
  - `findStationsAlongRoute(route: Route, opts?: FindRouteStationsOptions): Promise<RouteStation[]>`

- [x] **Step 1: Başarısız testi yaz** — `tests/routeStations.test.ts`

```ts
import { afterEach, expect, test, vi } from 'vitest';
import { findStationsAlongRoute } from '@/services/routeStations';
import { ensureProvince, getStations } from '@/store/stationStore';
import { routeMatrixLegs } from '@/services/routeMatrix';
import { useStationFilters } from '@/store/stationFilters';
import type { Route, Station } from '@/types';

vi.mock('@/store/stationStore', () => ({ ensureProvince: vi.fn(), getStations: vi.fn() }));
vi.mock('@/services/routeMatrix', () => ({ routeMatrixLegs: vi.fn() }));

// Batıdan doğuya, 40. enlemde düz rota (~42.6 km).
const rota: Route = {
  id: 'r0',
  points: [
    { latitude: 40, longitude: 30.0 },
    { latitude: 40, longitude: 30.5 },
  ],
  encodedPolyline: 'x',
  distanceMeters: 42600,
  durationSeconds: 1800,
};

const st = (o: Partial<Station> & { id: string; coords: Station['coords'] }): Station =>
  ({
    source: 'tomtom',
    sourceId: o.id,
    name: o.id,
    connectors: [],
    connectorCount: 0,
    maxPowerKw: null,
    currentType: 'unknown',
    operator: null,
    price: null,
    address: null,
    town: null,
    province: null,
    availability: 'unknown',
    availabilityId: null,
    ...o,
  }) as Station;

afterEach(() => {
  vi.resetAllMocks();
  useStationFilters.setState({ showRestricted: false });
});

test('dik geçit: 600 m üstü aday değil', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'yakin', coords: { latitude: 40.0003, longitude: 30.25 } }), // ~33 m dik
    st({ id: 'uzak', coords: { latitude: 40.01, longitude: 30.25 } }), // ~1,1 km dik
  ]);
  const out = await findStationsAlongRoute(rota);
  expect(out.map((r) => r.station.id)).toEqual(['yakin']);
});

test('<150 m: OSRM çağrılmaz, roadside heuristic (approximate)', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'kenar', coords: { latitude: 40.0009, longitude: 30.25 } }), // ~100 m dik
  ]);
  const out = await findStationsAlongRoute(rota);
  expect(routeMatrixLegs).not.toHaveBeenCalled();
  expect(out[0].detour.approximate).toBe(true);
  expect(out[0].detour.addedSeconds).toBeGreaterThan(0);
});

test('150–600 m: OSRM ile ölçülür, addedSeconds/Meters = 2× leg', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'belirsiz', coords: { latitude: 40.003, longitude: 30.25 } }), // ~333 m dik
  ]);
  vi.mocked(routeMatrixLegs).mockResolvedValue([{ seconds: 90, meters: 1200, snapMeters: 40 }]);
  const out = await findStationsAlongRoute(rota);
  expect(routeMatrixLegs).toHaveBeenCalledTimes(1);
  expect(out[0].detour).toEqual({ addedSeconds: 180, addedMeters: 2400, approximate: false });
});

test('OSRM sapma (2×) 10 dk aşıyorsa listeden düşer', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'cop', coords: { latitude: 40.003, longitude: 30.25 } }),
  ]);
  vi.mocked(routeMatrixLegs).mockResolvedValue([{ seconds: 400, meters: 9000, snapMeters: 30 }]); // 2×400=800 > 600
  const out = await findStationsAlongRoute(rota);
  expect(out).toEqual([]);
});

test('snap mesafesi 500 m üstü → approximate yedek', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'yolsuz', coords: { latitude: 40.003, longitude: 30.25 } }),
  ]);
  vi.mocked(routeMatrixLegs).mockResolvedValue([{ seconds: 90, meters: 1200, snapMeters: 900 }]);
  const out = await findStationsAlongRoute(rota);
  expect(out[0].detour.approximate).toBe(true);
});

test('OSRM tümden patlar → belirsizler approximate, liste yine gelir', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'a', coords: { latitude: 40.003, longitude: 30.25 } }),
  ]);
  vi.mocked(routeMatrixLegs).mockRejectedValue(new Error('OSRM down'));
  const out = await findStationsAlongRoute(rota);
  expect(out).toHaveLength(1);
  expect(out[0].detour.approximate).toBe(true);
});

test('connectorMatch: kesişiyor→match, kesişmiyor→mismatch, soket yok→unknown, araç yok→unknown', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'uygun', coords: { latitude: 40.0003, longitude: 30.2 }, connectors: [{ type: 'CCS2', powerKw: 150, count: 2 }] }),
    st({ id: 'uygunsuz', coords: { latitude: 40.0003, longitude: 30.3 }, connectors: [{ type: 'CHAdeMO', powerKw: 50, count: 1 }] }),
    st({ id: 'bilinmez', coords: { latitude: 40.0003, longitude: 30.4 }, connectors: [] }),
  ]);
  const ile = await findStationsAlongRoute(rota, { connectorTypes: ['CCS2', 'Type 2'] });
  expect(Object.fromEntries(ile.map((r) => [r.station.id, r.connectorMatch]))).toEqual({
    uygun: 'match',
    uygunsuz: 'mismatch',
    bilinmez: 'unknown',
  });
  const arasiz = await findStationsAlongRoute(rota);
  expect(arasiz.every((r) => r.connectorMatch === 'unknown')).toBe(true);
});

test('yol boyunca sıralı döner', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'sonda', coords: { latitude: 40.0003, longitude: 30.45 } }),
    st({ id: 'basta', coords: { latitude: 40.0003, longitude: 30.05 } }),
  ]);
  const out = await findStationsAlongRoute(rota);
  expect(out.map((r) => r.station.id)).toEqual(['basta', 'sonda']);
});

test('rotanın illeri HEPSİ error + aday yok → UserError', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('error');
  vi.mocked(getStations).mockReturnValue([]);
  await expect(findStationsAlongRoute(rota)).rejects.toThrow(/alınamadı/);
});

test('showRestricted=false → özel istasyon aday değil', async () => {
  vi.mocked(ensureProvince).mockResolvedValue('ready');
  vi.mocked(getStations).mockReturnValue([
    st({ id: 'acik', coords: { latitude: 40.0003, longitude: 30.2 }, access: 'public' }),
    st({ id: 'ozel', coords: { latitude: 40.0003, longitude: 30.3 }, access: 'restricted' }),
  ]);
  const out = await findStationsAlongRoute(rota);
  expect(out.map((r) => r.station.id)).toEqual(['acik']);
});
```

- [x] **Step 2: Testin başarısız olduğunu gör**

Run: `npx vitest run tests/routeStations.test.ts`
Expected: FAIL (eski gövde stub `detour` döndürüyor; birçok assert patlar).

- [x] **Step 3: `src/services/routeStations.ts`'i yeniden yaz**

Dosyanın tamamını şununla değiştir:

```ts
import { provincesForPolyline } from '@/data/turkeyProvinces';
import { UserError } from '@/services/errors';
import { routeMatrixLegs } from '@/services/routeMatrix';
import { ensureProvince, getStations } from '@/store/stationStore';
import { passesAccessFilter, useStationFilters } from '@/store/stationFilters';
import { cumulativeAlong, projectOntoPolyline } from '@/utils/geo';
import type { ConnectorType, Coords, Route, RouteStation, Station } from '@/types';

/**
 * Rotanın koridorundaki şarj istasyonları — akıllı sürüm (Spec 1).
 *
 * AŞAMA 1 (istemci): rotaya dik mesafesi ≤ `corridorMeters` (varsayılan 600 m)
 * olan istasyonlar aday, yol boyunca (`progressMeters`) sıralı.
 * AŞAMA 2: `< CLEAR_ROADSIDE_M` olanlar apaçık yol kenarı → sapma = 2×dik
 * kaba tahmini. `CLEAR_ROADSIDE_M`–`corridorMeters` arası "belirsiz bölge" →
 * OSRM `/table` ile GERÇEK sürüş süresi ölçülür; snap mesafesi çok büyük ya
 * da yol yoksa yine kaba tahmine düşülür. Gidiş-dönüş sapma
 * `> MAX_DETOUR_SECONDS` olan istasyonlar listeden düşer — Google/Apple'ın
 * "uzak istasyonu yakın gösterme" hatasını temizleyen adım budur.
 *
 * OSRM erişilemezse liste yine gelir; sapmalar `approximate: true` işaretli.
 * `docs/superpowers/specs/2026-09-08-akilli-rota-uzeri-istasyon-tasarim.md`.
 */

/** Aşama-1 dik geçidi (`useRouteStations` varsayılanı). */
export const DEFAULT_CORRIDOR_M = 600;
/** Bunun altındaki dik mesafe apaçık yol kenarı — OSRM'e sormuyoruz. */
const CLEAR_ROADSIDE_M = 150;
/** OSRM `/table` için rota bu uzunlukta dilimlere bölünür. */
const SEGMENT_M = 15_000;
/** Yol-kenarı kaba sapma hızı (~29 km/s manevra). */
const MANEUVER_MPS = 8;
/** Gidiş-dönüş sapma bunu aşarsa istasyon listeden düşer. */
const MAX_DETOUR_SECONDS = 600;
/** OSRM istasyona bundan uzak bir yola snap ettiyse ölçüm güvenilmez. */
const OSRM_SNAP_MAX_M = 500;

export interface FindRouteStationsOptions {
  /** Aşama-1 dik geçidi (m). Varsayılan `DEFAULT_CORRIDOR_M`. */
  corridorMeters?: number;
  /** Seçili aracın soket tipleri. Yoksa `connectorMatch` hep `'unknown'`. */
  connectorTypes?: ConnectorType[];
}

function connectorMatchOf(
  station: Station,
  vehicle: ConnectorType[] | undefined,
): RouteStation['connectorMatch'] {
  if (!vehicle || vehicle.length === 0) return 'unknown';
  if (station.connectors.length === 0) return 'unknown';
  const set = new Set<string>(vehicle);
  return station.connectors.some((c) => set.has(c.type)) ? 'match' : 'mismatch';
}

/** Yol kenarı için kaba sapma: 2×dik mesafe, manevra hızına bölünmüş. */
function roadsideDetour(perpMeters: number): RouteStation['detour'] {
  return {
    addedMeters: Math.round(perpMeters * 2),
    addedSeconds: Math.round((perpMeters * 2) / MANEUVER_MPS),
    approximate: true,
  };
}

interface Aday {
  station: Station;
  progressMeters: number;
  perpendicularMeters: number;
}

/** `progressMeters`'e en yakın rota köşesi — OSRM dilim origin'i. */
function nearestVertex(route: Route, cumulative: number[], progress: number): Coords {
  let bestI = 0;
  let bestD = Number.POSITIVE_INFINITY;
  for (let i = 0; i < cumulative.length; i += 1) {
    const d = Math.abs(cumulative[i] - progress);
    if (d < bestD) {
      bestD = d;
      bestI = i;
    }
  }
  return route.points[bestI];
}

export async function findStationsAlongRoute(
  route: Route,
  opts: FindRouteStationsOptions = {},
): Promise<RouteStation[]> {
  if (route.points.length < 2) return [];

  const perpGate = opts.corridorMeters ?? DEFAULT_CORRIDOR_M;
  const cumulative = cumulativeAlong(route.points);
  const showRestricted = useStationFilters.getState().showRestricted;

  // --- Aşama 1: adaylar ---
  const iller = provincesForPolyline(route.points);
  const durumlar = await Promise.all(iller.map((il) => ensureProvince(il)));
  const havuz = getStations(iller).filter((s) => passesAccessFilter(s, showRestricted));

  if (havuz.length === 0 && durumlar.length > 0 && durumlar.every((d) => d === 'error')) {
    throw new UserError('Rota üzerindeki istasyonlar alınamadı. Bağlantını kontrol et.');
  }

  const adaylar: Aday[] = [];
  for (const station of havuz) {
    const { progressMeters, perpendicularMeters } = projectOntoPolyline(
      station.coords,
      route.points,
      cumulative,
    );
    if (perpendicularMeters <= perpGate) {
      adaylar.push({ station, progressMeters, perpendicularMeters });
    }
  }
  adaylar.sort((a, b) => a.progressMeters - b.progressMeters);

  // --- Aşama 2: gerçek sapma (yalnız belirsiz bölge OSRM'e gider) ---
  const belirsiz = adaylar.filter((a) => a.perpendicularMeters >= CLEAR_ROADSIDE_M);
  const legByStation = new Map<string, MatrixLegFor>();

  if (belirsiz.length > 0) {
    const routeLen = cumulative[cumulative.length - 1] ?? 0;
    const pairs = belirsiz.map((a) => {
      const dilim = Math.floor(a.progressMeters / SEGMENT_M);
      const dilimOrta = Math.min((dilim + 0.5) * SEGMENT_M, routeLen);
      return {
        from: nearestVertex(route, cumulative, dilimOrta),
        to: a.station.coords,
        id: a.station.id,
      };
    });
    try {
      const legs = await routeMatrixLegs(pairs.map(({ from, to }) => ({ from, to })));
      pairs.forEach((p, i) => legByStation.set(p.id, legs[i]));
    } catch {
      // OSRM tümden erişilemez → belirsizlerin hepsi aşağıda heuristic'e düşer.
    }
  }

  const vehicle = opts.connectorTypes;
  const sonuc: RouteStation[] = [];
  for (const a of adaylar) {
    let detour: RouteStation['detour'];
    if (a.perpendicularMeters < CLEAR_ROADSIDE_M) {
      detour = roadsideDetour(a.perpendicularMeters);
    } else {
      const leg = legByStation.get(a.station.id) ?? null;
      detour =
        leg && leg.snapMeters <= OSRM_SNAP_MAX_M
          ? {
              addedSeconds: Math.round(2 * leg.seconds),
              addedMeters: Math.round(2 * leg.meters),
              approximate: false,
            }
          : roadsideDetour(a.perpendicularMeters);
    }

    if (detour.addedSeconds > MAX_DETOUR_SECONDS) continue;

    sonuc.push({
      station: a.station,
      progressMeters: Math.round(a.progressMeters),
      perpendicularMeters: Math.round(a.perpendicularMeters),
      detour,
      connectorMatch: connectorMatchOf(a.station, vehicle),
    });
  }
  return sonuc;
}

type MatrixLegFor = Awaited<ReturnType<typeof routeMatrixLegs>>[number];
```

- [x] **Step 4: Testin geçtiğini gör**

Run: `npx vitest run tests/routeStations.test.ts`
Expected: PASS (11 test).

- [x] **Step 5: `tests/services.test.ts`'ten eski route testlerini sil**

`tests/services.test.ts` içinde:
- `import { findStationsAlongRoute } from '@/services/routeStations';` satırını sil.
- `import { ensureProvince, getStations } from '@/store/stationStore';` satırını sil.
- `vi.mock('@/store/stationStore', () => ({ ensureProvince: vi.fn(), getStations: vi.fn() }));` satırını sil.
- `const rota = { ... }` fixture'ını ve `test('findStationsAlongRoute koridor dışını eler...')` + `test('findStationsAlongRoute rotanın illeri HEPSİ patlarsa fırlatır...')` testlerini sil.

(Bu iki testin kapsamı artık `tests/routeStations.test.ts`'te.)

- [x] **Step 6: `src/services/index.ts` doğrula**

`export { DEFAULT_CORRIDOR_M, findStationsAlongRoute } from '@/services/routeStations';` satırı değişmez — ikisi de hâlâ export ediliyor. Sadece `npm run typecheck` ile doğrula.

- [x] **Step 7: Kapılar + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/services/routeStations.ts tests/routeStations.test.ts tests/services.test.ts
git commit -m "feat(services): rota-üzeri istasyon — iki aşamalı boru hattı (dik geçit + OSRM sapma)"
```

---

## TRACK B — tüket ve göster (Selim)

> Track B, Phase 0 merge edildikten sonra Track A ile **paralel** ilerler.
> `findStationsAlongRoute` yeni imzası (`opts`) ve `RouteStation` yeni şekli
> Phase 0'dan hazır. Track A henüz merge edilmediyse `useRouteStations`
> testlerindeki `findStationsAlongRoute` zaten `vi.mock`'lu — mock, Phase 0
> şeklinde `RouteStation[]` döndürür.
>
> **✅ Track B tamamlandı (2026-09-08) — `selim/rota-uzeri-istasyon` dalında.**
> B1 (`a08def2`) + B2 (`7e0cd3a`) + B3 (`8330402`). Dört kapı temiz.
> **Merge sırası:** bu dal `main`'e TEK BAŞINA merge EDİLMEZ — Track A (A1+A2)
> önce/birlikte gitmeli. Sebep: mekanik stub `routeStations.ts` hâlâ
> `detour:{0,0,approximate:true}` + `connectorMatch:'unknown'` döndürüyor
> (liste "~+0 m · +1 dk" gösterir) ve access filtresini uygulamıyor (özel
> istasyonlar koridor listesine sızar). A2 ikisini de çözüyor. Sıra:
> A1 → A2 `main`'e → `selim/rota-uzeri-istasyon` rebase → merge → B3 Step 5
> (insan simülatör doğrulaması).

### Task B1: `useRouteStations.ts` — yeni imza `(route, connectorTypes?)`

**Files:**
- Modify: `src/hooks/useRouteStations.ts`
- Modify: `tests/hooks.test.ts`

**Interfaces:**
- Consumes: `findStationsAlongRoute(route, { connectorTypes })` (P0.2 imzası), `FindRouteStationsOptions`.
- Produces: `useRouteStations(route: Route | null, connectorTypes?: ConnectorType[]): { stations: RouteStation[]; loading: boolean; error: string | null }`. `corridorMeters` parametresi **kaldırıldı** (hiç kullanılmıyordu).

- [ ] **Step 1: Testleri güncelle** — `tests/hooks.test.ts`

- `test('changing the corridor hides the previous result while loading', ...)` testini **sil** (artık `corridorMeters` parametresi yok). İçindeki `renderHook((width: number) => useRouteStations(route, width), 1000)` kalıbı geçersiz.
- Şu testi ekle (mevcut route-station testlerinin yanına):

```ts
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
```

- Mevcut `test('a new geometry with the same route id triggers a fresh station search', ...)` testi tek argümanlı `useRouteStations(value)` kullanıyor — dokunma, geçerli kalır.

- [ ] **Step 2: Testin başarısız olduğunu gör**

Run: `npx vitest run tests/hooks.test.ts -t connectorTypes`
Expected: FAIL — `findStationsAlongRoute` `{ connectorTypes }` objesiyle çağrılmıyor (hook hâlâ eski imza).

- [ ] **Step 3: `src/hooks/useRouteStations.ts`'i güncelle**

Dosyanın tamamını şununla değiştir:

```ts
import { useEffect, useState } from 'react';
import { toUserMessage } from '@/services/errors';
import { useStationFilters } from '@/store/stationFilters';
import { findStationsAlongRoute } from '@/services/routeStations';
import type { ConnectorType, Route, RouteStation } from '@/types';

export interface UseRouteStationsResult {
  stations: RouteStation[];
  loading: boolean;
  error: string | null;
}

const NO_STATIONS: RouteStation[] = [];

/**
 * Seçili rotanın koridorundaki istasyonlar (Spec 1 — akıllı sürüm).
 *
 * Özel istasyon süzmesi artık SERVİSTE (`findStationsAlongRoute`,
 * `useStationFilters.getState()` okuyor). Hook, tercih değişince aramanın
 * yeniden koşması için `showRestricted`'ı effect bağımlılığında tutuyor.
 */
export function useRouteStations(
  route: Route | null,
  connectorTypes?: ConnectorType[],
): UseRouteStationsResult {
  const [snapshot, setSnapshot] = useState<{
    route: Route;
    list: RouteStation[];
    error: string | null;
  } | null>(null);

  const showRestricted = useStationFilters((s) => s.showRestricted);
  // Araç soketleri obje kimliği her render değişebilir; sabit bir anahtarla
  // effect bağımlılığına giriyor.
  const connKey = connectorTypes ? [...connectorTypes].sort().join(',') : '';

  useEffect(() => {
    if (!route) return;
    let active = true;
    void findStationsAlongRoute(route, { connectorTypes }).then(
      (list) => {
        if (active) setSnapshot({ route, list, error: null });
      },
      (error) => {
        if (active) setSnapshot({ route, list: [], error: toUserMessage(error) });
      },
    );
    return () => {
      active = false;
    };
    // connectorTypes yerine connKey; showRestricted servis tarafında okunuyor,
    // burada yalnız yeniden tetiklemek için.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, connKey, showRestricted]);

  const current = route && snapshot?.route === route ? snapshot : null;

  return {
    stations: current?.list ?? NO_STATIONS,
    loading: route !== null && current === null,
    error: current?.error ?? null,
  };
}
```

- [ ] **Step 4: Testlerin geçtiğini gör**

Run: `npx vitest run tests/hooks.test.ts`
Expected: PASS.

- [ ] **Step 5: Kapılar + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/hooks/useRouteStations.ts tests/hooks.test.ts
git commit -m "feat(hooks): useRouteStations — connectorTypes parametresi, access filtresi servise taşındı"
```

---

### Task B2: `RouteStationList` + `StationListItem` — sapma etiketi + soket rozeti

**Files:**
- Modify: `src/components/RouteStationList.tsx`
- Modify: `src/components/StationListItem.tsx`
- Test: `tests/route.test.ts` (P0.2'de oluştu — `compareRouteStations` kapsamı zaten var; ek yok)

**Interfaces:**
- Consumes: `compareRouteStations`, `formatDetourLabel` (P0.2); `RouteStation` (P0.2).
- Produces: `StationListItem` yeni opsiyonel prop'lar:
  - `detourLabel?: string` — verilirse `distanceM`/`distanceKind`'in ürettiği sapma satırının yerine bu yazılır.
  - `connectorFit?: 'match' | 'mismatch'` — `'match'` → yeşil "✓ aracına uygun" rozeti; `'mismatch'` → kart opaklığı ~0.6.

- [ ] **Step 1: `StationListItem.tsx` — prop'lar + render**

`Props` tipine ekle (`onCreateRoute?` yakınına):

```ts
  /**
   * Rota ekranı: hazır biçimlenmiş sapma etiketi ("+4 km · +6 dk sapma",
   * belirsizse "~..."). Verilirse `distanceM`/`distanceKind`'in ürettiği
   * detay satırının yerine bu gösterilir.
   */
  detourLabel?: string;
  /**
   * Rota ekranı: seçili araca soket uyumu. 'match' → yeşil rozet;
   * 'mismatch' → kart soluk. Verilmezse nötr.
   */
  connectorFit?: 'match' | 'mismatch';
```

Fonksiyon parametre yıkımına `detourLabel` ve `connectorFit` ekle.

Kart kökündeki `Pressable`'ın `style`'ına `connectorFit === 'mismatch'` iken `styles.soluk` ekle. `styles`'a:

```ts
  soluk: { opacity: 0.6 },
  uygunRozet: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.brandSoft,
  },
  uygunRozetMetni: { ...typeScale.caption, color: colors.brand, fontWeight: '700' },
```

Genişlemiş kart gövdesinde (`{station.connectors.length > 0 ? ... : null}` bloğunun hemen üstünde) "uygun" rozeti:

```tsx
{connectorFit === 'match' ? (
  <View style={styles.uygunRozet}>
    <MaterialCommunityIcons name="check-circle" size={12} color={colors.brand} />
    <Text style={styles.uygunRozetMetni}>Aracına uygun</Text>
  </View>
) : null}
```

Sapma satırı: `detourLabel` verildiyse, `distanceM`/`sapma` türetiminin yerine onu kullan.
- Daralmış satırdaki `{distanceM !== null ? (<Text ...>{sapma ? '+'... : ...}</Text>) : null}` bloğunu şöyle sar:
  ```tsx
  {detourLabel ? (
    <Text style={styles.detourMetni}>{detourLabel}</Text>
  ) : distanceM !== null ? (
    /* mevcut blok */
  ) : null}
  ```
- Genişlemiş karttaki `<Detay etiket={sapma ? 'Rotadan sapma' : 'Uzaklık'} deger={distanceM === null ? null : formatDistance(distanceM)} />` satırını:
  ```tsx
  <Detay
    etiket={detourLabel ? 'Rota sapması' : sapma ? 'Rotadan sapma' : 'Uzaklık'}
    deger={detourLabel ?? (distanceM === null ? null : formatDistance(distanceM))}
  />
  ```
`styles.detourMetni`: `{ ...typeScale.small, color: colors.inkSoft }`.

> **Not (Track B kararı):** biçimlemeyi `RouteStationList` yapıyor, `StationListItem` yalnız hazır metni gösteriyor — `StationsScreen`'in aynı bileşeni kullanması bozulmuyor (`detourLabel` vermeyince eski davranış).

- [ ] **Step 2: `RouteStationList.tsx` — sıra + etiket + boş durum**

- Üst importlara: `import { compareRouteStations, formatDetourLabel } from '@/types';`
- `gosterilen` `useMemo` içindeki sıralamayı değiştir:
  ```ts
  return [...suzulmus].sort((a, b) => compareRouteStations(a, b, siralama));
  ```
  (içindeki `switch` bloğunu sil.)
- `SIRALAMA_SECENEKLERI`'nde `'detour'` satırının `hint`'ini `'sapma süresi en az önce'` yap.
- `renderItem`'da `StationListItem`'a yeni prop'lar:
  ```tsx
  <StationListItem
    station={item.station}
    detourLabel={formatDetourLabel(item.detour)}
    connectorFit={item.connectorMatch === 'unknown' ? undefined : item.connectorMatch}
    expanded={acikId === item.station.id}
    onToggle={kartiCevir}
    onOpenDetail={onOpenDetail}
  />
  ```
  (`distanceM`/`distanceKind` prop'larını buradan kaldır.)
- Boş-durum metnindeki `'Koridor 1 km; güzergâh üzerinde kayıtlı şarj istasyonu görünmüyor.'` → `'Rotaya 600 m'den yakın ve 10 dk'dan az sapmalı istasyon bulunamadı.'`

- [ ] **Step 3: Kapılar + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/components/RouteStationList.tsx src/components/StationListItem.tsx
git commit -m "feat(ui): rota istasyon kartı — sapma süresi etiketi + araç soket rozeti"
```

---

### Task B3: `RouteScreen` — araç soketleri hook'a + OSM/OSRM atıfı

**Files:**
- Modify: `src/screens/RouteScreen.tsx`

**Interfaces:**
- Consumes: `useVehicles` (`@/hooks` — `{ defaultVehicle: Vehicle | null }`), `useRouteStations(route, connectorTypes?)` (B1).

- [ ] **Step 1: Aracın soketlerini hook'a bağla**

- `import` satırına `useVehicles` ekle (`from '@/hooks'`).
- `useRoutes()` çağrısının yanına:
  ```ts
  const { defaultVehicle } = useVehicles();
  ```
- `useRouteStations(selected)` → `useRouteStations(selected, defaultVehicle?.connectorTypes)`.

- [ ] **Step 2: Atıf yazısı**

Rota özetinin (`RouteCard` / süre-mesafe bilgisinin) hemen altına, küçük gri bir satır. `styles`'a `atif: { ...typeScale.caption, color: colors.inkMuted, marginTop: spacing.xs }` ekle; JSX'te rota seçiliyken göster:

```tsx
{selected ? (
  <Text style={styles.atif}>Rota: © OpenStreetMap katkıcıları · OSRM</Text>
) : null}
```

(Tam yeri Track B'nin takdirinde — rota kartının altındaki bilgi alanı. Ekrana hex renk yazma; `colors.inkMuted` kullan.)

- [ ] **Step 3: Kapılar**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```

- [ ] **Step 4: Commit**

```bash
git add src/screens/RouteScreen.tsx
git commit -m "feat(ui): rota ekranı — araç soketi hook'a bağlandı + OSM/OSRM atıfı"
```

- [ ] **Step 5: İNSAN ADIMI — simülatör doğrulaması**

Ajan bu adımı yapmaz. Kullanıcıya bildir:

> "Uygulama tarafı bitti. Uçtan uca doğrulama için simülatörde: `.env` → `EXPO_PUBLIC_OSRM_URL=https://osrm.cihatsengun.com`, `npm run ios`, `npm run sim:tr`. Rota sekmesinde bir rota oluştur → İstasyonlar sekmesine geç. Kartlarda **"+X km · +Y dk sapma"** (gerçek ölçümlerde `~` yok), araç profili varsa uygun istasyonlarda **"✓ Aracına uygun"** rozeti, uymayanlarda soluk kart görünmeli. Rotadan çok sapmalı istasyonlar (Google'ın gösterdiği türden) listede olmamalı. OSRM'yi kapatıp denersen liste yine gelmeli ama sapmalar `~` ile."

---

## Kendi kendine gözden geçirme (yazıldıktan sonra)

**1. Spec kapsaması:**

| Spec bölümü | Görev |
| --- | --- |
| §3 `RouteStation` yeni model + `projectOntoPolyline` | P0.1, P0.2 |
| §4 Aşama 1 (aday, dik geçit, access filtresi, il-error → UserError) | A2 |
| §4 Aşama 2 (`<150m` heuristic, `150–600m` OSRM, dilim gruplama, snap kontrolü, hata → approximate) | A2 |
| §4 Nihai eleme (10 dk) + `progressMeters` sırası + `connectorMatch` 3 durum | A2 |
| §5 `routeMatrix.ts` (OSRM `/table`, `lon,lat`, `from` gruplama, oturum önbelleği) | A1 |
| §6 Track A/B ayrımı + `useRouteStations` imza + UI rozet/etiket/atıf | B1, B2, B3 |
| §7 `EXPO_PUBLIC_OSRM_URL` + `.env.example` | A1 |
| §8 Sabitler (`CANDIDATE_PERP_M`/`DEFAULT_CORRIDOR_M`, `CLEAR_ROADSIDE_M`, `SEGMENT_M`, `MANEUVER_MPS`, `MAX_DETOUR_SECONDS`, `OSRM_SNAP_MAX_M`) | A2 |
| §9 Test stratejisi (geo, routeStations, routeMatrix, RouteStationList) | P0.1, A1, A2, P0.2 |

Kapsam boşluğu yok. Spec §8'de sabit adı `CANDIDATE_PERP_M`; planda `DEFAULT_CORRIDOR_M` (aynı 600 değeri) çünkü `services/index.ts` + `useRouteStations` zaten bu adı export/consume ediyor ve `opts.corridorMeters` onu besliyor — anlam aynı, gereksiz yeniden adlandırma yok.

**2. Placeholder taraması:** Yok — her adımda gerçek kod/komut var.

**3. Tip tutarlılığı:**
- `MatrixLeg { seconds, meters, snapMeters }` — A1'de tanımlı, A2'de `Awaited<ReturnType<typeof routeMatrixLegs>>[number]` ile tüketiliyor (isim tekrar etmeden).
- `RouteStation.detour { addedSeconds, addedMeters, approximate }` — P0.2, A2, B2 aynı.
- `connectorMatch: 'match' | 'mismatch' | 'unknown'` — P0.2, A2 (`connectorMatchOf`), B2 (`connectorFit` — `'unknown'` → `undefined`).
- `findStationsAlongRoute(route, opts?)` — P0.2 imza değiştirmiyor (gövde stub), A2 yeniden yazıyor, B1 `{ connectorTypes }` ile çağırıyor.
- `formatDetourLabel` / `compareRouteStations` — P0.2 tanımlı, B2 tüketiyor.
- `projectOntoPolyline` / `cumulativeAlong` — P0.1 tanımlı, A2 tüketiyor.
