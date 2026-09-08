# Akıllı rota-üzeri istasyon araması (Spec 1)

**Tarih:** 2026-09-08
**Durum:** Tasarım onaylandı, plan/uygulama bekliyor
**Bağlam:** Kullanıcı canlı yol tarifi + "rota üzerinde ara"yı Google/Apple
Maps'ten üstün yapmak istiyor. İki spec'e bölündü: **Spec 1 (bu belge)** —
statik rota planlama görünümünde akıllı istasyon araması. **Spec 2 (sonra)** —
sessiz canlı rehber (takip kamerası + sıradaki dönüş + yeniden hesaplama).

**Routing sağlayıcı kararı (2026-09-08):** sapma hesabı için Google Route
Matrix yerine **self-host OSRM** (`osrm.cihatsengun.com`, patron kurdu,
OpenStreetMap yol verisi, Türkiye extract'ı). Neden: Google Matrix istek
başına ücretli (10k/ay sonrası $5/1.000 element) ve şartları sonucu
önbelleğe almayı / kullanıcılar arası paylaşmayı yasaklıyor; OSRM istek
başına **$0**, sonuç önbelleğe alınabilir, ToS-temiz. **Harita gösterimi
Google Maps SDK'da kalıyor** (mobilde ücretsiz; MapLibre göçü ayrı, ileriki
iş). `computeRoutes` (sürülen rotanın kendisi) hâlâ Google Directions —
onun da OSRM `/route`'a taşınması Spec 1 dışı, ayrı sadeleştirme.

Karar günlüğü: [`kararlar.md`](../../../kararlar.md) → "Rota-üzeri istasyon".

---

## 1. Sorun

`findStationsAlongRoute` bugün istasyonları rotaya **dik (kuş uçuşu)**
mesafeye göre sıralıyor (`distanceToPolylineMeters < 1000 m`). Bu, Google'ın
"rota üzerinde ara"sındaki hatayla aynı: 800 m dik mesafedeki bir istasyon
(nehir, bölünmüş yol, bağlantı yok) 15 dakikalık bir sapma olabiliyor ve
listede rotaya gerçekten yakın olanların üstüne çıkıyor. Sapma **süresi**
yok, araç uyumu yok, sıralama yalnız `progressMeters`.

## 2. Kapsam

**Spec 1 = statik rota planlama görünümü.** Kullanıcının canlı konumu YOK;
"ilerleme" = rota başından istasyona kadarki yol mesafesi (rotanın kendisi
referans). Şunlar **Spec 2'ye** bırakıldı çünkü canlı konum gerektiriyor:

- geçilmiş istasyonları listeden düşürmek
- "şu an X km ileride" ifadesi
- takip kamerası, dönüş şeridi, rotadan sapınca yeniden hesaplama

**Kullanıcı seçimleri (onaylı):**

- Nav v1 = "hafif rehber (sessiz)" — Spec 2.
- İstasyon zekası = "sıkı + akıllı koridor" (menzil hesabı YOK).
- Sapma metriği = **hibrit** (dik filtre → ~aday → belirsizler için OSRM
  `/table`).
- Gösterim/sıra = **ilerleme-öncelikli** (yol boyunca sıralı; sapma ve
  uyum ikincil, sırayı bozmaz).
- Soket filtresi = **yumuşak** (uymayanı gizleme; rozet + soluk).
- Routing = **self-host OSRM**; harita Google Maps SDK'da kalıyor.

## 3. Veri modeli

`src/types/route.ts` — `RouteStation` değişiyor:

```ts
export interface RouteStation {
  station: Station;
  /** Rota başından bu noktaya kadar yol mesafesi, metre. Sıralama için. */
  progressMeters: number;
  /** İstasyonun rotaya dik (kuş uçuşu) mesafesi, metre. */
  perpendicularMeters: number;
  /** Bu istasyona uğramanın yolculuğa kattığı ek (gidiş-dönüş). */
  detour: {
    addedSeconds: number;
    addedMeters: number;
    /** true = kaba tahmin (2×dik); false = OSRM `/table`'dan ölçüldü. */
    approximate: boolean;
  };
  /** Seçili araca göre soket uyumu. */
  connectorMatch: 'match' | 'mismatch' | 'unknown';
}
```

`detourMeters` alanı kaldırıldı; adı `perpendicularMeters` oldu. Etkilenen:
`RouteStationList` (`distanceKind="detour"`), `StationListItem`,
`tests/*`, `hooks.test.ts` mock'ları — hepsi bu spec içinde güncellenir.

`src/utils/geo.ts` — yeni saf yardımcı:

```ts
/** Bir noktayı polyline'a projekte eder; tek geçişte üçünü de verir. */
export function projectOntoPolyline(
  point: Coords,
  polyline: Coords[],
  cumulative?: number[], // verilmezse içeride hesaplanır
): { progressMeters: number; perpendicularMeters: number; snapped: Coords };
```

Bugünkü `distanceToPolylineMeters` + `progressAlongPolyline` iki ayrı geçiş;
bu birleşik ve daha az iş. Eskiler kalabilir (başka çağıranları var).

## 4. Boru hattı

### Aşama 1 — adaylar (istemci, API yok)

`findStationsAlongRoute(route, opts)` içinde:

1. `provincesForPolyline(route.points)` → `ensureProvince` (paralel) →
   `getStations(iller)`.
2. Tüm il önbellekleri `error` ve aday yoksa → `UserError` (mevcut davranış).
3. `passesAccessFilter(s, useStationFilters.getState().showRestricted)` —
   özel istasyonlar (varsayılan) elenir; OSRM'ye gereksiz istasyon
   sorulmasın. Servis bir hook değil, o yüzden tercih anlık okunuyor;
   `useRouteStations` `showRestricted`'ı effect bağımlılığında tutuyor,
   kullanıcı Filtrele'den "Özel: Göster" derse arama yeniden koşuyor.
   Hook'taki eski `.filter(passesAccessFilter)` **kaldırılır** (artık
   serviste yapılıyor).
4. `cumulative = cumulativeDistances(route.points)`; her istasyon için
   `projectOntoPolyline`.
5. **Dik geçit:** `perpendicularMeters <= CANDIDATE_PERP_M` (varsayılan
   **600 m**; `opts.corridorMeters` bunu besler).
6. `progressMeters`'e göre artan sırala. Bu, aday listesi.

### Aşama 2 — gerçek sapma

Her aday için `detour` doldurulur:

- **`perpendicularMeters < CLEAR_ROADSIDE_M` (150 m):** yol kenarı sayılır,
  API yok. `addedSeconds = round(perpendicularMeters * 2 / MANEUVER_MPS)`
  (`MANEUVER_MPS = 8`, ~29 km/s manevra hızı), `addedMeters =
  round(perpendicularMeters * 2)`, `approximate: true`.
- **`150 m ≤ perpendicularMeters ≤ 600 m` (belirsiz bölge):** OSRM `/table`.
  - Rota, `SEGMENT_M` (varsayılan **15 000 m**) uzunluğunda dilimlere
    bölünür. Her belirsiz aday, `progressMeters`'ine göre bir dilime düşer;
    dilimin `from` noktası = dilim ortasının kümülatif mesafesine en yakın
    rota köşesi.
  - `pairs = belirsiz adaylar.map(a => ({ from: diliminOrigin'i, to:
    a.station.coords }))` → `routeMatrixLegs(pairs)` **tek çağrı**.
    `routeMatrixLegs` içeride `from`'a göre grupluyor → dilim başına bir
    `/table` isteği (`sources=[from]`, `destinations=[grubun to'ları]`,
    `annotations=duration,distance`). OSRM ücretsiz olduğu için istek sayısı
    dert değil; dilimleme yalnız `--max-table-size` (varsayılan 100) altında
    kalmak + isteği küçük tutmak için.
  - Yanıt: `durations[0][j]` (sn) ve `distances[0][j]` (m), ayrıca
    `destinations[j].distance` = koordinatın yola snap mesafesi.
  - `addedSeconds = round(2 * durations[0][j])`, `addedMeters = round(2 *
    distances[0][j])`, `approximate: false`. (Dilim ortası tam projeksiyon
    noktası değil → "gidiş" bacağında ~1 dk hata; etiket "~+6 dk", kabul.)
  - `durations[0][j] === null` (o çiftte `code !== 'Ok'` ya da yol yok) **ya
    da** `destinations[j].distance > OSRM_SNAP_MAX_M` (500 m — OSRM istasyona
    hiçbir yoldan yaklaşamamış) → o istasyon yol-kenarı formülüyle
    `approximate: true` yedeğine düşer.
  - Bir grubun isteği patlarsa (`routeMatrixLegs` grup içi
    `Promise.allSettled`) → o grubun istasyonları `approximate: true`.
    `routeMatrixLegs`'in **tamamı** fırlatırsa (OSRM erişilemez) →
    `routeStations` yakalar, tüm belirsiz adaylar `approximate: true`. Liste
    yine gelir, "~" işaretli; kullanıcıya hata gösterilmez.

> **Not:** OSRM istek başına ücretsiz olduğu için Google sürümündeki aylık
> tavan / Firestore sayacı / `usage/routeMatrix` kuralı **tamamen kaldırıldı.**

### Nihai eleme + sıra

- **`detour.addedSeconds > MAX_DETOUR_SECONDS` (varsayılan 600 sn = 10 dk)**
  olanları **listeden düşür.** Google'ın "uzak istasyon" çöpünü temizleyen
  adım budur.
- Kalanları `progressMeters`'e göre sırala (yol boyunca).
- `connectorMatch`:
  - `opts.connectorTypes` boş/yok → hepsi `'unknown'`.
  - `station.connectors.length === 0` → `'unknown'` (Google kaynaklı).
  - kesişim var → `'match'`; var ama kesişim yok → `'mismatch'`.

### İmza

```ts
export interface FindRouteStationsOptions {
  corridorMeters?: number;   // aşama-1 dik geçidi, varsayılan 600
  connectorTypes?: ConnectorType[];  // seçili araç; yoksa uyum 'unknown'
}
export async function findStationsAlongRoute(
  route: Route,
  opts?: FindRouteStationsOptions,
): Promise<RouteStation[]>;
```

`corridorMeters` artık ikinci konumsal parametre değil, `opts` alanı —
çağıran (`useRouteStations`) güncellenir.

## 5. Yeni servis — `src/services/routeMatrix.ts`

`routing.ts`'e paralel, izole bir OSRM sarmalayıcı. Sağlayıcı arayüz
arkasında: ileride başka bir OSRM örneğine / kendi routing motoruna geçiş
tek dosya değişikliği.

```ts
export interface MatrixLeg {
  seconds: number;
  meters: number;
  /** Girdi koordinatının OSRM'nin bulduğu en yakın yola snap mesafesi (m). */
  snapMeters: number;
}
/**
 * `pairs[i].from` → `pairs[i].to` sürüş süresi/mesafesi, girdi sırasında.
 *
 * Aynı `from`'a sahip çiftler tek bir OSRM `/table` çağrısında gruplanıyor
 * (`sources=[from]`, `destinations=[grubun to'ları]`). Farklı `from`'lar ayrı
 * çağrılar. OSRM ücretsiz olduğu için istek sayısı dert değil; gruplama
 * yalnız isteği küçük ve `--max-table-size` (100) altında tutmak için.
 *
 * Bir çift için OSRM `code !== 'Ok'` ya da `durations` hücresi `null` ise o
 * eleman `null`. HTTP/ağ hatası → fırlatır; çağıran yakalayıp heuristic'e
 * düşer.
 */
export async function routeMatrixLegs(
  pairs: { from: Coords; to: Coords }[],
): Promise<(MatrixLeg | null)[]>;
```

- Uç nokta: `${env.osrmUrl}/table/v1/driving/{lon,lat;lon,lat;…}` (GET),
  `?sources=0&annotations=duration,distance`. **Koordinat sırası `lon,lat`**
  (bizim `Coords` `{latitude, longitude}` — sarmalayıcı çeviriyor).
- `env.osrmUrl` = `EXPO_PUBLIC_OSRM_URL` (yeni; `.env.example`'a eklenir).
  Bugün `https://osrm.cihatsengun.com` (patron kurdu, erişim doğrulandı;
  `/table` + `/route` çalışıyor, şu an auth yok).
- Yanıt: `{ code: 'Ok', durations: [[…]], distances: [[…]], sources: [{
  distance, … }], destinations: [{ distance, … }] }`. `durations[0][j]` sn,
  `distances[0][j]` m, `destinations[j].distance` = snap mesafesi.
- **Oturum önbelleği:** modül-seviyesi `Map<string, MatrixLeg | null>`,
  anahtar `${from}->${to}` (5 basamağa yuvarlı koordinatlar). Aynı rotayı
  yeniden planlamak / alternatifler arası geçiş = yeni istek yok. Oturum
  boyunca; `routeStations` bunu kullanır. Önbellekte olan çiftler gruptan
  düşülür, yalnız eksikler OSRM'ye gider.
- Atıf: OSM/OSRM verisi kullanıldığı için `RouteScreen`'de rota bilgisinin
  yanında küçük "Rota: © OpenStreetMap katkıcıları · OSRM" yazısı (Track B).

## 6. Track A / Track B ayrımı

**Phase 0 (sözleşme, tek küçük commit, ikisi de buradan dallanır):**
`src/types/route.ts` (yeni `RouteStation`), `src/utils/geo.ts`
(`projectOntoPolyline`) + testleri.

**Track A — hesap çekirdeği (Mirza; `src/services/`, `src/config/`):**

- `src/services/routeMatrix.ts` (yeni) — `routeMatrixLegs` (OSRM `/table`) +
  `lon,lat` çevirisi + `from`'a göre gruplama + oturum önbelleği.
- `src/services/routeStations.ts` (yeniden yaz) — aşama 1/2 boru hattı,
  segment gruplama, snap-mesafesi kontrolü, nihai eleme, sıra, `connectorMatch`.
- `src/config/env.ts` — `osrmUrl: process.env.EXPO_PUBLIC_OSRM_URL` eklenir.
  `.env.example` güncellenir.
- Testler: `routeMatrix` (mock fetch: `/table` JSON ayrıştırma, `lon,lat`
  sırası, `from` gruplama, `code !== 'Ok'` → null, önbellek ikinci çağrıda
  fetch yok, HTTP hata → fırlatır), `routeStations` (aday geçidi, heuristic
  sapma, 10 dk eleme, sıra, `connectorMatch` üç durumu, `snapMeters > 500` →
  approximate, OSRM tümden patlar → hepsi approximate).
- **Gerçek OSRM çağrısı yok — hepsi mock.** Uçtan uca deneme gerekince
  kullanıcıya bildir.

**Track B — tüket ve göster (Selim; `src/screens/`, `src/components/`, +
`useRouteStations`):**

- `src/hooks/useRouteStations.ts` — `connectorTypes` parametresi al,
  `findStationsAlongRoute(route, { connectorTypes, corridorMeters })`'e
  geçir. Access süzmesi artık serviste; hook'taki eski
  `.filter(passesAccessFilter)` kaldırılır ama `showRestricted`
  effect bağımlılığında **kalır** (toggle → yeniden arama).
- `src/screens/RouteScreen.tsx` — `useVehicle()` → `vehicle?.connectorTypes`
  hook'a.
- `src/components/RouteStationList.tsx` — 'detour' sıra seçeneği artık
  `detour.addedSeconds`; başlık/boş-durum metinleri; kart altında
  **"+X km · +Y dk sapma"** (`detour.approximate` ise `~` öneki);
  `connectorMatch === 'match'` → "✓ aracına uygun" rozeti (yeşil);
  `'mismatch'` → kart opaklığı ~0.6, sıra değişmez.
- `src/components/StationListItem.tsx` — `distanceKind="detour"` gösterimi
  artık `RouteStation.detour`'dan (saniye/metre + `approximate` + rozet).
  Alternatif: `RouteStationList` önceden biçimlenmiş metin geçirir,
  `StationListItem` sade kalır — plan aşamasında karar.
- `src/screens/RouteScreen.tsx` — rota bilgisi yanında küçük atıf yazısı
  "Rota: © OpenStreetMap katkıcıları · OSRM" (OSM/OSRM lisans şartı).
- mock `findStationsAlongRoute` (Phase 0 şekli) ile tüm UI kurulur.
- Testler: `RouteStationList` rozet render (match/mismatch/unknown), `~`
  işareti, sıra.

**Çakışma yüzeyi:** yalnız `route.ts` + `geo.ts` (Phase 0'da biter).
`routeStations.ts`/`routeMatrix.ts` yalnız Track A; `useRouteStations.ts` +
UI yalnız Track B. Sonrası tamamen paralel.

## 7. Ön koşullar (kod dışı)

1. **OSRM sunucusu:** `https://osrm.cihatsengun.com` — patron kurdu,
   erişim + `/table` + `/route` doğrulandı (2026-09-08). Bu URL `.env` →
   `EXPO_PUBLIC_OSRM_URL`'e yazılır. **Halka açık lansmandan önce** patron
   bir API anahtarı / rate-limit koymalı (şu an açık); anahtar gelirse
   `routeMatrix.ts` başlığa ekler.
2. `.env.example` → `EXPO_PUBLIC_OSRM_URL=` satırı.
3. Uçtan uca rota testi gerektiğinde **Selim/Mirza yapar** (ajan değil).

## 8. Sabitler (tek yerde, `routeStations.ts`)

| Sabit               | Değer  | Anlamı                                          |
| ------------------- | ------ | ---------------------------------------------- |
| `CANDIDATE_PERP_M`  | 600    | Aşama-1 dik geçidi                             |
| `CLEAR_ROADSIDE_M`  | 150    | Bunun altı OSRM'siz, yol kenarı sayılır         |
| `SEGMENT_M`         | 15 000 | OSRM `/table` dilim uzunluğu                    |
| `MANEUVER_MPS`      | 8      | Yol-kenarı heuristic sapma hızı (~29 km/s)      |
| `MAX_DETOUR_SECONDS`| 600    | Bunun üstü sapma → listeden düşer               |
| `OSRM_SNAP_MAX_M`   | 500    | Snap mesafesi bunu aşarsa → sapma `approximate` |

## 9. Test stratejisi

- `geo.projectOntoPolyline` — bilinen polyline'da progress/perpendicular/snap;
  polyline ucundaki/ötesindeki nokta.
- `routeStations` saf parçalar (mock `routeMatrixLegs`, mock `getStations`):
  dik geçit; `<150 m` OSRM'siz heuristic; `150–600 m` OSRM çağrılıyor;
  `>600 m` aday değil; 10 dk üstü sapma eleniyor; `progressMeters` sırası;
  `connectorMatch` üç durumu; `snapMeters > 500` → `approximate`; OSRM
  tümden patlar → hepsi `approximate`.
- `routeMatrix` — mock `fetch`: `/table` JSON ayrıştırma, `lon,lat` sırası,
  `from` gruplama, `code !== 'Ok'` / `null` hücre → `null`, oturum önbelleği
  ikinci çağrıda fetch yok, HTTP hata → fırlatır.
- `RouteStationList` — rozet render, `~` işareti, 'detour' sırası
  `addedSeconds`'a göre.
- **Ajan gerçek OSRM çağrısı yapmaz; uçtan uca rota testi gerektiğinde
  kullanıcıya bildirir.**

## 10. Açık noktalar (plan aşamasında netleşir)

- `StationListItem` biçimlemeyi kendi mi yapsın, `RouteStationList` hazır
  metin mi geçsin? (Track B kararı.)
- Segment ortası origin yerine gerçek projeksiyon noktası kullanmak "gidiş"
  hatasını ~1 dk düşürür ama dilim başına tek `/table` isteğini bozar (her
  istasyon ayrı origin). OSRM ücretsiz olduğu için ikisi de olur; ölçülüp
  karar verilir, varsayılan: segment ortası.
- OSRM'ye API anahtarı gelince `routeMatrix.ts` `Authorization` / özel
  başlık ekler — `env`'e ikinci bir değişken (`EXPO_PUBLIC_OSRM_KEY`).
