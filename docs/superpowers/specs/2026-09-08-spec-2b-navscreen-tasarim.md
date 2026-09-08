# Spec 2B — NavScreen (sessiz canlı rehber + takip kamerası) — Tasarım

**Bağlam:** "Tam sürüş asistanı" hedefinin artımlarından ikincisi.

- **Spec 2A (bitti, `main`'de)** — rota planlama ekranı yeniden düzeni + rota
  geometrisinin OSRM `/route`'a taşınması (`Route.steps` dahil).
  `docs/superpowers/specs/2026-09-08-spec-2a-rota-ekrani-osrm-tasarim.md`
- **Spec 2B (bu belge)** — ayrı tam ekran `NavScreen`: yöne dönen takip
  kamerası, mint manevra banner'ı, alt bar (kalan/varış + Çıkış), çekmeceden
  canlı rota-üstü istasyon (önümdekiler, 30 sn), "Vardınız", çıkış onayı.
  **Rotadan sapınca yalnız uyarır — yeniden hesaplama YOK.**
- **Spec 2C (sonra)** — rotadan sapınca sessiz yeniden hesaplama (reroute).

Genel karar `kararlar.md` → "Rota-üzeri istasyon + canlı yol tarifi — routing
sağlayıcı (2026-09-08)". Spec 1 `projectOntoPolyline`'ı, Spec 2A `Route.steps`'i
verdi; bu belge ikisini de tüketir.

## 1. Kapsam

**İçinde:**

- `NavScreen` — `RootStack`'e yeni tam ekran giriş (`StationDetail` gibi).
  Parametre: `{ route: Route }` (RouteScreen'de o an **seçili olan** rota;
  NavScreen yeniden hesaplamaz).
- `RootStack` kaydı (`Navigation` ekranı, `headerShown: false`) +
  `RootStackParamList` tipi.
- `RoutePlanSheet` → "Rotayı Başlat" aktifleşir:
  `navigation.navigate('Navigation', { route: selected })`.
- **Yöne dönen takip kamerası** — kamera `snapped` konumu izler, `heading`'e
  döner (baş hep yukarı), sabit `pitch` + biraz uzak `zoom`, puck alt üçte
  birde. Kullanıcı elle kaydırınca takip durur; **ortala** butonu geri
  kilitler.
- **Manevra banner'ı** (üstte, mint) — manevra tipine göre ok ikonu + büyük
  dönülecek sokak adı + küçük `"300 m sonra sağa"` (`< 30 m` → `"Şimdi
  sağa"`).
- **Alt bar** (`BottomDrawer` yeniden kullanım) — kapalı: `formatDuration
  (remainingSeconds)` + `"${formatDistance(remainingMeters)} · varış HH:MM"` +
  kırmızı **Çıkış**. Açık: rota-üstü istasyonlar (**önümdekiler**, yakın→uzak,
  30 sn tazeleme; çekmece kapalıyken durur) + OSM/OSRM atfı.
- **Off-route uyarısı** (yeniden hesaplama YOK) — dik mesafe `> 50 m` ~5 sn →
  banner "Rotadan çıktın — rotaya dön" (`colors.danger` tonu), manevra
  dondurulur, kamera puck'ı izlemeye devam. `< 30 m` → geri döner.
- **Varış** — hedefe `< 40 m` veya `arrive` adımı geçilince → "Vardınız" +
  **[Bitir]** (`goBack()`). Otomatik dönüş yok.
- **Çıkış** — kırmızı buton → mini onay sayfası ("Navigasyonu bitir?" +
  [Bitir] [Vazgeç]).
- `expo-keep-awake` (`npx expo install`) — `useKeepAwake()` NavScreen'de.
- `location.ts` + `useLocation` → `heading` + `speed` alanlarını yüzeye çıkar.
- Yeni: `src/types/nav.ts` (`NavGuide`, `NextManeuver`), `src/utils/navGuide.ts`
  (saf hesap), `src/hooks/useNavGuide.ts`, `src/components/ManeuverBanner.tsx`.

**Dışında:**

- Sessiz reroute (Spec 2C).
- Şerit/çıkış rehberi ("34. çıkış için sağa kal"), hıza göre kamera zoom,
  canlı trafik.
- Arka plan konumu / sürekli bildirim — NavScreen yalnız ön planda; uygulama
  arka plana alınınca konum akışı durur (`useLocation` davranışı), öne
  gelince sürer.
- Sesli/titreşimli yönlendirme — "sessiz" birebir sessiz.
- Uygulama geneli görsel inceltme (ayrı iş). NavScreen mevcut `theme`
  ölçeklerini kullanır.
- Haritanın MapLibre'ye taşınması (kalıcı olarak ertelendi).

**Ön koşul:** Spec 2A **A1** (`computeRoutes` → OSRM `/route` + `steps`)
`main`'de olmalı. A1 yoksa 2B uygulaması başlayabilir (Phase 0 + Track B,
`steps: []` yedeğiyle) ama uçtan uca test A1'i bekler. `steps` boşsa NavScreen
yine çalışır: banner render edilmez, alt bar `"Hedefe ${km} · ${dk}"` gösterir,
kamera + off-route + varış çalışır.

## 2. Mimari birimler & sahiplik

| Birim | Sorumluluk | Kim |
| --- | --- | --- |
| `src/types/nav.ts` | **YENİ** — `NavPhase`, `NextManeuver`, `NavGuide` | Mirza (Phase 0) |
| `src/utils/navGuide.ts` | **YENİ** — saf hesap (`routeMetrics`, `progressOnRoute`, `nextManeuver`, `remaining`, `isOffRoute`, `aheadStations`) | Selim (Phase 0) |
| `tests/navGuide.test.ts` | **YENİ** | Selim (Phase 0) |
| `package.json` + `ios/`/`android/` pod | `npx expo install expo-keep-awake` | ortak (Phase 0, küçük commit) |
| `src/services/location.ts` + `src/hooks/useLocation.ts` | `heading` + `speed` alanları | Mirza (Track A) |
| `src/hooks/useNavGuide.ts` | **YENİ** — `(route, connectorTypes?, stationsActive) → NavGuide` | Mirza (Track A) |
| `tests/useNavGuide.test.ts` | **YENİ** | Mirza (Track A) |
| `src/screens/NavScreen.tsx` | **YENİ** — harita + kamera + banner + alt bar + çıkış + varış + keep-awake | Selim (Track B) |
| `src/components/ManeuverBanner.tsx` | **YENİ** | Selim (Track B) |
| `src/components/index.ts` | `ManeuverBanner` export | Selim (Track B) |
| `src/navigation/types.ts` + `RootNavigator.tsx` | `Navigation: { route: Route }` kaydı | Selim (Track B) |
| `src/components/RoutePlanSheet.tsx` | "Rotayı Başlat" `onStart` prop'u + aktifleşme | Selim (Track B) |
| `src/screens/RouteScreen.tsx` | `RoutePlanSheet`'e `onStart` bağla (`navigation.navigate('Navigation', ...)`) | Selim (Track B) |
| `src/components/MapControls.tsx` | yeniden kullanım (ortala = takibe geri kilitle) | — |

- Phase 0 merge edilmeden A/B başlamaz; sonrası paralel, çakışmasız (Spec 1/2A
  deseni).
- **Track A ↔ B teması:** `NavGuide` sözleşmesi + `navGuide.ts` (Phase 0).
  Sonrası A = konum servisi + `useNavGuide` hook; B = ekran + bileşenler +
  navigasyon + `RoutePlanSheet`/`RouteScreen` teli.

## 3. NavScreen davranışı

### 3.1 Giriş / çıkış

- Giriş: `RoutePlanSheet` "Rotayı Başlat" → `navigation.navigate('Navigation',
  { route: selected })`. `Route` düz veri; `Station` gibi navigasyon
  parametresi olarak taşınabilir (`nav/types.ts` yorumundaki gerekçe).
- Mount: `useKeepAwake()`; `useNavGuide(route, defaultVehicle?.connectorTypes,
  cekmeceAcik)`.
- Çıkış: kırmızı **Çıkış** → mini onay. `BottomDrawer` DEĞİL — tam ekran
  `position: absolute` bir overlay `View` (yarı saydam zemin + merkezde kart:
  "Navigasyonu bitir?" + [Bitir] [Vazgeç]). [Bitir] → `navigation.goBack()`.
  [Vazgeç] → overlay kapanır.

### 3.2 Harita + kamera

- `MapView` tam ekran, `PROVIDER_GOOGLE`, `showsUserLocation`,
  `showsMyLocationButton={false}`, `toolbarEnabled={false}`,
  `pitchEnabled` `rotateEnabled` `scrollEnabled` `zoomEnabled` hepsi `true`
  (kullanıcı istediğinde oynayabilsin).
- `initialCamera={{ center: route.points[0], heading: 0, pitch: NAV_PITCH,
  zoom: NAV_ZOOM }}`.
- Her `guide` güncellemesinde (takip kilidi açıkken):
  `mapRef.current?.animateCamera({ center: guide.snapped, heading:
  guide.heading, pitch: NAV_PITCH, zoom: NAV_ZOOM }, { duration: 700 })`.
- `mapPadding={{ top: 0, bottom: Math.round(height * 0.55), left: 0, right: 0
  }}` — puck alt üçte birde, önü görünür.
- `onPanDrag` → `takipKilidi = false` (kamera artık kullanıcıda). **ortala**
  butonu → `takipKilidi = true` + hemen `animateCamera`.
- `MapControls` sağda (`onRecenter` = ortala, `onZoomIn/Out` = kamera zoom ±1).
- Rota çizgisi: `<Polyline coordinates={route.points} strokeColor={colors.brand}
  strokeWidth={6} />`. Geçilen kısmı soluklaştırmak 2B kapsamı DIŞI (basit
  tek çizgi).

### 3.3 Manevra banner'ı (`ManeuverBanner`)

- `guide.phase === 'guiding'` ve `guide.nextManeuver` varsa render.
- Sol: `maneuverIcon(type, modifier)` → `MaterialCommunityIcons` adı
  (`turn-right`, `turn-left`, `turn-slight-right`, `turn-slight-left`,
  `turn-sharp-right`, `turn-sharp-left`, `arrow-u-left-top` (uturn),
  `arrow-up` (straight/continue/merge), `arrow-top-right` (on ramp/fork sağ),
  `arrow-top-left` (fork sol), `flag-checkered` (arrive) — eşleme tablosu
  `ManeuverBanner.tsx` içinde, bilinmeyen → `arrow-up`).
- Büyük: `nextManeuver.streetName || 'Düz devam'`.
- Küçük: `guide.nextManeuver.distanceMeters < MANEUVER_NOW_M
  ? 'Şimdi ' + yonMetni(modifier)
  : formatDistance(distanceMeters) + ' sonra ' + yonMetni(modifier)`.
  `yonMetni`: `left→'sola'`, `right→'sağa'`, `slight left→'hafif sola'`,
  `sharp right→'keskin sağa'`, `uturn→'geri dön'`, `straight/undefined→'düz'`.
- `guide.phase === 'offRoute'` → banner `colors.danger` tonlu, ikon
  `alert-circle-outline`, büyük "Rotadan çıktın", küçük "Rotaya geri dön".
- `guide.phase === 'arrived'` → banner yerine "Vardınız" kartı + [Bitir].
- `nextManeuver === null` ve `phase === 'guiding'` (`steps` boş) → banner hiç
  render edilmez.

### 3.4 Alt bar

- `BottomDrawer` (Spec 2A `RoutePlanSheet` gibi sarmalı).
- Kapalı (`peekLabel=""`, `children` üstü görünür):
  - Büyük: `formatDuration(guide.remainingSeconds)`.
  - Küçük: `${formatDistance(guide.remainingMeters)} · varış ${HH:MM}`
    (`guide.eta`).
  - Kırmızı **Çıkış** butonu (`colors.danger`).
- Açık (yukarı çek):
  - `guide.stationsAhead` → `StationListItem` listesi (Spec 1 deseni;
    `detourLabel = formatDetourLabel(item.detour)`, `connectorFit`,
    `onOpenDetail` → `navigation.navigate('StationDetail', ...)`).
  - Boşsa "Rotanın kalanında istasyon yok." / yükleniyorsa göstergesi.
  - Altında "Sapma süreleri: © OpenStreetMap katkıcıları · OSRM".
- Çekmece açık/kapalı durumu `useNavGuide`'a `stationsActive` olarak geçer;
  `false` iken 30 sn tazeleme koşmaz (boşa OSRM `/table` yok).

### 3.5 Kenar durumlar

- Konum izni yok / akış durdu (`useLocation().coords == null` uzun süre) →
  NavScreen "Konum gerekli" kartı + [Bitir]. İzin akışı `useLocation`'da;
  NavScreen yalnız durumu gösterir.
- `route.points.length < 2` → NavScreen açılır açılmaz [Bitir]'e düşer
  (savunma; normalde olmaz).
- Uygulama arka plan → konum akışı durur, banner/kamera son değerde kalır;
  öne gelince sürer.

## 4. `NavGuide` sözleşmesi

### 4.1 `src/types/nav.ts` (Mirza, Phase 0)

```ts
import type { Coords } from '@/types/location';
import type { RouteStation } from '@/types/route';

export type NavPhase = 'guiding' | 'offRoute' | 'arrived';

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

`src/types/index.ts` → `export type { NavGuide, NavPhase, NextManeuver } from
'@/types/nav';`.

### 4.2 `src/utils/navGuide.ts` (Selim, Phase 0)

Saf; ağ/GPS yok. `@/utils/geo`'dan `projectOntoPolyline`, `cumulativeAlong`,
`distanceMeters` yeniden kullanır.

```ts
export interface RouteMetrics {
  /** Rota köşelerinin kümülatif mesafeleri (`cumulativeAlong`). */
  cumulative: number[];
  totalMeters: number;
  /** Her adımın rota başından BİTİŞİNE kadarki kümülatif mesafesi. */
  stepEndMeters: number[];
}

/** Bir kez hesapla, her konum güncellemesinde yeniden kullan. */
export function routeMetrics(route: Route): RouteMetrics;

/** Konumun rota üzerindeki ilerlemesi + dik mesafesi + snap. */
export function progressOnRoute(
  route: Route,
  coords: Coords,
  m: RouteMetrics,
): { progressMeters: number; perpendicularMeters: number; snapped: Coords };

/**
 * Verili ilerlemede sıradaki manevra.
 *
 * İçinde bulunulan adım `i` = en küçük `stepEndMeters[i] > progressMeters`.
 * Sıradaki manevra `steps[i + 1].maneuver` (OSRM'de manevra adımın
 * BAŞINDA; `steps[i]` bitince `steps[i+1]`'e giriliyor). Kalan mesafe =
 * `stepEndMeters[i] - progressMeters`. `steps` boş ya da `i + 1` yoksa
 * (son `arrive` adımı) → `null`.
 */
export function nextManeuver(
  route: Route,
  progressMeters: number,
  m: RouteMetrics,
): NextManeuver | null;

/**
 * Kalan m = `totalMeters - progressMeters` (0'a kırpılı).
 * Kalan sn = `i`'den sonraki adım sürelerinin toplamı + adım `i`'nin kalan
 * oranı × `steps[i].durationSeconds`. `steps` boşsa
 * `route.durationSeconds * (1 - progressMeters / totalMeters)`.
 */
export function remaining(
  route: Route,
  progressMeters: number,
  m: RouteMetrics,
): { meters: number; seconds: number };

/** Histerezis: `wasOff` ise `perp > OFFROUTE_EXIT_M`, değilse `perp > OFFROUTE_ENTER_M`. */
export function isOffRoute(perpendicularMeters: number, wasOff: boolean): boolean;

/** `findStationsAlongRoute` çıktısını ilerideye süz + rota boyunca sırala. */
export function aheadStations(all: RouteStation[], progressMeters: number): RouteStation[];
```

### 4.3 `src/hooks/useNavGuide.ts` (Mirza, Track A)

`(route: Route, connectorTypes: ConnectorType[] | undefined, stationsActive:
boolean): NavGuide`.

- `useLocation()` (heading+speed'li) `coords`/`heading` akışına abone.
- `routeMetrics(route)` bir kez (`useMemo`).
- Her `coords` değişiminde: `progressOnRoute` → `nextManeuver` + `remaining`;
  `isOffRoute` sönümlemesi (`OFFROUTE_DEBOUNCE_MS` ya da 3 ardışık okuma).
- `phase` önceliği: **`arrived` > `offRoute` > `guiding`**.
  - `arrived` = `distanceMeters(coords, route.points[son]) < ARRIVE_M` **veya**
    `progressMeters >= totalMeters - ARRIVE_M`. Bir kez `arrived` olunca
    kilitlenir (geri dönmez).
  - `offRoute` = sönümlenmiş `isOffRoute` `true`.
- `heading`: GPS `heading` geçerliyse (>= 0) onu; değilse son bilineni; hiç
  yoksa ardışık iki `snapped` noktadan hesapla; yoksa 0.
- `eta = new Date(Date.now() + remainingSeconds * 1000)`.
- `stationsAhead`: `stationsActive` iken `STATIONS_REFRESH_MS`'de bir
  `findStationsAlongRoute(route, { connectorTypes })` → `aheadStations(...,
  progressMeters)`. `stationsActive=false` → interval durur, `stationsAhead`
  son değerinde kalır (ya da `[]`).
- Yarış koruması: `findStationsAlongRoute` yavaş dönerse ve bu sırada
  NavScreen kapandıysa `setState` yapma (mevcut hook deseni: `active` bayrağı).

### 4.4 `src/services/location.ts` + `src/hooks/useLocation.ts` (Mirza, Track A)

- `expo-location` `LocationObject.coords` zaten `heading` (derece, geçersizse
  `-1`) ve `speed` (m/s) içeriyor; `location.ts` şu an atıyor.
- `watchCoords` / `useLocation` bir `coords` yerine `{ ...Coords, heading?:
  number, speed?: number }` (ya da ayrı `heading`/`speed` alanları) yüzeye
  çıkarır. Mevcut tüketiciler (`useLiveLocation`, `MapScreen`, `RouteScreen`)
  yalnız `latitude`/`longitude` kullandığı için geriye dönük uyumlu kalmalı —
  ek alanlar opsiyonel.

### 4.5 Sabitler

| Sabit | Değer | Yer |
| --- | --- | --- |
| `NAV_ZOOM` | ~16 | `NavScreen.tsx` |
| `NAV_PITCH` | 45 | `NavScreen.tsx` |
| `OFFROUTE_ENTER_M` | 50 | `navGuide.ts` |
| `OFFROUTE_EXIT_M` | 30 | `navGuide.ts` |
| `OFFROUTE_DEBOUNCE_MS` | 5000 | `useNavGuide.ts` |
| `ARRIVE_M` | 40 | `useNavGuide.ts` |
| `MANEUVER_NOW_M` | 30 | `ManeuverBanner.tsx` |
| `STATIONS_REFRESH_MS` | 30000 | `useNavGuide.ts` |

## 5. Test stratejisi

- **`tests/navGuide.test.ts`** (Selim, Phase 0) — saf fonksiyonlar:
  - `routeMetrics`: `stepEndMeters` artan, sonuncu ≈ `totalMeters`.
  - `nextManeuver`: 3 adımlı sahte rotada ilk/orta/son ilerlemede doğru adım
    + kalan mesafe; `steps: []` → `null`; son adımda → `null`.
  - `remaining`: başta ≈ tüm rota; ortada yarıya yakın; `steps: []` yolu.
  - `isOffRoute`: histerezis (45→false, 55→true, sonra 40→hâlâ true, 25→false).
  - `aheadStations`: `progressMeters` altındakiler düşer, kalan sıralı.
- **`tests/useNavGuide.test.ts`** (Mirza, Track A) — mock `useLocation` +
  mock `findStationsAlongRoute`:
  - konum akışı → `phase`/`nextManeuver`/`remaining` güncelleniyor.
  - off-route sönümleme: tek okuma sapması `phase`'i değiştirmez; sürekli
    sapma `offRoute`'a geçirir.
  - `arrived`: hedefe yakın konum → `phase: 'arrived'`, `nextManeuver: null`.
  - `stationsActive=false` → `findStationsAlongRoute` çağrılmaz.
  - NavScreen kapanınca (`unmount`) geç dönen istasyon sonucu `setState`
    yapmaz.
- **Ekran/bileşen** — RN ekran testi yok (Spec 1/2A deseni). Görsel + davranış
  simülatörde (bir insan/ajan adımı): rota kur → Rotayı Başlat → NavScreen'de
  banner sokak + "X m sonra sağa", kamera yöne dönüyor, alt bar kalan/varış,
  çekmeceyi çek → önümüzdeki istasyonlar, Çıkış → onay → geri, (simülatörde
  konumu rota üzerinde ilerleterek) manevra/varış geçişleri. Simülatörde
  `heading` sahte olabilir — `xcrun simctl location` ile rota noktaları
  sırayla verilerek denenir.
- **Dört kapı** her görevde temiz: `typecheck`, `lint`, `format:check`, `test`.

## 6. Küresel kısıtlar (Spec 1/2A'dan devralınan)

- Sürüm yükseltme YOK. Tek yeni bağımlılık: `expo-keep-awake`, **`npx expo
  install` ile** (Expo SDK 57 paketi; `npm install @latest` DEĞİL). Çekmece
  hâlâ elle (`BottomDrawer`).
- Ortam değişkeni `process.env.EXPO_PUBLIC_X` birebir; tek yer `env.ts`.
- `.env` commit'lenmez.
- Ekran/bileşen dosyalarına hex YOK; `src/theme` token'ları. Banner
  `colors.brand` zemin + `colors.onInk`; Çıkış `colors.danger`.
- Commit mesajı Türkçe, `Co-Authored-By: Claude` YOK.
- İş başına branch (`selim/<konu>`, `mirza/<konu>`); `main`'de çalışılmaz.
- GERÇEK OSRM / harici API çağrısı YAPILMAZ; testler mock. Uçtan uca
  simülatör doğrulaması ayrı adım.
- Ekranlar dış servisleri doğrudan çağırmaz: `expo-location` yalnız
  `src/services/location.ts`; NavScreen konumu `useLocation`/`useNavGuide`
  üzerinden alır.
