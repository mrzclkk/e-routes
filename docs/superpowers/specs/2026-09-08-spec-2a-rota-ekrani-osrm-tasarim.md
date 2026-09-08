# Spec 2A — Rota ekranı yeniden düzeni + OSRM `/route` geçişi — Tasarım

**Bağlam:** Kullanıcı uygulama içi sessiz canlı rehber istiyor. İş "tam sürüş
asistanı" hedefiyle artımlara bölündü:

- **Spec 2A (bu belge)** — rota planlama ekranını Google Maps düzenine
  yaklaştır + rota geometrisini Google Directions'tan self-host **OSRM
  `/route`**'a taşı (dönüş adımları `steps` dahil, henüz kullanılmıyor).
- **Spec 2B (sonra)** — ayrı tam ekran `NavScreen`: takip kamerası, manevra
  banner'ı, çıkış, çekmeceden canlı rota-üstü istasyon.
- **Spec 2C (sonra)** — rotadan sapınca sessiz yeniden hesaplama (reroute).

Genel routing-sağlayıcı kararı `kararlar.md` → "Rota-üzeri istasyon + canlı
yol tarifi — routing sağlayıcı (2026-09-08)". Spec 1
(`docs/superpowers/specs/2026-09-08-akilli-rota-uzeri-istasyon-tasarim.md`)
`/table`'ı zaten OSRM'ye taşıdı; bu belge `/route`'u taşıyor.

## 1. Kapsam

**İçinde:**

- `computeRoutes` gövdesinin OSRM `/route`'a geçişi. İmza değişmez
  (`(origin, destination) => Promise<Route[]>`). `alternatives`, `steps`,
  tam geometri. Google'a özgü kod (alan maskesi, `X-Goog-*` başlıklar,
  `"1234s"` süre ayrıştırıcı) silinir.
- `Route` tipine `steps: RouteStep[]` + yeni `RouteStep` tipi. 2A'da hiçbir
  yer okumaz; servis doldurur, 2B tüketir.
- `EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY` `env.ts` + `.env.example`'dan
  kalkar. Google Maps SDK anahtarları (`GOOGLE_MAPS_API_KEY_*`) kalır —
  harita hâlâ Google.
- Rota ekranı yeniden düzeni:
  - Tek hedef arama kutusu ("Burada arayın"); "Nereden?" kalıcı alanı
    kalkar.
  - Rota seçilince üstte `DestinationBar`: "Konumunuz" satırı (dokun →
    başlangıç araması) + hedef satırı + yer değiştir.
  - Haritada seçili rota dolu, alternatifler soluk çizgi, dokununca seçilir.
  - Yeni `RoutePlanSheet` (2 kademeli, elle sürüklenir): kapalı = özet +
    `[Rotayı Başlat] [Google Maps] [Apple Maps]`; açık = + alternatif rota
    listesi.
  - `MapControls` (sağda): ortala / yakınlaştır (+) / uzaklaştır (−).
  - `Harita ⇆ İstasyonlar` yüzen toggle (rota varken); İstasyonlar = Spec
    1'in `RouteStationList`'i.
  - Pin kuralı: hedef yokken bölge pinleri (`useAreaStations`); rota varken
    yalnız koridor pinleri (`useRouteStations`).
  - Tek OSM/OSRM atfı, Spec 1 B3'ün eklediği satırın yerine (§3.1).

**Dışında:**

- `NavScreen` ve canlı sürüş (Spec 2B). "Rotayı Başlat" 2A'da **devre dışı
  görünümlü**; 2B bağlar.
- Sessiz reroute (Spec 2C).
- Sürüş sırasında canlı istasyon güncellemesi (Spec 2B).
- Uygulama geneli görsel inceltme — ayrı, sonraki iş. 2A mevcut `theme`
  ölçeklerini kullanır, kendi iri boyutlarını uydurmaz.
- Haritanın MapLibre'ye taşınması (kalıcı olarak ertelendi).
- `usePlaceSearch` / geocoding sağlayıcısı — değişmez.

## 2. Part 0 — OSRM `/route` geçişi

### 2.1 `src/services/routing.ts`

`computeRoutes(origin, destination)` gövdesi yeniden yazılır.

**İstek:**

```
GET {env.osrmUrl}/route/v1/driving/{lon,lat};{lon,lat}
    ?alternatives=3&overview=full&geometries=polyline&steps=true
```

- Koordinat sırası `lon,lat` (OSRM kuralı; `/table` ile aynı, `routeMatrix.ts`
  `toLonLat` deseni).
- `geometries=polyline` → precision-5 kodlanmış polyline → mevcut
  `decodePolyline` **değişmeden** çalışır. `polyline6` KULLANILMAZ.
- `overview=full` → tam çözünürlüklü rota geometrisi (haritaya çizmek +
  Spec 1 koridor hesabı için).
- `alternatives=3` → OSRM en fazla 3 aday döndürür, garanti etmez. Kısa
  mesafede çoğu zaman tek rota — "Bu mesafe için tek sürülebilir rota
  bulundu." notu korunur.
- `steps=true` → `routes[].legs[].steps[]` dolu gelir.
- Anahtar yok (OSRM açık; `kararlar.md` ön koşulu — patron lansmandan önce
  rate-limit koyacak).

**Yanıt eşlemesi** (`routes[]` → `Route[]`):

| OSRM alanı | `Route` alanı |
| --- | --- |
| `geometry` (kodlanmış polyline) | `encodedPolyline` + `decodePolyline(...)` → `points` |
| `distance` (metre, ondalıklı) | `distanceMeters` (yuvarlanmaz — mevcut davranışla aynı) |
| `duration` (saniye, ondalıklı) | `durationSeconds` |
| `legs` içindeki tüm `steps` düzleştirilir | `steps: RouteStep[]` |

- `id: route-${index}`.
- Sıralama: `durationSeconds` artan (mevcut davranış; OSRM ilk sırayı en
  hızlı vermeyebilir).
- Geometrisi çözülemeyen (`decodePolyline` fırlatır) veya `< 2` noktalı
  rota atlanır. Hiç geçerli rota kalmazsa `UserError` fırlatılır.

**Hata eşlemesi** — `routingErrorMessage` OSRM'e göre yeniden yazılır:

| Durum | Mesaj |
| --- | --- |
| `body.code === 'NoRoute'` | "Bu iki nokta arasında sürülebilir bir rota bulunamadı." |
| `body.code === 'NoSegment'` / `'NoTrip'` | "Başlangıç veya varış noktası bir yola oturmuyor. Haritadan yola daha yakın bir nokta seç." |
| `body.code === 'InvalidInput'` | "Rota isteği geçersiz. Noktaları kontrol et." |
| HTTP `!ok` (5xx / ağ) | "Rota hesaplanamadı. İnternet bağlantını kontrol edip tekrar dene." |
| `code === 'Ok'` ama `routes` boş | "Bu iki nokta arasında sürülebilir bir rota bulunamadı." |

- OSRM `NoRoute` gövdesini HTTP 200 ile döndürebilir; `response.ok`
  kontrolünden ÖNCE `body.code` bakılır.

**Silinenler:** `ENDPOINT` (Google URL), `FIELD_MASK`, `parseDuration`,
`X-Goog-Api-Key` / `X-Goog-FieldMask` başlıkları, `requireEnv(env.
googleDirectionsApiKey, ...)` çağrısı, ilgili import'lar. `stationToPlace`
**aynen kalır**.

**Dosya başı yorumu** güncellenir: neden OSRM (maliyet + ToS — `kararlar.md`
S2/S7), atıf yükümlülüğü (OSM ODbL — "© OpenStreetMap katkıcıları · OSRM"),
`geometries=polyline` seçiminin `decodePolyline` uyumu gerekçesi.

### 2.2 `src/types/route.ts`

`Route` arayüzüne alan eklenir:

```ts
export interface Route {
  id: string;
  distanceMeters: number;
  durationSeconds: number;
  points: Coords[];
  encodedPolyline: string;
  /**
   * Dönüş adımları (OSRM `steps`). Spec 2A doldurur ama kullanmaz;
   * Spec 2B (NavScreen) manevra banner'ı için tüketir.
   */
  steps: RouteStep[];
}
```

Yeni tip:

```ts
/**
 * Rota üzerinde tek bir sürüş adımı — OSRM `/route` `steps` öğesi.
 *
 * `maneuver.type` / `modifier` OSRM string sıralı değerleri: type ∈
 * {turn, new name, depart, arrive, merge, on ramp, off ramp, fork,
 *  end of road, roundabout, rotary, roundabout turn, continue, ...};
 * modifier ∈ {left, right, slight left, slight right, sharp left,
 *  sharp right, straight, uturn}. Spec 2B daraltıp ikon eşler.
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

`src/types/index.ts` → `export type { Route, RouteStep } from '@/types/route';`
(`RouteStation` satırının yanına `RouteStep`).

### 2.3 `src/config/env.ts` + `.env.example`

- `env.ts`: `googleDirectionsApiKey: process.env.EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY`
  satırı silinir. `osrmUrl` zaten var (Spec 1 A1).
- `.env.example`: `EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY=` satırı ve başlık
  yorumu silinir. `EXPO_PUBLIC_OSRM_URL` zaten var.
- `.env` (yerel, commit'siz): geliştiriciler Directions anahtarını elle
  silebilir — zorunlu değil, okunmuyor.

### 2.4 Test — `tests/routing.test.ts` yeniden yazılır

Mock `fetch`. Gerçek OSRM çağrısı YOK.

- `alternatives` sıralaması: OSRM `[{duration:400},{duration:300}]` →
  sonuç `durationSeconds` artan (`[300, 400]`), `id` `route-0`/`route-1`
  yeni sıraya göre.
- `steps` eşlemesi: iki `legs`, her birinde 2 `steps` → düzleştirilmiş 4
  elemanlı `steps`; `maneuver.location` `[lon,lat]` → `{latitude, longitude}`.
- Tam geometri: `geometry` kodlu polyline → `points.length >= 2`,
  `encodedPolyline` ham string korunur.
- `code: 'NoRoute'` (HTTP 200) → `UserError(/sürülebilir bir rota/)`.
- `code: 'NoSegment'` → `UserError(/yola oturmuyor/)`.
- HTTP 503 → `UserError(/bağlantını kontrol/)`.
- `code: 'Ok'`, `routes: []` → `UserError(/sürülebilir bir rota/)`.
- URL doğrulaması: `/route/v1/driving/29,41;32,39` (lon,lat sırası),
  `alternatives=3`, `steps=true`, `geometries=polyline`, `overview=full`
  içerir; `X-Goog` başlık YOK.
- `stationToPlace` mevcut testi korunur.

## 3. Rota ekranı yeniden düzeni

### 3.1 Durumlar

**A — hedef yok:**

- Yüzen tek arama pill'i: placeholder "Burada arayın". `usePlaceSearch`
  (hedef). Başlangıç alanı yok.
- Harita: `useAreaStations(cerceve)` bölge pinleri (bugünkü davranış).
- `MapControls` sağda (ortala / + / −).
- Çekmece yok, toggle yok. Yazınca mevcut arama-sonuç katmanı.

**B — hedef seçili, rota hesaplandı:**

- Üstte `DestinationBar` kartı:
  - Satır 1: ○ "Konumunuz" — dokun → başlangıç `SearchField`'ı açılır
    (`baslangicArama`). Kullanıcı bir yer seçtiyse adı yazar.
  - Satır 2: 📍 hedef adı.
  - ⇅ yer değiştir → başlangıç/hedef takas, yeniden hesap.
- Harita:
  - Seçili rota: dolu `colors.brand` polyline (kalınlık 6).
  - Alternatifler: soluk `colors.inkMuted`, ince (kalınlık 4), `tappable`
    → `select(id)`. Seçili olan en üstte çizilir.
  - Sadece koridor pinleri: `useRouteStations(selected).map((r) => r.station)`.
    Bölge pinleri gizli.
  - Harita üstü süre etiketi YOK (alternatifler çekmecede).
- `MapControls` sağda.
- `Harita ⇆ İstasyonlar` yüzen toggle (rota varken belirir).
- `RoutePlanSheet` (aşağıda).
- Atıf satırı: `RoutePlanSheet` içinde, buton satırının altında **tek**
  atıf — "Rota ve sapmalar: © OpenStreetMap katkıcıları · OSRM"
  (`colors.inkMuted`, `type.caption`). Bu, Spec 1 B3'ün `RouteScreen`
  `altKatman`'ına eklediği "İstasyon sapmaları: …" satırının **yerini
  alır** (o blok yeniden yazılıyor; rota geometrisi de artık OSRM olduğu
  için ibare ikisini birden kapsıyor). `RouteStationList` alt-bilgi atfı
  (Spec 1 B2) İstasyonlar görünümünde olduğu gibi kalır.

**C — İstasyonlar görünümü:**

- Toggle "İstasyonlar" → mevcut `RouteStationList` (Spec 1) tam görünüm.
- Üstte `DestinationBar` + toggle kalır; altı `RouteStationList`.
- `RouteStationList`'in kendisi değişmez (Spec 1'de yazıldı). Yalnız
  `RouteScreen` içindeki gömme yeri güncellenir (eski segmented `Gorunum`
  yerine yüzen toggle).

### 3.2 `RoutePlanSheet` (yeni bileşen)

2 kademeli, elle sürüklenen alt çekmece. **Yeni bağımlılık yok** —
`Animated.View` + `PanResponder` (`@gorhom/bottom-sheet` gibi paketler
Expo SDK 57 matrisinde değil; `kararlar.md` "sürümleri elle yükseltme"
tuzağı).

- **Kapalı kademe** (`COLLAPSED_H` ≈ 168):
  - Tutamak çubuğu.
  - Büyük süre: `formatDuration(selected.durationSeconds)` (`type.title`).
  - Alt satır: `Varış {saat} · {formatDistance(distanceMeters)} · en hızlı`
    (yalnız `id === 'route-0'` için "en hızlı"; diğerleri için ibare yok).
    Varış saati = `new Date(Date.now() + durationSeconds*1000)` → `HH:MM`.
  - Buton satırı: `[Rotayı Başlat]` `[Google Maps]` `[Apple Maps]`.
    - `Rotayı Başlat`: mevcut `Button` bileşeni, `disabled` görünümlü + küçük
      "yakında" alt ipucu. `onPress` yok. `// Spec 2B` yorumu.
    - `Google Maps` / `Apple Maps`: mevcut `MapAppButtons` bileşeni (dikey
      değil satır düzeni; `destination` = hedef koordinatı, `origin` =
      başlangıç elle seçildiyse onun koordinatı, yoksa `null`).
- **Açık kademe** (`EXPANDED_H` ≈ ekran yüksekliğinin ~%55'i):
  - Kapalı içerik + altında alternatif rota listesi. Her satır:
    `{formatDuration(r.durationSeconds)} · {formatDistance(r.distanceMeters)}`,
    seçili olan işaretli, dokun → `select(r.id)` (harita + kapalı özet
    güncellenir).
  - Tek rota varsa liste yerine "Bu mesafe için tek sürülebilir rota
    bulundu." satırı.
- Sürükleme: `PanResponder` dikey; iki kademe arasında `Animated.spring`;
  eşik geçilmezse en yakın kademeye oturur.
- **Saf yardımcı** (test edilebilir, bileşenden ayrı — `src/utils/` veya
  bileşen dosyasında `export`): `nearestDetent(currentY, velocityY,
  collapsedY, expandedY): number` — bırakma anındaki y + hıza göre hedef
  kademe y'si.

### 3.3 `DestinationBar` (yeni bileşen)

- Prop'lar: `originLabel: string` (varsayılan "Konumunuz"), `destinationLabel:
  string`, `onEditOrigin: () => void`, `onSwap: () => void`,
  `originEditing: boolean` + `originSearch` alanları (ya da `RouteScreen`
  `SearchField`'ı koşullu render eder; bileşen yalnız iki satırlık kabuğu
  çizer — Track B kararı).
- Görsel: beyaz kart, `radius.lg`, iki satır arası `colors.line` ince çizgi,
  ilk satırda ○ (küçük halka), ikincide `map-pin` (`colors.dc`).

### 3.4 `MapControls` (yeni bileşen)

- Sağ kenarda dikey yığın: **ortala**, **+**, **−**. Her biri yuvarlak beyaz
  buton (`colors.surface`, `colors.line` kenar, `radius.pill`).
- Prop'lar: `onRecenter: () => void`, `onZoomIn: () => void`,
  `onZoomOut: () => void`.
- `RouteScreen` bağlar:
  - `onRecenter`: `mapRef.current?.animateCamera({ center: coords })`
    (`useLocation().coords`; yoksa buton pasif).
  - `onZoomIn/Out`: `const cam = await mapRef.current?.getCamera();
    mapRef.current?.animateCamera({ ...cam, zoom: cam.zoom ± 1 })`.
- Mevcut RouteScreen'deki tek "beni bul" düğmesinin yerini alır.

### 3.5 `RouteScreen.tsx` yeniden düzeni

- `Gorunum = 'harita' | 'liste'` state kalır ama tetikleyici segmented pill
  yerine yüzen toggle.
- İki `usePlaceSearch` (başlangıç + hedef) kalır; başlangıç yalnız
  `DestinationBar` düzenleme modunda görünür.
- `useRoutes`, `useRouteStations(selected)`, `useAreaStations(selected ?
  null : cerceve)`, `useLocation` — hepsi aynı.
- `MapView`: alternatif `Polyline`'lar (soluk, `tappable`) + seçili
  `Polyline` (mint) + koşullu pin kümesi.
- Google Maps yapılandırılmamış durumu (`!env.googleMapsConfigured`) mevcut
  hâliyle korunur (harita hâlâ Google SDK).

### 3.6 Yeniden kullanılan / değişmeyen

`MapAppButtons`, `RouteStationList` (Spec 1), `SearchField`, `Card`,
`Button`, `Sheet` (RouteStationList'in filtre paneli hâlâ kullanıyor),
`formatDuration`/`formatDistance`.

## 4. Sahiplik, dosya yapısı

| Aşama | Kim | Dosyalar |
| --- | --- | --- |
| **Phase 0** (önce, `main`'e) | ortak | `src/types/route.ts` (`RouteStep` + `Route.steps`), `src/types/index.ts` (export). Küçük sözleşme commit'i; A ve B buradan dallanır. |
| **Track A** | Mirza | `src/services/routing.ts` (OSRM yeniden yaz), `src/config/env.ts` + `.env.example` (Directions anahtarı kalkar), `tests/routing.test.ts` (yeniden yaz). `src/screens/` + `src/components/`'e DOKUNMAZ. |
| **Track B** | Selim | `src/screens/RouteScreen.tsx` (yeniden düzen), yeni `src/components/DestinationBar.tsx` / `RoutePlanSheet.tsx` / `MapControls.tsx`, `RoutePlanSheet` saf kademe yardımcısı + testi. `src/services/` + `src/config/`'e DOKUNMAZ (mock ile çalışır). |

- Phase 0 merge edilmeden A/B başlamaz; sonrası paralel, çakışmasız (Spec 1
  deseni).
- `Route.steps` zorunlu alan olduğu için Phase 0'dan sonra `computeRoutes`
  hâlâ Google'ken `steps: []` stub'ı gerekebilir — Phase 0 mekanik yeşil
  derlemede `routing.ts`'e `steps: []` ekler (gövde A'da değişir). Test
  fixture'larındaki `Route` nesnelerine de `steps: []` eklenir.

## 5. Sabitler

| Sabit | Değer | Yer |
| --- | --- | --- |
| OSRM `alternatives` | `3` | `routing.ts` istek param |
| `RoutePlanSheet` kapalı yükseklik | ~168 dp | `RoutePlanSheet.tsx` |
| `RoutePlanSheet` açık yükseklik | ekran yüksekliği × ~0.55 | `RoutePlanSheet.tsx` |
| `MapControls` zoom adımı | ±1 kamera zoom | `RouteScreen.tsx` |
| Alternatif polyline kalınlık / renk | 4 / `colors.inkMuted` | `RouteScreen.tsx` |
| Seçili polyline kalınlık / renk | 6 / `colors.brand` | `RouteScreen.tsx` |

## 6. Test stratejisi

- **`tests/routing.test.ts`** (Track A) — §2.4. OSRM yanıt mock'u, alternatif
  sıralama, `steps` eşleme, `code` hata eşlemesi, URL doğrulaması.
- **`RoutePlanSheet` saf yardımcı** (Track B) — `nearestDetent` birkaç
  senaryo (yavaş bırakma → en yakın, hızlı yukarı → açık, hızlı aşağı →
  kapalı).
- **`Route.steps` tip yayılımı** — mevcut `route.test.ts` / hook / servis
  fixture'ları `steps: []` ile derlenir; ek test gerekmez.
- **Ekran bileşenleri** — RN ekran testi yok (Spec 1 deseni). Görsel
  doğrulama simülatörde (bir insan/ajan adımı, Spec 1 B3'teki gibi):
  Serdivan → Bolu rota kur, alternatif çizgileri gör, çekmeceyi çek,
  ortala/+/− çalışsın, İstasyonlar toggle Spec 1 listesine geçsin, atıf
  görünsün.
- **Dört kapı** her görevde temiz: `typecheck`, `lint`, `format:check`,
  `test`.

## 7. Küresel kısıtlar (Spec 1'den devralınan)

- Sürüm yükseltme YOK; yeni bağımlılık YOK (çekmece elle yazılır).
- Ortam değişkeni `process.env.EXPO_PUBLIC_X` birebir; tek yer
  `src/config/env.ts`.
- `.env` commit'lenmez; `.env.example` güncellenir (satır, değer değil).
- Ekran/bileşen dosyalarına hex YOK; `src/theme` token'ları.
- Commit mesajı Türkçe, `Co-Authored-By: Claude` YOK.
- İş başına branch (`selim/<konu>`, `mirza/<konu>`); `main`'de çalışılmaz.
- GERÇEK OSRM / harici API çağrısı YAPILMAZ; testler mock. Uçtan uca
  simülatör doğrulaması ayrı adım.
