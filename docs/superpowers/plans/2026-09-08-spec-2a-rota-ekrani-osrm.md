# Spec 2A — Rota ekranı yeniden düzeni + OSRM `/route` — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rota planlama ekranını Google Maps düzenine yaklaştırmak (tek hedef kutusu, "Konumunuz" satırı, soluk alternatif çizgileri, sürüklenen özet çekmecesi, ortala/+/− kontrolleri) ve rota geometrisini Google Directions'tan self-host **OSRM `/route`**'a taşımak (dönüş adımları `steps` dahil, Spec 2B için hazır).

**Architecture:** İki katman. Servis: `computeRoutes` gövdesi OSRM `/route`'a geçer, imza (`Promise<Route[]>`) sabit; `Route`'a `steps` eklenir. Arayüz: `RouteScreen` yeniden düzenlenir, üç küçük yeni bileşen (`DestinationBar`, `RoutePlanSheet`, `MapControls`) eklenir; çekmece elle yazılır (yeni bağımlılık yok). Phase 0 (`Route` tip sözleşmesi) önce `main`'e; sonra Track A (servis, Mirza) ‖ Track B (arayüz, Selim) paralel.

**Tech Stack:** React Native + Expo SDK 57, TypeScript, Vitest, `react-native-maps` (Google provider), self-host OSRM (`osrm.cihatsengun.com`, OpenStreetMap yol verisi), `Animated` + `PanResponder` (çekmece).

**Spec:** [`docs/superpowers/specs/2026-09-08-spec-2a-rota-ekrani-osrm-tasarim.md`](../specs/2026-09-08-spec-2a-rota-ekrani-osrm-tasarim.md)

## Global Constraints

- **Sürüm yükseltme YOK. Yeni bağımlılık YOK.** Çekmece `Animated`+`PanResponder` ile elle yazılır (`@gorhom/bottom-sheet` Expo SDK 57 matrisinde değil). Sürüm değişikliği gerekirse `npx expo install --fix`.
- **Ortam değişkeni okuması `process.env.EXPO_PUBLIC_X` birebir**, dinamik erişim yok, tek yer `src/config/env.ts`.
- **`.env` asla commit'lenmez;** `.env.example` güncellenir (satır, değer değil).
- **Dört kapı temiz geçmeli:** `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`. Bir görev bitmeden dördü de yeşil.
- **`@/` takma adı** `src/`'ye işaret eder.
- **Ekran/bileşen dosyalarına hex renk YOK;** `src/theme` token'ları (`colors`, `spacing`, `radius`, `type`). Turuncu (`colors.dc`) yalnız DC/yüksek güç anlamı taşır.
- **Commit mesajları Türkçe; `Co-Authored-By: Claude` EKLENMEZ.**
- **İş başına bir branch** (`selim/<konu>`, `mirza/<konu>`); `main`'de çalışılmaz. `docs/` Prettier/ESLint dışı.
- **GERÇEK OSRM / harici API çağrısı YAPILMAZ.** Tüm testler mock `fetch` / mock modül. Uçtan uca simülatör doğrulaması **bir insan/ajan adımıdır** (B5) — plan onu ayrı işaretler.
- **Dosya sahipliği:** Phase 0 → ortak (önce). Track A (`src/services/`, `src/config/`) → Mirza. Track B (`src/screens/`, `src/components/`) → Selim. Phase 0 merge edilmeden A/B başlamaz; sonrası paralel, çakışmasız.
- **Görsel:** mevcut `theme` ölçekleri; kendi iri boyutlarını uydurma. Uygulama geneli görsel inceltme ayrı iştir, bu planın kapsamı değil.

---

## Dosya yapısı

| Dosya | Sorumluluk | Görev |
| --- | --- | --- |
| `src/types/route.ts` | `RouteStep` tipi + `Route.steps` alanı | P0.1 |
| `src/types/index.ts` | `RouteStep` export | P0.1 |
| `src/services/routing.ts` | P0.1: mekanik `steps: []` stub. A1: OSRM `/route` yeniden yazım | P0.1, A1 |
| `src/config/env.ts` | `googleDirectionsApiKey` okuması silinir | A1 |
| `.env.example` | `EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY` satırı silinir | A1 |
| `tests/routing.test.ts` | **YENİDEN YAZ** — OSRM yanıt mock'u | A1 |
| `src/components/MapControls.tsx` | **YENİ** — ortala / + / − yuvarlak butonlar | B1 |
| `src/components/RoutePlanSheet.tsx` | **YENİ** — 2 kademeli sürüklenen özet çekmecesi | B2 |
| `src/utils/sheet.ts` | **YENİ** — `nearestDetent` saf yardımcı | B2 |
| `tests/sheet.test.ts` | **YENİ** — `nearestDetent` | B2 |
| `src/components/DestinationBar.tsx` | **YENİ** — "Konumunuz / hedef" iki satırlık kart | B3 |
| `src/components/index.ts` | Yeni üç bileşenin export'u | B1, B2, B3 |
| `src/screens/RouteScreen.tsx` | **YENİDEN DÜZEN** — üç durum, yeni bileşenler, soluk alternatifler | B4 |
| `tests/hooks.test.ts`, `tests/routeStations.test.ts` | `Route` fixture'larına `steps: []` | P0.1 |

---

## PHASE 0 — Sözleşme (önce, `main`'e merge; A ve B buradan dallanır)

> **✅ TAMAMLANDI (2026-09-08)** — P0.1 (`f3ee6a6`) `main`'e merge edildi.
> `Route.steps` + `RouteStep` hazır; `routing.ts` + test fixture'ları mekanik
> `steps: []` aldı. Dört kapı temiz (108 test). Track A (Mirza) ve Track B
> (Selim) artık `main`'den dallanıp paralel ilerleyebilir.
>
> **Track A → `mirza/rota-ekrani-osrm` dalında bitti (2026-09-08).** Task A1:
> `computeRoutes` OSRM `/route`'a geçti, `steps` dolduruluyor, id'ler sıralama
> SONRASI veriliyor (plandaki kod id'yi sort'tan önce veriyordu — test
> "id yeniden verilir" bekliyor, düzeltildi). `googleDirectionsApiKey` env'den
> silindi. Dört kapı temiz, 124 test (routing 8). **Sıradaki iş:** `main`'e
> merge, sonra Track B ile birlikte simülatör doğrulaması (B5, insan adımı).

### Task P0.1: `RouteStep` + `Route.steps` + mekanik yeşil derleme

**Files:**
- Modify: `src/types/route.ts`
- Modify: `src/types/index.ts`
- Modify: `src/services/routing.ts` (yalnız mekanik: her `Route` nesnesine `steps: []`)
- Modify: `Route` literali kuran test fixture'ları (`tests/hooks.test.ts`, `tests/routeStations.test.ts`, varsa başkaları)
- Test: yok (tip değişikliği + mekanik; mevcut testler yeşil kalmalı)

**Interfaces:**
- Produces:
  - `RouteStep` (aşağıdaki şekil).
  - `Route` arayüzüne `steps: RouteStep[]` (zorunlu alan).

- [ ] **Step 1: `src/types/route.ts` — `RouteStep` + `Route.steps` ekle**

`Route` arayüzüne alan ekle:

```ts
  /**
   * Dönüş adımları (OSRM `/route` `steps`). Spec 2A doldurur ama kullanmaz;
   * Spec 2B (NavScreen) manevra banner'ı için tüketir.
   */
  steps: RouteStep[];
```

Dosya sonuna (`formatDetourLabel`/`compareRouteStations`'ın altına, importların yanına `Coords` zaten var):

```ts
/**
 * Rota üzerinde tek bir sürüş adımı — OSRM `/route` `steps` öğesi.
 *
 * `maneuver.type` / `modifier` OSRM string sıralı değerleri: type ∈
 * {turn, "new name", depart, arrive, merge, "on ramp", "off ramp", fork,
 *  "end of road", roundabout, rotary, "roundabout turn", continue, ...};
 * modifier ∈ {left, right, "slight left", "slight right", "sharp left",
 *  "sharp right", straight, uturn}. Spec 2B daraltıp ikon eşler.
 */
export interface RouteStep {
  maneuver: {
    type: string;
    modifier?: string;
    /** Manevranın gerçekleştiği nokta. */
    location: Coords;
  };
  /** Adımın üzerinde ilerlenen yol/sokak adı. `""` olabilir. */
  name: string;
  /** Bu adımın uzunluğu, metre. */
  distanceMeters: number;
  /** Bu adımın süresi, saniye. */
  durationSeconds: number;
}
```

- [ ] **Step 2: `src/types/index.ts` — export**

`export type { Route, RouteStation } from '@/types/route';` satırını
`export type { Route, RouteStation, RouteStep } from '@/types/route';` yap.

- [ ] **Step 3: Testin (typecheck) kırıldığını gör**

Run: `npm run typecheck`
Expected: FAIL — `steps` zorunlu; `routing.ts` ve `Route` literali kuran testler eksik alan hatası verir.

- [ ] **Step 4: `src/services/routing.ts` — mekanik `steps: []`**

`computeRoutes` içindeki `return { id: ..., distanceMeters: ..., durationSeconds, points, encodedPolyline };` nesnesine `steps: [],` ekle (gövde A1'de tamamen değişecek; şimdilik boş).

- [ ] **Step 5: Test fixture'larına `steps: []`**

`npm run typecheck` çıktısındaki her `Route` literali için `steps: []` ekle. Bilinen yerler:
- `tests/hooks.test.ts` → `const route: Route = { id: 'route-0', points: [coords], encodedPolyline: 'a', distanceMeters: 100, durationSeconds: 30 };` → `steps: []` ekle.
- `tests/routeStations.test.ts` → `const rota: Route = { ... }` → `steps: []` ekle.
- tsc başka yer gösterirse oraya da ekle.

- [ ] **Step 6: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/types/route.ts src/types/index.ts src/services/routing.ts tests/hooks.test.ts tests/routeStations.test.ts
git commit -m "feat(types): RouteStep + Route.steps sözleşmesi (Spec 2A Phase 0)"
```

> **Phase 0 bitti.** `main`'e merge. Track A ve Track B buradan dallanır.

---

## TRACK A — OSRM `/route` geçişi (Mirza)

### Task A1: `routing.ts` — OSRM `/route` yeniden yazım + env temizliği

**Files:**
- Modify (yeniden yaz): `src/services/routing.ts`
- Modify: `src/config/env.ts`
- Modify: `.env.example`
- Modify (yeniden yaz): `tests/routing.test.ts`

**Interfaces:**
- Consumes: `env.osrmUrl` (string | undefined), `fetchJson` (`@/services/http`), `decodePolyline` (`@/services/polyline`), `UserError` (`@/services/errors`), `RouteStep`/`Route` (P0.1).
- Produces:
  - `computeRoutes(origin: Coords, destination: Coords): Promise<Route[]>` — imza değişmez, gövde OSRM.
  - `stationToPlace` — değişmez (dokunulmaz).

- [x] **Step 1: Başarısız testi yaz** — `tests/routing.test.ts`'i tamamen değiştir

```ts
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

test('lon,lat sırası + steps=true + geometries=polyline; Google başlık yok', async () => {
  const mock = vi.mocked(fetchJson).mockResolvedValue(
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
  const routes = await computeRoutes({ latitude: 41, longitude: 29 }, { latitude: 39, longitude: 32 });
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
  const routes = await computeRoutes({ latitude: 41, longitude: 29 }, { latitude: 39, longitude: 32 });
  expect(routes.map((r) => r.durationSeconds)).toEqual([400]);
});
```

- [x] **Step 2: Testin başarısız olduğunu gör**

Run: `npx vitest run tests/routing.test.ts`
Expected: FAIL — gövde hâlâ Google şeklinde.

- [x] **Step 3: `src/services/routing.ts`'i yeniden yaz**

Dosyanın tamamını şununla değiştir:

```ts
import { env } from '@/config/env';
import { UserError } from '@/services/errors';
import { decodePolyline } from '@/services/polyline';
import { fetchJson } from '@/services/http';
import type { Coords, Route, RouteStep, Station } from '@/types';
import type { PlaceResult } from '@/services/providers/tomtom';

/**
 * Rota hesabı — self-host OSRM `/route` (OpenStreetMap yol verisi).
 *
 * **Neden Google değil:** Google Directions/Routes istek başına ücretli
 * (10k/ay sonrası) VE ToS'u çıktının Google OLMAYAN bir routing motoruyla
 * karışık kullanımını kısıtlıyordu; proje başında (kararlar.md → S2) tam bu
 * yüzden Google yığını seçilmişti. OSRM $0/istek, ODbL (atıf yeter) ve Spec
 * 1'de `/table` zaten OSRM'ye taşındı — `/route` de aynı sunucu.
 *
 * **Atıf yükümlülüğü:** rota bilgisiyle birlikte "© OpenStreetMap katkıcıları
 * · OSRM" gösterilmeli (arayüzde `RoutePlanSheet`).
 *
 * **Geometri:** `geometries=polyline` (precision 5) istiyoruz ki mevcut
 * `decodePolyline` değişmeden çalışsın. `polyline6` KULLANMA.
 *
 * **Alternatifler:** `alternatives=3` — OSRM en çok 3 aday döndürür, garanti
 * etmez. Kısa mesafede çoğu zaman tek rota; çağıran taraf buna hazır.
 *
 * **`steps`:** manevra listesi Spec 2B (NavScreen) için alınıyor; 2A
 * kullanmıyor ama `Route.steps` sözleşmesi sabit kalsın diye burada
 * dolduruluyor.
 */

interface OsrmStep {
  maneuver?: { type?: string; modifier?: string; location?: [number, number] };
  name?: string;
  distance?: number;
  duration?: number;
}

interface OsrmRoute {
  geometry?: string;
  distance?: number;
  duration?: number;
  legs?: { steps?: OsrmStep[] }[];
}

interface OsrmRouteResponse {
  code?: string;
  message?: string;
  routes?: OsrmRoute[];
}

/** OSRM `lon,lat` istiyor; `Coords` `{latitude, longitude}`. */
const toLonLat = (c: Coords) => `${c.longitude},${c.latitude}`;

/**
 * OSRM `code` ve HTTP durumunu gösterilebilir Türkçe cümleye çevirir.
 */
function routingErrorMessage(status: number, body: OsrmRouteResponse): string {
  const code = body.code ?? '';
  if (code === 'NoRoute') {
    return 'Bu iki nokta arasında sürülebilir bir rota bulunamadı.';
  }
  if (code === 'NoSegment' || code === 'NoTrip') {
    return 'Başlangıç veya varış noktası bir yola oturmuyor. Haritadan yola daha yakın bir nokta seç.';
  }
  if (code === 'InvalidInput' || code === 'InvalidValue') {
    return 'Rota isteği geçersiz. Noktaları kontrol et.';
  }
  if (status === 429) {
    return 'Rota isteği sınırı aşıldı. Biraz bekleyip tekrar dene.';
  }
  return 'Rota hesaplanamadı. İnternet bağlantını kontrol edip tekrar dene.';
}

function toStep(raw: OsrmStep): RouteStep {
  const loc = raw.maneuver?.location;
  return {
    maneuver: {
      type: raw.maneuver?.type ?? 'continue',
      modifier: raw.maneuver?.modifier,
      location: loc
        ? { latitude: loc[1], longitude: loc[0] }
        : { latitude: 0, longitude: 0 },
    },
    name: raw.name ?? '',
    distanceMeters: raw.distance ?? 0,
    durationSeconds: raw.duration ?? 0,
  };
}

/**
 * İki nokta arasında alternatifli rota hesaplar (OSRM `/route`).
 */
export async function computeRoutes(origin: Coords, destination: Coords): Promise<Route[]> {
  const base = env.osrmUrl;
  if (!base) {
    throw new UserError('Rota servisi yapılandırılmamış (EXPO_PUBLIC_OSRM_URL).');
  }

  const coords = `${toLonLat(origin)};${toLonLat(destination)}`;
  const url =
    `${base}/route/v1/driving/${coords}` +
    `?alternatives=3&overview=full&geometries=polyline&steps=true`;

  const response = await fetchJson<OsrmRouteResponse>(url);
  const body = response.body ?? {};

  // OSRM `NoRoute`'u HTTP 200 ile döndürebilir; koda `response.ok`'tan ÖNCE bak.
  if (body.code && body.code !== 'Ok') {
    throw new UserError(routingErrorMessage(response.status, body));
  }
  if (!response.ok) {
    throw new UserError(routingErrorMessage(response.status, body));
  }

  const rotalar = (body.routes ?? [])
    .map((item, index): Route | null => {
      const encoded = item.geometry;
      if (!encoded) return null;
      const durationSeconds = item.duration;
      const distanceMeters = item.distance;
      if (
        typeof durationSeconds !== 'number' ||
        !Number.isFinite(durationSeconds) ||
        typeof distanceMeters !== 'number' ||
        !Number.isFinite(distanceMeters) ||
        distanceMeters < 0
      ) {
        return null;
      }
      let points: Coords[];
      try {
        points = decodePolyline(encoded);
      } catch {
        return null;
      }
      if (points.length < 2) return null;
      const steps = (item.legs ?? []).flatMap((leg) => leg.steps ?? []).map(toStep);
      return { id: `route-${index}`, distanceMeters, durationSeconds, points, encodedPolyline: encoded, steps };
    })
    .filter((r): r is Route => r !== null)
    .sort((a, b) => a.durationSeconds - b.durationSeconds);

  if (rotalar.length === 0) {
    throw new UserError('Bu iki nokta arasında sürülebilir bir rota bulunamadı.');
  }
  return rotalar;
}

/**
 * İstasyonu rota varış noktası şekline çevirir.
 *
 * Üç ekran da (harita kartı, istasyon listesi, istasyon detayı) "rota
 * oluştur" derken aynı dönüşümü yapıyordu; tek yerde duruyor. Saf bir
 * eşleme, ağ/veritabanı işi yok.
 */
export function stationToPlace(station: Station): PlaceResult {
  return {
    id: station.id,
    name: station.name,
    address: [station.province, station.town].filter(Boolean).join(' · ') || station.operator || '',
    coords: station.coords,
  };
}
```

- [x] **Step 4: Testin geçtiğini gör**

Run: `npx vitest run tests/routing.test.ts`
Expected: PASS (8 test).

- [x] **Step 5: `src/config/env.ts` — Directions anahtarı sil**

`googleDirectionsApiKey: process.env.EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY,` satırını (ve varsa yorumunu) sil. `osrmUrl` satırının yorumunu güncelle: "(rota-üzeri istasyon sapma hesabı, Spec 1)" → "(rota hesabı + rota-üzeri istasyon sapması, Spec 1 & 2A)". Boşsa `computeRoutes` `UserError` fırlatır.

- [x] **Step 6: `.env.example` — Directions satırı sil**

`# --- Google Directions API (...) ---` başlığını ve `EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY=` satırını sil. `EXPO_PUBLIC_OSRM_URL` satırı zaten var.

- [x] **Step 7: Kalan `googleDirectionsApiKey` referansı var mı doğrula**

Run: `grep -rn "googleDirectionsApiKey\|GOOGLE_DIRECTIONS" src/`
Expected: çıktı yok. Varsa (ör. `requireEnv` çağrısı) — A1 kapsamında temizle.

- [x] **Step 8: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/services/routing.ts src/config/env.ts .env.example tests/routing.test.ts
git commit -m "feat(services): computeRoutes — Google Directions yerine OSRM /route + steps"
```

---

## TRACK B — Rota ekranı yeniden düzeni (Selim)

> Track B, Phase 0 merge edildikten sonra Track A ile **paralel**. `Route.steps`
> Phase 0'dan hazır; B4 `steps` OKUMAZ. Track A merge edilmediyse `computeRoutes`
> hâlâ Google ama `Route[]` (stub `steps: []`) döndürür — ekran çalışır.
>
> **✅ Track B tamamlandı (2026-09-08) — `main`'de** (`a981785`).
> B1 `MapControls` (`68fea2f`), B2 `RoutePlanSheet` (`d5b4f78` — `nearestDetent`
> yerine mevcut `BottomDrawer` sarıldı), B3 `DestinationBar` (`6af92bb`),
> B4 `RouteScreen` yeniden düzen (`a981785`). Dört kapı temiz (108 test).
> **B5 simülatör doğrulaması geçti** (Google routing ile; boş durum + MapControls
> + DestinationBar + RoutePlanSheet + İstasyonlar toggle + Konumunuz düzenleme).
> Track B `main`'e tek başına merge edilebildi — Spec 1'deki gibi bir "stub
> sızıntısı" yok, ekran Google routing'le de tam çalışıyor.
>
> **Kalan madde de kapandı (2026-09-08, Mirza).** A1 `main`'de; son madde
> ("rota gerçekten OSRM'den geliyor mu") Spec 2B'nin B4 simülatör
> doğrulaması SIRASINDA aynı `RouteScreen` üzerinden dolaylı olarak
> teyit edildi: gerçek OSRM rotası (Serdivan → Bölücekova, 114 km — OSRM'ye
> doğrudan `curl` ile sorgulanan mesafeyle birebir eşleşti), "Rota ve
> sapmalar: © OpenStreetMap katkıcıları · OSRM" atıf metni, aktif "Rotayı
> Başlat" butonu, `DestinationBar` ("Konumunuz"/hedef), Apple/Google
> Haritalar butonları hepsi doğru çalıştı; `EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY`
> zaten A1'de `.env`'den silinmişti. **Ayrıca teyit edilmedi** (bu turda
> denenmedi, provider'dan bağımsız UI kodu olduğu için düşük risk):
> `Harita ⇆ İstasyonlar` toggle'ın liste içeriği, "yalnız koridor pinleri"
> kuralı, birden fazla alternatifin soluk gri çizilmesi (test rotasında tek
> alternatif vardı). Spec 2A artık **tamamen bitti**.

### Task B1: `MapControls` — ortala / + / − yuvarlak butonlar

**Files:**
- Create: `src/components/MapControls.tsx`
- Modify: `src/components/index.ts`

**Interfaces:**
- Produces: `MapControls` — props `{ onRecenter: () => void; onZoomIn: () => void; onZoomOut: () => void; style?: ViewStyle }`. Sağ kenarda dikey yığın, üç yuvarlak beyaz buton.

- [ ] **Step 1: `src/components/MapControls.tsx`'i yaz**

```tsx
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable } from 'react-native';
import { colors, HIT_SLOP_MIN, radius, spacing } from '@/theme';

type Props = {
  onRecenter: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  style?: ViewStyle;
};

/**
 * Harita üstü yüzen kontroller: konuma dön, yakınlaştır, uzaklaştır.
 *
 * Google/Apple Maps'teki sağ kenar yığınının bizim karşılığı. Rota ekranında
 * hem boş durumda hem rota seçiliyken görünür.
 */
export default function MapControls({ onRecenter, onZoomIn, onZoomOut, style }: Props) {
  return (
    <View style={[styles.yigin, style]}>
      <Tus icon="crosshairs-gps" label="Konumuma dön" onPress={onRecenter} />
      <Tus icon="plus" label="Yakınlaştır" onPress={onZoomIn} />
      <Tus icon="minus" label="Uzaklaştır" onPress={onZoomOut} />
    </View>
  );
}

function Tus({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.tus, pressed && styles.tusBasili]}
    >
      <MaterialCommunityIcons name={icon} size={20} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  yigin: { gap: spacing.sm },
  tus: {
    width: HIT_SLOP_MIN,
    height: HIT_SLOP_MIN,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
  },
  tusBasili: { backgroundColor: colors.surfaceSunken },
});
```

- [ ] **Step 2: `src/components/index.ts` — export**

`export { default as MapControls } from '@/components/MapControls';` ekle (alfabetik sıraya).

- [ ] **Step 3: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/components/MapControls.tsx src/components/index.ts
git commit -m "feat(ui): MapControls — harita üstü ortala/+/− butonları"
```

---

### Task B2: `RoutePlanSheet` — sürüklenen özet çekmecesi

> **Uygulama notu (2026-09-08):** Mevcut `src/components/BottomDrawer.tsx`
> zaten 2 kademeli (`peek`/`expanded`) sürüklenen çekmece — `Animated` +
> `PanResponder`, hız/mesafe kademe mantığı + "tutamaca dokun = aç/kapat" +
> React Compiler lint istisnaları hallolmuş. `RoutePlanSheet` onu SARAR;
> ayrı `nearestDetent` / `src/utils/sheet.ts` / `tests/sheet.test.ts`
> YAZILMAZ. Aşağıdaki Step 1-4 (saf yardımcı + testi) atlanır; Step 5
> `BottomDrawer` sarmalayıcısına dönüşür.

**Files:**
- Create: `src/components/RoutePlanSheet.tsx`
- Modify: `src/components/index.ts`

**Interfaces:**
- Consumes: `formatDuration` (`@/types`), `formatDistance` (`@/utils/geo`), `MapAppButtons` (`@/components`), `Button` (`@/components`), `Route` (`@/types`).
- Produces:
  - `nearestDetent(currentY: number, velocityY: number, collapsedY: number, expandedY: number): number` — bırakma anındaki y + dikey hıza göre hedef kademe y'si. `expandedY < collapsedY` (açık = ekranda daha yukarı = küçük y).
  - `RoutePlanSheet` — props `{ routes: Route[]; selected: Route; onSelect: (id: string) => void; destination: Coords; destinationLabel: string; origin: Coords | null }`.

- [ ] **Step 1: Başarısız testi yaz** — `tests/sheet.test.ts`

```ts
import { expect, test } from 'vitest';
import { nearestDetent } from '@/utils/sheet';

const COLLAPSED = 500;
const EXPANDED = 120;

test('hızlı yukarı sürükleme → açık kademe', () => {
  expect(nearestDetent(480, -1.2, COLLAPSED, EXPANDED)).toBe(EXPANDED);
});

test('hızlı aşağı sürükleme → kapalı kademe', () => {
  expect(nearestDetent(200, 1.2, COLLAPSED, EXPANDED)).toBe(COLLAPSED);
});

test('yavaş bırakma → en yakın kademeye oturur', () => {
  expect(nearestDetent(160, 0.1, COLLAPSED, EXPANDED)).toBe(EXPANDED);
  expect(nearestDetent(460, -0.1, COLLAPSED, EXPANDED)).toBe(COLLAPSED);
});
```

- [ ] **Step 2: Testin başarısız olduğunu gör**

Run: `npx vitest run tests/sheet.test.ts`
Expected: FAIL — modül yok.

- [ ] **Step 3: `src/utils/sheet.ts`'i yaz**

```ts
/**
 * Sürüklenen alt çekmecenin bırakıldığı anda hangi kademeye oturacağı.
 *
 * `expandedY < collapsedY` — çekmece ekranın üstünden ölçülen `translateY`
 * ile konumlanıyor; açık kademe ekranda daha yukarıda, yani daha küçük y.
 * Belirgin bir hız varsa yön kazanır; yoksa mesafe.
 */
const VELOCITY_ESIK = 0.5;

export function nearestDetent(
  currentY: number,
  velocityY: number,
  collapsedY: number,
  expandedY: number,
): number {
  if (velocityY < -VELOCITY_ESIK) return expandedY;
  if (velocityY > VELOCITY_ESIK) return collapsedY;
  return Math.abs(currentY - expandedY) < Math.abs(currentY - collapsedY) ? expandedY : collapsedY;
}
```

- [ ] **Step 4: Testin geçtiğini gör**

Run: `npx vitest run tests/sheet.test.ts`
Expected: PASS (3 test).

- [ ] **Step 5: `src/components/RoutePlanSheet.tsx`'i yaz**

```tsx
import { useMemo, useRef } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Button from '@/components/Button';
import MapAppButtons from '@/components/MapAppButtons';
import { formatDuration, type Route } from '@/types';
import type { Coords } from '@/types';
import { formatDistance } from '@/utils/geo';
import { nearestDetent } from '@/utils/sheet';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  routes: Route[];
  selected: Route;
  onSelect: (id: string) => void;
  destination: Coords;
  destinationLabel: string;
  origin: Coords | null;
};

const KAPALI_YUKSEKLIK = 176;

/** "18:42" — cihaz saatine göre tahmini varış. */
function varisSaati(durationSeconds: number): string {
  const d = new Date(Date.now() + durationSeconds * 1000);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Rota özeti + eylemler + alternatifler için 2 kademeli sürüklenen çekmece.
 *
 * Elle yazıldı (`Animated` + `PanResponder`): hazır çekmece paketleri Expo
 * SDK 57 matrisinde yok (`kararlar.md` "sürümleri elle yükseltme" tuzağı).
 * Kapalı kademe özeti + butonları; yukarı çekince alternatif rota listesi.
 */
export default function RoutePlanSheet({
  routes,
  selected,
  onSelect,
  destination,
  destinationLabel,
  origin,
}: Props) {
  const { height } = useWindowDimensions();
  const acikY = Math.round(height * 0.45);
  const kapaliY = height - KAPALI_YUKSEKLIK;

  const y = useRef(new Animated.Value(kapaliY)).current;
  const sonY = useRef(kapaliY);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 6,
        onPanResponderMove: (_e, g) => {
          const next = Math.min(kapaliY, Math.max(acikY, sonY.current + g.dy));
          y.setValue(next);
        },
        onPanResponderRelease: (_e, g) => {
          const current = Math.min(kapaliY, Math.max(acikY, sonY.current + g.dy));
          const hedef = nearestDetent(current, g.vy, kapaliY, acikY);
          sonY.current = hedef;
          Animated.spring(y, { toValue: hedef, useNativeDriver: false, bounciness: 2 }).start();
        },
      }),
    [acikY, kapaliY, y],
  );

  const digerRotalar = routes.filter((r) => r.id !== selected.id);

  return (
    <Animated.View style={[styles.sheet, { transform: [{ translateY: y }], minHeight: height }]}>
      <View style={styles.tutamakAlani} {...pan.panHandlers}>
        <View style={styles.tutamak} />
      </View>

      <Text style={typeScale.title}>{formatDuration(selected.durationSeconds)}</Text>
      <Text style={styles.altSatir}>
        {`Varış ${varisSaati(selected.durationSeconds)} · ${formatDistance(selected.distanceMeters)}`}
        {selected.id === 'route-0' ? ' · en hızlı' : ''}
      </Text>

      <View style={styles.butonlar}>
        <Button
          label="Rotayı Başlat"
          disabled
          onPress={() => {}}
          style={styles.baslat}
        />
        {/* Spec 2B: `disabled` kalkar, NavScreen'e yönlendirir. */}
        <MapAppButtons destination={destination} destinationLabel={destinationLabel} origin={origin} />
      </View>
      <Text style={styles.yakinda}>Rotayı Başlat yakında — şimdilik Google/Apple ile.</Text>

      <View style={styles.ayirac} />
      {digerRotalar.length === 0 ? (
        <Text style={styles.tekRota}>Bu mesafe için tek sürülebilir rota bulundu.</Text>
      ) : (
        digerRotalar.map((r) => (
          <Pressable
            key={r.id}
            accessibilityRole="button"
            onPress={() => onSelect(r.id)}
            style={({ pressed }) => [styles.altRota, pressed && styles.altRotaBasili]}
          >
            <Text style={typeScale.body}>{formatDuration(r.durationSeconds)}</Text>
            <Text style={styles.altRotaMesafe}>{formatDistance(r.distanceMeters)}</Text>
          </Pressable>
        ))
      )}

      <Text style={styles.atif}>Rota ve sapmalar: © OpenStreetMap katkıcıları · OSRM</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
  },
  tutamakAlani: { alignItems: 'center', paddingVertical: spacing.md },
  tutamak: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.line },
  altSatir: { ...typeScale.small, marginTop: spacing.xs, marginBottom: spacing.lg },
  butonlar: { gap: spacing.sm },
  baslat: { opacity: 0.5 },
  yakinda: { ...typeScale.caption, color: colors.inkMuted, marginTop: spacing.sm },
  ayirac: { height: 1, backgroundColor: colors.line, marginVertical: spacing.lg },
  tekRota: { ...typeScale.small },
  altRota: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  altRotaBasili: { backgroundColor: colors.surfaceSunken },
  altRotaMesafe: { ...typeScale.small },
  atif: { ...typeScale.caption, color: colors.inkMuted, textAlign: 'center', marginTop: spacing.lg },
});
```

> **Not:** `Button`'ın `disabled` prop'u destekleyip desteklemediğini kontrol
> et. Desteklemiyorsa: `Button`'a dokunma, bunun yerine `baslat` stiline
> `opacity: 0.5` + `pointerEvents="none"` saran bir `<View>` kullan. `Button`
> API'sini bu görev için genişletme.

- [ ] **Step 6: `src/components/index.ts` — export**

`export { default as RoutePlanSheet } from '@/components/RoutePlanSheet';` ekle.

- [ ] **Step 7: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/utils/sheet.ts tests/sheet.test.ts src/components/RoutePlanSheet.tsx src/components/index.ts
git commit -m "feat(ui): RoutePlanSheet — 2 kademeli sürüklenen rota özeti + alternatifler"
```

---

### Task B3: `DestinationBar` — "Konumunuz / hedef" kartı

**Files:**
- Create: `src/components/DestinationBar.tsx`
- Modify: `src/components/index.ts`

**Interfaces:**
- Produces: `DestinationBar` — props `{ originLabel: string; destinationLabel: string; onEditOrigin: () => void; onSwap: () => void }`. Salt sunum; iki satırlık kabuk.

- [ ] **Step 1: `src/components/DestinationBar.tsx`'i yaz**

```tsx
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  originLabel: string;
  destinationLabel: string;
  onEditOrigin: () => void;
  onSwap: () => void;
};

/**
 * Google Maps'teki "Konumunuz / hedef" iki satırlık paneli.
 *
 * İlk satır dokununca başlangıç araması açılır (ekran yönetir); ⇅ takas eder.
 * Salt sunum — arama alanı `RouteScreen`'de koşullu render ediliyor.
 */
export default function DestinationBar({
  originLabel,
  destinationLabel,
  onEditOrigin,
  onSwap,
}: Props) {
  return (
    <View style={styles.kart}>
      <View style={styles.satirlar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Başlangıç: ${originLabel}. Değiştir.`}
          onPress={onEditOrigin}
          style={styles.satir}
        >
          <View style={styles.halka} />
          <Text style={typeScale.body} numberOfLines={1}>
            {originLabel}
          </Text>
        </Pressable>
        <View style={styles.cizgi} />
        <View style={styles.satir}>
          <MaterialCommunityIcons name="map-marker" size={16} color={colors.dc} />
          <Text style={typeScale.body} numberOfLines={1}>
            {destinationLabel}
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Başlangıç ve varışı değiştir"
        onPress={onSwap}
        hitSlop={8}
        style={styles.takas}
      >
        <MaterialCommunityIcons name="swap-vertical" size={20} color={colors.inkSoft} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  kart: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
  },
  satirlar: { flex: 1 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  halka: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.inkMuted,
  },
  cizgi: { height: 1, backgroundColor: colors.line },
  takas: { paddingLeft: spacing.md },
});
```

- [ ] **Step 2: `src/components/index.ts` — export**

`export { default as DestinationBar } from '@/components/DestinationBar';` ekle.

- [ ] **Step 3: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/components/DestinationBar.tsx src/components/index.ts
git commit -m "feat(ui): DestinationBar — Konumunuz/hedef iki satırlık panel"
```

---

### Task B4: `RouteScreen` yeniden düzeni

**Files:**
- Modify (yeniden düzen): `src/screens/RouteScreen.tsx`

**Interfaces:**
- Consumes: `DestinationBar`, `RoutePlanSheet`, `MapControls`, `RouteStationList` (Spec 1), `MapAppButtons` (dolaylı — `RoutePlanSheet` içinde), `useRoutes`, `useRouteStations`, `useAreaStations`, `useLocation`, `usePlaceSearch`, `useVehicles`.

- [ ] **Step 1: Mevcut `RouteScreen.tsx`'i oku**

Mevcut yapıyı çıkar: `aramaBlogu` (iki `SearchField`), `aramaSonuclari`, `Gorunum` state, `RouteCard` yatay scroll, liste görünümü erken dönüş, `MapView` + `Polyline` + `Marker`, alt/üst katman `SafeAreaView`.

- [ ] **Step 2: Yeni düzeni uygula**

Aşağıdaki değişiklikleri yap (dosyayı yeniden yaz):

**Üst katman — arama:**
- `aramaBlogu`'ndaki iki `SearchField` yerine:
  - Rota YOKKEN: tek `SearchField` (`varisArama`), placeholder `"Burada arayın"`.
  - Rota VARKEN: `<DestinationBar originLabel={baslangicArama.selected?.name ?? 'Konumunuz'} destinationLabel={varis?.name ?? ''} onEditOrigin={() => setBaslangicDuzenle(true)} onSwap={swapUclar} />`.
  - `baslangicDuzenle` state `true` iken `DestinationBar` yerine `baslangic` için `SearchField` göster (mevcut `aramaSonuclari` deseni başlangıç aramasını da gösterecek şekilde `aktifKutu` ile).
- `swapUclar`: `baslangicArama.selected` ile `varisArama.selected`'i takas et, `rotayiHesapla` yeniden çağır.

**Sekme pill'i → yüzen toggle:**
- `selected` varken `styles.sekmeler` segmented kontrolünü kaldır; yerine haritanın üstünde yüzen `Harita ⇆ İstasyonlar` toggle (iki `Pressable`, `styles.toggle`, seçili olan `colors.brand` dolgu). `setGorunum` aynı.

**Harita:**
- `Polyline` bloğu:
  ```tsx
  {routes
    .filter((r) => r.id !== selected?.id)
    .map((r) => (
      <Polyline key={r.id} coordinates={r.points} strokeColor={colors.inkMuted} strokeWidth={4} tappable onPress={() => select(r.id)} />
    ))}
  {selected ? (
    <Polyline coordinates={selected.points} strokeColor={colors.brand} strokeWidth={6} />
  ) : null}
  ```
- `Marker` kümesi: `selected ? rotaIstasyonlari.map(({ station }) => station) : cevredekiIstasyonlar` — mevcut mantık KORUNUR (Spec 2A pin kuralı bunu zaten karşılıyor).

**Kontroller:**
- Mevcut tekil "beni bul" düğmesini `<MapControls onRecenter={ortala} onZoomIn={yakinlas} onZoomOut={uzaklas} style={styles.kontroller} />` ile değiştir.
  ```tsx
  const ortala = useCallback(() => {
    if (coords) mapRef.current?.animateCamera({ center: coords });
  }, [coords]);
  const zoomla = useCallback(async (delta: number) => {
    const cam = await mapRef.current?.getCamera();
    if (cam) mapRef.current?.animateCamera({ ...cam, zoom: (cam.zoom ?? 12) + delta });
  }, []);
  const yakinlas = useCallback(() => zoomla(1), [zoomla]);
  const uzaklas = useCallback(() => zoomla(-1), [zoomla]);
  ```

**Alt katman:**
- `RouteCard` yatay scroll + tek-rota notu + eski atıf satırı SİLİNİR.
- Yerine: `selected && varis` iken `<RoutePlanSheet routes={routes} selected={selected} onSelect={select} destination={varis.coords} destinationLabel={varis.name} origin={baslangicArama.selected?.coords ?? null} />`.
- `baslangicYok` / `error` / `!varis` boş durum kartları KORUNUR (çekmece yalnız rota varken).

**Liste görünümü:**
- `selected && gorunum === 'liste'` erken dönüşü: üst `DestinationBar` + toggle + `RouteStationList` (mevcut). `useRouteStations(selected, defaultVehicle?.connectorTypes)` çağrısı (Spec 1 B3) korunur — `useVehicles` import'u kalır.

**Stiller:** `styles.sekmeler`/`sekme`/`sekmeMetni` yerine `styles.toggle`/`toggleSecenek`/`toggleEtkin`; `styles.kontroller` (sağ kenar, `position: absolute`, `right: spacing.lg`, dikey ortalı); `RouteCard`/`kartlar`/`notHap`/`tekRotaNotu`/`atif` stilleri silinir.

- [ ] **Step 3: Dört kapı**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```

`RouteCard` artık `RouteScreen`'de kullanılmıyor — `grep -rn "RouteCard" src/` ile başka kullanan var mı bak; yoksa import'u kaldır (bileşeni silme, ayrı iş).

- [ ] **Step 4: Commit**

```bash
git add src/screens/RouteScreen.tsx
git commit -m "feat(ui): rota ekranı — tek hedef kutusu, DestinationBar, RoutePlanSheet, MapControls"
```

---

### Task B5: İNSAN/AJAN ADIMI — simülatör doğrulaması

Ajan bu adımı otomatik testle geçemez; simülatörde elle doğrular (Spec 1
B5 deseni). Ön koşul: `.env` → `EXPO_PUBLIC_OSRM_URL=https://osrm.cihatsengun.com`.

- [ ] **Kur:** `export LANG=en_US.UTF-8 && npx expo run:ios`, ardından `npm run sim:tr`.
- [ ] **Boş durum:** Rota sekmesi → tek "Burada arayın" kutusu, harita, sağda ortala/+/− görünür; +/− haritayı yakınlaştırıp uzaklaştırır; ortala Serdivan'a döner. Haritada bölge pinleri var.
- [ ] **Rota:** "Bolu" ara → seç. Harita rotaya sığar; **seçili rota mint, alternatif(ler) soluk gri**; alternatife dokununca seçili olur. Üstte "Konumunuz / Bolu" paneli; "Konumunuz"a dokununca başlangıç araması açılır; ⇅ takas eder.
- [ ] **Çekmece:** kapalı hâlde süre + "Varış HH:MM · km · en hızlı" + [Rotayı Başlat (soluk)] [Google Maps] [Apple Maps]. Yukarı çek → alternatif rota listesi; bir alternatife dokun → harita + özet güncellenir. Altında "Rota ve sapmalar: © OpenStreetMap katkıcıları · OSRM".
- [ ] **İstasyonlar:** `Harita ⇆ İstasyonlar` toggle → Spec 1'in akıllı listesi (sapma etiketi + soket rozeti) gelir; geri toggle haritaya döner.
- [ ] **Pin kuralı:** rota seçiliyken haritada yalnız koridor pinleri (bölge pinleri gizli).
- [x] Track A merge edildiyse: rota gerçekten OSRM'den geliyor (Google Directions anahtarı `.env`'den silinse bile rota çalışır). — bkz. yukarıdaki 2026-09-08 notu.

---

## Kendi kendine gözden geçirme

**1. Spec kapsaması:**

| Spec bölümü | Görev |
| --- | --- |
| §2.1 `computeRoutes` OSRM `/route` (alternatives, steps, geometri, hata eşlemesi, Google temizliği) | A1 |
| §2.2 `RouteStep` + `Route.steps` | P0.1 |
| §2.3 `env.ts` + `.env.example` Directions anahtarı | A1 (Step 5-6) |
| §2.4 `tests/routing.test.ts` yeniden yazım | A1 (Step 1) |
| §3.1 üç durum (boş / rota / İstasyonlar) + pin kuralı + atıf | B4 |
| §3.2 `RoutePlanSheet` (2 kademe, PanResponder, alternatif listesi, Rotayı Başlat devre dışı) + `nearestDetent` saf yardımcı | B2 |
| §3.3 `DestinationBar` | B3 |
| §3.4 `MapControls` (ortala/+/−) | B1 |
| §3.5 `RouteScreen` yeniden düzen (toggle, soluk alternatif Polyline, kontroller) | B4 |
| §4 sahiplik (Phase 0 → A ‖ B) | P0.1 / A1 / B1-B4 |
| §5 sabitler | A1 (`alternatives=3`), B2 (kademe yükseklikleri), B4 (zoom ±1, polyline kalınlık/renk) |
| §6 test stratejisi | A1, B2, B5 |

Kapsam boşluğu yok.

**2. Placeholder taraması:** Yok. B4 Step 2 "yeniden yaz" talimatı somut değişiklik listesi + kod parçaları içeriyor; mevcut dosyayı Step 1'de okumak zorunlu. `Button.disabled` belirsizliği için açık yedek plan (Step 5 notu).

**3. Tip tutarlılığı:**
- `Route.steps: RouteStep[]` — P0.1 tanımlar, A1 doldurur (`toStep`), B hiç okumaz.
- `RouteStep.maneuver.location: Coords` — P0.1; A1 `[lon,lat]` → `{latitude, longitude}` çevirir.
- `nearestDetent(currentY, velocityY, collapsedY, expandedY): number` — B2 tanımlar (`sheet.ts`), `RoutePlanSheet` tüketir; `expandedY < collapsedY` sözleşmesi testte ve bileşende aynı.
- `computeRoutes(origin, destination): Promise<Route[]>` — imza P0.1'de de A1'de de aynı; `useRoutes` değişmez.
- `MapControls` props `{ onRecenter, onZoomIn, onZoomOut }` — B1 tanımlar, B4 bağlar.
- `DestinationBar` props `{ originLabel, destinationLabel, onEditOrigin, onSwap }` — B3 tanımlar, B4 bağlar.
- `RoutePlanSheet` props `{ routes, selected, onSelect, destination, destinationLabel, origin }` — B2 tanımlar, B4 bağlar; `MapAppButtons` props ile uyumlu (`destination: Coords`, `destinationLabel?: string`, `origin?: Coords | null`).
