# V2 — Apple Haritalar arayüzü — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sekmeli v1 arayüzünü, tek harita ekranı + tek kalıcı alt sayfa + birleşik arama + istasyon kümeleri + her dokunuşta geri bildirim veren, Apple Haritalar'ın (iOS 26) neredeyse birebir görünümündeki v2 arayüzüyle değiştirmek.

**Architecture:** Kök yığında tek `Home` ekranı: Google haritası + `@gorhom/bottom-sheet` tabanlı `MapSheet` (içinde saf reducer'la yönetilen panel yığını) + sayfayla birlikte akan yüzen kontroller. Modal akışlar (hesap, tercihler, filtreler, formlar) native `formSheet`. Veri tarafında iki yeni hook (`useMapStations` — supercluster kümeleme, `useUnifiedSearch` — istasyon + yer) ve iki mağaza (genişleyen `stationFilters`, yeni `mapPreferences`). Phase 0 sözleşmeyi `main`'e koyar; Track A (Mirza) ile Track B (Selim) oradan paralel dallanır.

**Tech Stack:** React Native 0.86 + Expo SDK 57, TypeScript, Vitest, `react-native-maps` 1.27.2 (Google), `@gorhom/bottom-sheet` 5.2, `react-native-reanimated` 4.5 + `react-native-worklets` 0.10, `react-native-gesture-handler` 2.32, `expo-glass-effect`, `expo-symbols`, `expo-haptics`, `supercluster` 9, Zustand 5, Firebase 12.

**Spec:** [`docs/superpowers/specs/2026-09-17-v2-apple-haritalar-arayuz-tasarim.md`](../specs/2026-09-17-v2-apple-haritalar-arayuz-tasarim.md)

## Global Constraints

- **Harita zemini Google kalır** (`PROVIDER_GOOGLE`, kullanıcı kararı 2026-09-17). MapKit'e geçilmez.
- **Sürüm yükseltme yok.** Yeni native paketler YALNIZ `npx expo install <paket>` ile (SDK matrisi: reanimated 4.5.1, worklets 0.10.1, gesture-handler ~2.32.0, expo-haptics/expo-symbols/expo-glass-effect ~57.0.3). Saf JS paketler: `@gorhom/bottom-sheet@^5.2.14`, `supercluster@^9.1.0`, `@types/supercluster@^7.1.3` (dev).
- **Dört kapı her görevde yeşil:** `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`.
- **Ortam değişkeni** okuması yalnız `src/config/env.ts`'te, `process.env.EXPO_PUBLIC_X` birebir. `.env` commit'lenmez.
- **`@/` takma adı** `src/`'ye işaret eder.
- **Ekran/bileşen dosyalarına hex renk yok;** renk/boşluk/tipografi/hareket `src/theme`'den. `colors.dc` (turuncu) YALNIZ DC/yüksek güç anlamında; yer ikonları gri.
- **Ekranlar dış servisleri doğrudan çağırmaz** (`firebase/*`, `expo-location`, API istekleri yalnız `src/services/`); veri `@/hooks`, tipler `@/types`.
- **İstasyon verisi DB öncelikli** (`provinceStations/{il}` → `stationStore`); canlı TomTom yalnız taranmamış il yedeği + canlı doluluk.
- **ODbL atfı** rota/sapma gösteren her yüzeyde: "© OpenStreetMap katkıcıları · OSRM". TomTom atfı TomTom kaynaklı istasyon listelenen her yüzeyde.
- **Asenkron veriyle form:** `useState(veri?.alan ?? '')` YAZMA; formu ayrı bileşene al, `key={veri?.id ?? 'yeni'}`.
- **React Compiler kuralları:** render'da `ref.current` okuma yok; effect içinde senkron `setState` yok; saf render. **Reanimated shared value'larda `.value` yerine `.get()` / `.set()`** (Reanimated'in React Compiler uyumlu API'si) — hem worklet'lerde hem olay işleyicilerde.
- **`GlassView` opaklığı asla tam 0 yapılmaz** (expo-glass-effect bilinen sorunu: cam çizilmez). Solma gereken yerde en az `0.01` + `pointerEvents="none"`.
- **Google `Marker` içleri bitmap:** özel görünüm değişince `key` değişmeli; marker içinde `SymbolView` kullanılmaz (MCI kullan); `tracksViewChanges={false}`.
- **Dokunulabilen her öğe `PressableScale`** (B9'dan sonra ESLint zorunlu kılar).
- **Dosya sahipliği:** Phase 0 → Selim yapar (ortak sözleşme, `src/types/` + `src/hooks/` + `src/store/` istisnası kararlar.md'ye yazılır). Track A → Mirza. Track B → Selim. Tabloda olmayan dosyaya dokunmadan önce diğerine haber ver.
- **Branch:** iş başına dal (`selim/…`, `mirza/…`), `main`'de çalışılmaz; `main`'e `git merge --no-ff` + `merge: <dal> dalını main'e al` mesajıyla girer.
- **Her görev sonunda commit + `git push`** (kullanıcı isteği: "her adımda pushla").
- **Commit mesajı** Türkçe Conventional Commits (`feat(home): …`), sonunda `Co-Authored-By` satırı oturumun verdiği biçimde.
- **Gerçek API/Firestore çağrısı testte yapılmaz;** Vitest'te servisler mock. Simülatör/cihaz doğrulaması ayrı adım olarak işaretli.

---

## Dal ve birleştirme sırası

```
main ──P0 (selim/v2-faz0-sozlesme)──┬──────────────────────────────────────────────── main
                                     ├─ selim/v2-tasarim-sistemi  (B1) ──► main (erken)
                                     ├─ mirza/v2-kumeleme-arama   (A1→A2→A3→A4) ──► main (her görev bitince)
                                     ├─ mirza/v2-surus-formlar    (A5, A6)  ← B1 main'e girince dallan
                                     └─ selim/v2-arayuz           (B2…B10) ← B1 main'e girince dallan,
                                                                   A1–A4 geldikçe `git merge main`,
                                                                   B10'da tek seferde main'e
```

- **Phase 0 + B1 `main`'e girmeden** hiçbir Track A/B dalı açılmaz (B1 öncesi A1–A4 açılabilir — bileşen kullanmazlar).
- `selim/v2-arayuz` sekmeleri kaldırdığı için **eşlik (parity) sağlanana kadar `main`'e girmez** (B10).
- A1–A4 imza değiştirmez; Selim dalı `git merge main` ile gerçek gövdeleri alır, UI kodu değişmez.

## Dosya yapısı

| Dosya | Sorumluluk | Görev |
| --- | --- | --- |
| `package.json`, `package-lock.json` | Yeni bağımlılıklar | P0.1 |
| `App.tsx` | `GestureHandlerRootView` sarmalayıcı | P0.1 |
| `src/types/map.ts` | **YENİ** `MapItem`, `MapViewport`, `StationCategory`, `ChargeTier`, `MapType`, `zoomForViewport`, sabitler | P0.2 |
| `src/types/search.ts` | **YENİ** `SearchResult`, `SearchSections`, eşik sabitleri | P0.2 |
| `src/types/index.ts` | Yeni tiplerin export'u | P0.2 |
| `src/store/stationFilters.ts` | Genişler: `tiers`, `minPowerKw`, `onlyCompatible`, saf yüklemler | P0.2 |
| `src/store/mapPreferences.ts` | **YENİ** harita tipi + trafik (P0 bellek içi, A4 kalıcı) | P0.2, A4 |
| `src/hooks/useMapStations.ts` | **YENİ** P0: kümelemesiz basit gövde → A1: supercluster, A2: il balonları | P0.2, A1, A2 |
| `src/hooks/useUnifiedSearch.ts` | **YENİ** P0: basit gövde → A3: sıralama + süzme | P0.2, A3 |
| `src/hooks/index.ts`, `src/store/index.ts` | Export'lar | P0.2 |
| `src/navigation/types.ts` | v2 rota parametreleri (Tabs B2'ye kadar kalır) | P0.2 |
| `tests/stationFilters.test.ts` | Genişler | P0.2 |
| `tests/mapTypes.test.ts` | **YENİ** `zoomForViewport` | P0.2 |
| `src/theme/index.ts` | v2 token'ları: renk, tip, `motion`, `sheet` | P0.3 |
| `kararlar.md` | V2 kararları + sahiplik istisnaları | P0.3 |
| `src/services/stationClusters.ts` | **YENİ** saf: `buildStationIndex`, `queryMapItems` | A1 |
| `tests/stationClusters.test.ts` | **YENİ** | A1 |
| `scripts/writeProvinceStationCounts.ts` | **YENİ** il sayıları belgesi | A2 |
| `src/services/provinceStationCounts.ts` | **YENİ** `loadProvinceStationCounts` | A2 |
| `src/store/stationStore.ts` | `provinceCounts` + `ensureProvinceCounts` | A2 |
| `firestore.rules`, `docs/firebase-console-rules-*.txt` | `meta/provinceStationCounts` okuma kuralı | A2 |
| `src/services/unifiedSearch.ts` | **YENİ** saf: `mergeSearchResults` | A3 |
| `tests/unifiedSearch.test.ts` | **YENİ** | A3 |
| `tests/mapPreferences.test.ts` | **YENİ** | A4 |
| `src/screens/NavScreen.tsx`, `src/components/ManeuverBanner.tsx` | Apple sürüş görünümü | A5 |
| `src/screens/auth/*`, `SettingsScreen.tsx`, `VehicleFormScreen.tsx`, **YENİ** `VehiclesScreen.tsx`, `VehiclePicker.tsx` | formSheet içerikleri | A6 |
| `src/components/PressableScale.tsx`, `Icon.tsx`, `IconCircle.tsx`, `SearchBar.tsx`, `CircleButton.tsx`, `SectionHeader.tsx`, `ListSection.tsx`, `ListRow.tsx`, `ActionTile.tsx`, `SheetHeader.tsx`, `Chip.tsx`, `QuickFindButton.tsx`, `MapControlStack.tsx`, `SheetBackground.tsx` | **YENİ** tasarım sistemi | B1 |
| `src/components/Glass.tsx` | Yerel Liquid Glass | B1 |
| `src/navigation/RootNavigator.tsx`, `types.ts` | Sekmesiz yığın + formSheet'ler | B2 |
| `src/screens/home/HomeScreen.tsx` | **YENİ** harita + sayfa + kontroller | B2, B3 |
| `src/utils/sheetPanels.ts`, `tests/sheetPanels.test.ts` | **YENİ** panel yığını reducer'ı | B3 |
| `src/screens/home/MapSheet.tsx`, `MapChrome.tsx`, `HomeContext.tsx` | **YENİ** | B3 |
| `src/screens/home/panels/HomePanel.tsx`, `SearchPanel.tsx`, `SearchResultRow.tsx` | **YENİ** | B4 |
| `src/data/recents.ts`, `tests/recents.test.ts` | Birleşik son arananlar | B4 |
| `src/screens/home/panels/StationPanel.tsx`, `PlacePanel.tsx`, `src/components/StationDetailContent.tsx`, `src/screens/StationDetailScreen.tsx`, **YENİ** `src/screens/RateStationScreen.tsx` | Kartlar | B5 |
| `src/screens/home/useRoutePlanner.ts`, `panels/DirectionsPanel.tsx`, `map/RouteLayer.tsx`, `src/components/RouteLabelMarker.tsx` | Yol tarifi | B6 |
| `src/screens/home/map/StationLayer.tsx`, `src/components/ClusterMarker.tsx`, `StationMarker.tsx`, `src/theme/mapStyle.ts` | Harita katmanı | B7 |
| **YENİ** `src/screens/AccountScreen.tsx`, `PreferencesScreen.tsx`, `MapModesScreen.tsx`, `StationFiltersScreen.tsx`, `panels/StationListPanel.tsx`, `CategoryPanel.tsx`, `RouteStationsPanel.tsx`, `assets/map-modes/*.png` | Hesap/tercih/liste | B8 |
| `eslint.config.js` | `PressableScale` zorunluluğu | B9 |
| Silinecekler: `TabNavigator.tsx`, `MapScreen.tsx`, `RouteScreen.tsx`, `StationsScreen.tsx`, `ProfileScreen.tsx`, `BottomDrawer.tsx`, `RoutePlanSheet.tsx`, `DestinationBar.tsx`, `MapControls.tsx`, `ScreenPlaceholder.tsx`, `Sheet.tsx`, `StationPin.tsx`, `TAB_BAR_KAPLAMA` | Temizlik | B10 |

---

## PHASE 0 — Sözleşme (Selim, `selim/v2-faz0-sozlesme` → `main`)

### Task P0.1: Bağımlılıklar + kök sarmalayıcı + native derleme doğrulaması

**Files:**
- Modify: `package.json`, `package-lock.json` (komutlarla)
- Modify: `App.tsx`

**Interfaces:**
- Produces: kurulu `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `@gorhom/bottom-sheet`, `expo-haptics`, `expo-symbols`, `expo-glass-effect`, `supercluster`; uygulamanın kökü `GestureHandlerRootView` içinde.

- [ ] **Step 1: Dalı aç**

```bash
git switch -c selim/v2-faz0-sozlesme
```

- [ ] **Step 2: Native paketleri SDK matrisinden kur**

```bash
npx expo install react-native-reanimated react-native-worklets react-native-gesture-handler expo-haptics expo-symbols expo-glass-effect
```

Expected: `package.json`'da `react-native-reanimated: "~4.5.1"` (ya da `4.5.1`), `react-native-worklets: "0.10.1"`, `react-native-gesture-handler: "~2.32.0"`, `expo-haptics/expo-symbols/expo-glass-effect: "~57.0.3"`.

- [ ] **Step 3: Saf JS paketleri kur**

```bash
npm install @gorhom/bottom-sheet@^5.2.14 supercluster@^9.1.0
npm install -D @types/supercluster@^7.1.3
npx expo install --check
```

Expected: `expo install --check` "Dependencies are up to date" (uyumsuzluk yok).

- [ ] **Step 4: `App.tsx` kökünü sar**

`App.tsx` içinde `SafeAreaProvider`'ın DIŞINA:

```tsx
import { GestureHandlerRootView } from 'react-native-gesture-handler';
// ...
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        {/* mevcut içerik aynen */}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
```

Yorum ekle: gorhom sayfası ve tüm jestler bu kökü ister; olmadan sayfa sürüklenmez, hata vermez (sessiz).

- [ ] **Step 5: Dört kapı**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```

Expected: hepsi PASS (davranış değişmedi).

- [ ] **Step 6: Native derleme + açılış doğrulaması (simülatör)**

```bash
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
npm run ios
npm run sim:tr
```

Expected: Uygulama açılır, v1 sekmeleri çalışır, kırmızı ekran yok. Metro günlüğünde `[Reanimated]`/`worklets` uyarısı yok. Açılmazsa `kararlar.md`'deki "prebuilt RNCore" notuna bak: `export RCT_USE_PREBUILT_RNCORE=0 RCT_USE_RN_DEP=0`, `rm -rf ios && npm run ios -- --no-bundler`.

- [ ] **Step 7: Commit + push**

```bash
git add package.json package-lock.json App.tsx
git commit -m "chore(deps): v2 için sayfa, animasyon, cam, sembol, haptic ve kümeleme paketleri"
git push -u origin selim/v2-faz0-sozlesme
```

### Task P0.2: Sözleşme tipleri + filtre mağazası + basit hook/store gövdeleri

**Files:**
- Create: `src/types/map.ts`, `src/types/search.ts`, `src/store/mapPreferences.ts`, `src/hooks/useMapStations.ts`, `src/hooks/useUnifiedSearch.ts`, `tests/mapTypes.test.ts`
- Modify: `src/types/index.ts`, `src/store/stationFilters.ts`, `src/store/index.ts`, `src/hooks/index.ts`, `src/navigation/types.ts`, `tests/stationFilters.test.ts`

**Interfaces:**
- Produces (A ve B'nin tamamı buna dayanır — imzalar DONDURULDU):
  - `zoomForViewport(viewport: MapViewport): number`
  - `useMapStations(viewport: MapViewport | null, options?: UseMapStationsOptions): UseMapStationsResult`
  - `useUnifiedSearch(query: string, near: Coords | null): UseUnifiedSearchResult`
  - `useStationFilters` (alanlar: `showRestricted`, `tiers`, `minPowerKw`, `onlyCompatible`; eylemler: `setShowRestricted`, `toggleTier`, `setMinPowerKw`, `setOnlyCompatible`, `reset`)
  - `passesStationFilters(station, values, vehicleConnectors?)`, `stationMatchesTier(station, tier)`, `isCompatible(station, vehicleConnectors?)`, `categoryPredicate(category, vehicleConnectors?)`
  - `useMapPreferences` (`mapType`, `showsTraffic`, `setMapType`, `setShowsTraffic`)

- [ ] **Step 1: `tests/mapTypes.test.ts` — başarısız test**

```ts
import { expect, test } from 'vitest';
import { zoomForViewport, type MapViewport } from '@/types';

const vp = (longitudeDelta: number, widthPt = 402): MapViewport => ({
  region: { latitude: 40.76, longitude: 30.34, latitudeDelta: longitudeDelta, longitudeDelta },
  widthPt,
});

test('zoom 10 çerçevesi ~10 verir', () => {
  // genişlik 402 pt, z=10 → boylam deltası = 402·360 / (256·1024)
  const delta = (402 * 360) / (256 * 2 ** 10);
  expect(zoomForViewport(vp(delta))).toBeCloseTo(10, 5);
});

test('uzaklaştıkça zoom düşer, sınırlar 0..21', () => {
  expect(zoomForViewport(vp(1))).toBeLessThan(zoomForViewport(vp(0.1)));
  expect(zoomForViewport(vp(1000))).toBe(0);
  expect(zoomForViewport(vp(1e-9))).toBe(21);
});
```

- [ ] **Step 2: `tests/stationFilters.test.ts`'e başarısız testleri ekle** (mevcut iki test kalır)

```ts
import {
  categoryPredicate,
  DEFAULT_STATION_FILTERS,
  isCompatible,
  passesStationFilters,
  stationMatchesTier,
  useStationFilters,
} from '@/store/stationFilters';
import type { StationConnector } from '@/types';

const soket = (type: StationConnector['type'], powerKw: number | null): StationConnector => ({
  type,
  powerKw,
  count: 1,
});
const ist = (connectors: StationConnector[], maxPowerKw: number | null = null, access?: Station['access']) =>
  ({ connectors, maxPowerKw, access }) as Station;

test('stationMatchesTier: DC/AC/HPC soketlerden türetilir, soketsiz her filtreye uyar', () => {
  const dc180 = ist([soket('CCS2', 180)]);
  const dc50 = ist([soket('CHAdeMO', 50)]);
  const ac = ist([soket('Type 2', 22)]);
  expect(stationMatchesTier(dc180, 'hpc')).toBe(true);
  expect(stationMatchesTier(dc50, 'hpc')).toBe(false);
  expect(stationMatchesTier(dc50, 'dc')).toBe(true);
  expect(stationMatchesTier(ac, 'dc')).toBe(false);
  expect(stationMatchesTier(ac, 'ac')).toBe(true);
  expect(stationMatchesTier(ist([]), 'hpc')).toBe(true);
});

test('isCompatible: araç soketi yoksa ya da istasyon soketsizse uyumlu sayılır', () => {
  const tesla = ist([soket('Tesla', 150)]);
  expect(isCompatible(tesla, undefined)).toBe(true);
  expect(isCompatible(tesla, ['CCS2'])).toBe(false);
  expect(isCompatible(tesla, ['Tesla'])).toBe(true);
  expect(isCompatible(ist([]), ['CCS2'])).toBe(true);
});

test('passesStationFilters: erişim, tip, en düşük güç (bilinmeyen güç elenir), uyumluluk', () => {
  const f = { ...DEFAULT_STATION_FILTERS, tiers: new Set<'hpc' | 'dc' | 'ac'>() };
  expect(passesStationFilters(ist([], null, 'restricted'), f)).toBe(false);
  expect(passesStationFilters(ist([soket('Type 2', 22)], 22), { ...f, tiers: new Set(['dc']) })).toBe(false);
  expect(passesStationFilters(ist([soket('CCS2', 60)], 60), { ...f, minPowerKw: 50 })).toBe(true);
  expect(passesStationFilters(ist([soket('CCS2', 40)], 40), { ...f, minPowerKw: 50 })).toBe(false);
  expect(passesStationFilters(ist([], null), { ...f, minPowerKw: 50 })).toBe(false);
  expect(
    passesStationFilters(ist([soket('Tesla', 150)], 150), { ...f, onlyCompatible: true }, ['CCS2']),
  ).toBe(false);
});

test('categoryPredicate: all hepsini, compatible araca göre, diğerleri tipe göre', () => {
  const ac = ist([soket('Type 2', 22)]);
  expect(categoryPredicate('all')(ac)).toBe(true);
  expect(categoryPredicate('dc')(ac)).toBe(false);
  expect(categoryPredicate('compatible', ['CCS2'])(ac)).toBe(false);
});

test('mağaza: toggleTier ekler/çıkarır, reset varsayılana döner', () => {
  const { toggleTier, setMinPowerKw, reset } = useStationFilters.getState();
  toggleTier('dc');
  expect(useStationFilters.getState().tiers.has('dc')).toBe(true);
  toggleTier('dc');
  expect(useStationFilters.getState().tiers.has('dc')).toBe(false);
  setMinPowerKw(100);
  reset();
  expect(useStationFilters.getState().minPowerKw).toBeNull();
  expect(useStationFilters.getState().tiers.size).toBe(0);
});
```

- [ ] **Step 3: Testlerin başarısız olduğunu gör**

Run: `npx vitest run tests/mapTypes.test.ts tests/stationFilters.test.ts`
Expected: FAIL — `zoomForViewport`/`stationMatchesTier` export edilmemiş.

- [ ] **Step 4: `src/types/map.ts`**

```ts
import type { Coords } from '@/types/location';
import type { Station } from '@/types/station';

/**
 * Harita katmanının sözleşmesi (V2, Phase 0). Mirza'nın `useMapStations`'ı
 * üretir, Selim'in harita katmanı çizer. İmzalar Phase 0'da donduruldu.
 */

export interface GeoBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

/** Görünen çerçeve + harita genişliği (pt) — zoom hesabı genişliğe bağlı. */
export interface MapViewport {
  region: MapRegion;
  widthPt: number;
}

export type MapItem =
  | { kind: 'station'; id: string; coords: Coords; station: Station }
  | {
      kind: 'cluster';
      id: string;
      coords: Coords;
      count: number;
      /** Bu kümenin açıldığı ilk zoom (supercluster `getClusterExpansionZoom`). */
      expansionZoom: number;
      /** ≤ 50 yapraklı kümede yaprakların sınır kutusu; büyük kümede `null`. */
      bounds: GeoBounds | null;
    }
  | {
      kind: 'province';
      id: string;
      coords: Coords;
      count: number;
      province: string;
      bounds: GeoBounds;
    };

/** HPC eşiği: bu gücün (kW) üzerindeki DC soketler. */
export const HPC_THRESHOLD_KW = 150;

export type ChargeTier = 'hpc' | 'dc' | 'ac';
export type StationCategory = ChargeTier | 'compatible' | 'all';
export type MapType = 'standard' | 'satellite' | 'hybrid';

/** Bu zoom'un üstünde (≥ 16) kümeleme yok, her istasyon ayrı çizilir. */
export const CLUSTER_MAX_ZOOM = 15;
/** Çerçeve bundan fazla ili kesiyorsa il özeti balonları gösterilir. */
export const MAX_PROVINCES_FOR_STATIONS = 12;

/**
 * Google/Web Mercator zoom'u: dünya genişliği 256·2^z pt.
 * Görünen boylam deltası = genişlikPt·360 / (256·2^z) → z = log2(genişlikPt·360 / (256·delta)).
 */
export function zoomForViewport({ region, widthPt }: MapViewport): number {
  const delta = Math.max(region.longitudeDelta, 1e-12);
  const z = Math.log2((Math.max(widthPt, 1) * 360) / (256 * delta));
  return Math.min(21, Math.max(0, z));
}
```

- [ ] **Step 5: `src/types/search.ts`**

```ts
import type { PlaceResult } from '@/services/providers/placeSearch';
import type { Station } from '@/types/station';

/** Birleşik arama sonucu (V2, Phase 0) — ikon türü `kind`'dan seçilir. */
export type StationSearchResult = {
  kind: 'station';
  id: string;
  station: Station;
  distanceM: number | null;
};
export type PlaceSearchResult = {
  kind: 'place';
  id: string;
  place: PlaceResult;
  distanceM: number | null;
};
export type SearchResult = StationSearchResult | PlaceSearchResult;

export interface SearchSections {
  stations: StationSearchResult[];
  places: PlaceSearchResult[];
}

/** İstasyon adında aramaya bu kadar harfle başlanır (yerel, ağ yok). */
export const STATION_QUERY_MIN = 2;
/** Yer araması (TomTom) bu kadar harf ister — `usePlaceSearch` ile aynı. */
export const PLACE_QUERY_MIN = 3;
```

- [ ] **Step 6: `src/types/index.ts` sonuna ekle**

```ts
export type {
  ChargeTier,
  GeoBounds,
  MapItem,
  MapRegion,
  MapType,
  MapViewport,
  StationCategory,
} from '@/types/map';
export {
  CLUSTER_MAX_ZOOM,
  HPC_THRESHOLD_KW,
  MAX_PROVINCES_FOR_STATIONS,
  zoomForViewport,
} from '@/types/map';

export type {
  PlaceSearchResult,
  SearchResult,
  SearchSections,
  StationSearchResult,
} from '@/types/search';
export { PLACE_QUERY_MIN, STATION_QUERY_MIN } from '@/types/search';
```

- [ ] **Step 7: `src/store/stationFilters.ts`'i yeniden yaz**

```ts
import { create } from 'zustand';
import {
  HPC_THRESHOLD_KW,
  type ChargeTier,
  type ConnectorType,
  type Station,
  type StationCategory,
} from '@/types';

/**
 * İstasyon görünürlük filtreleri — oturum boyunca, harita + listeler +
 * `StationFilters` sayfası arasında ORTAK (V2). v1'de HPC/DC/AC çipleri
 * MapScreen'in, en düşük güç StationsScreen'in yerel state'iydi; tek sayfa
 * tasarımında aynı filtreyi üç yüzey okuyor.
 *
 * `showRestricted`: EPDK "Özel" istasyonları — varsayılan GİZLİ
 * (bkz. kararlar.md → "EPDK geocode-eşleştirme").
 */
export interface StationFilterValues {
  showRestricted: boolean;
  /** Boş küme = tip filtresi yok. */
  tiers: ReadonlySet<ChargeTier>;
  minPowerKw: number | null;
  onlyCompatible: boolean;
}

interface StationFilterState extends StationFilterValues {
  setShowRestricted: (value: boolean) => void;
  toggleTier: (tier: ChargeTier) => void;
  setMinPowerKw: (kw: number | null) => void;
  setOnlyCompatible: (value: boolean) => void;
  reset: () => void;
}

export const DEFAULT_STATION_FILTERS: StationFilterValues = {
  showRestricted: false,
  tiers: new Set<ChargeTier>(),
  minPowerKw: null,
  onlyCompatible: false,
};

export const useStationFilters = create<StationFilterState>((set) => ({
  ...DEFAULT_STATION_FILTERS,
  setShowRestricted: (value) => set({ showRestricted: value }),
  toggleTier: (tier) =>
    set((s) => {
      const sonraki = new Set(s.tiers);
      if (sonraki.has(tier)) sonraki.delete(tier);
      else sonraki.add(tier);
      return { tiers: sonraki };
    }),
  setMinPowerKw: (minPowerKw) => set({ minPowerKw }),
  setOnlyCompatible: (onlyCompatible) => set({ onlyCompatible }),
  // Yeni Set: varsayılan nesnenin kümesi paylaşılıp dışarıdan değiştirilmesin.
  reset: () => set({ ...DEFAULT_STATION_FILTERS, tiers: new Set<ChargeTier>() }),
}));

/** `access` süzmesi — `restricted` olanları, tercih kapalıysa eler. */
export function passesAccessFilter(station: Station, showRestricted: boolean): boolean {
  return showRestricted || station.access !== 'restricted';
}

const DC_SOKETLER = new Set<string>(['CCS2', 'CHAdeMO', 'Tesla']);

/**
 * Soketlerden tip: HPC = eşik üstü DC. Soket bilgisi yoksa her tipe UYAR —
 * bilemediğimiz istasyonu filtreyle gizlemiyoruz (v1 MapScreen kuralı).
 */
export function stationMatchesTier(station: Station, tier: ChargeTier): boolean {
  if (station.connectors.length === 0) return true;
  return station.connectors.some((soket) => {
    const dc = DC_SOKETLER.has(soket.type);
    if (tier === 'ac') return !dc;
    if (tier === 'dc') return dc;
    return dc && (soket.powerKw ?? 0) >= HPC_THRESHOLD_KW;
  });
}

/** Araç soketiyle uyum. Araç ya da soket bilgisi yoksa uyumlu sayılır. */
export function isCompatible(
  station: Station,
  vehicleConnectors?: readonly ConnectorType[],
): boolean {
  if (!vehicleConnectors || vehicleConnectors.length === 0) return true;
  if (station.connectors.length === 0) return true;
  const kume = new Set<string>(vehicleConnectors);
  return station.connectors.some((soket) => kume.has(soket.type));
}

/**
 * Tüm filtreler. En düşük güç seçiliyken gücü BİLİNMEYEN istasyon elenir
 * (v1 StationsScreen kuralı: kullanıcı açıkça eşik istedi, doğrulayamıyoruz).
 */
export function passesStationFilters(
  station: Station,
  values: StationFilterValues,
  vehicleConnectors?: readonly ConnectorType[],
): boolean {
  if (!passesAccessFilter(station, values.showRestricted)) return false;
  if (values.tiers.size > 0) {
    let uyan = false;
    for (const tier of values.tiers) if (stationMatchesTier(station, tier)) uyan = true;
    if (!uyan) return false;
  }
  if (
    values.minPowerKw !== null &&
    (station.maxPowerKw === null || station.maxPowerKw < values.minPowerKw)
  ) {
    return false;
  }
  if (values.onlyCompatible && !isCompatible(station, vehicleConnectors)) return false;
  return true;
}

/** Hızlı Bul / kategori paneli yüklemi. */
export function categoryPredicate(
  category: StationCategory,
  vehicleConnectors?: readonly ConnectorType[],
): (station: Station) => boolean {
  if (category === 'all') return () => true;
  if (category === 'compatible') return (s) => isCompatible(s, vehicleConnectors);
  return (s) => stationMatchesTier(s, category);
}
```

- [ ] **Step 8: `src/store/mapPreferences.ts` (bellek içi; A4 kalıcı yapar)**

```ts
import { create } from 'zustand';
import type { MapType } from '@/types';

/**
 * Harita görünüm tercihleri (Harita Modları sayfası). Phase 0'da bellek içi;
 * A4'te AsyncStorage'a kalıcı olur — imza değişmez.
 */
export interface MapPreferencesState {
  mapType: MapType;
  showsTraffic: boolean;
  setMapType: (mapType: MapType) => void;
  setShowsTraffic: (showsTraffic: boolean) => void;
}

export const useMapPreferences = create<MapPreferencesState>((set) => ({
  mapType: 'standard',
  showsTraffic: false,
  setMapType: (mapType) => set({ mapType }),
  setShowsTraffic: (showsTraffic) => set({ showsTraffic }),
}));
```

`src/store/index.ts`'e `export { useMapPreferences, type MapPreferencesState } from '@/store/mapPreferences';` ekle (dosyadaki mevcut export biçimine uy).

- [ ] **Step 9: `src/hooks/useMapStations.ts` (Phase 0 basit gövde — kümelemesiz)**

```ts
import { useMemo } from 'react';
import { filterToViewport, useAreaStations } from '@/hooks/useAreaStations';
import {
  categoryPredicate,
  passesStationFilters,
  useStationFilters,
} from '@/store/stationFilters';
import {
  zoomForViewport,
  type ConnectorType,
  type MapItem,
  type MapViewport,
  type Station,
  type StationCategory,
} from '@/types';

export interface UseMapStationsOptions {
  /** Varsayılan `'all'`. */
  category?: StationCategory;
  /** `category: 'compatible'` ve `onlyCompatible` için. REFERANSI STABİL geç. */
  vehicleConnectors?: readonly ConnectorType[];
  /** Verilirse il yüklemesi yerine bu liste kümelenir (rota koridoru). STABİL geç. */
  source?: readonly Station[];
}

export interface UseMapStationsResult {
  items: MapItem[];
  loading: boolean;
  error: string | null;
  zoom: number;
  /** `'provinces'`: çerçeve çok geniş, il balonları gösteriliyor. */
  scope: 'provinces' | 'stations';
}

/** Phase 0 tavanı — A1'de kümeler sayıyı zaten düşürüyor. */
const EN_FAZLA_OGE = 250;

function istasyonOgesi(station: Station): MapItem {
  return { kind: 'station', id: station.id, coords: station.coords, station };
}

/**
 * Haritada çizilecek öğeler: tek istasyon, küme ya da il balonu.
 *
 * PHASE 0 GÖVDESİ: kümeleme YOK — `useAreaStations`'ın döndürdüğü istasyonlar
 * tek tek `station` öğesi olur; çerçeve çok genişse `scope: 'provinces'` ve
 * boş liste. Mirza A1'de supercluster'a, A2'de il balonlarına geçirir; imza
 * aynı kalır.
 */
export function useMapStations(
  viewport: MapViewport | null,
  options: UseMapStationsOptions = {},
): UseMapStationsResult {
  const { category = 'all', vehicleConnectors, source } = options;
  const showRestricted = useStationFilters((s) => s.showRestricted);
  const tiers = useStationFilters((s) => s.tiers);
  const minPowerKw = useStationFilters((s) => s.minPowerKw);
  const onlyCompatible = useStationFilters((s) => s.onlyCompatible);

  const yuklem = useMemo(() => {
    const kategori = categoryPredicate(category, vehicleConnectors);
    const degerler = { showRestricted, tiers, minPowerKw, onlyCompatible };
    return (s: Station) => kategori(s) && passesStationFilters(s, degerler, vehicleConnectors);
  }, [category, vehicleConnectors, showRestricted, tiers, minPowerKw, onlyCompatible]);

  const region = viewport?.region ?? null;
  const alan = useAreaStations(source ? null : region, yuklem);

  return useMemo(() => {
    const zoom = viewport ? zoomForViewport(viewport) : 0;
    if (source) {
      const suzulmus = region ? filterToViewport(source.filter(yuklem), region, EN_FAZLA_OGE) : [];
      return { items: suzulmus.map(istasyonOgesi), loading: false, error: null, zoom, scope: 'stations' };
    }
    return {
      items: alan.stations.map(istasyonOgesi),
      loading: alan.loading,
      error: alan.error,
      zoom,
      scope: alan.tooWide ? 'provinces' : 'stations',
    };
  }, [viewport, region, source, yuklem, alan]);
}
```

- [ ] **Step 10: `src/hooks/useUnifiedSearch.ts` (Phase 0 basit gövde)**

```ts
import { useEffect, useMemo, useState } from 'react';
import { searchPlaces, type PlaceResult } from '@/services';
import { getStations, useStationStore } from '@/store/stationStore';
import { passesAccessFilter, useStationFilters } from '@/store/stationFilters';
import { distanceMeters } from '@/utils/geo';
import { normalizeSearch } from '@/utils/text';
import {
  PLACE_QUERY_MIN,
  STATION_QUERY_MIN,
  type Coords,
  type SearchSections,
} from '@/types';

export interface UseUnifiedSearchResult {
  sections: SearchSections;
  /** Yer araması sürüyor (istasyonlar yerel, anında). */
  loading: boolean;
  error: string | null;
}

const GECIKME_MS = 350;
const EN_FAZLA = 8;

/**
 * Tek kutudan istasyon + yer araması.
 *
 * PHASE 0 GÖVDESİ: istasyonlar yüklü illerde ada göre `includes`; yerler
 * TomTom `searchPlaces` (350 ms gecikme). Sıralama, `charging` türündeki yer
 * sonuçlarını ayıklama ve kullanıcının ilini garanti yükleme Mirza A3'te.
 *
 * Kısa sorguda sonuç temizliği effect'te DEĞİL render'da türetiliyor
 * (effect içinde senkron setState yasak — React Compiler).
 */
export function useUnifiedSearch(query: string, near: Coords | null): UseUnifiedSearchResult {
  const metin = query.trim();
  const iller = useStationStore((s) => s.provinces);
  const showRestricted = useStationFilters((s) => s.showRestricted);
  // `near` her GPS okumasında yeni nesne — aramayı ~1 km hassasiyetle anahtarla.
  const yakinLat = near ? Math.round(near.latitude * 100) / 100 : null;
  const yakinLon = near ? Math.round(near.longitude * 100) / 100 : null;

  const [yer, setYer] = useState<{
    metin: string;
    places: PlaceResult[];
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (metin.length < PLACE_QUERY_MIN) return;
    let iptal = false;
    const zamanlayici = setTimeout(() => {
      const merkez =
        yakinLat !== null && yakinLon !== null
          ? { latitude: yakinLat, longitude: yakinLon }
          : undefined;
      searchPlaces(metin, merkez)
        .then((places) => {
          if (!iptal) setYer({ metin, places, error: null });
        })
        .catch(() => {
          if (!iptal)
            setYer({ metin, places: [], error: 'Arama yapılamadı. İnternet bağlantını kontrol et.' });
        });
    }, GECIKME_MS);
    return () => {
      iptal = true;
      clearTimeout(zamanlayici);
    };
  }, [metin, yakinLat, yakinLon]);

  return useMemo(() => {
    const anahtar = normalizeSearch(metin);
    const stations =
      metin.length < STATION_QUERY_MIN
        ? []
        : getStations(Object.keys(iller))
            .filter(
              (s) =>
                passesAccessFilter(s, showRestricted) && normalizeSearch(s.name).includes(anahtar),
            )
            .slice(0, EN_FAZLA)
            .map((station) => ({
              kind: 'station' as const,
              id: `station:${station.id}`,
              station,
              distanceM: near ? distanceMeters(near, station.coords) : null,
            }));
    const guncel = yer && yer.metin === metin ? yer : null;
    const places =
      metin.length < PLACE_QUERY_MIN || !guncel
        ? []
        : guncel.places.slice(0, EN_FAZLA).map((place) => ({
            kind: 'place' as const,
            id: `place:${place.id}`,
            place,
            distanceM: near ? distanceMeters(near, place.coords) : null,
          }));
    return {
      sections: { stations, places },
      loading: metin.length >= PLACE_QUERY_MIN && !guncel,
      error: guncel?.error ?? null,
    };
  }, [metin, iller, showRestricted, yer, near]);
}
```

- [ ] **Step 11: `src/hooks/index.ts`'e export'lar**

```ts
export {
  useMapStations,
  type UseMapStationsOptions,
  type UseMapStationsResult,
} from '@/hooks/useMapStations';
export { useUnifiedSearch, type UseUnifiedSearchResult } from '@/hooks/useUnifiedSearch';
export { useMapPreferences } from '@/store/mapPreferences';
```

- [ ] **Step 12: `src/navigation/types.ts` — v2 rotaları ekle (Tabs B2'de silinir)**

`RootStackParamList`'e mevcutların yanına ekle:

```ts
  /** V2 tek ana ekran: harita + MapSheet. (B2'de `Tabs`'ın yerini alır.) */
  Home: undefined;
  /** V2 formSheet'leri. */
  Account: undefined;
  Vehicles: undefined;
  Preferences: undefined;
  MapModes: undefined;
  StationFilters: undefined;
  RateStation: { station: Station };
```

- [ ] **Step 13: Testleri çalıştır**

Run: `npx vitest run tests/mapTypes.test.ts tests/stationFilters.test.ts`
Expected: PASS.

- [ ] **Step 14: Dört kapı + purity incelemesi**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```

Expected: PASS. Ardından `react-compiler-purity-reviewer` alt ajanını `src/hooks/useMapStations.ts` ve `src/hooks/useUnifiedSearch.ts` için koştur; bulgu varsa düzelt.

- [ ] **Step 15: Commit + push**

```bash
git add src/types src/store src/hooks src/navigation/types.ts tests/mapTypes.test.ts tests/stationFilters.test.ts
git commit -m "feat(sozlesme): v2 harita öğeleri, birleşik arama, ortak filtre ve harita tercihi sözleşmesi"
git push
```

### Task P0.3: Tema v2 token'ları + kararlar.md + `main`'e birleştirme

**Files:**
- Modify: `src/theme/index.ts`
- Modify: `kararlar.md`

**Interfaces:**
- Produces: `colors.groupedBackground`, `colors.fill`, `colors.fillSecondary`, `colors.tintSoft`, `colors.placeIcon`; `type.largeTitle`, `type.title2`, `type.headline`, `type.subheadline`, `type.footnote`; `motion.pressSpring`, `motion.sheetSpring`, `motion.duration`; `sheet.*`.

- [ ] **Step 1: `colors`'a ekle** (`routeTraveled`'dan sonra)

```ts
  /** V2 — büyük basamaktaki sayfa zemini (Apple `systemGroupedBackground` karşılığı). */
  groupedBackground: '#F1F4F6',
  /** V2 — arama kutusu ve tonlu tuş dolgusu (Apple tertiary fill). */
  fill: 'rgba(118, 118, 128, 0.12)',
  /** V2 — bir kademe silik dolgu (basılı satır, pasif çip). */
  fillSecondary: 'rgba(118, 118, 128, 0.08)',
  /** V2 — marka tonlu karo/çip zemini (Apple açık mavi karoların bizdeki yeşili). */
  tintSoft: 'rgba(46, 158, 115, 0.14)',
  /** V2 — gidilecek YER ikonlarının gri dairesi. İstasyon değil demek; turuncu/teal değil. */
  placeIcon: '#8DA0AD',
```

- [ ] **Step 2: `type`'a ekle** (`data`'dan önce)

```ts
  /** V2 — panel büyük başlığı ("Yol Tarifi", "Tercihler"). */
  largeTitle: {
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: colors.ink,
  },
  /** V2 — bölüm başlığı ("Son Arananlar ›"). */
  title2: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.26,
    color: colors.ink,
  },
  /** V2 — liste satırı başlığı. */
  headline: {
    fontFamily: fonts.body,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    color: colors.ink,
  },
  /** V2 — satır alt başlığı. */
  subheadline: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 20,
    color: colors.inkSoft,
  },
  /** V2 — dipnot, atıf. */
  footnote: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.inkSoft,
  },
```

- [ ] **Step 3: Dosya sonuna `motion` ve `sheet` ekle, `theme` nesnesine kat**

```ts
/**
 * V2 hareket token'ları. Reanimated `withSpring` yapılandırması olarak
 * doğrudan verilir. Değerler Apple Haritalar incelemesinden (2026-09-17):
 * basma hızlı ve sert, sayfa hafif esneyen ama salınmayan.
 */
export const motion = {
  pressSpring: { damping: 20, stiffness: 400, mass: 0.6 },
  sheetSpring: { damping: 28, stiffness: 260, mass: 0.9 },
  duration: { fast: 150, base: 220, slow: 350 },
} as const;

/** V2 ana sayfa ölçüleri (spec K5). */
export const sheet = {
  /** Küçük basamakta görünen içerik (arama satırı) yüksekliği. */
  collapsedContentHeight: 64,
  mediumRatio: 0.45,
  /** Büyük basamağın üst güvenli alandan aşağı boşluğu. */
  largeTopGap: 10,
  radius: 32,
  inset: { collapsed: 16, medium: 8, large: 0 },
} as const;

export const theme = { colors, spacing, radius, type, fonts, elevation, glassBlur, motion, sheet } as const;
```

(Eski `export const theme = …` satırını bununla değiştir.)

- [ ] **Step 4: `kararlar.md`** — "2026-09-17 — V2: Apple Haritalar arayüzü" bölümü plan commit'inde zaten yazıldı (kararlar, tuzaklar, sahiplik istisnaları, dal sırası). Bu adımda yalnız "Durum" tablosundaki V2 satırını "🟡 Phase 0 `main`'de — Track A/B başlayabilir" yap ve bölüme Phase 0 commit kimliklerini ekle.

- [ ] **Step 5: Dört kapı**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```

Expected: PASS.

- [ ] **Step 6: Commit, push, `main`'e birleştir**

```bash
git add src/theme/index.ts kararlar.md
git commit -m "feat(theme): v2 renk, tipografi, hareket ve sayfa token'ları + kararlar"
git push
git switch main && git pull --ff-only
git merge --no-ff selim/v2-faz0-sozlesme -m "merge: selim/v2-faz0-sozlesme dalını main'e al"
git push origin main
```

---

## TRACK A — Mirza (servis/hook + sürüş/form ekranları)

> Başlarken: `git switch main && git pull && git switch -c mirza/v2-kumeleme-arama`. **Önce `npm install` + `npm run ios`** (Phase 0 native paket ekledi — eski derleme açılışta çöker).

### Task A1: Supercluster kümeleme + `useMapStations` gerçek gövdesi

**Files:**
- Create: `src/services/stationClusters.ts`, `tests/stationClusters.test.ts`
- Modify: `src/hooks/useMapStations.ts`, `tests/hooks.test.ts`

**Interfaces:**
- Consumes: `MapItem`, `MapViewport`, `CLUSTER_MAX_ZOOM`, `MAX_PROVINCES_FOR_STATIONS`, `zoomForViewport` (`@/types`); `provincesForBounds` (`@/data/turkeyProvinces`); `ensureProvince`, `getStations`, `useStationStore` (`@/store/stationStore`).
- Produces: `buildStationIndex(stations: readonly Station[]): StationIndex`, `queryMapItems(index: StationIndex, viewport: MapViewport, limit?: number): MapItem[]`, `CLUSTER_RADIUS_PT = 56`, `CLUSTER_EXTENT = 256`. `useMapStations` imzası P0.2'deki gibi.

- [ ] **Step 1: Başarısız test — `tests/stationClusters.test.ts`**

```ts
import { expect, test } from 'vitest';
import { buildStationIndex, queryMapItems } from '@/services/stationClusters';
import type { MapViewport, Station } from '@/types';

const ist = (id: string, latitude: number, longitude: number) =>
  ({ id, coords: { latitude, longitude }, connectors: [] }) as unknown as Station;

/** Verilen zoom'da, merkezde, 402 pt genişlikte çerçeve. */
function cerceve(zoom: number, latitude = 40.76, longitude = 30.34): MapViewport {
  const longitudeDelta = (402 * 360) / (256 * 2 ** zoom);
  return { region: { latitude, longitude, latitudeDelta: longitudeDelta, longitudeDelta }, widthPt: 402 };
}

// Üçü ~100 m içinde (Serdivan), biri ~50 km uzakta (İzmit).
const istasyonlar = [
  ist('a', 40.76, 30.34),
  ist('b', 40.7605, 30.3405),
  ist('c', 40.7609, 30.3399),
  ist('uzak', 40.77, 29.94),
];

test('zoom 10: yakın üçü tek kümede, sayı 3', () => {
  const ogeler = queryMapItems(buildStationIndex(istasyonlar), cerceve(10, 40.76, 30.14));
  const kume = ogeler.find((o) => o.kind === 'cluster');
  expect(kume && kume.kind === 'cluster' && kume.count).toBe(3);
  expect(ogeler.some((o) => o.kind === 'station' && o.id === 'uzak')).toBe(true);
});

test('zoom 17: kümeleme yok, hepsi tek istasyon', () => {
  const ogeler = queryMapItems(buildStationIndex(istasyonlar), cerceve(17));
  expect(ogeler.every((o) => o.kind === 'station')).toBe(true);
  expect(ogeler.map((o) => o.id).sort()).toEqual(['a', 'b', 'c']);
});

test('küme: expansionZoom kümeden büyük, küçük kümede bounds dolu', () => {
  const [kume] = queryMapItems(buildStationIndex(istasyonlar.slice(0, 3)), cerceve(10));
  expect(kume.kind).toBe('cluster');
  if (kume.kind !== 'cluster') return;
  expect(kume.expansionZoom).toBeGreaterThan(10);
  expect(kume.bounds?.north).toBeGreaterThanOrEqual(40.7609);
  expect(kume.bounds?.south).toBeLessThanOrEqual(40.76);
});

test('limit: merkeze en yakın N öğe', () => {
  // 8 satır × 5 sütun, ~67 m aralık: zoom 17'de (56 pt ≈ 51 m) hiçbiri birleşmez,
  // hepsi çerçevenin içinde (±0,0021° enlem, ±0,0016° boylam).
  const cok = Array.from({ length: 40 }, (_, i) =>
    ist(`s${i}`, 40.76 + (Math.floor(i / 5) - 3.5) * 0.0006, 30.34 + ((i % 5) - 2) * 0.0008),
  );
  const ogeler = queryMapItems(buildStationIndex(cok), cerceve(17), 5);
  expect(ogeler).toHaveLength(5);
  expect(ogeler.every((o) => o.kind === 'station')).toBe(true);
});
```

- [ ] **Step 2: Çalıştır, başarısız olduğunu gör**

Run: `npx vitest run tests/stationClusters.test.ts` → FAIL (modül yok).

- [ ] **Step 3: `src/services/stationClusters.ts`**

```ts
import Supercluster from 'supercluster';
import { distanceMeters } from '@/utils/geo';
import {
  CLUSTER_MAX_ZOOM,
  zoomForViewport,
  type GeoBounds,
  type MapItem,
  type MapViewport,
  type Station,
} from '@/types';

/**
 * İstasyon kümeleme — saf (I/O yok), Vitest'te çalışır.
 *
 * Eşik EKRAN mesafesi: iki istasyon ekranda 56 pt'den yakınsa birleşir. Bu
 * yakınlığa göre gerçek mesafeye döner (spec K7 tablosu: z10 ≈ 6,5 km,
 * z12 ≈ 1,6 km, z14 ≈ 410 m, z15 ≈ 200 m; z ≥ 16 kümeleme yok). Sabit km
 * eşiği her yakınlıkta çalışmaz — bkz. kararlar.md.
 */
export const CLUSTER_RADIUS_PT = 56;
/** Karo birimi = 256 pt (Google/Web Mercator). `radius` bu birimde pt demek. */
export const CLUSTER_EXTENT = 256;
/** Çerçeve kenarına pay — kaydırırken kenardaki balonlar "patlamasın". */
const CERCEVE_PAYI = 0.15;
/** Bu kadar ya da daha az yapraklı kümede yaprak sınırları hesaplanır. */
const SINIR_YAPRAK_TAVANI = 50;
const VARSAYILAN_LIMIT = 250;

type Ozellik = { stationId: string };

export interface StationIndex {
  index: Supercluster<Ozellik>;
  byId: ReadonlyMap<string, Station>;
}

export function buildStationIndex(stations: readonly Station[]): StationIndex {
  const index = new Supercluster<Ozellik>({
    radius: CLUSTER_RADIUS_PT,
    extent: CLUSTER_EXTENT,
    maxZoom: CLUSTER_MAX_ZOOM,
    minPoints: 2,
  });
  const byId = new Map<string, Station>();
  index.load(
    stations.map((s) => {
      byId.set(s.id, s);
      return {
        type: 'Feature' as const,
        properties: { stationId: s.id },
        geometry: { type: 'Point' as const, coordinates: [s.coords.longitude, s.coords.latitude] },
      };
    }),
  );
  return { index, byId };
}

function yaprakSinirlari(index: Supercluster<Ozellik>, clusterId: number): GeoBounds | null {
  const yapraklar = index.getLeaves(clusterId, SINIR_YAPRAK_TAVANI);
  if (yapraklar.length === 0) return null;
  const b: GeoBounds = { north: -90, south: 90, east: -180, west: 180 };
  for (const y of yapraklar) {
    const [lon, lat] = y.geometry.coordinates;
    b.north = Math.max(b.north, lat);
    b.south = Math.min(b.south, lat);
    b.east = Math.max(b.east, lon);
    b.west = Math.min(b.west, lon);
  }
  return b;
}

export function queryMapItems(
  { index, byId }: StationIndex,
  viewport: MapViewport,
  limit = VARSAYILAN_LIMIT,
): MapItem[] {
  const { region } = viewport;
  const yariLat = (region.latitudeDelta / 2) * (1 + CERCEVE_PAYI);
  const yariLon = (region.longitudeDelta / 2) * (1 + CERCEVE_PAYI);
  const kutu: [number, number, number, number] = [
    region.longitude - yariLon,
    Math.max(-85, region.latitude - yariLat),
    region.longitude + yariLon,
    Math.min(85, region.latitude + yariLat),
  ];
  // CLUSTER_MAX_ZOOM + 1 verilince supercluster ham noktaları döndürür.
  // +1e-6: tam zoom çerçevesinde kayan nokta 9.9999999 verip bir alt kademeye düşmesin.
  const zoom = Math.min(Math.floor(zoomForViewport(viewport) + 1e-6), CLUSTER_MAX_ZOOM + 1);
  const merkez = { latitude: region.latitude, longitude: region.longitude };

  const ogeler: MapItem[] = [];
  for (const f of index.getClusters(kutu, zoom)) {
    const [longitude, latitude] = f.geometry.coordinates;
    const coords = { latitude, longitude };
    const p = f.properties as Ozellik & Partial<Supercluster.ClusterProperties>;
    if (p.cluster && typeof p.cluster_id === 'number') {
      const count = p.point_count ?? 0;
      ogeler.push({
        kind: 'cluster',
        id: `cluster:${zoom}:${p.cluster_id}`,
        coords,
        count,
        expansionZoom: index.getClusterExpansionZoom(p.cluster_id),
        bounds: count <= SINIR_YAPRAK_TAVANI ? yaprakSinirlari(index, p.cluster_id) : null,
      });
    } else {
      const station = byId.get(p.stationId);
      if (station) ogeler.push({ kind: 'station', id: station.id, coords: station.coords, station });
    }
  }
  return ogeler
    .map((o) => ({ o, d: distanceMeters(merkez, o.coords) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, limit)
    .map((x) => x.o);
}
```

- [ ] **Step 4: Testi geçir** — `npx vitest run tests/stationClusters.test.ts` → PASS.

- [ ] **Step 5: `useMapStations` gövdesini değiştir** — imza ve `UseMapStationsOptions`/`Result` aynen; gövde:

1. `zoom = zoomForViewport(viewport)`; `bounds` = çerçeve sınırları; `iller = provincesForBounds(bounds)` (`useMemo`, çerçeveye bağlı).
2. `source` verildiyse: `havuz = source.filter(yuklem)`.
3. Değilse ve `iller.length > MAX_PROVINCES_FOR_STATIONS`: `scope: 'provinces'`, öğeler A2'de dolacak — şimdilik yüklü illerden `province` öğeleri (`count` = o ilin `ready` istasyonlarından yükleme geçenlerin sayısı, `coords` = ilin `boundingBox` merkezi, `bounds` = `boundingBox`).
4. Değilse: `useEffect` içinde `for (const il of iller) void ensureProvince(il)` (mevcut `useAreaStations` deseni); `havuz = getStations(iller).filter(yuklem)`.
5. `indeks = useMemo(() => buildStationIndex(havuz), [havuz])` — `havuz` da `useMemo` (bağımlılık: `iller`, `provinces` durum nesnesi, `yuklem`, `source`). Kaydırma aynı iller içindeyse indeks yeniden kurulmaz.
6. `items = queryMapItems(indeks, viewport)`; `loading` = kesişen illerden biri `loading` ve hiçbiri `ready` değil; `error` = hiçbiri hazır değilken ilk hata mesajı (`useAreaStations` ile aynı kural).

`tests/hooks.test.ts`'e `useMapStations` testi ekle (mevcut `loadProvince` mock deseniyle): Sakarya çerçevesi zoom 10'da iki yakın istasyon → `items`'ta tek `cluster` `count: 2`; zoom 17'de iki `station`.

- [ ] **Step 6: Dört kapı + `react-compiler-purity-reviewer`** → PASS.

- [ ] **Step 7: Commit + push**

```bash
git add src/services/stationClusters.ts src/hooks/useMapStations.ts tests/stationClusters.test.ts tests/hooks.test.ts
git commit -m "feat(harita): supercluster ile istasyon kümeleme — useMapStations gerçek gövde"
git push -u origin mirza/v2-kumeleme-arama
```

### Task A2: İl özeti sayıları (script + Firestore + mağaza) → il balonları

**Files:**
- Create: `scripts/writeProvinceStationCounts.ts`, `src/services/provinceStationCounts.ts`, `tests/provinceStationCounts.test.ts`
- Modify: `package.json` (script satırı), `scripts/scanProvinceStations.ts` + `scripts/dedupeProvinceStations.ts` (bitişte sayıları yazan çağrı), `src/store/stationStore.ts`, `src/hooks/useMapStations.ts`, `firestore.rules`, yeni tarihli `docs/firebase-console-rules-2026-09-XX.txt`, `kararlar.md` (il-atama bölümüne not)

**Interfaces:**
- Consumes: `MapItem` (`kind: 'province'`), `TURKEY_PROVINCES`.
- Produces: `loadProvinceStationCounts(): Promise<ProvinceStationCounts>`; `type ProvinceStationCounts = Record<string, { all: number; public: number }>`; `stationStore`'da `provinceCounts: ProvinceStationCounts | null` + `ensureProvinceCounts(): Promise<void>`.

- [ ] **Step 1: Başarısız test** — `tests/provinceStationCounts.test.ts`: `firebase/firestore` `getDoc` mock'u (`vi.mock('firebase/firestore', …)`) ile (a) `{ counts: { Sakarya: { all: 120, public: 101 } } }` → aynı nesne; (b) bozuk alanlar (`all: 'x'`, negatif) → o il atlanır; (c) belge yok → `{}`.

- [ ] **Step 2: `src/services/provinceStationCounts.ts`**

```ts
import { doc, getDoc } from 'firebase/firestore';
import { getDb } from '@/services/firebase';

export type ProvinceStationCounts = Record<string, { all: number; public: number }>;

function sayiMi(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

/**
 * `meta/provinceStationCounts` — Türkiye görünümündeki il balonlarının
 * sayıları. `npm run province-counts` (Admin SDK) yazar; istemci yalnız okur.
 * 81 ili tek tek yüklemeden (≈15 bin istasyon) sayı gösterebilmek için.
 */
export async function loadProvinceStationCounts(): Promise<ProvinceStationCounts> {
  const snap = await getDoc(doc(getDb(), 'meta', 'provinceStationCounts'));
  const ham = snap.data()?.counts as Record<string, { all?: unknown; public?: unknown }> | undefined;
  const sonuc: ProvinceStationCounts = {};
  if (!ham || typeof ham !== 'object') return sonuc;
  for (const [il, deger] of Object.entries(ham)) {
    if (deger && sayiMi(deger.all) && sayiMi(deger.public)) {
      sonuc[il] = { all: deger.all, public: deger.public };
    }
  }
  return sonuc;
}
```

`src/services/index.ts`'e export et.

- [ ] **Step 3: Script** — `scripts/writeProvinceStationCounts.ts`: Admin SDK ile her `provinceStations/{il}` belgesini (+ `parts/{n}`) oku, `source !== 'google'` istasyonları say; `public` = `access !== 'restricted'`; `meta/provinceStationCounts`'a `{ counts, updatedAt: FieldValue.serverTimestamp() }` yaz. Mevcut `scripts/provinceStore.ts` okuma yardımcılarını kullan. `package.json`: `"province-counts": "node --env-file=.env --import tsx scripts/writeProvinceStationCounts.ts"`. Tarama ve dedupe script'lerinin sonunda aynı fonksiyonu çağır.

- [ ] **Step 4: Kural** — `firestore.rules`'a:

```
    // meta/provinceStationCounts — il balonlarının sayıları (V2). Bakım
    // script'i Admin SDK ile yazar; istemci yalnız okur.
    match /meta/provinceStationCounts {
      allow read: if request.auth != null;
      allow write: if false;
    }
```

Console kopyasını tarihli dosyaya al; `npx firebase-tools deploy --project e-routes --only firestore:rules`; `npm run province-counts` ile üretimi doldur.

- [ ] **Step 5: Mağaza + hook** — `stationStore`'a `provinceCounts: null` başlangıç durumu ve `ensureProvinceCounts()` (uçuşta tek istek, hata sessizce `{}`); `useMapStations` `scope: 'provinces'` dalında `ensureProvinceCounts`'u effect'te çağırır, her il için `count = showRestricted ? all : public`, `coords` = `boundingBox` merkezi, `bounds` = `boundingBox`; yalnız çerçeveyle kesişen iller. Sayı yoksa A1'deki yüklü-il yedeği.

- [ ] **Step 6: Dört kapı + commit + push**

```bash
git commit -m "feat(harita): il özeti sayıları — Türkiye görünümünde il balonları"
git push
```

### Task A3: Birleşik arama — sıralama, `charging` ayıklama, il garantisi

**Files:**
- Create: `src/services/unifiedSearch.ts`, `tests/unifiedSearch.test.ts`
- Modify: `src/hooks/useUnifiedSearch.ts`

**Interfaces:**
- Consumes: `SearchSections`, `STATION_QUERY_MIN`, `PLACE_QUERY_MIN`, `PlaceResult`, `normalizeSearch`, `distanceMeters`, `provinceForPoint`, `ensureProvince`.
- Produces: `mergeSearchResults(input: { query: string; stations: readonly Station[]; places: readonly PlaceResult[]; near: Coords | null; limit?: number }): SearchSections`.

- [ ] **Step 1: Başarısız testler** — `tests/unifiedSearch.test.ts`:

```ts
import { expect, test } from 'vitest';
import { mergeSearchResults } from '@/services/unifiedSearch';
import type { PlaceResult } from '@/services/providers/placeSearch';
import type { Station } from '@/types';

const ist = (id: string, name: string, operator: string | null, lat: number) =>
  ({ id, name, operator, coords: { latitude: lat, longitude: 30 } }) as Station;
const yer = (id: string, kind: PlaceResult['kind']): PlaceResult => ({
  id,
  name: id,
  address: '',
  coords: { latitude: 40, longitude: 30 },
  kind,
});
const near = { latitude: 40, longitude: 30 };

test('istasyon sıralaması: ad başı > kelime başı > içerir > operatör; eşitte yakın önce', () => {
  const s = mergeSearchResults({
    query: 'zes',
    near,
    places: [],
    stations: [
      ist('icerir', 'Otopark Bizes', null, 40.001),
      ist('kelime', 'Kampüs Zes Noktası', null, 40.002),
      ist('bas-uzak', 'ZES Serdivan', null, 40.5),
      ist('bas-yakin', 'Zes Adapazarı', null, 40.01),
      ist('operator', 'AVM Otopark', 'ZES', 40.0),
    ],
  });
  expect(s.stations.map((r) => r.id)).toEqual([
    'station:bas-yakin',
    'station:bas-uzak',
    'station:kelime',
    'station:icerir',
    'station:operator',
  ]);
});

test('Türkçe karakterden bağımsız: "sarj" "Şarj"ı bulur', () => {
  const s = mergeSearchResults({ query: 'sarj', near: null, places: [], stations: [ist('a', 'Şarj Noktası', null, 40)] });
  expect(s.stations).toHaveLength(1);
  expect(s.stations[0].distanceM).toBeNull();
});

test('yerler: charging türü ayıklanır, sağlayıcı sırası korunur, eşik altı boş', () => {
  const s = mergeSearchResults({
    query: 'sakarya',
    near,
    stations: [],
    places: [yer('şehir', 'city'), yer('şarj', 'charging'), yer('adres', 'address')],
  });
  expect(s.places.map((r) => r.id)).toEqual(['place:şehir', 'place:adres']);
  expect(mergeSearchResults({ query: 'sa', near, stations: [], places: [yer('x', 'city')] }).places).toEqual([]);
});

test('limit uygulanır', () => {
  const cok = Array.from({ length: 20 }, (_, i) => ist(`s${i}`, `Zes ${i}`, null, 40 + i / 100));
  expect(mergeSearchResults({ query: 'zes', near, places: [], stations: cok, limit: 5 }).stations).toHaveLength(5);
});
```

- [ ] **Step 2: FAIL gör** → `npx vitest run tests/unifiedSearch.test.ts`.

- [ ] **Step 3: `src/services/unifiedSearch.ts`**

```ts
import type { PlaceResult } from '@/services/providers/placeSearch';
import { distanceMeters } from '@/utils/geo';
import { normalizeSearch } from '@/utils/text';
import {
  PLACE_QUERY_MIN,
  STATION_QUERY_MIN,
  type Coords,
  type SearchSections,
  type Station,
} from '@/types';

const VARSAYILAN_LIMIT = 8;

/** Küçük skor önce: 0 ad başı, 1 kelime başı, 2 adın içinde, 3 operatörde. */
function skor(station: Station, anahtar: string): number | null {
  const ad = normalizeSearch(station.name);
  if (ad.startsWith(anahtar)) return 0;
  if (ad.split(/\s+/).some((k) => k.startsWith(anahtar))) return 1;
  if (ad.includes(anahtar)) return 2;
  if (station.operator && normalizeSearch(station.operator).includes(anahtar)) return 3;
  return null;
}

/**
 * Birleşik arama sonuçlarını kurar — saf. `charging` türündeki TomTom yer
 * sonuçları Yerler'e girmez: istasyonlar kendi verimizden geliyor, ikisi yan
 * yana kafa karıştırır (spec K6).
 */
export function mergeSearchResults(input: {
  query: string;
  stations: readonly Station[];
  places: readonly PlaceResult[];
  near: Coords | null;
  limit?: number;
}): SearchSections {
  const { query, near, limit = VARSAYILAN_LIMIT } = input;
  const metin = query.trim();
  const anahtar = normalizeSearch(metin);
  const mesafe = (c: Coords) => (near ? distanceMeters(near, c) : null);

  const stations =
    metin.length < STATION_QUERY_MIN
      ? []
      : input.stations
          .map((station) => ({ station, s: skor(station, anahtar), d: mesafe(station.coords) }))
          .filter((x): x is { station: Station; s: number; d: number | null } => x.s !== null)
          .sort((a, b) => a.s - b.s || (a.d ?? Infinity) - (b.d ?? Infinity))
          .slice(0, limit)
          .map(({ station, d }) => ({
            kind: 'station' as const,
            id: `station:${station.id}`,
            station,
            distanceM: d,
          }));

  const places =
    metin.length < PLACE_QUERY_MIN
      ? []
      : input.places
          .filter((p) => p.kind !== 'charging')
          .slice(0, limit)
          .map((place) => ({
            kind: 'place' as const,
            id: `place:${place.id}`,
            place,
            distanceM: mesafe(place.coords),
          }));

  return { stations, places };
}
```

- [ ] **Step 4: PASS gör.**

- [ ] **Step 5: Hook'u bağla** — `useUnifiedSearch` `useMemo`'sunda elle kurulan `stations`/`places` yerine `mergeSearchResults({ query, stations: getStations(yüklü iller).filter(access), places: guncel?.places ?? [], near })`. Ek: `near` varsa effect'te bir kez `void ensureProvince(provinceForPoint(near))` (kullanıcının ili arama açılınca yüklü olsun; `provinceForPoint` `null` dönebilir). `tests/hooks.test.ts`'e: `searchPlaces` mock'u 350 ms sonra döner → `loading` önce `true` sonra `false`; `charging` yer gelmez.

- [ ] **Step 6: Dört kapı + purity + commit + push**

```bash
git commit -m "feat(arama): birleşik istasyon + yer araması — sıralama ve şarj yeri ayıklama"
git push
```

### Task A4: Harita tercihleri kalıcılığı

**Files:**
- Modify: `src/store/mapPreferences.ts`
- Create: `tests/mapPreferences.test.ts`

**Interfaces:**
- Produces: `useMapPreferences` aynı imza; değerler AsyncStorage `map-preferences:v1` anahtarında kalıcı.

- [ ] **Step 1: Başarısız test** — `vi.mock('@react-native-async-storage/async-storage', () => ({ default: bellekDepo }))` (basit `Map` tabanlı `getItem/setItem/removeItem`); `setMapType('hybrid')` sonrası depoda `"mapType":"hybrid"`; `useMapPreferences.persist.rehydrate()` ile yeniden okunur; bozuk JSON → varsayılan `standard`.

- [ ] **Step 2: Uygula**

```ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { MapType } from '@/types';

export interface MapPreferencesState {
  mapType: MapType;
  showsTraffic: boolean;
  setMapType: (mapType: MapType) => void;
  setShowsTraffic: (showsTraffic: boolean) => void;
}

/**
 * Harita görünüm tercihleri — cihazda kalıcı (hesaba bağlı değil; misafirde de
 * çalışsın). Yalnız değerler saklanır, eylemler değil (`partialize`).
 */
export const useMapPreferences = create<MapPreferencesState>()(
  persist(
    (set) => ({
      mapType: 'standard',
      showsTraffic: false,
      setMapType: (mapType) => set({ mapType }),
      setShowsTraffic: (showsTraffic) => set({ showsTraffic }),
    }),
    {
      name: 'map-preferences:v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ mapType, showsTraffic }) => ({ mapType, showsTraffic }),
    },
  ),
);
```

- [ ] **Step 3: PASS + dört kapı + commit + push; ardından A1–A4 dalını `main`'e birleştir**

```bash
git commit -m "feat(tercihler): harita tipi ve trafik tercihi cihazda kalıcı"
git push
git switch main && git pull --ff-only
git merge --no-ff mirza/v2-kumeleme-arama -m "merge: mirza/v2-kumeleme-arama dalını main'e al"
git push origin main
```

### Task A5: NavScreen — Apple sürüş görünümü

> Dal: B1 `main`'e girdikten sonra `git switch main && git pull && git switch -c mirza/v2-surus-formlar`.

**Files:**
- Modify: `src/screens/NavScreen.tsx`, `src/components/ManeuverBanner.tsx`

**Interfaces:**
- Consumes (B1): `PressableScale`, `Icon`, `GlassSurface`, `SheetBackground`, `MapControlStack`, `ListSection`, `ListRow`, `IconCircle`; `motion.sheetSpring`, `type.largeTitle/headline`; `useMapStations` (koridor pinleri kümeli: `source: guide.stations`).
- Produces: davranış aynı; görünüm Apple sürüş ekranı.

- [ ] **Step 1: ManeuverBanner** — `colors.ink` zemin, `radius.xl` + `borderCurve:'continuous'`, `elevation.lifted`; solda 44 pt beyaz manevra oku (mevcut `yonMetni`/ikon eşlemesi `src/utils/maneuver.ts` aynen), sağında mesafe `type.largeTitle` beyaz + sokak adı `type.headline` `colors.onInk` %80. Üst güvenli alan + 8 pt, yanlarda 8 pt.
- [ ] **Step 2: Alt sayfa** — `BottomDrawer` yerine `@gorhom/bottom-sheet` `BottomSheet`: `snapPoints=[collapsed, %55]` (collapsed = 64 + alt güvenli alan), `backgroundComponent={SheetBackground}`, `animationConfigs` = `useBottomSheetSpringConfigs(motion.sheetSpring)`, `handleIndicatorStyle` `colors.fill`. Küçük: solda "Varış 16:25" (`type.headline`) + altında "23 dk · 18 km" (`type.subheadline`); sağda kırmızı "Bitir" kapsülü (`PressableScale feedback="critical"`, zemin `colors.danger`, metin `onInk`) → mevcut çıkış onayı. Büyük: "Rota üzerindeki istasyonlar" `ListSection` + `ListRow` (IconCircle DC/AC, "+3 dk sapma", sağda `plus.circle` "Durağa ekle" → mevcut `durakEkle`) — `BottomSheetScrollView` içinde.
- [ ] **Step 3: Kontroller** — `MapControls` yerine `MapControlStack` (konum/pusula), sayfanın `animatedPosition`'ına bağlı (B3'teki `MapChrome` deseni: `translateY = position - yığınYüksekliği - 12`).
- [ ] **Step 4: Harita pinleri** — koridor pinleri `useMapStations(viewport, { source: guide.stations })` öğeleri; B7'nin `StationMarker`/`ClusterMarker`'ı ile çiz. `MAX_NAV_PIN` kalkar.
- [ ] **Step 5: Korunacaklar (dokunma):** `useKeepAwake`, pusula/GPS yön seçimi + 2° eşik, kamera takip/`takip` durumu, "Rotadan çıktın" bandı, `LoadingOverlay`'ler, "Vardınız" kartı (Apple dili: `ListSection` içinde), `StationDetail` navigasyonu.
- [ ] **Step 6: Dört kapı + purity + simülatör** — rota başlat → sürüş ekranı: kart üstte, sayfa iki basamak, Bitir onayı, durak ekleme. Ekran görüntüsü `docs/evidence/v2/nav-*.png`.
- [ ] **Step 7: Commit + push** — `feat(surus): Apple sürüş görünümü — koyu manevra kartı, cam alt sayfa`.

### Task A6: Hesap formları — Login, Register, Settings, Vehicles, VehicleForm

**Files:**
- Modify: `src/screens/auth/AuthLayout.tsx`, `LoginScreen.tsx`, `RegisterScreen.tsx`, `src/screens/SettingsScreen.tsx`, `src/screens/VehicleFormScreen.tsx`, `src/components/VehiclePicker.tsx`
- Create: `src/screens/VehiclesScreen.tsx`

**Interfaces:**
- Consumes (B1): `ListSection`, `ListRow`, `SheetHeader`, `PressableScale`, `Icon`, `IconCircle`, `Button` (B1 sonrası `PressableScale` tabanlı).
- Produces: `VehiclesScreen` (default export) — B2/B8 `Vehicles` rotasına bağlar.

- [ ] **Step 1: `VehiclesScreen`** — `SheetHeader` ("Araçlarım" solda büyük başlık, sağda ✕ → `goBack`); `ListSection` her araç bir `ListRow` (IconCircle `car.fill` tonu `brand`, başlık "Tesla Model Y", alt "75 kWh · 150 kW · CCS2, Type 2", chevron → `VehicleForm { vehicleId }`); en altta "+ Araç ekle" satırı (marka rengi, `plus.circle.fill`) → `VehicleForm {}`. Boş: "Henüz araç eklemedin." satırı. Misafirde bu ekrana gelinmez (Account gizler).
- [ ] **Step 2: Settings** — büyük başlık "Hesap Ayarları" + ✕; bölümler `ListSection`: Hesap (E-posta değer satırı, Ad giriş satırı + "Kaydet"), Şifre değiştir (üç güvenli giriş + buton), Tehlikeli bölge (kırmızı "Hesabı sil" → mevcut yeniden kimlik doğrulamalı akış). **Form durumu asenkron profil verisi için ayrı bileşen + `key` deseni korunur.** "Çıkış yap", "Destek", "Yasal" buradan ÇIKAR (Account'a taşındı, B8).
- [ ] **Step 3: VehicleForm** — `SheetHeader` "Araç ekle"/"Aracı düzenle" + ✕; `ListSection`'larda marka/model seçimi (VehiclePicker Apple liste diliyle), batarya, en yüksek güç, soket çoklu seçim (onay işaretli satırlar); "Aracı sil" kırmızı satır. **`key={vehicle?.id ?? 'yeni'}` deseni korunur.**
- [ ] **Step 4: Auth** — ortalı logo + `type.largeTitle` "E-Route" + alt başlık; giriş alanları tek `ListSection` içinde (satır arası ayraç, Apple giriş formu); birincil `Button` "Giriş yap"; "Misafir olarak devam et" `quiet`; "Şifremi unuttum" bağlantı rengi; Register'da KVKK kutusu + `LegalLinks` aynen (yasal zorunluluk).
- [ ] **Step 5: Dört kapı + simülatör göz kontrolü + commit + push** — `feat(hesap): ayarlar, araçlar ve giriş ekranları Apple liste dilinde`.
- [ ] **Step 6: A5+A6 dalını `main`'e birleştir** (`merge: mirza/v2-surus-formlar dalını main'e al`). **Not:** `RootNavigator` rota kaydı Selim'in B2'sinde; A6 yalnız ekran dosyaları.

---

## TRACK B — Selim (arayüz)

### Task B1: Tasarım sistemi bileşenleri (`selim/v2-tasarim-sistemi` → `main` erken)

**Files:**
- Create: `src/components/PressableScale.tsx`, `Icon.tsx`, `IconCircle.tsx`, `SearchBar.tsx`, `CircleButton.tsx`, `SectionHeader.tsx`, `ListSection.tsx`, `ListRow.tsx`, `ActionTile.tsx`, `SheetHeader.tsx`, `Chip.tsx`, `QuickFindButton.tsx`, `MapControlStack.tsx`, `SheetBackground.tsx`
- Modify: `src/components/Glass.tsx`, `src/components/Button.tsx`, `src/components/index.ts`

**Interfaces:**
- Consumes: `motion`, `sheet`, `colors`, `type` (P0.3).
- Produces (A5/A6/B2–B10 kullanır):
  - `PressableScale` props: `PressableProps` (stil fonksiyonu HARİÇ) + `feedback?: 'row' | 'tile' | 'icon' | 'toggle' | 'critical' | 'none'` (varsayılan `'tile'`) + `haptic?: boolean` (varsayılan `true`) + `style?: StyleProp<ViewStyle>`.
  - `Icon` props: `name: IconName`, `size?: number` (20), `color?: ColorValue` (`colors.ink`), `weight?: SymbolWeight` (`'semibold'`).
  - `IconCircle` props: `icon: IconName`, `tone: 'dc' | 'ac' | 'brand' | 'place' | 'neutral' | 'danger' | 'unknown'`, `size?: number` (36).
  - `SearchBar` props: `value`, `onChangeText`, `placeholder`, `onFocus?`, `onSubmitEditing?`, `autoFocus?`, `accessibilityLabel`, `inputRef?: Ref<TextInput>`.
  - `CircleButton` props: `icon: IconName`, `accessibilityLabel`, `onPress`, `variant?: 'glass' | 'fill'` (`'fill'`), `size?: number` (44), `children?` (avatar baş harfleri için ikon yerine).
  - `SectionHeader` props: `title`, `onPress?` (verilirse chevron), `actionLabel?`, `onAction?`.
  - `ListSection` props: `children`, `footer?: string`, `style?`. `ListRow` props: `title`, `subtitle?`, `leading?: ReactNode`, `trailing?: ReactNode`, `value?: string`, `chevron?: boolean`, `checked?: boolean`, `destructive?: boolean`, `onPress?`, `accessibilityLabel?`.
  - `ActionTile` props: `icon: IconName`, `label`, `onPress`, `variant: 'primary' | 'secondary'`, `disabled?`.
  - `SheetHeader` props: `title`, `subtitle?`, `layout: 'large' | 'centered'`, `onClose?`, `leading?: ReactNode`.
  - `Chip` props: `label`, `selected?`, `onPress`, `icon?: IconName`, `menu?: boolean` (⌄), `tone?: 'brand' | 'dc' | 'ac'`.
  - `QuickFindButton` props: `icon: IconName`, `label`, `sublabel?`, `tone: 'dc' | 'ac' | 'brand'`, `onPress`.
  - `MapControlStack` props: `items: { icon: IconName; accessibilityLabel: string; onPress: () => void; active?: boolean }[]`.
  - `SheetBackground`: gorhom `BottomSheetBackgroundProps` — cam → büyük basamakta opak; `animatedIndex` ile yan boşluk/köşe.

- [ ] **Step 1: Dal** — `git switch main && git pull && git switch -c selim/v2-tasarim-sistemi`.

- [ ] **Step 2: `PressableScale.tsx`**

```tsx
import { Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { motion } from '@/theme';

export type PressFeedback = 'row' | 'tile' | 'icon' | 'toggle' | 'critical' | 'none';

/** Spec K8 tablosu — basınca ölçek/opaklık ve bırakınca titreşim türü. */
const AYAR: Record<
  PressFeedback,
  { olcek: number; opaklik: number; titresim: 'yok' | 'secim' | 'hafif' | 'orta' }
> = {
  row: { olcek: 0.98, opaklik: 0.9, titresim: 'yok' },
  tile: { olcek: 0.96, opaklik: 0.9, titresim: 'hafif' },
  icon: { olcek: 0.9, opaklik: 0.85, titresim: 'secim' },
  toggle: { olcek: 0.94, opaklik: 1, titresim: 'secim' },
  critical: { olcek: 0.96, opaklik: 0.9, titresim: 'orta' },
  none: { olcek: 1, opaklik: 1, titresim: 'yok' },
};

function titret(tur: (typeof AYAR)[PressFeedback]['titresim']) {
  if (tur === 'secim') void Haptics.selectionAsync();
  else if (tur === 'hafif') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  else if (tur === 'orta') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style'> & {
  feedback?: PressFeedback;
  /** `false`: bu dokunuşta titreşim yok (ör. hızlı art arda dokunulan liste). */
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Uygulamada dokunulabilen HER öğenin tabanı (V2, spec K8) — basınca yaylı
 * küçülme + solma, bırakınca dokunsal geri bildirim. "Hareketi azalt" açıksa
 * yalnız solma. B9'dan sonra `react-native` `Pressable` import'u ESLint ile
 * yasak; bu dosya tek istisna.
 *
 * Shared value `.get()/.set()` ile — React Compiler `.value` atamasını
 * hook dönüşünü değiştirmek sayıp işaretliyor.
 */
export default function PressableScale({
  feedback = 'tile',
  haptic = true,
  style,
  onPressIn,
  onPressOut,
  onPress,
  children,
  ...rest
}: Props) {
  const ayar = AYAR[feedback];
  const azHareket = useReducedMotion();
  const basili = useSharedValue(0);

  const animasyon = useAnimatedStyle(() => {
    const t = basili.get();
    return {
      opacity: 1 - (1 - ayar.opaklik) * t,
      transform: [{ scale: azHareket ? 1 : 1 - (1 - ayar.olcek) * t }],
    };
  });

  return (
    <AnimatedPressable
      {...rest}
      style={[style, animasyon]}
      onPressIn={(e: GestureResponderEvent) => {
        basili.set(withSpring(1, motion.pressSpring));
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        basili.set(withSpring(0, motion.pressSpring));
        onPressOut?.(e);
      }}
      onPress={(e: GestureResponderEvent) => {
        if (haptic) titret(ayar.titresim);
        onPress?.(e);
      }}
    >
      {children}
    </AnimatedPressable>
  );
}
```

- [ ] **Step 3: `Icon.tsx`** — anlamsal ad sözlüğü (SF Symbol + MCI eşleniği). Sözlüğün tamamı:

```tsx
import { Platform, type ColorValue } from 'react-native';
import { SymbolView, type SFSymbol, type SymbolWeight } from 'expo-symbols';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '@/theme';

type Mci = keyof typeof MaterialCommunityIcons.glyphMap;

/**
 * Uygulamanın ikon sözlüğü (V2). iOS'ta SF Symbols (Apple Haritalar'ın kendi
 * ikonları), diğer platformlarda MaterialCommunityIcons eşleniği. Yeni ikon
 * gerekiyorsa buraya eklenir — ekranlarda çıplak sembol adı yazılmaz.
 *
 * Harita `Marker`'ları içinde KULLANMA: Google iOS işaretçiyi bitmap'e
 * çeviriyor, yerel SymbolView'ın anlık görüntüye girdiği doğrulanmadı.
 */
const IKONLAR = {
  search: { ios: 'magnifyingglass', mci: 'magnify' },
  close: { ios: 'xmark', mci: 'close' },
  clear: { ios: 'xmark.circle.fill', mci: 'close-circle' },
  chevronRight: { ios: 'chevron.right', mci: 'chevron-right' },
  chevronDown: { ios: 'chevron.down', mci: 'chevron-down' },
  location: { ios: 'location', mci: 'navigation-variant-outline' },
  locationFill: { ios: 'location.fill', mci: 'navigation-variant' },
  locationHeading: { ios: 'location.north.line.fill', mci: 'compass' },
  map: { ios: 'map', mci: 'map-outline' },
  mapFill: { ios: 'map.fill', mci: 'map' },
  layers: { ios: 'square.2.layers.3d', mci: 'layers-outline' },
  car: { ios: 'car.fill', mci: 'car' },
  bolt: { ios: 'bolt.fill', mci: 'lightning-bolt' },
  boltCar: { ios: 'bolt.car.fill', mci: 'ev-station' },
  plug: { ios: 'powerplug.fill', mci: 'power-plug' },
  directions: { ios: 'arrow.triangle.turn.up.right.diamond.fill', mci: 'directions' },
  swap: { ios: 'arrow.up.arrow.down', mci: 'swap-vertical' },
  plusCircle: { ios: 'plus.circle.fill', mci: 'plus-circle' },
  minusCircle: { ios: 'minus.circle.fill', mci: 'minus-circle' },
  plus: { ios: 'plus', mci: 'plus' },
  star: { ios: 'star.fill', mci: 'star' },
  starOutline: { ios: 'star', mci: 'star-outline' },
  clock: { ios: 'clock', mci: 'clock-outline' },
  person: { ios: 'person.crop.circle.fill', mci: 'account-circle' },
  gear: { ios: 'gearshape.fill', mci: 'cog' },
  slider: { ios: 'slider.horizontal.3', mci: 'tune-variant' },
  filter: { ios: 'line.3.horizontal.decrease', mci: 'filter-variant' },
  building: { ios: 'building.2.fill', mci: 'city-variant' },
  pin: { ios: 'mappin', mci: 'map-marker' },
  pinCircle: { ios: 'mappin.circle.fill', mci: 'map-marker-radius' },
  fork: { ios: 'fork.knife', mci: 'silverware-fork-knife' },
  fuel: { ios: 'fuelpump.fill', mci: 'gas-station' },
  envelope: { ios: 'envelope.fill', mci: 'email' },
  doc: { ios: 'doc.text.fill', mci: 'file-document' },
  shield: { ios: 'lock.shield.fill', mci: 'shield-lock' },
  exit: { ios: 'rectangle.portrait.and.arrow.right', mci: 'logout' },
  trash: { ios: 'trash.fill', mci: 'delete' },
  ellipsis: { ios: 'ellipsis', mci: 'dots-horizontal' },
  checkmark: { ios: 'checkmark', mci: 'check' },
  warning: { ios: 'exclamationmark.triangle.fill', mci: 'alert' },
  info: { ios: 'info.circle', mci: 'information-outline' },
  compass: { ios: 'location.north.fill', mci: 'compass-outline' },
  traffic: { ios: 'car.2.fill', mci: 'car-multiple' },
  globe: { ios: 'globe.europe.africa.fill', mci: 'earth' },
} as const satisfies Record<string, { ios: SFSymbol; mci: Mci }>;

export type IconName = keyof typeof IKONLAR;

export default function Icon({
  name,
  size = 20,
  color = colors.ink,
  weight = 'semibold',
}: {
  name: IconName;
  size?: number;
  color?: ColorValue;
  weight?: SymbolWeight;
}) {
  const ikon = IKONLAR[name];
  const yedek = <MaterialCommunityIcons name={ikon.mci} size={size} color={color as string} />;
  if (Platform.OS !== 'ios') return yedek;
  return (
    <SymbolView name={ikon.ios} size={size} tintColor={color} weight={weight} fallback={yedek} />
  );
}
```

(Bir SF adı derlemede `SFSymbol` tipine uymazsa typecheck yakalar; en yakın geçerli adla değiştir.)

- [ ] **Step 4: `Glass.tsx` — yerel cam**

```tsx
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { colors, elevation, glassBlur, radius as radiusOlcegi } from '@/theme';

/** Modül yüklenirken bir kez: iOS 26+ ve derleyici Liquid Glass'ı destekliyor mu. */
const YEREL_CAM = Platform.OS === 'ios' && isLiquidGlassAvailable();

type Props = ViewProps & {
  radius?: number;
  strong?: boolean;
  /** Yerel camda dokunuşa tepki veren "interaktif" parıltı (tuşlar için). */
  interactive?: boolean;
};

/**
 * Liquid Glass yüzeyi. iOS 26+'da YEREL `GlassView` (Apple'ın gerçek camı);
 * eski iOS/Android'de v1 yolu: BlurView + yıkama + parlaklık şeridi.
 *
 * TUZAK: `GlassView`'ın (ya da atasının) opaklığı 0 olursa cam hiç çizilmez
 * (expo-glass-effect bilinen sorun). Solan yüzeylerde en az 0.01 kullan.
 */
export default function GlassSurface({
  radius = radiusOlcegi.lg,
  strong = false,
  interactive = false,
  style,
  children,
  ...rest
}: Props) {
  if (YEREL_CAM) {
    return (
      <GlassView
        {...rest}
        glassEffectStyle="regular"
        isInteractive={interactive}
        colorScheme="light"
        style={[styles.yerel, { borderRadius: radius }, style]}
      >
        {children}
      </GlassView>
    );
  }
  const yikama = strong || Platform.OS === 'android' ? colors.glassStrong : colors.glass;
  return (
    <View {...rest} style={[styles.dis, { borderRadius: radius }, style]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.kirp, { borderRadius: radius }]}>
        <BlurView intensity={glassBlur.intensity} tint={glassBlur.tint} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: yikama }]} />
        <View style={[styles.parlaklik, { marginHorizontal: radius / 2 }]} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  yerel: { borderCurve: 'continuous', overflow: 'hidden' },
  dis: {
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.glassBorder,
    ...elevation.floating,
  },
  kirp: { overflow: 'hidden', borderCurve: 'continuous' },
  parlaklik: { height: 1, backgroundColor: colors.glassEdge },
});
```

- [ ] **Step 5: Kalan bileşenler** — her biri kendi dosyasında, yukarıdaki props'larla, **yalnız tema token'ı**, dokunulabilen her yer `PressableScale`:
  - `IconCircle`: daire `size`, zemin tonu → `dc: colors.dc`, `ac: colors.ac`, `brand: colors.brand`, `place: colors.placeIcon`, `neutral: colors.fill` (ikon `ink`), `danger: colors.danger`, `unknown: colors.inkMuted`; ikon beyaz (neutral hariç), boyut `size * 0.5`.
  - `SearchBar`: yükseklik 44, `radius.pill`, zemin `colors.fill` (sayfa büyükken beyaz + `elevation.resting` — `elevated?: boolean` prop'u), solda `search` 17 pt `inkSoft`, `TextInput` `type.body`, `lineHeight` VERME (v1 dikey hiza hatası, kararlar.md), yazı varsa sağda `clear` tuşu (`PressableScale feedback="icon"`), `returnKeyType="search"`, `clearButtonMode="never"`.
  - `CircleButton`: `variant='glass'` → `GlassSurface radius=pill interactive`; `'fill'` → `colors.fill`; içte `Icon` 17 pt `ink`; `feedback="icon"`; dokunma alanı ≥ 44.
  - `SectionHeader`: `type.title2`, `onPress` varsa başlık + `chevronRight` 15 pt `inkMuted` tek `PressableScale feedback="row" haptic={false}`; sağda `actionLabel` bağlantı rengi `brand`.
  - `ListSection`: `colors.surface`, `radius.lg`, `borderCurve`, taşma gizli; çocuklar arasına `ListRow` kendi ayırıcısını koyar (ilk satır hariç: `ListSection` çocuklara `index` vermez — `ListRow`'a `first?: boolean` prop'u ekle ve `ListSection` `Children.map` ile ilkine `first` geçir); altında `footer` `type.footnote`.
  - `ListRow`: min yükseklik 52, yatay 16, `leading` + 12 boşluk; başlık `type.body` (`destructive` → `colors.danger`), alt başlık `type.subheadline`; sağda `value` `inkSoft`, `checked` → `checkmark` `brand`, `chevron`; ayırıcı `leading` genişliği kadar içeriden başlayan `hairlineWidth` `colors.separator`; `onPress` varsa `PressableScale feedback="row" haptic={false}`, basılıyken zemin `colors.fillSecondary`.
  - `ActionTile`: `flex:1`, yükseklik 60, `radius.md`, `primary` → zemin `brand`, ikon+metin `onInk`; `secondary` → zemin `tintSoft`, ikon+metin `brand`; ikon 20 pt üstte, etiket `type.footnote` kalın altta; `feedback="tile"`.
  - `SheetHeader`: `layout='large'` → solda `type.largeTitle`, sağda `CircleButton close fill`; `'centered'` → ortada `type.headline` başlık + `type.subheadline` alt başlık (tek satır, `numberOfLines`), solda `leading` ya da 44 pt boşluk, sağda ✕.
  - `Chip`: yükseklik 36, `radius.pill`, yatay 14; seçisiz zemin `colors.fill` metin `ink`; seçili zemin ton rengi (`brand`/`dc`/`ac`) metin `onInk`; renk geçişi `interpolateColor` 150 ms; `menu` → `chevronDown` 12 pt; `feedback="toggle"`.
  - `QuickFindButton`: 64 pt daire, zemin `brandSoft`/`dcSoft`/`acSoft`, ikon 28 pt ton rengi; altında etiket `type.footnote` `ink` kalın, `sublabel` `brand` renkli; `feedback="icon"`.
  - `MapControlStack`: `GlassSurface radius=pill` 48 pt genişlik; tuşlar 44×44, arası `separator` çizgi; aktif tuş ikonu `brand`; her tuş `PressableScale feedback="icon"`.
  - `SheetBackground`:

```tsx
import { StyleSheet, View } from 'react-native';
import type { BottomSheetBackgroundProps } from '@gorhom/bottom-sheet';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import GlassSurface from '@/components/Glass';
import { colors, sheet } from '@/theme';

/**
 * MapSheet ve NavScreen sayfalarının zemini (spec K5): küçük/orta basamakta
 * içeriden yüzen cam, büyük basamakta kenardan kenara opak. Geçiş
 * `animatedIndex` ile sürekli — sürükleme anında da. Sayfanın kendisi
 * kenardan kenara; "yüzme" yalnız bu zeminin boşluklarıyla çiziliyor.
 */
export default function SheetBackground({ style, animatedIndex }: BottomSheetBackgroundProps) {
  const kap = useAnimatedStyle(() => {
    const i = animatedIndex.get();
    const yan = interpolate(i, [0, 1, 2], [sheet.inset.collapsed, sheet.inset.medium, sheet.inset.large], Extrapolation.CLAMP);
    return { left: yan, right: yan, bottom: yan };
  });
  const opak = useAnimatedStyle(() => ({
    opacity: interpolate(animatedIndex.get(), [1, 2], [0, 1], Extrapolation.CLAMP),
  }));
  return (
    <View pointerEvents="none" style={[style, styles.tam]}>
      <Animated.View style={[styles.zemin, kap]}>
        <GlassSurface radius={sheet.radius} style={StyleSheet.absoluteFill} />
        <Animated.View style={[StyleSheet.absoluteFill, styles.opak, opak]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  tam: { backgroundColor: 'transparent' },
  zemin: { position: 'absolute', top: 0 },
  opak: { backgroundColor: colors.groupedBackground, borderRadius: sheet.radius, borderCurve: 'continuous' },
});
```

- [ ] **Step 6: `Button.tsx`** — `Pressable` → `PressableScale` (`primary` → `feedback="tile"`, `secondary/quiet` → `"tile" haptic={false}`); v1 `pressed_*` stilleri kalkar (geri bildirim ölçek/opaklık). Görsel: `primary` zemin `brand`, `secondary` zemin `colors.fill` + çerçevesiz, `quiet` şeffaf + metin `brand`.

- [ ] **Step 7: `index.ts` export'ları** — yeni bileşenler + `type IconName`, `type PressFeedback`.

- [ ] **Step 8: Dört kapı + purity incelemesi** (`PressableScale`, `Chip`, `SheetBackground`) → PASS.

- [ ] **Step 9: Simülatör göz kontrolü** — geçici olarak `ProfileScreen` üstüne her bileşenden bir örnek koyup ekran görüntüsü al (`docs/evidence/v2/b1-bilesenler.png`), sonra geçici örneği SİL (commit'e girmez). Basma animasyonu ve titreşim çağrısı çalışıyor (simülatörde titreşim hissedilmez; `Haptics` çağrısı hata vermiyor).

- [ ] **Step 10: Commit, push, `main`'e birleştir**

```bash
git add src/components
git commit -m "feat(bilesenler): v2 tasarım sistemi — PressableScale, SF ikonlar, yerel cam, liste ve sayfa parçaları"
git push -u origin selim/v2-tasarim-sistemi
git switch main && git pull --ff-only
git merge --no-ff selim/v2-tasarim-sistemi -m "merge: selim/v2-tasarim-sistemi dalını main'e al"
git push origin main
```

### Task B2: Navigasyon — sekmesiz yığın, formSheet rotaları, `HomeScreen` iskeleti

**Files:**
- Modify: `src/navigation/RootNavigator.tsx`, `src/navigation/types.ts`
- Create: `src/screens/home/HomeScreen.tsx`

**Interfaces:**
- Consumes: `RootStackParamList` (P0.2).
- Produces: `Home` ilk rota; formSheet ekran seçenekleri sabiti `FORM_SHEET` / `FORM_SHEET_LARGE`; `navigation.navigate('Account' | 'Preferences' | 'MapModes' | 'StationFilters' | 'Vehicles' | 'VehicleForm' | 'Settings' | 'RateStation' | 'StationDetail' | 'Navigation')`.

- [ ] **Step 1: Dal** — `git switch main && git pull && git switch -c selim/v2-arayuz`.
- [ ] **Step 2: `RootNavigator`** — `Tabs` kaldır, `Home` ilk ekran. Sayfa seçenekleri:

```tsx
/** V2 modal sayfaları native iOS sayfası — iOS 26'da Apple'ın kendi Liquid Glass sayfası. */
const FORM_SHEET = {
  presentation: 'formSheet',
  sheetAllowedDetents: [0.6, 1.0],
  sheetGrabberVisible: true,
  sheetCornerRadius: 32,
  sheetExpandsWhenScrolledToEdge: true,
  contentStyle: { backgroundColor: colors.groupedBackground },
} as const satisfies NativeStackNavigationOptions;
const FORM_SHEET_LARGE = { ...FORM_SHEET, sheetAllowedDetents: [1.0] } as const;
const FORM_SHEET_FIT = { ...FORM_SHEET, sheetAllowedDetents: 'fitToContents' } as const;
```

Kayıt: `Home` (HomeScreen) · `Navigation` (`animation: 'fade'`) · `Account` (FORM_SHEET) · `Settings` (FORM_SHEET_LARGE) · `Vehicles` (FORM_SHEET) · `VehicleForm` (FORM_SHEET_LARGE) · `Preferences` (FORM_SHEET) · `MapModes` (FORM_SHEET_FIT) · `StationFilters` (FORM_SHEET) · `RateStation` (FORM_SHEET_LARGE) · `StationDetail` (FORM_SHEET). Henüz olmayan ekranlar (B5/B8/A6) için bu görevde kayıt EKLEME — her ekran kendi görevinde kaydolur.

- [ ] **Step 3: `types.ts`** — `TabParamList` ve `Tabs` sil; tüm `navigate('Tabs', …)` çağrıları bu dalda derleme hatası verir → Home'a geçişle birlikte kalkacaklar (B4–B6'da `HomeContext` üzerinden panel açma). Bu görevde eski ekranlar (`MapScreen` vb.) dosya olarak KALIR ama kayıtsızdır; typecheck'i geçirmek için onlardaki `navigate('Tabs', …)` çağrılarını `navigate('Home')` yap (B10'da dosyalar silinir).
- [ ] **Step 4: `HomeScreen` iskeleti** — `MapView` (`PROVIDER_GOOGLE`, `acikHaritaStili`, `showsUserLocation`, `showsMyLocationButton={false}`, `toolbarEnabled={false}`) tam ekran + v1 `MapScreen`'in konum izni / Google anahtarı yok / ilk iki kilitli odaklanma davranışları AYNEN taşınır (izin reddedildiyse B4'te sayfa içinde kart; şimdilik v1 ekranları).
- [ ] **Step 5: Dört kapı + simülatör:** uygulama Home haritasıyla açılır, sekme çubuğu yok. Commit + push — `feat(navigasyon): sekmeler kalktı — tek Home ekranı ve formSheet rotaları`.

### Task B3: `MapSheet` + panel yığını + `MapChrome`

**Files:**
- Create: `src/utils/sheetPanels.ts`, `tests/sheetPanels.test.ts`, `src/screens/home/HomeContext.tsx`, `src/screens/home/MapSheet.tsx`, `src/screens/home/MapChrome.tsx`
- Modify: `src/screens/home/HomeScreen.tsx`

**Interfaces:**
- Consumes: `SheetBackground`, `MapControlStack`, `GlassSurface`, `Icon`, `motion`, `sheet`.
- Produces:
  - `type SheetDetent = 'collapsed' | 'medium' | 'large'`; `type SearchMode = 'explore' | 'destination' | 'origin' | 'addStop'`; `type Panel` (aşağıda); `sheetReducer(state, action)`; `INITIAL_SHEET`; `topEntry(state)`; `DETENT_INDEX: Record<SheetDetent, 0 | 1 | 2>`.
  - `HomeContext`: `useHome()` → `{ sheet: SheetState; dispatch; mapRef: RefObject<MapView>; focusCoords(c: Coords, zoom?: number): void; fitBounds(b: GeoBounds): void; viewport: MapViewport | null; coords: Coords | null }`.

- [ ] **Step 1: Başarısız test — `tests/sheetPanels.test.ts`**

```ts
import { expect, test } from 'vitest';
import { INITIAL_SHEET, sheetReducer, topEntry, type Panel } from '@/utils/sheetPanels';
import type { Station } from '@/types';

const station = (id: string) => ({ id }) as Station;
const push = (panel: Panel, detent?: 'collapsed' | 'medium' | 'large') =>
  ({ type: 'push', panel, detent }) as const;

test('başlangıç: home, küçük basamak', () => {
  expect(topEntry(INITIAL_SHEET)).toEqual({ panel: { kind: 'home' }, detent: 'collapsed' });
});

test('push varsayılan basamağı kullanır; pop öncekini kendi basamağında geri getirir', () => {
  let s = sheetReducer(INITIAL_SHEET, { type: 'setDetent', detent: 'medium' });
  s = sheetReducer(s, push({ kind: 'station', station: station('a') }));
  expect(topEntry(s).detent).toBe('medium');
  s = sheetReducer(s, push({ kind: 'directions' }));
  s = sheetReducer(s, { type: 'setDetent', detent: 'large' });
  s = sheetReducer(s, { type: 'pop' });
  expect(topEntry(s)).toEqual({ panel: { kind: 'station', station: station('a') }, detent: 'medium' });
  s = sheetReducer(s, { type: 'pop' });
  expect(topEntry(s)).toEqual({ panel: { kind: 'home' }, detent: 'medium' });
});

test('aynı türde panel üstüne gelirse yerini alır (başka pine dokunma)', () => {
  let s = sheetReducer(INITIAL_SHEET, push({ kind: 'station', station: station('a') }));
  s = sheetReducer(s, push({ kind: 'station', station: station('b') }));
  expect(s.stack).toHaveLength(2);
});

test('pop home altına inmez; reset yalnız home bırakır', () => {
  expect(sheetReducer(INITIAL_SHEET, { type: 'pop' })).toBe(INITIAL_SHEET);
  let s = sheetReducer(INITIAL_SHEET, push({ kind: 'search', mode: 'explore' }));
  s = sheetReducer(s, push({ kind: 'place', place: { id: 'p', name: 'p', address: '', coords: { latitude: 0, longitude: 0 } } }));
  s = sheetReducer(s, { type: 'reset' });
  expect(s.stack).toEqual([{ panel: { kind: 'home' }, detent: 'collapsed' }]);
});

test('harita jesti: home/search küçülür, kart büyükse ortaya iner, ortadaysa kalır', () => {
  let s = sheetReducer(INITIAL_SHEET, push({ kind: 'search', mode: 'explore' }));
  expect(topEntry(sheetReducer(s, { type: 'mapGesture' })).detent).toBe('collapsed');
  s = sheetReducer(INITIAL_SHEET, push({ kind: 'station', station: station('a') }, 'large'));
  expect(topEntry(sheetReducer(s, { type: 'mapGesture' })).detent).toBe('medium');
  s = sheetReducer(INITIAL_SHEET, push({ kind: 'station', station: station('a') }));
  const ayni = sheetReducer(s, { type: 'mapGesture' });
  expect(ayni).toBe(s);
});

test('setDetent aynı değerde aynı nesneyi döndürür (gereksiz render yok)', () => {
  expect(sheetReducer(INITIAL_SHEET, { type: 'setDetent', detent: 'collapsed' })).toBe(INITIAL_SHEET);
});
```

- [ ] **Step 2: FAIL gör** → `npx vitest run tests/sheetPanels.test.ts`.

- [ ] **Step 3: `src/utils/sheetPanels.ts`**

```ts
import type { PlaceResult } from '@/services/providers/placeSearch';
import type { Coords, Station, StationCategory } from '@/types';

/**
 * V2 ana sayfanın panel yığını — saf reducer (spec K4). Apple Haritalar'da
 * yer kartı → yol tarifi → ✕ → yer kartına dönüş davranışının modeli.
 * Yığının dibinde HEP `home` var.
 */
export type SheetDetent = 'collapsed' | 'medium' | 'large';
export type SearchMode = 'explore' | 'destination' | 'origin' | 'addStop';

export type Panel =
  | { kind: 'home' }
  | { kind: 'search'; mode: SearchMode }
  | { kind: 'category'; category: StationCategory; center: Coords | null }
  | { kind: 'stationList' }
  | { kind: 'station'; station: Station }
  | { kind: 'place'; place: PlaceResult }
  | { kind: 'directions' }
  | { kind: 'routeStations' };

export interface PanelEntry {
  panel: Panel;
  detent: SheetDetent;
}

export interface SheetState {
  stack: readonly PanelEntry[];
}

export type SheetAction =
  | { type: 'push'; panel: Panel; detent?: SheetDetent }
  | { type: 'pop' }
  | { type: 'reset'; detent?: SheetDetent }
  | { type: 'setDetent'; detent: SheetDetent }
  | { type: 'mapGesture' };

export const DEFAULT_DETENT: Record<Panel['kind'], SheetDetent> = {
  home: 'collapsed',
  search: 'large',
  category: 'medium',
  stationList: 'large',
  station: 'medium',
  place: 'medium',
  directions: 'medium',
  routeStations: 'large',
};

export const DETENT_INDEX: Record<SheetDetent, 0 | 1 | 2> = { collapsed: 0, medium: 1, large: 2 };
export const INDEX_DETENT: readonly SheetDetent[] = ['collapsed', 'medium', 'large'];

export const INITIAL_SHEET: SheetState = {
  stack: [{ panel: { kind: 'home' }, detent: 'collapsed' }],
};

export function topEntry(state: SheetState): PanelEntry {
  return state.stack[state.stack.length - 1];
}

function ustuDegistir(state: SheetState, entry: PanelEntry): SheetState {
  return { stack: [...state.stack.slice(0, -1), entry] };
}

export function sheetReducer(state: SheetState, action: SheetAction): SheetState {
  const ust = topEntry(state);
  switch (action.type) {
    case 'push': {
      const entry = { panel: action.panel, detent: action.detent ?? DEFAULT_DETENT[action.panel.kind] };
      // Aynı türden panel (başka bir istasyon pini) yığını derinleştirmez.
      if (ust.panel.kind === action.panel.kind && state.stack.length > 1) return ustuDegistir(state, entry);
      return { stack: [...state.stack, entry] };
    }
    case 'pop':
      return state.stack.length > 1 ? { stack: state.stack.slice(0, -1) } : state;
    case 'reset':
      return { stack: [{ panel: { kind: 'home' }, detent: action.detent ?? 'collapsed' }] };
    case 'setDetent':
      return ust.detent === action.detent ? state : ustuDegistir(state, { ...ust, detent: action.detent });
    case 'mapGesture': {
      const hedef: SheetDetent =
        ust.panel.kind === 'home' || ust.panel.kind === 'search'
          ? 'collapsed'
          : ust.detent === 'large'
            ? 'medium'
            : ust.detent;
      return hedef === ust.detent ? state : ustuDegistir(state, { ...ust, detent: hedef });
    }
  }
}
```

- [ ] **Step 4: PASS gör.**

- [ ] **Step 5: `HomeContext.tsx`** — `useReducer(sheetReducer, INITIAL_SHEET)`, `mapRef`, `viewport` (`onRegionChangeComplete` + `onLayout` genişliği), `coords` (`useLocation`), `focusCoords(c, zoom = 15)` → `mapRef.current?.animateCamera({ center: c, zoom }, { duration: motion.duration.slow })`, `fitBounds(b)` → `fitToCoordinates([kuzeydoğu, güneybatı], { edgePadding: HARITA_KENARI, animated: true })`. Context değeri `useMemo`.

- [ ] **Step 6: `MapSheet.tsx`** — gorhom:

```tsx
const { height } = useWindowDimensions();
const insets = useSafeAreaInsets();
const altBosluk = Math.max(insets.bottom - 6, 12);
const snapPoints = useMemo(
  () => [
    sheet.collapsedContentHeight + altBosluk,
    Math.round(height * sheet.mediumRatio),
    height - (insets.top + sheet.largeTopGap),
  ],
  [height, insets.top, altBosluk],
);
// ...
<BottomSheet
  ref={sayfaRef}
  index={DETENT_INDEX[topEntry(sheetState).detent]}
  snapPoints={snapPoints}
  enableDynamicSizing={false}
  enablePanDownToClose={false}
  animatedIndex={animatedIndex}
  animatedPosition={animatedPosition}
  animationConfigs={springConfig}   // useBottomSheetSpringConfigs(motion.sheetSpring)
  backgroundComponent={SheetBackground}
  handleIndicatorStyle={styles.tutamac}  // colors.fill, 36×5
  onChange={(i) => { if (i >= 0) dispatch({ type: 'setDetent', detent: INDEX_DETENT[i] }); }}
  keyboardBehavior="extend"
  keyboardBlurBehavior="restore"
>
  {/* üst panelin bileşeni: Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} key={panel türü + kimliği} */}
</BottomSheet>
```

Reducer basamağı değişince (`push`, `pop`, `mapGesture`) `useEffect` içinde `sayfaRef.current?.snapToIndex(DETENT_INDEX[detent])` — `onChange`'in geri yazdığı değer aynıysa reducer aynı nesneyi döndürür, döngü yok. İçerik `paddingHorizontal: sheet.inset.collapsed + spacing.sm` (sabit — animasyonlu padding her karede yerleşim hesaplatır). Panel gövdeleri `BottomSheetScrollView`; B3'te geçici gövde: `home` → yalnız `SearchBar` satırı (B4 doldurur).

- [ ] **Step 7: `MapChrome.tsx`** — (a) sağda `MapControlStack` [`layers` → `navigate('MapModes')`, `location`/`locationFill`/`locationHeading` → konum döngüsü: kapalı → ortala + takip; takipte → pusula yönü; pusulada → takip]; konumu `animatedPosition`'a bağla:

```tsx
const yiginStil = useAnimatedStyle(() => ({
  transform: [{ translateY: animatedPosition.get() - YIGIN_YUKSEKLIGI - spacing.md }],
  // Orta basamağın üstünde solar. 0.01 alt sınır: GlassView opaklık 0 tuzağı.
  opacity: interpolate(animatedIndex.get(), [1, 1.5], [1, 0.01], Extrapolation.CLAMP),
}));
```

`pointerEvents`: `useAnimatedReaction` ile `animatedIndex > 1.4` eşiği geçildiğinde JS'e `scheduleOnRN(setDokunulmaz, true)` (`react-native-worklets`; Reanimated 4'te `runOnJS`'in yerini alan API — kurulu sürümün tiplerinden doğrula). (b) Sol üstte durum çipi (`GlassSurface radius=pill`, `type.footnote`): `useMapStations` `loading` → "İstasyonlar yükleniyor", `error` → kırmızı ikonlu mesaj, `scope === 'provinces'` ve filtre aktif → "Filtreler yakınlaşınca uygulanır". (c) Harita yönü ≠ 0 ise durum çipinin altında pusula `CircleButton` → `animateCamera({ heading: 0 })`. `+/−` YOK.

- [ ] **Step 8: `HomeScreen`** — `HomeProvider` içinde `MapView` + `MapChrome` + `MapSheet`; `onPanDrag` → `dispatch({ type: 'mapGesture' })` (aynı basamakta reducer aynı nesne döner); `mapPadding.bottom` = aktif basamağın `snapPoints` değeri (orta/büyükte orta değeri — v1 `mapPadding` kuralı: logo büyük basamakta sayfanın arkasında kalabilir), `top` = üst güvenli alan + 8.

- [ ] **Step 9: Dört kapı + purity (MapSheet, MapChrome, HomeContext) + simülatör:** açılışta küçük kapsül; yukarı sürükle → orta/büyük (hızlı fırlatma basamak atlar); kontroller sayfayla birlikte akıyor, büyükte kayboluyor; haritayı sürükleyince sayfa kapsüle iniyor. Ekran görüntüleri `docs/evidence/v2/b3-*.png`.
- [ ] **Step 10: Commit + push** — `feat(home): Apple tarzı üç basamaklı ana sayfa, panel yığını ve yüzen kontroller`.

### Task B4: `home` + `search` panelleri + birleşik son arananlar

**Files:**
- Create: `src/screens/home/panels/HomePanel.tsx`, `SearchPanel.tsx`, `SearchResultRow.tsx`, `tests/recents.test.ts`
- Modify: `src/data/recents.ts`, `src/screens/home/MapSheet.tsx`

**Interfaces:**
- Consumes: `useUnifiedSearch`, `useLiveLocation`, `useVehicles` (varsayılan araç), `useAuth`; B1 bileşenleri; `useHome()`.
- Produces: `type RecentItem = { kind: 'station'; station: Station; at: number } | { kind: 'place'; place: PlaceResult; at: number }`; `sonAramalariYukle(): Promise<RecentItem[]>`, `sonAramaEkle(item: RecentItem): Promise<RecentItem[]>`, `sonAramalariTemizle(): Promise<void>`; `SearchResultRow` props: `{ result: SearchResult; query: string; onPress(): void; onDirections?(): void; first?: boolean }`.

- [ ] **Step 1: Başarısız test — `tests/recents.test.ts`** (AsyncStorage bellek mock'u): (a) `sonAramaEkle` istasyon + yer karışık, en yeni başta, aynı kimlik tekrar eklenince başa taşınır, en fazla 8; (b) **göç:** eski `recents:places:v1` (2 yer) ve `recents:stations:v1` (1 istasyon) doluyken `sonAramalariYukle()` 3 öğeli birleşik liste döner (eski kayıtlarda `at` yok → sıra: istasyonlar önce, sonra yerler, kendi iç sıraları korunur), yeni anahtar `recents:v2`'ye yazar; (c) `sonAramalariTemizle` üç anahtarı da siler.
- [ ] **Step 2: FAIL → `recents.ts`'e uygula** (mevcut `yukle/yaz` yardımcıları; kimlik: `station:${id}` / `place:${id}`) → PASS.
- [ ] **Step 3: `SearchResultRow`** — `ListRow` üzerine: istasyonda `leading=<IconCircle icon="bolt" tone={currentType === 'dc' ? 'dc' : currentType === 'ac' ? 'ac' : 'unknown'} />`, başlıkta eşleşen parça kalın (`normalizeSearch` ile konum bul, özgün metinden dilimle), alt satır `[formatDistance(distanceM), operator, town].filter(Boolean).join(' · ')`, `trailing` `maxPowerKw` → "150 kW" `type.data`; yerde `leading=<IconCircle icon={YER_IKONU[kind ?? 'poi']} tone="place" />` (`city: building, district: map, address: pin, poi: pinCircle, food: fork, fuel: fuel`), alt satır mesafe · adres, `trailing` = `CircleButton icon="directions"` marka yeşili ikonlu (`fill` varyantı, ikon rengi `brand`) → `onDirections`. `accessibilityLabel` "İstasyon: …" / "Yer: …".
- [ ] **Step 4: `HomePanel`** — küçük: `SearchBar` (dokununca `push search explore`) + avatar `CircleButton` (baş harfler ya da `person`) → `navigate('Account')`. Orta/büyük: `SectionHeader "Hızlı Bul"` + 4 `QuickFindButton` (`push category`); `SectionHeader "Yakındaki İstasyonlar" onPress→push stationList` + ilk 3 (`ListRow` + `IconCircle`, "1,2 km · 150 kW · Operatör") → istasyon seçimi (`push station` + `focusCoords`); `SectionHeader "Son Arananlar" onPress→push search` + ilk 3 `SearchResultRow`; TomTom atfı `type.footnote`. Konum izni reddedildiyse Hızlı Bul yerine `ListSection` içinde açıklama + "Konum iznini ver" / "Ayarları aç" (v1 `canAskAgain` mantığı aynen).
- [ ] **Step 5: `SearchPanel`** — üstte `SearchBar autoFocus elevated` + sağda `CircleButton close` (→ `pop`); sorgu `useState`; `useUnifiedSearch(sorgu, coords)`. Boş: `SectionHeader "Son Arananlar" actionLabel="Temizle"` + tüm son arananlar; `SectionHeader "Yakında Bul"` + `ListSection`: Hızlı şarj (DC) · Ultra hızlı (HPC 150 kW+) · AC şarj · Aracıma uygun (varsayılan araç varsa) · Tüm istasyonlar. Dolu: `ListSection` "İstasyonlar" + `ListSection` "Yerler" (boş bölüm gizli); ikisi de boş ve `loading` değilse "Sonuç yok"; `error` varsa tek satır. Seçim: `sonAramaEkle` + `mode`'a göre: `explore` → `push station`/`push place`; `destination`/`origin`/`addStop` → `useRoutePlanner` (B6) uçlarına yaz + `pop`. `origin` modunda en üstte "Konumum" satırı. `keyboardDismissMode="on-drag"`, `keyboardShouldPersistTaps="handled"`.
- [ ] **Step 6: Dört kapı + purity + simülatör:** "zes" yaz → İstasyonlar (turuncu/teal şimşek) + Yerler (gri) ayrı; "sakarya üni" → yerler + rota oku; son arananlar kalıcı. Ekran görüntüleri.
- [ ] **Step 7: Commit + push** — `feat(arama): tek kutudan istasyon ve yer araması — ikonla ayrışan sonuçlar`.

### Task B5: İstasyon ve yer kartları + puan verme sayfası

**Files:**
- Create: `src/components/StationDetailContent.tsx`, `src/screens/home/panels/StationPanel.tsx`, `PlacePanel.tsx`, `src/screens/RateStationScreen.tsx`
- Modify: `src/screens/StationDetailScreen.tsx` (formSheet sarmalayıcısına iner), `src/navigation/RootNavigator.tsx` (`StationDetail`, `RateStation` kaydı)

**Interfaces:**
- Consumes: `useStationRatings`, `useStationAvailability`, `useOperatorPrices`, `useTomTomAttribution`, `useAuth`; `externalMaps` bağlantıları mevcut `MapAppButtons` üzerinden; B1.
- Produces: `StationDetailContent` props `{ station: Station; onDirections(): void; distanceM: number | null }`; `RateStationScreen` (route `RateStation { station }`).

- [ ] **Step 1: `StationDetailContent`** — v1 `StationDetailScreen` gövdesinden taşınır (puan listesi, şikâyet/engelle `Alert` akışları, doluluk, fiyat, atıf **mantığı aynen**), görünüm spec "`station`" bölümü: `ActionTile` ×3 (Yol tarifi `primary` → `onDirections`; Haritalarda aç → `ActionSheetIOS.showActionSheetWithOptions` ile Apple/Google (mevcut `MapAppButtons`'ın URL mantığını kullan); Puan ver → misafirde `misafirdenCikOnayi`, değilse `navigate('RateStation', { station })`), sonra `ListSection`'lar: Soketler, Fiyat (+dipnot), Puanlar (yorum satırı `trailing` = `CircleButton ellipsis` → `ActionSheetIOS`: "Şikâyet et" / "Kullanıcıyı engelle" / "Vazgeç", yıkıcı indeksler kırmızı), Ayrıntılar (Adres, Operatör, Erişim, Kaynak), "Sorun bildir" (`SupportEmailButton` mantığı).
- [ ] **Step 2: `RateStationScreen`** — v1 `PuanFormu` taşınır; **ayrı bileşen + `key={myRating?.id ?? 'yeni'}` deseni KORUNUR** (kararlar.md "Faz 6'da bulunan hata"). `SheetHeader layout="large"` "Puan ver" + ✕; `StarRating` büyük; yorum `ListSection` içinde çok satırlı giriş; "Gönder" `Button primary block`; "Puanı sil" `ListRow destructive`.
- [ ] **Step 3: `StationPanel`** — `SheetHeader layout="centered"` ad + "DC · 180 kW · Operatör", ✕ → `pop`; gövde `BottomSheetScrollView` içinde `StationDetailContent`; `onDirections` → planlayıcıya varış = `stationToPlace(station)` + `push directions`. Panel açılınca `focusCoords(station.coords)` (effect, panel kimliğine bağlı ref ile bir kez — v1 `islenenOdakRef` deseni).
- [ ] **Step 4: `PlacePanel`** — `SheetHeader centered` ad + adres; `ActionTile` ×3: Yol tarifi · Yakındaki istasyonlar (`push category { category: 'all', center: place.coords }`) · Haritalarda aç; `ListSection` Ayrıntılar (Adres, Mesafe). Harita: yer pini (`Marker` + `IconCircle` benzeri MCI tabanlı gri pin — B7'nin `StationMarker` desenine uygun `PlaceMarker`).
- [ ] **Step 5: `StationDetailScreen`** — yalnız `SheetHeader centered` + `ScrollView` + `StationDetailContent` (NavScreen'den açılır; `onDirections` → `navigation.goBack()` + uyarı yok, sürüşte zaten rota var: tile gizli — `StationDetailContent`'e `hideDirections?: boolean`).
- [ ] **Step 6: Dört kapı + purity + simülatör:** pine/aramaya dokun → kart orta basamakta; yukarı çek → tüm bölümler; ✕ → önceki panel; puan ver formSheet; şikâyet menüsü. Ekran görüntüleri.
- [ ] **Step 7: Commit + push** — `feat(kart): Apple yer kartı düzeninde istasyon ve yer kartları`.

### Task B6: Yol tarifi paneli + rota katmanı

**Files:**
- Create: `src/screens/home/useRoutePlanner.ts`, `src/screens/home/panels/DirectionsPanel.tsx`, `src/screens/home/map/RouteLayer.tsx`, `src/components/RouteLabelMarker.tsx`
- Modify: `src/screens/home/HomeContext.tsx` (planlayıcıyı bağlamda paylaş), `src/screens/home/HomeScreen.tsx`

**Interfaces:**
- Consumes: `useRoutes`, `useRouteStations`, `useVehicles`, `useLocation`, `useCompassHeading`, `reverseGeocode`, `stationToPlace`; `navGuide` saf yardımcıları; B1.
- Produces: `useRoutePlanner()` → `{ origin: PlaceResult | null /* null = Konumum */; destination: PlaceResult | null; stops: PlaceResult[]; routes; selected; loading; error; routeStations; routeStationsLoading; setOrigin(p|null); setDestination(p); addStop(p); removeStop(id); swap(); select(id); clear(); startNavigation(); longPressDestination(coords) }`.

- [ ] **Step 1: `useRoutePlanner`** — v1 `RouteScreen`'in durum ve olay işleyicileri buraya taşınır, **davranış birebir**: `rotayiHesapla(bas, hedef, duraklar = güncel)` olay işleyicisinden (effect değil), `varisIdRef` yarış koruması (uzun basış + geç ters-geocode), `swapUclar`, `durakEkle` (aynı kimliği iki kez ekleme), yeni: `removeStop(id)` (listeden çıkar + yeniden hesapla), güvenlik `Alert`'i ile `startNavigation`. Kamera davranışları (`takipEt`, `ortalaniyorRef`, `rotaDegistiRef`, yön effect'i) **`RouteLayer`'a** taşınır, aynı yorumlarla.
- [ ] **Step 2: `DirectionsPanel`** — `SheetHeader layout="large"` "Yol Tarifi" + ✕ (→ `clear` + `pop`); **Durak kartı** `ListSection`: başlangıç satırı (`IconCircle locationFill brand` + "Konumum"/ad) → dokununca `push search origin`; her ara durak (`IconCircle bolt`/`pin` + ad + sağda `CircleButton minusCircle` kırmızı → `removeStop`); varış satırı → `push search destination`; sağ kenarda satırlar arası `CircleButton swap`; "+ Durak Ekle" satırı (`plusCircle brand`, metin `brand`) → `push search addStop`. **Seçenek çipleri:** `Chip menu` "Araç: {model}" → `ActionSheetIOS` araç listesi (varsayılanı değiştir: `useVehicles`'ın mevcut varsayılan araç işlevi yoksa yalnız bu oturum için seçim — ekran state'i; servis ekleme YAPMA); `Chip` "Rota üstü istasyonlar" (haritada göster/gizle). **Rota kartları:** her rota `PressableScale feedback="row"` + `colors.surface` `radius.lg`; seçili `borderColor: brand` 2 pt; sol: süre `type.title2` (`formatDuration`), "Varış 16:25 · 142 km" `type.subheadline`, etiket ("En hızlı" ilk rota, diğerleri "Alternatif") `type.footnote`; sağ: `Button` "Başlat" (`primary`, `PressableScale feedback="critical"`) yalnız seçili kartta. **Rota üzerindeki istasyonlar ›** (`SectionHeader onPress → push routeStations`) ilk 3: `IconCircle`, ad, `formatDetourLabel`, "Aracına uygun" rozeti (`connectorMatch === 'match'`), `trailing CircleButton plusCircle` → `addStop(stationToPlace(s))`. Dip: "Rota ve sapmalar: © OpenStreetMap katkıcıları · OSRM" `type.footnote`. Hata: rota kartları yerine `ListSection` içinde hata + "Tekrar dene". Yükleniyor: kart iskeletleri (`colors.fillSecondary` bloklar, `FadeIn`).
- [ ] **Step 3: `RouteLabelMarker`** — `Marker` içi (MCI yok, yalnız `Text`): seçili → zemin `brand`, metin `onInk`; alternatif → zemin `surface`, metin `ink`; `radius.md`, yatay 10, dikey 6, alt uçlu (küçük döndürülmüş kare), iki satır: süre (`type.headline` 15) + etiket (`type.footnote`). `key` = rota kimliği + seçili durum. Konum: polyline noktalarının ~%40 indeksi (seçili) / ~%60 (alternatif) — balonlar çakışmasın.
- [ ] **Step 4: `RouteLayer`** — seçili rota: önce 10 pt `brandPressed` kontur, üstüne 7 pt `brand` (geçilen kısım `routeTraveled`, v1 `splitRouteAtProgress`); alternatifler 6 pt `inkMuted` `tappable` → `select`; `RouteStartDot`; varış pini; `RouteLabelMarker`'lar; koridor istasyonları `useMapStations(viewport, { source: routeStations.map(s => s.station) })` ile B7 katmanında (bu görevde `StationLayer`'a `source` geçir). Rota değişince `fitToCoordinates(selected.points, { edgePadding: HARITA_KENARI })` (v1 sabiti ve yorumu aynen). Uzun basış → `longPressDestination` + `push directions`.
- [ ] **Step 5: Dört kapı + purity (useRoutePlanner, RouteLayer — refs!) + simülatör:** Sakarya Üniversitesi → yol tarifi → 2 alternatif, balonlar, alternatife dokun → seçim; durak ekle (istasyon) → yeniden hesap, durak kaldır; takas; Başlat → uyarı → sürüş ekranı; haritaya uzun bas → hedef. Ekran görüntüleri.
- [ ] **Step 6: Commit + push** — `feat(rota): Apple yol tarifi paneli — duraklar, rota kartları, süre balonları`.

### Task B7: Harita katmanı — kümeler, pinler, harita stili, harita tipi

**Files:**
- Create: `src/screens/home/map/StationLayer.tsx`, `src/components/ClusterMarker.tsx`, `src/components/StationMarker.tsx`
- Modify: `src/theme/mapStyle.ts`, `src/screens/home/HomeScreen.tsx`

**Interfaces:**
- Consumes: `useMapStations`, `useMapPreferences`, `useStationFilters`, `useVehicles`, `MapItem`, `useHome()`.
- Produces: `ClusterMarker` props `{ count: number; label?: string }`; `StationMarker` props `{ currentType: CurrentType; selected: boolean; label?: string }`; `formatClusterCount(n: number): string` (`src/utils/format.ts` + test).

- [ ] **Step 1: Başarısız test** — `tests/format.test.ts`: `formatClusterCount(7) === '7'`, `(999) === '999'`, `(1200) === '1,2 B'`, `(15098) === '15 B'`.
- [ ] **Step 2: `src/utils/format.ts`** → PASS:

```ts
/** Küme balonu sayısı: 1000 ve üstü "1,2 B" (Türkçe binlik kısaltma), 10 B üstü tam sayı. */
export function formatClusterCount(n: number): string {
  if (n < 1000) return String(n);
  const bin = n / 1000;
  return `${bin < 10 ? bin.toLocaleString('tr', { maximumFractionDigits: 1 }) : Math.round(bin)} B`;
}
```

- [ ] **Step 3: `ClusterMarker`**

```tsx
import { StyleSheet, Text, View } from 'react-native';
import { formatClusterCount } from '@/utils/format';
import { colors, type as typeScale } from '@/theme';

/** Çap sayı kademesine göre (spec K7). */
function cap(count: number): number {
  if (count < 10) return 34;
  if (count < 100) return 40;
  if (count < 1000) return 46;
  return 52;
}

/**
 * İstasyon kümesi / il balonu — marka yeşili daire + beyaz sayı.
 * Renk bilinçli olarak DC/AC değil: karışık kümeyi turuncuya boyamak
 * "hepsi DC" yalanı olur. Google iOS bitmap'e çevirir — çağıran `key`'e
 * sayıyı katmalı, `tracksViewChanges={false}` vermeli.
 */
export default function ClusterMarker({ count, label }: { count: number; label?: string }) {
  const d = cap(count);
  return (
    <View style={styles.kap}>
      <View style={[styles.daire, { width: d, height: d, borderRadius: d / 2 }]}>
        <Text style={styles.sayi}>{formatClusterCount(count)}</Text>
      </View>
      {label ? (
        <Text style={styles.etiket} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kap: { alignItems: 'center' },
  daire: {
    backgroundColor: colors.brand,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.ink,
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  sayi: { ...typeScale.data, fontSize: 15, lineHeight: 18, fontWeight: '700', color: colors.onInk },
  etiket: { ...typeScale.footnote, fontWeight: '600', color: colors.ink, marginTop: 2, maxWidth: 120 },
});
```

- [ ] **Step 4: `StationMarker`** — seçisiz: 30 pt daire, zemin `dc`/`ac`/`inkMuted`, 2 pt beyaz kenar, gölge, MCI `lightning-bolt` 16 pt beyaz; seçili: 44 pt daire + alttaki 10 pt döndürülmüş kare uç + ikon 22 pt; `label` (zoom ≥ 15 ya da seçili) altında `type.footnote` kalın, en fazla 18 harf + "…". Seçili pin `anchor={{ x: 0.5, y: 1 }}` (uç koordinatta), seçisiz `{ x: 0.5, y: 0.5 }`.
- [ ] **Step 5: `StationLayer`** — `useMapStations(viewport, { category, vehicleConnectors, source })` (`category` üstteki `category` panelinden, yoksa `'all'`; `vehicleConnectors` `useMemo` ile stabil). Her öğe `Marker`: `key` = `station` → `${id}:${seçili ? 's' : ''}:${etiketVar ? 'l' : ''}`; `cluster` → `${id}:${count}`; `province` → `${id}:${count}`; hepsi `tracksViewChanges={false}`. Dokunma: `station` → `olay.stopPropagation()` + `push station`; `cluster` → `bounds` varsa `fitBounds(bounds)`, yoksa `focusCoords(coords, expansionZoom)`; `province` → `fitBounds(bounds)`. İl balonu etiketi il adı.
- [ ] **Step 6: Harita stili + tipi** — `mapStyle.ts`'i Apple açık paletine yaklaştır (arazi `#F5F2EC`-benzeri krem, yollar beyaz + `#D8D6D0` kenar, ana yollar hafif sarımsı beyaz, su `#AADAFF`-benzeri açık mavi, park `#D4EAC8`, POI etiketleri kısık, iş yerleri gizli) — **hex yalnız `mapStyle.ts`'te** (tema dosyası, istisna değil; v1'de de böyle). `MapView`: `mapType={mapType}` (`useMapPreferences`), `showsTraffic={showsTraffic}`, uydu/hibritte `customMapStyle` verilmez.
- [ ] **Step 7: Dört kapı + purity + simülatör:** Türkiye görünümü → il balonları (A2 yoksa yüklü iller); Marmara → kümeler; Serdivan zoom 13 → küçük kümeler; zoom 16+ → tek pinler + adlar; kümeye dokun → açılır; filtre (B8 öncesi `useStationFilters.getState().toggleTier('dc')` ile geçici dene, commit'leme). Ekran görüntüleri her seviye.
- [ ] **Step 8: Commit + push** — `feat(harita): istasyon kümeleri, Apple tarzı pinler ve açık harita paleti`.

### Task B8: Hesap, tercihler, filtreler, harita modları + liste panelleri

**Files:**
- Create: `src/screens/AccountScreen.tsx`, `PreferencesScreen.tsx`, `MapModesScreen.tsx`, `StationFiltersScreen.tsx`, `src/screens/home/panels/StationListPanel.tsx`, `CategoryPanel.tsx`, `RouteStationsPanel.tsx`, `assets/map-modes/standard.png`, `satellite.png`, `hybrid.png`
- Modify: `src/navigation/RootNavigator.tsx` (kayıtlar), `src/screens/home/MapSheet.tsx`

**Interfaces:**
- Consumes: `useAuth`, `useVehicles`, `useStationFilters`, `useMapPreferences`, `useProvinceStations`, `useRouteStations` (planlayıcı), `LegalLinks` URL sabitleri + `yasalMetniAc`, `SUPPORT_EMAIL`, `misafirdenCikOnayi`; `VehiclesScreen` (A6 — `main`'i çek; yoksa `Vehicles` satırı geçici olarak `VehicleForm {}`'a gider ve B10'da düzelt).

- [ ] **Step 1: `AccountScreen`** — başlıkta 72 pt avatar (baş harfler `type.title2` beyaz, zemin `brand`; misafirde `person` gri), altında ad `type.title2`, e-posta `type.subheadline`; misafirde "Misafir" + `ListRow` "Giriş yap veya hesap oluştur" `chevron` → `misafirdenCikOnayi(signOut)`. `ListSection`: Araçlarım (`IconCircle car brand`, `value` = araç sayısı, chevron → `Vehicles`; misafirde gizli) · Tercihler (`IconCircle slider neutral`, → `Preferences`) · Hesap Ayarları (`IconCircle gear neutral`, → `Settings`; misafirde gizli). `ListSection`: Destek (`envelope`) · KVKK Aydınlatma · Gizlilik Sözleşmesi · Kullanım Koşulları · Google Maps şartları (`doc`/`shield`, `yasalMetniAc`). `ListSection`: "Çıkış yap" `destructive` (onay `Alert`) / misafirde "Misafir hesabını sil" `destructive`. Sağ üstte `CircleButton close`.
- [ ] **Step 2: `PreferencesScreen`** — `SheetHeader large` "Tercihler"; Harita: "Harita modu" `value` (→ `MapModes`), "Trafik" anahtarı (RN `Switch`, `trackColor.true = colors.brand`, sarmalayan `ListRow`); İstasyonlar: "Özel istasyonları göster" anahtarı, "Filtreler" chevron → `StationFilters`; Araç: varsayılan araç `value` (→ `Vehicles`, misafirde gizli).
- [ ] **Step 3: `MapModesScreen`** — ortalı `type.headline` "Harita Modları" + ✕; üç karo (`PressableScale feedback="toggle"`): `Image` 96×96 `radius.md` + etiket; seçili 3 pt `brand` çerçeve; altında `ListSection` "Trafik" anahtarı; dipte `type.footnote` "Harita verileri © Google". Görseller: temanın renkleriyle çizilmiş basit önizlemeler (standart: krem zemin + beyaz yollar + mavi su; uydu: yeşil-kahve dokulu; hibrit: uydu + beyaz yollar) — `assets/map-modes/*.png` @3x 288×288, tasarım aracında ya da `scripts/` altında tek seferlik `sharp` ile üretme YOK: elle hazırlanmış PNG commit'lenir.
- [ ] **Step 4: `StationFiltersScreen`** — `SheetHeader large` "Filtreler" + sağ üstte "Sıfırla" metin tuşu; Şarj tipi: HPC/DC/AC `ListRow checked` (çoklu, `toggleTier`); En düşük güç: yatay `Chip`'ler Tümü/22/50/100/150/250 kW (`setMinPowerKw`); Erişim: "Özel istasyonları göster" anahtarı; Araç: "Yalnız aracıma uygun" anahtarı (araç yoksa pasif + "Araç ekle" bağlantısı). Değişiklikler anında mağazaya (harita arkada güncellenir).
- [ ] **Step 5: `StationListPanel`** — `SheetHeader large` "İstasyonlar" + ✕; çip satırı: `Chip icon="filter"` (aktif filtre sayısı etiketi) → `StationFilters`; `Chip menu` konum ("Yakınımda" / "İl · İlçe") → mevcut `ProvincePicker` modalı; `Chip menu` sıralama → `ActionSheetIOS` (v1 `SIRALAMA_SECENEKLERI` altı seçenek); liste `BottomSheetFlatList` + `ListRow` (IconCircle, ad, "mesafe · kW · operatör", `trailing` fiyat varsa `type.data`); v1 `StationsScreen`'in süzme/sıralama/`priceValue` mantığı **aynen** (yerel filtreler yerine `passesStationFilters`); satıra dokun → `push station` + `focusCoords`. TomTom atfı dipte.
- [ ] **Step 6: `CategoryPanel`** — `SheetHeader large` kategori adı ("Hızlı şarj (DC)") + ✕; çipler: filtre + sıralama; liste = `useMapStations` öğelerindeki istasyonlar değil, kategoriye uyan en yakın 50 (`center` ya da `coords` merkezli, yüklü illerden) — harita `StationLayer`'a `category` geçer; panel kapanınca kategori kalkar.
- [ ] **Step 7: `RouteStationsPanel`** — v1 `RouteStationList` mantığı (arama, sıralama, tip/güç filtresi paneli) Apple liste diliyle; satırda "Durağa ekle" `CircleButton plusCircle` (eklenmişse `checkmark` pasif).
- [ ] **Step 8: Kayıtlar** — `RootNavigator`'a `Account`, `Preferences`, `MapModes`, `StationFilters`, `Vehicles` (A6), `Settings`, `VehicleForm`.
- [ ] **Step 9: Dört kapı + purity + simülatör:** avatar → hesap sayfası (misafir + hesaplı iki tur), tercihler, harita modu uydu → harita değişir, uygulamayı kapat-aç → tercih kalıcı (A4 sonrası), filtre DC → harita + listeler süzülür, liste panelinde il seç/sırala. Ekran görüntüleri.
- [ ] **Step 10: Commit + push** — `feat(hesap): Apple hesap sayfası, tercihler, filtreler, harita modları ve liste panelleri`.

### Task B9: Dokunma geri bildirimi zorunluluğu (ESLint) + tarama

**Files:**
- Modify: `eslint.config.js`, dokunulabilen öğe içeren tüm `src/screens/**`, `src/components/**` dosyaları (kalanlar)

- [ ] **Step 1: Kural ekle** — `eslint.config.js`'e:

```js
  {
    files: ['src/screens/**/*.{ts,tsx}', 'src/components/**/*.{ts,tsx}'],
    ignores: ['src/components/PressableScale.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: [
                'Pressable',
                'TouchableOpacity',
                'TouchableHighlight',
                'TouchableWithoutFeedback',
              ],
              message:
                'V2: dokunulabilen her öğe @/components/PressableScale kullanır (animasyon + haptic, spec K8).',
            },
          ],
        },
      ],
    },
  },
```

- [ ] **Step 2: `npm run lint`** → ihlal listesini al; her dosyada `Pressable` → `PressableScale` (uygun `feedback`), `style` fonksiyonlarını (`({ pressed }) => …`) statik stile çevir (basılı görünüm artık ölçek/opaklık).
- [ ] **Step 3: Mirza'nın A5/A6 dosyalarında ihlal varsa** — `main`'den geldiyse düzelt ve commit mesajında belirt (kararlar.md sahiplik notu B10'da).
- [ ] **Step 4: Dört kapı → PASS. Simülatör:** rastgele 20 dokunulabilir öğede basma animasyonu görünür.
- [ ] **Step 5: Commit + push** — `chore(lint): dokunulabilen her öğe PressableScale — ESLint zorunluluğu`.

### Task B10: Temizlik, kabul turu, belgeler, `main`

**Files:**
- Delete: `src/navigation/TabNavigator.tsx`, `src/screens/MapScreen.tsx`, `RouteScreen.tsx`, `StationsScreen.tsx`, `ProfileScreen.tsx`, `src/components/BottomDrawer.tsx`, `RoutePlanSheet.tsx`, `DestinationBar.tsx`, `MapControls.tsx`, `ScreenPlaceholder.tsx`, `Sheet.tsx`, `StationPin.tsx` (+ `index.ts` export'ları); `src/theme/index.ts` → `TAB_BAR_KAPLAMA`
- Modify: `kararlar.md`, `docs/sim-kabul-testleri.md`, `CLAUDE.md` (sekme/ekran tarifleri), `README.md` (varsa ekran listesi)

- [ ] **Step 1: `git merge main`** — A1–A6 gerçek gövdeleri al; çakışma yalnız `RootNavigator` kayıtlarında beklenir.
- [ ] **Step 2: Silmeden önce tüketici kontrolü** — her dosya için `grep -rn "<Ad>" src tests` boş olmalı; boş değilse önce tüketiciyi taşı.
- [ ] **Step 3: Sil + dört kapı** → PASS.
- [ ] **Step 4: Kabul turu** — `docs/sim-kabul-testleri.md`'ye "V2" bölümü ekle ve koş (temiz kurulum, `npm run sim:tr`): 1) ilk açılış kapsül + kontroller, 2) üç basamak sürükleme + fırlatma, 3) harita sürükleyince kapsül, 4) birleşik arama iki bölüm + ikonlar, 5) istasyon kartı tüm bölümler, 6) yer kartı → yol tarifi, 7) alternatif seçimi + balonlar, 8) durak ekle/kaldır/takas, 9) Başlat → sürüş ekranı (A5) → Bitir, 10) Türkiye → il balonu → küme → tek pin, 11) kümeye dokunma açılımı, 12) Hızlı Bul kategorileri, 13) filtreler harita + liste, 14) harita modları + kalıcılık, 15) hesap sayfası misafir/hesaplı, 16) araç ekle/düzenle (A6), 17) puan ver + şikâyet menüsü, 18) konum izni reddi, 19) internet kapalı durum çipi, 20) her dokunuşta basma animasyonu. Her senaryo ekran görüntüsü `docs/evidence/v2/`.
- [ ] **Step 5: Belgeler** — `kararlar.md` V2 bölümüne "Biten" tablosu (commit'ler), bulunan tuzaklar, sahiplik notları; `CLAUDE.md` "Bu projeye özgü tuzaklar"da sekme/`TAB_BAR_KAPLAMA`/`BottomDrawer` anlatımlarını v2'ye güncelle (MapSheet, `PressableScale` zorunluluğu, `.get()/.set()`, `GlassView` opaklık tuzağı).
- [ ] **Step 6: Gerçek cihaz** — Release derlemesi en güncel iOS'lu iPhone'da açılır (iOS 27 kuralı; native paketler eklendi). Mirza'nın cihazı ya da Selim'in telefonu.
- [ ] **Step 7: Commit, push, `main`'e birleştir**

```bash
git commit -m "chore(v2): eski sekmeli ekranları ve bileşenleri kaldır, kabul turu ve belgeler"
git push
git switch main && git pull --ff-only
git merge --no-ff selim/v2-arayuz -m "merge: selim/v2-arayuz dalını main'e al"
git push origin main
```

---

## Spec kapsama kontrolü

| Spec bölümü | Görev |
| --- | --- |
| K1 Google zemini + Apple paleti | Global Constraints, B7 Step 6 |
| K2 gorhom + reanimated | P0.1, B3, A5 |
| K3 yerel cam / SF Symbols / haptic | P0.1, B1 |
| K4 tek ekran + formSheet + panel yığını | P0.2 (rota tipleri), B2, B3 |
| K5 sayfa ölçüleri, kontroller, durum çipi, pusula | P0.3, B1 `SheetBackground`, B3 |
| K6 birleşik arama | P0.2, A3, B4 |
| K7 kümeleme + il özeti + görünüm | P0.2, A1, A2, B7 |
| K8 dokunma geri bildirimi + hareket | B1 `PressableScale`, B3 panel geçişleri, B9 |
| K9 tema v2 | P0.3 |
| K10 ortak bileşenler | B1 |
| `home` paneli | B4 |
| `station` / `place` | B5 |
| `directions` + korunan davranışlar | B6 |
| `stationList` / `category` / `routeStations` | B8 |
| Modal sayfalar | A6, B5 (RateStation), B8 |
| `Navigation` sürüş | A5 |
| Veri sözleşmeleri + Firestore | P0.2, A2 |
| Hata/boş durumlar | B3 (çip), B4, B6, B8 |
| Test ve doğrulama | her görev + B10 |
