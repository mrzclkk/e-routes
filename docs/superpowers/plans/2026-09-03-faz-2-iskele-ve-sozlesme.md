# Faz 2 — İskele ve Sözleşme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** npm workspaces monorepo'yu ayağa kaldırmak; `shared/` domain tiplerini, backend'de mock sağlayıcıların arkasında bir `stations-search` Edge Function'ı, ve iOS'ta bu veriyi haritada gösteren bir Expo uygulamasını uçtan uca, sıfır gerçek ağ bağımlılığıyla çalışır ve test edilir hâlde teslim etmek.

**Architecture:** Üç paket (`shared/`, `backend/`, `mobile/`). `shared/` saf TypeScript domain tipleri taşır, hem Node (backend/vitest) hem Deno (Supabase Edge Functions) hem Metro (mobile) tarafından tüketilir. Backend'de `StationProvider`/`RoutingProvider` arayüzlerinin arkasına bu fazda yalnızca **Mock** implementasyonlar konur (eski projeden alınan, spec'te belgelenmiş desen); gerçek adaptörler Faz 3/5'te aynı arayüzün arkasına eklenecek, bu fazda hiçbir kod değişmeyecek. Edge Function'ın HTTP ayrıştırma mantığı ile iş mantığı ayrılır: ince bir Deno `index.ts` sarmalayıcı, Node'da (Vitest'le) test edilebilen saf bir handler fonksiyonunu çağırır.

**Tech Stack:** TypeScript (strict), npm workspaces, Supabase (Postgres + Edge Functions/Deno), Expo + expo-router, react-native-maps, Vitest (shared/backend), Jest + jest-expo + @testing-library/react-native (mobile), Zod (env doğrulama), ESLint.

**Spec:** [docs/superpowers/specs/2026-09-03-faz-1-mimari-design.md](2026-09-03-faz-1-mimari-design.md)

## Global Constraints

- TypeScript strict mode her üç pakette de açık (CLAUDE.md).
- `shared/` ve `backend/` içindeki **tüm göreli importlar açık `.ts` uzantısı kullanır** —
  Supabase Edge Functions Deno üzerinde çalışıyor ve Deno göreli importlarda uzantı zorunlu
  tutuyor; Node (Vitest, `tsx`) ve bu uzantıyla da sorunsuz çalışıyor. `mobile/` bu kurala tabi
  değil — Metro'nun npm-paketi çözümlemesiyle `shared`'ı paket adından (`from 'shared'`) import
  eder, uzantısız.
- Yeni bağımlılık eklenen her adımda commit mesajında gerekçe belirtilir (CLAUDE.md).
- Hiçbir API anahtarı/token kodda sabitlenmez; `.env.example`'a eklenir, `.env`'e değil.
- Bu fazda **tek** veri/rota kaynağı Mock sağlayıcılardır — gerçek 3. parti çağrısı yok.
- Dosya başına bir component/modül; `StyleSheet.create` component'le aynı dosyada.
- Naming: PascalCase component, camelCase fonksiyon/değişken, SCREAMING_SNAKE_CASE sabit.

---

### Task 1: Monorepo iskeleti

**Files:**
- Create: `package.json` (repo kökü)
- Create: `tsconfig.base.json`
- Modify: `.gitignore`
- Create: `.env.example`

**Interfaces:**
- Produces: `npm run lint|test|typecheck|build --workspaces`, alt paketlerin bu script adlarını tanımlaması beklenir (Task 2, 5, 6 bunları ekleyecek).

- [x] **Step 1: Kök `package.json`'ı oluştur**

```json
{
  "name": "e-routes",
  "private": true,
  "workspaces": ["shared", "backend", "mobile"],
  "scripts": {
    "lint": "npm run lint --workspaces --if-present",
    "test": "npm run test --workspaces --if-present",
    "typecheck": "npm run typecheck --workspaces --if-present",
    "build": "npm run build --workspaces --if-present",
    "start": "npm run start --workspace mobile"
  }
}
```

- [x] **Step 2: Ortak `tsconfig.base.json`'ı oluştur**

```json
{
  "compilerOptions": {
    "strict": true,
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "forceConsistentCasingInFileNames": true,
    "noUncheckedIndexedAccess": true
  }
}
```

- [x] **Step 3: `.gitignore`'a monorepo girdilerini ekle**

```
node_modules/
.env
*.tsbuildinfo
.expo/
dist/
backend/supabase/.temp/
```

- [x] **Step 4: `.env.example`'ı oluştur**

```
# Supabase yerel geliştirme — değerler `supabase start` çıktısından alınır
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_ANON_KEY=

# Mobil istemcinin backend'e erişimi (EXPO_PUBLIC_ önekiyle client'a expose edilir)
EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:54321/functions/v1
```

- [x] **Step 5: Doğrula**

Run: `cat package.json | node -e "JSON.parse(require('fs').readFileSync(0,'utf8'))" && echo OK`
Expected: `OK` (geçerli JSON; henüz workspace paketleri yok, `npm install` Task 2'den sonra çalıştırılacak)

- [x] **Step 6: Commit**

```bash
git add package.json tsconfig.base.json .gitignore .env.example
git commit -m "chore: scaffold npm workspaces monorepo (shared/backend/mobile)"
```

---

### Task 2: `shared/` paketi ve domain tipleri

**Files:**
- Create: `shared/package.json`
- Create: `shared/tsconfig.json`
- Create: `shared/src/domain/geo.ts`
- Create: `shared/src/domain/geo.test.ts`
- Create: `shared/src/domain/station.ts`
- Create: `shared/src/domain/route.ts`
- Create: `shared/src/dto/stations.ts`
- Create: `shared/src/index.ts`
- Create: `shared/vitest.config.ts`

**Interfaces:**
- Produces: `Coordinate`, `isValidCoordinate(value): value is Coordinate`, `ConnectorType`,
  `SocketStatus`, `Money`, `StationSocket`, `StationSource`, `Station`, `RoutePoint`, `Route`,
  `BoundingBox`, `StationsSearchRequest`, `StationsSearchResponse` — hepsi `shared/src/index.ts`
  üzerinden re-export edilir. Sonraki tüm task'lar bunları tüketir.

- [x] **Step 1: `shared/package.json`'ı oluştur**

```json
{
  "name": "shared",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "main": "src/index.ts",
  "types": "src/index.ts",
  "scripts": {
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "vitest": "^2.1.0"
  }
}
```

- [x] **Step 2: `shared/tsconfig.json`'ı oluştur**

```json
{
  "extends": "../tsconfig.base.json",
  "compilerOptions": { "outDir": "dist", "rootDir": "src" },
  "include": ["src"]
}
```

- [x] **Step 3: `shared/vitest.config.ts`'yi oluştur**

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'node' },
});
```

- [x] **Step 4: Önce başarısız olan testi yaz — `isValidCoordinate`**

```ts
// shared/src/domain/geo.test.ts
import { describe, expect, it } from 'vitest';
import { isValidCoordinate } from './geo.ts';

describe('isValidCoordinate', () => {
  it('accepts a coordinate within valid lat/lon ranges', () => {
    expect(isValidCoordinate({ lat: 41.01, lon: 28.95 })).toBe(true);
  });

  it('rejects an out-of-range latitude', () => {
    expect(isValidCoordinate({ lat: 91, lon: 0 })).toBe(false);
  });

  it('rejects a value missing the lon field', () => {
    expect(isValidCoordinate({ lat: 41.01 })).toBe(false);
  });

  it('rejects a non-object value', () => {
    expect(isValidCoordinate(null)).toBe(false);
    expect(isValidCoordinate('41.01,28.95')).toBe(false);
  });
});
```

- [x] **Step 5: Testin başarısız olduğunu doğrula**

Run: `cd shared && npx vitest run src/domain/geo.test.ts`
Expected: FAIL — `Cannot find module './geo.ts'`

- [x] **Step 6: `geo.ts`'yi yaz**

```ts
// shared/src/domain/geo.ts
export interface Coordinate {
  lat: number;
  lon: number;
}

export function isValidCoordinate(value: unknown): value is Coordinate {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.lat === 'number' &&
    candidate.lat >= -90 &&
    candidate.lat <= 90 &&
    typeof candidate.lon === 'number' &&
    candidate.lon >= -180 &&
    candidate.lon <= 180
  );
}
```

- [x] **Step 7: Testin geçtiğini doğrula**

Run: `cd shared && npx vitest run src/domain/geo.test.ts`
Expected: PASS (4 test)

- [x] **Step 8: İstasyon domain tipini yaz (test gerektirmez — saf tip tanımı)**

```ts
// shared/src/domain/station.ts
import type { Coordinate } from './geo.ts';

export type ConnectorType =
  | 'CCS2'
  | 'CHADEMO'
  | 'TYPE2_SOCKET'
  | 'TYPE2_CABLE'
  | 'TESLA'
  | 'SCHUKO'
  | 'UNKNOWN';

export type SocketStatus =
  | 'AVAILABLE'
  | 'OCCUPIED'
  | 'RESERVED'
  | 'OUT_OF_SERVICE'
  | 'UNKNOWN';

export interface Money {
  amount: number;
  currency: 'TRY';
}

export interface StationSocket {
  id: string;
  connector: ConnectorType;
  powerKw: number;
  status: SocketStatus;
  pricePerKwh: Money | null;
}

export interface StationSource {
  provider: string;
  providerStationId: string;
  fetchedAt: string;
}

export interface Station {
  id: string;
  name: string;
  operator: string | null;
  location: Coordinate;
  address: { line: string | null; city: string | null; district: string | null };
  sockets: StationSocket[];
  maxPowerKw: number;
  minPricePerKwh: Money | null;
  availableSocketCount: number | null;
  totalSocketCount: number;
  liveDataAt: string | null;
  sources: StationSource[];
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
}
```

- [x] **Step 9: Rota domain tipini yaz**

```ts
// shared/src/domain/route.ts
import type { Coordinate } from './geo.ts';

export interface RoutePoint {
  coordinate: Coordinate;
  label: string;
}

export interface Route {
  origin: RoutePoint;
  destination: RoutePoint;
  polyline: Coordinate[];
  distanceKm: number;
  estimatedDurationMin: number;
}
```

- [x] **Step 10: İstasyon arama DTO'sunu yaz**

```ts
// shared/src/dto/stations.ts
import type { Station } from '../domain/station.ts';

export interface BoundingBox {
  minLat: number;
  minLon: number;
  maxLat: number;
  maxLon: number;
}

export interface StationsSearchRequest {
  bbox: BoundingBox;
}

export interface StationsSearchResponse {
  stations: Station[];
  partial: boolean;
  degradedProviders: string[];
}
```

- [x] **Step 11: Barrel export'u yaz**

```ts
// shared/src/index.ts
export * from './domain/geo.ts';
export * from './domain/station.ts';
export * from './domain/route.ts';
export * from './dto/stations.ts';
```

- [x] **Step 12: Paketin typecheck'ten geçtiğini doğrula**

Run: `cd shared && npx tsc --noEmit`
Expected: hatasız çıkış

- [x] **Step 13: Commit**

```bash
git add shared/
git commit -m "feat(shared): add Station/Route domain types and stations-search DTO"
```

---

### Task 3: Mock istasyon sağlayıcısı (backend)

**Files:**
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `backend/vitest.config.ts`
- Create: `backend/src/providers/ProviderError.ts`
- Create: `backend/src/providers/stations/StationProvider.ts`
- Create: `backend/src/providers/stations/mock/mockStations.ts`
- Create: `backend/src/providers/stations/mock/MockStationProvider.ts`
- Create: `backend/src/providers/stations/mock/MockStationProvider.test.ts`
- Create: `backend/src/providers/stations/registry.ts`

**Interfaces:**
- Consumes: `shared`'dan `Station`, `BoundingBox`, `Coordinate` (Task 2).
- Produces: `StationProvider` arayüzü (`searchStations`, `getStationById`),
  `StationSearchResult { stations: Station[]; degradedProviders: string[] }`,
  `ProviderError { code: 'NOT_FOUND'|'NETWORK'|'UNKNOWN'; message }`,
  `getStationProvider(): StationProvider` — Task 5'in handler'ı bunu tüketecek.

- [x] **Step 1: `backend/package.json`'ı oluştur**

```json
{
  "name": "backend",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "shared": "*",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "vitest": "^2.1.0"
  }
}
```

- [x] **Step 2: `backend/tsconfig.json`'ı oluştur**

```json
{
  "extends": "../tsconfig.base.json",
  "compilerOptions": { "outDir": "dist", "rootDir": "." },
  "include": ["src", "supabase/functions"]
}
```

- [x] **Step 3: `backend/vitest.config.ts`'yi oluştur**

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'node' },
});
```

- [x] **Step 4: Önce başarısız olan testi yaz**

```ts
// backend/src/providers/stations/mock/MockStationProvider.test.ts
import { describe, expect, it } from 'vitest';
import { MockStationProvider } from './MockStationProvider.ts';

describe('MockStationProvider', () => {
  it('returns only stations inside the given bbox', async () => {
    const provider = new MockStationProvider();
    const result = await provider.searchStations({
      minLat: 40.9,
      maxLat: 41.1,
      minLon: 28.5,
      maxLon: 29.5,
    });

    expect(result.stations.length).toBeGreaterThan(0);
    for (const station of result.stations) {
      expect(station.location.lat).toBeGreaterThanOrEqual(40.9);
      expect(station.location.lat).toBeLessThanOrEqual(41.1);
    }
    expect(result.degradedProviders).toEqual([]);
  });

  it('returns an empty list for a bbox with no stations', async () => {
    const provider = new MockStationProvider();
    const result = await provider.searchStations({
      minLat: 0, maxLat: 1, minLon: 0, maxLon: 1,
    });
    expect(result.stations).toEqual([]);
  });

  it('throws a NOT_FOUND ProviderError for an unknown id', async () => {
    const provider = new MockStationProvider();
    await expect(provider.getStationById('does-not-exist')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('resolves a known id to its station', async () => {
    const provider = new MockStationProvider();
    const { stations } = await provider.searchStations({
      minLat: -90, maxLat: 90, minLon: -180, maxLon: 180,
    });
    const first = stations[0];
    await expect(provider.getStationById(first.id)).resolves.toEqual(first);
  });
});
```

- [x] **Step 5: Testin başarısız olduğunu doğrula**

Run: `cd backend && npx vitest run src/providers/stations/mock/MockStationProvider.test.ts`
Expected: FAIL — `Cannot find module './MockStationProvider.ts'`

- [x] **Step 6: `ProviderError`'ı yaz**

```ts
// backend/src/providers/ProviderError.ts
export type ProviderErrorCode = 'NOT_FOUND' | 'NETWORK' | 'UNKNOWN';

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;

  constructor(code: ProviderErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'ProviderError';
  }
}
```

- [x] **Step 7: `StationProvider` arayüzünü yaz**

```ts
// backend/src/providers/stations/StationProvider.ts
import type { BoundingBox, Station } from '../../../../shared/src/index.ts';

export interface StationSearchResult {
  stations: Station[];
  degradedProviders: string[];
}

export interface StationProvider {
  searchStations(bbox: BoundingBox): Promise<StationSearchResult>;
  getStationById(id: string): Promise<Station>;
}
```

- [x] **Step 8: Örnek Türkiye korkoridor verisini yaz**

```ts
// backend/src/providers/stations/mock/mockStations.ts
import type { Station } from '../../../../../shared/src/index.ts';

/**
 * İstanbul–Ankara–İzmir korkoridoru boyunca örnek veri. Yalnızca Faz 2
 * geliştirme/test amaçlı — gerçek istasyon bilgisi değildir.
 */
export const MOCK_STATIONS: Station[] = [
  {
    id: 'mock-kinali',
    name: 'Kınalı Dinlenme Tesisi',
    operator: 'ZES',
    location: { lat: 41.13, lon: 28.55 },
    address: { line: 'TEM Otoyolu Kınalı Mevkii', city: 'İstanbul', district: 'Silivri' },
    sockets: [
      { id: 'kinali-1', connector: 'CCS2', powerKw: 150, status: 'AVAILABLE', pricePerKwh: { amount: 9.5, currency: 'TRY' } },
      { id: 'kinali-2', connector: 'CHADEMO', powerKw: 50, status: 'OCCUPIED', pricePerKwh: { amount: 9.5, currency: 'TRY' } },
    ],
    maxPowerKw: 150,
    minPricePerKwh: { amount: 9.5, currency: 'TRY' },
    availableSocketCount: 1,
    totalSocketCount: 2,
    liveDataAt: null,
    sources: [],
    confidence: 'LOW',
  },
  {
    id: 'mock-izmit',
    name: 'İzmit Şarj İstasyonu',
    operator: 'Trugo',
    location: { lat: 40.77, lon: 29.94 },
    address: { line: 'D-100 üzeri', city: 'Kocaeli', district: 'İzmit' },
    sockets: [
      { id: 'izmit-1', connector: 'CCS2', powerKw: 120, status: 'AVAILABLE', pricePerKwh: null },
    ],
    maxPowerKw: 120,
    minPricePerKwh: null,
    availableSocketCount: 1,
    totalSocketCount: 1,
    liveDataAt: null,
    sources: [],
    confidence: 'LOW',
  },
  {
    id: 'mock-bolu',
    name: 'Bolu Dağı Şarj Noktası',
    operator: 'Eşarj',
    location: { lat: 40.73, lon: 31.6 },
    address: { line: 'Bolu Dağı Geçidi', city: 'Bolu', district: 'Merkez' },
    sockets: [
      { id: 'bolu-1', connector: 'TYPE2_CABLE', powerKw: 22, status: 'UNKNOWN', pricePerKwh: null },
      { id: 'bolu-2', connector: 'CCS2', powerKw: 180, status: 'AVAILABLE', pricePerKwh: { amount: 10.2, currency: 'TRY' } },
    ],
    maxPowerKw: 180,
    minPricePerKwh: { amount: 10.2, currency: 'TRY' },
    availableSocketCount: 1,
    totalSocketCount: 2,
    liveDataAt: null,
    sources: [],
    confidence: 'LOW',
  },
  {
    id: 'mock-ankara-merkez',
    name: 'Ankara Merkez Şarj İstasyonu',
    operator: 'ZES',
    location: { lat: 39.93, lon: 32.85 },
    address: { line: 'Kızılay', city: 'Ankara', district: 'Çankaya' },
    sockets: [
      { id: 'ankara-1', connector: 'CCS2', powerKw: 100, status: 'AVAILABLE', pricePerKwh: { amount: 9.9, currency: 'TRY' } },
    ],
    maxPowerKw: 100,
    minPricePerKwh: { amount: 9.9, currency: 'TRY' },
    availableSocketCount: 1,
    totalSocketCount: 1,
    liveDataAt: null,
    sources: [],
    confidence: 'LOW',
  },
];
```

- [x] **Step 9: `MockStationProvider`'ı yaz**

```ts
// backend/src/providers/stations/mock/MockStationProvider.ts
import type { BoundingBox, Station } from '../../../../../shared/src/index.ts';
import type { StationProvider, StationSearchResult } from '../StationProvider.ts';
import { ProviderError } from '../../ProviderError.ts';
import { MOCK_STATIONS } from './mockStations.ts';

function isInBbox(station: Station, bbox: BoundingBox): boolean {
  const { lat, lon } = station.location;
  return lat >= bbox.minLat && lat <= bbox.maxLat && lon >= bbox.minLon && lon <= bbox.maxLon;
}

export class MockStationProvider implements StationProvider {
  private readonly stations: Station[];

  constructor(stations: Station[] = MOCK_STATIONS) {
    this.stations = stations;
  }

  async searchStations(bbox: BoundingBox): Promise<StationSearchResult> {
    return {
      stations: this.stations.filter((station) => isInBbox(station, bbox)),
      degradedProviders: [],
    };
  }

  async getStationById(id: string): Promise<Station> {
    const station = this.stations.find((candidate) => candidate.id === id);
    if (station === undefined) {
      throw new ProviderError('NOT_FOUND', `İstasyon bulunamadı: ${id}`);
    }
    return station;
  }
}
```

- [x] **Step 10: Testin geçtiğini doğrula**

Run: `cd backend && npx vitest run src/providers/stations/mock/MockStationProvider.test.ts`
Expected: PASS (4 test)

- [x] **Step 11: Registry'yi yaz**

```ts
// backend/src/providers/stations/registry.ts
import type { StationProvider } from './StationProvider.ts';
import { MockStationProvider } from './mock/MockStationProvider.ts';

/** Faz 3'te gerçek adaptörle değiştirilecek tek satır. */
export function getStationProvider(): StationProvider {
  return new MockStationProvider();
}
```

- [x] **Step 12: Commit**

```bash
git add backend/package.json backend/tsconfig.json backend/vitest.config.ts backend/src/providers
git commit -m "feat(backend): add StationProvider interface and mock implementation"
```

---

### Task 4: Mock rota sağlayıcısı (backend)

**Files:**
- Create: `backend/src/providers/routing/RoutingProvider.ts`
- Create: `backend/src/providers/routing/mock/corridors.ts`
- Create: `backend/src/providers/routing/mock/MockRoutingProvider.ts`
- Create: `backend/src/providers/routing/mock/MockRoutingProvider.test.ts`
- Create: `backend/src/providers/routing/registry.ts`

**Interfaces:**
- Consumes: `shared`'dan `Coordinate`, `Route`, `RoutePoint` (Task 2).
- Produces: `RoutingProvider` arayüzü (`buildRoute`), `getRoutingProvider(): RoutingProvider`.
  Bu fazda hiçbir yerden çağrılmıyor (Faz 5'in `routes-plan` fonksiyonu tüketecek) — burada
  yalnızca arayüz + Mock + test kanıtlanıyor, eski projenin ispatlanmış deterministik motor
  deseni tekrarlanıyor.

- [x] **Step 1: Önce başarısız olan testi yaz**

```ts
// backend/src/providers/routing/mock/MockRoutingProvider.test.ts
import { describe, expect, it } from 'vitest';
import { MockRoutingProvider } from './MockRoutingProvider.ts';

describe('MockRoutingProvider', () => {
  it('builds a route whose polyline starts and ends at the requested points', async () => {
    const provider = new MockRoutingProvider();
    const origin = { coordinate: { lat: 41.01, lon: 28.95 }, label: 'İstanbul' };
    const destination = { coordinate: { lat: 39.93, lon: 32.85 }, label: 'Ankara' };

    const route = await provider.buildRoute(origin, destination);

    expect(route.polyline[0]).toEqual(origin.coordinate);
    expect(route.polyline.at(-1)).toEqual(destination.coordinate);
    expect(route.distanceKm).toBeGreaterThan(300);
    expect(route.estimatedDurationMin).toBeGreaterThan(0);
  });

  it('falls back to interpolation for points far from any known corridor', async () => {
    const provider = new MockRoutingProvider();
    const origin = { coordinate: { lat: 37.0, lon: 35.3 }, label: 'Adana' };
    const destination = { coordinate: { lat: 37.87, lon: 41.13 }, label: 'Diyarbakır' };

    const route = await provider.buildRoute(origin, destination);

    expect(route.polyline.length).toBeGreaterThan(2);
    expect(route.distanceKm).toBeGreaterThan(0);
  });

  it('is deterministic for the same input', async () => {
    const provider = new MockRoutingProvider();
    const origin = { coordinate: { lat: 41.01, lon: 28.95 }, label: 'İstanbul' };
    const destination = { coordinate: { lat: 39.93, lon: 32.85 }, label: 'Ankara' };

    const first = await provider.buildRoute(origin, destination);
    const second = await provider.buildRoute(origin, destination);

    expect(first).toEqual(second);
  });
});
```

- [x] **Step 2: Testin başarısız olduğunu doğrula**

Run: `cd backend && npx vitest run src/providers/routing/mock/MockRoutingProvider.test.ts`
Expected: FAIL — `Cannot find module './MockRoutingProvider.ts'`

- [x] **Step 3: `RoutingProvider` arayüzünü yaz**

```ts
// backend/src/providers/routing/RoutingProvider.ts
import type { Route, RoutePoint } from '../../../../shared/src/index.ts';

export interface RoutingProvider {
  buildRoute(origin: RoutePoint, destination: RoutePoint): Promise<Route>;
}
```

- [x] **Step 4: Korkoridor waypoint verisini yaz**

```ts
// backend/src/providers/routing/mock/corridors.ts
import type { Coordinate } from '../../../../../shared/src/index.ts';

export interface Corridor {
  name: string;
  waypoints: Coordinate[];
}

export const CORRIDORS: Corridor[] = [
  {
    name: 'İstanbul–Ankara',
    waypoints: [
      { lat: 41.01, lon: 28.95 },
      { lat: 40.77, lon: 29.94 },
      { lat: 40.73, lon: 31.6 },
      { lat: 40.18, lon: 31.6 },
      { lat: 39.93, lon: 32.85 },
    ],
  },
  {
    name: 'Ankara–İzmir',
    waypoints: [
      { lat: 39.93, lon: 32.85 },
      { lat: 39.2, lon: 31.2 },
      { lat: 38.9, lon: 29.8 },
      { lat: 38.63, lon: 27.42 },
    ],
  },
];
```

- [x] **Step 5: `MockRoutingProvider`'ı yaz**

```ts
// backend/src/providers/routing/mock/MockRoutingProvider.ts
import type { Coordinate, Route, RoutePoint } from '../../../../../shared/src/index.ts';
import type { RoutingProvider } from '../RoutingProvider.ts';
import { CORRIDORS, type Corridor } from './corridors.ts';

const SNAP_THRESHOLD_KM = 60;
const AVERAGE_SPEED_KMH = 85;
const INTERPOLATION_STEPS = 12;
const EARTH_RADIUS_KM = 6371;

function haversineKm(a: Coordinate, b: Coordinate): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

function polylineLengthKm(points: Coordinate[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += haversineKm(points[i - 1], points[i]);
  }
  return total;
}

interface Snap {
  index: number;
  distanceKm: number;
}

function nearestVertex(point: Coordinate, waypoints: Coordinate[]): Snap {
  let best: Snap = { index: -1, distanceKm: Infinity };
  waypoints.forEach((waypoint, index) => {
    const distanceKm = haversineKm(point, waypoint);
    if (distanceKm < best.distanceKm) {
      best = { index, distanceKm };
    }
  });
  return best;
}

/** Düz çizgi yerine hafif kavisli interpolasyon — sentetik görünmesin diye. */
function interpolate(from: Coordinate, to: Coordinate): Coordinate[] {
  const points: Coordinate[] = [];
  for (let step = 1; step < INTERPOLATION_STEPS; step += 1) {
    const t = step / INTERPOLATION_STEPS;
    const bow = Math.sin(Math.PI * t) * 0.12;
    points.push({
      lat: from.lat + (to.lat - from.lat) * t + bow,
      lon: from.lon + (to.lon - from.lon) * t,
    });
  }
  return points;
}

function corridorSlice(from: Coordinate, to: Coordinate, corridors: Corridor[]): Coordinate[] {
  for (const corridor of corridors) {
    const start = nearestVertex(from, corridor.waypoints);
    const end = nearestVertex(to, corridor.waypoints);
    const bothSnap =
      start.distanceKm <= SNAP_THRESHOLD_KM &&
      end.distanceKm <= SNAP_THRESHOLD_KM &&
      start.index !== end.index;
    if (!bothSnap) {
      continue;
    }
    const low = Math.min(start.index, end.index);
    const high = Math.max(start.index, end.index);
    const slice = corridor.waypoints.slice(low + 1, high);
    return start.index < end.index ? slice : [...slice].reverse();
  }
  return interpolate(from, to);
}

/**
 * Deterministik, tamamen yerel rota motoru. Eski mobil projeden alınan
 * ispatlanmış desen (bkz. spec §2) — Faz 5'te gerçek bir OSM tabanlı
 * motorla değiştirilecek, testlerde kalıcı kalacak.
 */
export class MockRoutingProvider implements RoutingProvider {
  private readonly corridors: Corridor[];

  constructor(corridors: Corridor[] = CORRIDORS) {
    this.corridors = corridors;
  }

  async buildRoute(origin: RoutePoint, destination: RoutePoint): Promise<Route> {
    const middle = corridorSlice(origin.coordinate, destination.coordinate, this.corridors);
    const polyline: Coordinate[] = [origin.coordinate, ...middle, destination.coordinate];
    const distanceKm = polylineLengthKm(polyline);
    return {
      origin,
      destination,
      polyline,
      distanceKm,
      estimatedDurationMin: Math.round((distanceKm / AVERAGE_SPEED_KMH) * 60),
    };
  }
}
```

- [x] **Step 6: Testin geçtiğini doğrula**

Run: `cd backend && npx vitest run src/providers/routing/mock/MockRoutingProvider.test.ts`
Expected: PASS (3 test)

- [x] **Step 7: Registry'yi yaz**

```ts
// backend/src/providers/routing/registry.ts
import type { RoutingProvider } from './RoutingProvider.ts';
import { MockRoutingProvider } from './mock/MockRoutingProvider.ts';

/** Faz 5'te gerçek adaptörle değiştirilecek tek satır. */
export function getRoutingProvider(): RoutingProvider {
  return new MockRoutingProvider();
}
```

- [x] **Step 8: Commit**

```bash
git add backend/src/providers/routing
git commit -m "feat(backend): add RoutingProvider interface and deterministic mock engine"
```

---

### Task 5: `stations-search` handler'ı ve Supabase Edge Function sarmalayıcısı

**Files:**
- Create: `backend/src/lib/env.ts`
- Create: `backend/src/lib/env.test.ts`
- Create: `backend/src/lib/logger.ts`
- Create: `backend/src/lib/logger.test.ts`
- Create: `backend/src/handlers/stationsSearch.ts`
- Create: `backend/src/handlers/stationsSearch.test.ts`
- Create: `backend/supabase/functions/stations-search/index.ts`
- Create: `backend/supabase/config.toml` (bkz. Step 8 — `supabase init` çıktısı)

**Interfaces:**
- Consumes: `StationProvider`/`getStationProvider` (Task 3), `shared`'dan `BoundingBox`,
  `StationsSearchResponse` (Task 2).
- Produces: `parseBboxFromParams(params): BoundingBox | null`,
  `handleStationsSearch(bbox, provider): Promise<StationsSearchResponse>` — saf, Deno'suz test
  edilebilir; Deno `index.ts` yalnızca bunları çağıran ince bir HTTP sarmalayıcı.

**Ön koşul:** Bu task'ın Adım 8–10'u için Docker Desktop ve Supabase CLI (`brew install
supabase/tap/supabase`) kurulu olmalı — yalnızca yerel `supabase functions serve` ile manuel
doğrulama için gerekli, otomatik testler (Adım 1–7) buna ihtiyaç duymaz.

- [x] **Step 1: Önce başarısız olan `env` testini yaz**

```ts
// backend/src/lib/env.test.ts
import { describe, expect, it } from 'vitest';
import { loadEnv } from './env.ts';

describe('loadEnv', () => {
  it('parses valid environment variables', () => {
    const env = loadEnv({
      SUPABASE_URL: 'http://127.0.0.1:54321',
      SUPABASE_ANON_KEY: 'test-anon-key',
    });
    expect(env.SUPABASE_URL).toBe('http://127.0.0.1:54321');
  });

  it('throws when a required variable is missing', () => {
    expect(() => loadEnv({})).toThrow();
  });
});
```

- [x] **Step 2: Testin başarısız olduğunu doğrula, sonra `env.ts`'yi yaz**

Run: `cd backend && npx vitest run src/lib/env.test.ts` → FAIL (`Cannot find module`)

```ts
// backend/src/lib/env.ts
import { z } from 'zod';

const envSchema = z.object({
  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string().min(1),
});

export type Env = z.infer<typeof envSchema>;

/** Node tarafı (backend script'leri, testler) için. Deno Edge Function'lar `Deno.env.get` kullanır. */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Geçersiz ortam değişkenleri: ${result.error.message}`);
  }
  return result.data;
}
```

Run: `cd backend && npx vitest run src/lib/env.test.ts` → PASS (2 test)

- [x] **Step 3: Önce başarısız olan `logger` testini yaz, sonra `logger.ts`'yi yaz**

```ts
// backend/src/lib/logger.test.ts
import { describe, expect, it, vi } from 'vitest';
import { logger } from './logger.ts';

describe('logger', () => {
  it('writes structured JSON to console.info', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    logger.info('merhaba', { requestId: 'abc' });
    expect(spy).toHaveBeenCalledOnce();
    const payload = JSON.parse(spy.mock.calls[0][0] as string);
    expect(payload).toMatchObject({ level: 'info', message: 'merhaba', requestId: 'abc' });
    spy.mockRestore();
  });
});
```

```ts
// backend/src/lib/logger.ts
type LogLevel = 'debug' | 'info' | 'warn' | 'error';

function write(level: LogLevel, message: string, context: Record<string, unknown> = {}): void {
  const entry = { level, message, ...context, timestamp: new Date().toISOString() };
  const channel = level === 'debug' ? 'log' : level;
  console[channel](JSON.stringify(entry));
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>) => write('debug', message, context),
  info: (message: string, context?: Record<string, unknown>) => write('info', message, context),
  warn: (message: string, context?: Record<string, unknown>) => write('warn', message, context),
  error: (message: string, context?: Record<string, unknown>) => write('error', message, context),
};
```

Run: `cd backend && npx vitest run src/lib/logger.test.ts` → PASS (1 test)

- [x] **Step 4: Önce başarısız olan handler testini yaz**

```ts
// backend/src/handlers/stationsSearch.test.ts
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
      { minLat: 40.9, minLon: 28.5, maxLat: 41.1, maxLon: 29.5 },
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
```

- [x] **Step 5: Testin başarısız olduğunu doğrula**

Run: `cd backend && npx vitest run src/handlers/stationsSearch.test.ts`
Expected: FAIL — `Cannot find module './stationsSearch.ts'`

- [x] **Step 6: Handler'ı yaz**

```ts
// backend/src/handlers/stationsSearch.ts
import type { BoundingBox, StationsSearchResponse } from '../../../shared/src/index.ts';
import type { StationProvider } from '../providers/stations/StationProvider.ts';

export function parseBboxFromParams(params: URLSearchParams): BoundingBox | null {
  const minLat = Number(params.get('minLat'));
  const minLon = Number(params.get('minLon'));
  const maxLat = Number(params.get('maxLat'));
  const maxLon = Number(params.get('maxLon'));
  if ([minLat, minLon, maxLat, maxLon].some((value) => Number.isNaN(value))) {
    return null;
  }
  return { minLat, minLon, maxLat, maxLon };
}

export async function handleStationsSearch(
  bbox: BoundingBox,
  provider: StationProvider,
): Promise<StationsSearchResponse> {
  const result = await provider.searchStations(bbox);
  return {
    stations: result.stations,
    partial: result.degradedProviders.length > 0,
    degradedProviders: result.degradedProviders,
  };
}
```

- [x] **Step 7: Testin geçtiğini doğrula**

Run: `cd backend && npx vitest run src/handlers/stationsSearch.test.ts`
Expected: PASS (4 test)

- [x] **Step 8: Supabase projesini başlat**

Run: `cd backend && supabase init`
Expected: `backend/supabase/config.toml` oluşur (bu adım manuel doğrulanır, otomatik test yok)

- [x] **Step 9: Deno Edge Function sarmalayıcısını yaz**

```ts
// backend/supabase/functions/stations-search/index.ts
import { getStationProvider } from '../../../src/providers/stations/registry.ts';
import { handleStationsSearch, parseBboxFromParams } from '../../../src/handlers/stationsSearch.ts';

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const bbox = parseBboxFromParams(url.searchParams);
  if (bbox === null) {
    return new Response(
      JSON.stringify({ error: 'minLat, minLon, maxLat, maxLon zorunlu' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }
  const response = await handleStationsSearch(bbox, getStationProvider());
  return new Response(JSON.stringify(response), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
```

- [x] **Step 10: Yerel olarak manuel doğrula (Docker gerektirir)**

Run:
```bash
cd backend
supabase start
supabase functions serve stations-search --no-verify-jwt &
curl "http://127.0.0.1:54321/functions/v1/stations-search?minLat=40.9&minLon=28.4&maxLat=41.2&maxLon=29.5"
```
Expected: `{"stations":[{"id":"mock-kinali",...}],"partial":false,"degradedProviders":[]}`

**Durum:** Docker Desktop ve Supabase CLI (v2.116.0) kuruldu, `supabase init` +
`supabase start` ile yerel yığın ayağa kaldırıldı. Gerçek bir HTTP isteğiyle doğrulandı —
Deno Edge Function → `MockStationProvider` → beklenen `Station` JSON'ı döndü; eksik bbox
parametresiyle 400 döndüğü de ayrıca doğrulandı. Yerel Postgres/Studio yığını (`supabase
status`) açık bırakıldı, Faz 3'te tekrar kullanılacak; yalnızca test için başlatılan
`functions serve` süreci durduruldu.

- [x] **Step 11: Commit**

```bash
git add backend/src/lib backend/src/handlers backend/supabase
git commit -m "feat(backend): add stations-search handler and Edge Function wrapper"
```

---

### Task 6: Expo mobil uygulama iskeleti (iOS)

**Files:**
- Create: `mobile/package.json`
- Create: `mobile/tsconfig.json`
- Create: `mobile/app.json`
- Create: `mobile/babel.config.js`
- Create: `mobile/metro.config.js`
- Create: `mobile/app/_layout.tsx`
- Create: `mobile/app/(tabs)/_layout.tsx`
- Create: `mobile/app/(tabs)/map.tsx`
- Create: `mobile/app/(tabs)/route.tsx`
- Create: `mobile/app/(tabs)/settings.tsx`
- Create: `mobile/app/(tabs)/__tests__/map.test.tsx`
- Create: `mobile/src/components/MapProvider.ts`
- Create: `mobile/jest.config.js`
- Create: `mobile/jest.setup.js`

**Interfaces:**
- Consumes: `shared` paketi (Task 2), `useNearbyStations` (Task 7'de yazılacak — bu task'ta
  `map.tsx` ona bağımlı olacak ama test'i mock'lanacak, gerçek hook Task 7'de gelecek).
- Produces: `mapProvider: string | undefined` (`MapProvider.ts`), tab yapısı.

- [x] **Step 1: `mobile/package.json`'ı oluştur**

```json
{
  "name": "mobile",
  "private": true,
  "version": "0.0.0",
  "main": "expo-router/entry",
  "scripts": {
    "start": "expo start",
    "ios": "expo start --ios",
    "lint": "eslint .",
    "test": "jest",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "expo": "~52.0.0",
    "expo-router": "~4.0.0",
    "react": "18.3.1",
    "react-native": "0.76.0",
    "react-native-maps": "1.18.0",
    "react-native-safe-area-context": "4.12.0",
    "react-native-screens": "4.1.0",
    "shared": "*"
  },
  "devDependencies": {
    "@babel/core": "^7.25.0",
    "@testing-library/react-native": "^12.7.0",
    "@types/react": "~18.3.0",
    "jest": "^29.7.0",
    "jest-expo": "~52.0.0",
    "typescript": "^5.6.0"
  }
}
```

- [x] **Step 2: `mobile/tsconfig.json`'ı oluştur**

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": { "strict": true },
  "include": ["**/*.ts", "**/*.tsx"]
}
```

- [x] **Step 3: `mobile/app.json`'ı oluştur**

```json
{
  "expo": {
    "name": "E-Route",
    "slug": "e-route",
    "scheme": "eroute",
    "version": "0.1.0",
    "orientation": "portrait",
    "ios": { "bundleIdentifier": "com.eroute.app", "supportsTablet": false },
    "plugins": ["expo-router"]
  }
}
```

- [x] **Step 4: `mobile/babel.config.js`'i oluştur**

```js
module.exports = function (api) {
  api.cache(true);
  return { presets: ['babel-preset-expo'] };
};
```

- [x] **Step 5: `mobile/metro.config.js`'i oluştur — monorepo çözümlemesi**

```js
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

module.exports = config;
```

- [x] **Step 6: Jest yapılandırmasını oluştur**

```js
// mobile/jest.config.js
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEach: [],
  setupFiles: ['./jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg)',
  ],
};
```

```js
// mobile/jest.setup.js
// jest-expo, react-native ortam mock'larını otomatik kurar; ek kurulum gerekmiyor.
```

- [x] **Step 7: `MapProvider.ts`'yi yaz (eski projeden ispatlanmış desen)**

```ts
// mobile/src/components/MapProvider.ts
import { Platform } from 'react-native';
import { PROVIDER_GOOGLE } from 'react-native-maps';

/**
 * Google Maps sağlayıcısı yalnızca Android'de zorlanır; iOS'ta platform
 * varsayılanı (Apple Maps) kullanılır. Bkz. spec §8 (Harita çizimi kararı)
 * ve eski projenin K-04 kaydı. Android Faz 6'ya kadar hedeflenmiyor ama bu
 * dosya o faza hazır bekliyor.
 */
export const mapProvider = Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined;
```

- [x] **Step 8: Kök layout ve tab layout'u yaz**

```tsx
// mobile/app/_layout.tsx
import { Stack } from 'expo-router';

export default function RootLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
```

```tsx
// mobile/app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';

export default function TabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="map" options={{ title: 'Harita' }} />
      <Tabs.Screen name="route" options={{ title: 'Rota' }} />
      <Tabs.Screen name="settings" options={{ title: 'Ayarlar' }} />
    </Tabs>
  );
}
```

- [x] **Step 9: Yer tutucu `route` ve `settings` ekranlarını yaz**

```tsx
// mobile/app/(tabs)/route.tsx
import { StyleSheet, Text, View } from 'react-native';

export default function RouteScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Rota planlama — Faz 5’te geliyor.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  text: { fontSize: 15 },
});
```

```tsx
// mobile/app/(tabs)/settings.tsx
import { StyleSheet, Text, View } from 'react-native';

export default function SettingsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Ayarlar — ileriki fazlarda dolacak.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  text: { fontSize: 15 },
});
```

- [x] **Step 10: Önce başarısız olan Map ekranı testini yaz**

```tsx
// mobile/app/(tabs)/__tests__/map.test.tsx
import { render, screen } from '@testing-library/react-native';
import MapScreen from '../map';

jest.mock('../../../src/features/map/useNearbyStations', () => ({
  useNearbyStations: () => ({ stations: [] }),
}));

describe('MapScreen', () => {
  it('renders the map view', () => {
    render(<MapScreen />);
    expect(screen.getByTestId('map-view')).toBeTruthy();
  });
});
```

- [x] **Step 11: Testin başarısız olduğunu doğrula**

Run: `cd mobile && npx jest app/\(tabs\)/__tests__/map.test.tsx`
Expected: FAIL — `Cannot find module '../map'`

- [x] **Step 12: `map.tsx`'i yaz (hook'un gövdesi Task 7'de gelecek, burada import edilip mock'lanıyor)**

```tsx
// mobile/app/(tabs)/map.tsx
import { StyleSheet, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import { mapProvider } from '../../src/components/MapProvider';
import { useNearbyStations } from '../../src/features/map/useNearbyStations';

const TURKEY_REGION: Region = {
  latitude: 39.0,
  longitude: 35.2,
  latitudeDelta: 8,
  longitudeDelta: 8,
};

export default function MapScreen() {
  const { stations } = useNearbyStations(TURKEY_REGION);

  return (
    <View style={styles.container}>
      <MapView
        testID="map-view"
        style={styles.map}
        provider={mapProvider}
        initialRegion={TURKEY_REGION}
      >
        {stations.map((station) => (
          <Marker
            key={station.id}
            coordinate={{ latitude: station.location.lat, longitude: station.location.lon }}
            title={station.name}
          />
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
});
```

- [x] **Step 13: Testin geçtiğini doğrula (henüz gerçek `useNearbyStations` yok — Task 7 sonrası tekrar çalıştırılacak)**

Run: `cd mobile && npx jest app/\(tabs\)/__tests__/map.test.tsx`
Expected: Bu aşamada `useNearbyStations` dosyası da yok, bu yüzden hâlâ FAIL olabilir —
`jest.mock` bir modülün *var olmasını* değil, çağrıldığında ne döneceğini tanımlar. Bu adımda
sadece `map.tsx`'in kendisinin sözdizimsel olarak doğru olduğunu, Task 7'nin hook dosyasını
eklemesiyle testin PASS olacağını not et. Task 7'nin son adımında bu test tekrar çalıştırılıp
PASS olduğu doğrulanacak.

- [x] **Step 14: Commit**

```bash
git add mobile/
git commit -m "feat(mobile): scaffold Expo app with iOS map screen and tab navigation"
```

---

### Task 7: Mobil API istemcisi ve haritaya bağlama

**Files:**
- Create: `mobile/src/api/client.ts`
- Create: `mobile/src/api/__tests__/client.test.ts`
- Create: `mobile/src/features/map/useNearbyStations.ts`

**Interfaces:**
- Consumes: `shared`'dan `BoundingBox`, `Station`, `StationsSearchResponse` (Task 2);
  `react-native-maps`'ten `Region` (Task 6).
- Produces: `fetchStationsInBbox(bbox): Promise<StationsSearchResponse>`,
  `useNearbyStations(region): { stations: Station[] }` — Task 6'nın `map.tsx`'i bunu tüketiyor.

- [x] **Step 1: Önce başarısız olan istemci testini yaz**

```ts
// mobile/src/api/__tests__/client.test.ts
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
```

- [x] **Step 2: Testin başarısız olduğunu doğrula**

Run: `cd mobile && npx jest src/api/__tests__/client.test.ts`
Expected: FAIL — `Cannot find module '../client'`

- [x] **Step 3: `client.ts`'yi yaz**

```ts
// mobile/src/api/client.ts
import type { BoundingBox, StationsSearchResponse } from 'shared';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:54321/functions/v1';

export async function fetchStationsInBbox(bbox: BoundingBox): Promise<StationsSearchResponse> {
  const params = new URLSearchParams({
    minLat: String(bbox.minLat),
    minLon: String(bbox.minLon),
    maxLat: String(bbox.maxLat),
    maxLon: String(bbox.maxLon),
  });
  const response = await fetch(`${API_BASE_URL}/stations-search?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`stations-search başarısız: ${response.status}`);
  }
  return (await response.json()) as StationsSearchResponse;
}
```

- [x] **Step 4: Testin geçtiğini doğrula**

Run: `cd mobile && npx jest src/api/__tests__/client.test.ts`
Expected: PASS (2 test)

- [x] **Step 5: `useNearbyStations` hook'unu yaz**

```ts
// mobile/src/features/map/useNearbyStations.ts
import { useEffect, useState } from 'react';
import type { Region } from 'react-native-maps';
import type { Station } from 'shared';
import { fetchStationsInBbox } from '../../api/client';

function regionToBbox(region: Region) {
  return {
    minLat: region.latitude - region.latitudeDelta / 2,
    maxLat: region.latitude + region.latitudeDelta / 2,
    minLon: region.longitude - region.longitudeDelta / 2,
    maxLon: region.longitude + region.longitudeDelta / 2,
  };
}

export function useNearbyStations(region: Region): { stations: Station[] } {
  const [stations, setStations] = useState<Station[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetchStationsInBbox(regionToBbox(region))
      .then((response) => {
        if (!cancelled) {
          setStations(response.stations);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStations([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [region]);

  return { stations };
}
```

- [x] **Step 6: Task 6'nın Map ekranı testini tekrar çalıştır — artık gerçekten geçmeli**

Run: `cd mobile && npx jest app/\(tabs\)/__tests__/map.test.tsx`
Expected: PASS — `useNearbyStations` artık gerçek bir modül, `jest.mock` onu başarıyla değiştiriyor

- [x] **Step 7: Tüm mobile testlerini çalıştır**

Run: `cd mobile && npx jest`
Expected: tüm testler PASS

- [x] **Step 8: Commit**

```bash
git add mobile/src/api mobile/src/features
git commit -m "feat(mobile): wire stations-search client into the map screen"
```

---

### Task 8: CI, `.env.example` tamamlama ve `CLAUDE.md` Commands bölümü

**Files:**
- Create: `.github/workflows/ci.yml`
- Modify: `shared/package.json`, `backend/package.json` (eksik `lint` script'i ekle)
- Modify: `CLAUDE.md` (Commands bölümü)

**Interfaces:** Yok — bu task saf doğrulama/dokümantasyon.

- [x] **Step 1: Her paketin `lint` script'ini ekle (ESLint henüz kurulmadıysa `echo` ile placeholder DEĞİL — gerçek eslint kur)**

`shared/package.json` ve `backend/package.json`'daki `scripts` bloğuna ekle:

```json
"lint": "eslint . --ext .ts"
```

Kök `package.json`'a devDependency olarak ekle: `eslint`, `@typescript-eslint/parser`,
`@typescript-eslint/eslint-plugin`. Kök dizine `.eslintrc.cjs`:

```js
module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended'],
  env: { node: true, es2022: true },
  ignorePatterns: ['dist', 'node_modules', '.expo'],
};
```

- [x] **Step 2: `.github/workflows/ci.yml`'yi yaz**

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:
env:
  CI: true
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm install
      - run: npm run typecheck
      - run: npm run lint
      - run: npm test
```

- [x] **Step 3: `CLAUDE.md`'nin "Commands" bölümünü gerçek script'lerle güncelle**

`CLAUDE.md`'deki mevcut "Commands" bölümünü şununla değiştir:

```markdown
## Commands

- Kurulum: `npm install` (repo kökünde, workspaces'i kurar)
- Lint: `npm run lint` (tüm paketler) · tek paket: `npm run lint --workspace backend`
- Typecheck: `npm run typecheck` (tüm paketler)
- Test: `npm run test` (tüm paketler) · tek paket: `npm run test --workspace mobile`
- Mobil çalıştırma (iOS): `npm run start --workspace mobile -- --ios` (Supabase yerel
  sunucusu ayrıca `cd backend && supabase start` ile ayakta olmalı)
- Backend Edge Function'ları yerelde çalıştırma: `cd backend && supabase functions serve`
```

- [x] **Step 4: Kökten tam doğrulama çalıştır**

Run: `npm install && npm run typecheck && npm run lint && npm test`
Expected: hepsi PASS/hatasız — bu, Faz 2'nin "BİTTİ SAYILIR" kriterinin (`npm test` geçer) kanıtı

- [x] **Step 5: Commit**

```bash
git add .github/workflows/ci.yml shared/package.json backend/package.json eslint.config.js package.json CLAUDE.md
git commit -m "chore: add CI workflow, ESLint config, and fill in CLAUDE.md Commands"
```

**Not (gerçek uygulamadan):** Bu plan `.eslintrc.cjs` yazacağını varsaymıştı; kurulum sırasında
ESLint'in gerçek yayınlanan sürümünün (10.x) flat config'e geçtiği ve eski `.eslintrc.*`
formatını desteklemediği görüldü. Gerçekte yazılan dosya kök dizindeki `eslint.config.js` —
`typescript-eslint` paketinin flat config API'siyle, `.eslintrc.cjs`'in muadili.

---

## Faz 2 Definition of Done (spec §9'dan)

- [x] `npm test` kökten hatasız geçer (Task 8, Step 4) — doğrulandı, 21/21 test yeşil
- [x] iOS simülatöründe harita çizilir ve Mock istasyonlar (4 adet, İstanbul–Ankara korkoridoru)
      görünür — gerçek bir iPhone 17 Pro simülatöründe (`npx expo run:ios`), ekran görüntüsüyle
      doğrulandı: Apple Maps Türkiye üzerinde render ediliyor, kırmızı pin'ler backend'den gelen
      mock istasyonları gösteriyor. **Yol boyunca çıkan ve düzeltilen gerçek sorunlar:**
      (1) CocoaPods'un `pod install`'ı Ruby'nin UTF-8 locale'i olmadan çöküyordu
      (`Encoding::CompatibilityError`) — `LANG=en_US.UTF-8` ile çözüldü; (2) Expo SDK 57'nin
      native Swift köprü kodu (`ExpoReactNativeFactory.swift`), elle seçtiğimiz
      react-native@0.87.1 ile 28 derleme hatası veriyordu — `npx expo install --fix` ile SDK'nın
      test ettiği sürüm matrisine (react-native@0.86.3 vb.) hizalanarak çözüldü; bu, `npm view
      <paket> version`'la "en güncel" sürümü seçmenin Expo native derlemesi için yanlış olduğunu
      kanıtladı, Expo'nun kendi uyumluluk aracı kullanılmalıydı; (3) bu düzeltme npm'in workspace
      kilit dosyasını tutarsız bıraktı (`@react-native/assets-registry` ve `@types/jest` node_modules'tan
      kayboldu) — temiz bir `rm -rf node_modules package-lock.json && npm install` ile giderildi;
      (4) TypeScript 6.0.3'te `@types/*` otomatik içe alımı beklenenden farklı davrandı, jest
      global'leri (`describe`/`it`/`expect`) ve `global` tipi kayboldu — `mobile/tsconfig.json`'a
      açık `"types": ["jest", "node"]` eklenerek düzeltildi; (5) expo-router'da kök yol (`/`) için
      hiçbir route tanımlı değildi ("Unmatched Route" hatası) — `app/index.tsx`'te `/map`'e
      `<Redirect>` eklendi.
- [x] Tipli bir istek mobile → backend → mobile turunu tamamlar: `map.tsx` →
      `useNearbyStations` → `fetchStationsInBbox` → `stations-search` Edge Function →
      `MockStationProvider` → aynı `Station[]` tipiyle geri dönüş (Task 3–7). Artık her katman
      gerçek: gerçek iOS uygulaması, gerçek ağ isteği, gerçek Deno Edge Function, gerçek
      simülatör ekranında görünen sonuç — sahte/mock hiçbir katman yok, yalnızca veri kaynağı
      (`MockStationProvider`) kasıtlı olarak Mock, Faz 3'te değişecek.
