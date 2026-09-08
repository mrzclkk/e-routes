# Akıllı rota-üzeri istasyon araması (Spec 1)

**Tarih:** 2026-09-08
**Durum:** Tasarım onaylandı, plan/uygulama bekliyor
**Bağlam:** Kullanıcı canlı yol tarifi + "rota üzerinde ara"yı Google/Apple
Maps'ten üstün yapmak istiyor. İki spec'e bölündü: **Spec 1 (bu belge)** —
statik rota planlama görünümünde akıllı istasyon araması. **Spec 2 (sonra)** —
sessiz canlı rehber (takip kamerası + sıradaki dönüş + yeniden hesaplama).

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
- Sapma metriği = **hibrit** (dik filtre → ~aday → belirsizler için Route
  Matrix).
- Gösterim/sıra = **ilerleme-öncelikli** (yol boyunca sıralı; sapma ve
  uyum ikincil, sırayı bozmaz).
- Soket filtresi = **yumuşak** (uymayanı gizleme; rozet + soluk).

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
    /** true = kaba tahmin (2×dik); false = Route Matrix'ten ölçüldü. */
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
   özel istasyonlar (varsayılan) elenir; Matrix bütçesi onlara harcanmaz.
   Servis bir hook değil, o yüzden tercih anlık okunuyor; `useRouteStations`
   `showRestricted`'ı effect bağımlılığında tutuyor, kullanıcı Filtrele'den
   "Özel: Göster" derse arama yeniden koşuyor. Hook'taki eski
   `.filter(passesAccessFilter)` **kaldırılır** (artık serviste yapılıyor).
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
- **`150 m ≤ perpendicularMeters ≤ 600 m` (belirsiz bölge):** Route Matrix.
  - Rota, `SEGMENT_M` (varsayılan **15 000 m**) uzunluğunda dilimlere
    bölünür. Her belirsiz aday, `progressMeters`'ine göre bir dilime düşer;
    dilimin `from` noktası = dilim ortasının kümülatif mesafesine en yakın
    rota köşesi.
  - `pairs = belirsiz adaylar.map(a => ({ from: diliminOrigin'i, to:
    a.station.coords }))` → `routeMatrixLegs(pairs)` **tek çağrı**.
    `routeMatrixLegs` içeride `from`'a göre grupluyor → dilim başına bir
    computeRouteMatrix isteği (1×k), toplam element = belirsiz aday sayısı.
  - `leg = { seconds: t_in, meters: d_in }` → `addedSeconds = round(2 *
    t_in)`, `addedMeters = round(2 * d_in)`, `approximate: false`.
    (Dilim ortası, tam projeksiyon noktası değil → "gidiş" bacağında ~1 dk
    hata; etiket zaten "~+6 dk", kabul.)
  - `leg === null` (o çiftte `ROUTE_EXISTS` yok, ya da o grubun isteği
    patladı — `routeMatrixLegs` grup içi `Promise.allSettled` kullanıyor) →
    o istasyon yol-kenarı formülüyle `approximate: true` yedeğine düşer.
  - `routeMatrixLegs`'in **tamamı** fırlatırsa (ağ tümden yok) →
    `routeStations` yakalar, tüm belirsiz adaylar `approximate: true`.

### Aylık Route Matrix tavanı — 250 rota planı

Firestore: `usage/routeMatrix` belgesi `{ month: 'YYYY-MM', count: number }`.

- Yalnız **belirsiz bölge adayı varsa** (yani gerçekten Matrix çağrılacaksa)
  bu belge okunur; hepsi yol kenarı / hepsi geçit dışıysa sayaç hiç
  ellenmiyor.
- `!belge || belge.month !== buAy || belge.count >= MAX_MATRIX_PLANS_PER_MONTH`
  (**250**) ise → Matrix ATLANIR, tüm belirsiz adaylar yol-kenarı formülüyle
  `approximate: true`.
- Matrix yapıldıysa: ay aynıysa `count`'a atomik `increment(1)`; ay
  değiştiyse `set({ month: buAy, count: 1 })`.
- Yarış: `increment` atomik, sayaç bozulmaz; sınıra yakın eşzamanlı iki plan
  252'ye çıkabilir — maliyet koruması için kabul.
- Belge okunamazsa (kural/ağ) → güvenli taraf: Matrix ATLA, heuristic.

`firestore.rules`:

```
match /usage/routeMatrix {
  allow read: if request.auth != null;
  // Yalnız count/month alanları; count ya +1 ya da yeni ayda 1'e döner.
  allow write: if request.auth != null
    && request.resource.data.keys().hasOnly(['month', 'count'])
    && request.resource.data.month is string
    && request.resource.data.count is int
    && request.resource.data.count >= 1
    && (
      !exists(/databases/$(database)/documents/usage/routeMatrix)
      || request.resource.data.count <= resource.data.count + 1
      || request.resource.data.month != resource.data.month
    );
}
```

Console'a publish edilmeli (Geocoding/parts gibi elle adım).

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

`routing.ts`'e paralel, izole bir Google sarmalayıcı.

```ts
export interface MatrixLeg {
  seconds: number;
  meters: number;
}
/**
 * `pairs[i].from` → `pairs[i].to` sürüş süresi/mesafesi, girdi sırasında.
 *
 * Aynı `from`'a sahip çiftler tek bir computeRouteMatrix çağrısında
 * gruplanıyor (1 origin × k destination = k element). Farklı `from`'lar
 * ayrı çağrılar — grid çaprazı ödenmiyor, sadece Σ(grup boyu) = pairs.length
 * element. Rotanın-istasyona çiftlerinde `from` = dilim ortası olduğu için
 * pratikte "dilim başına bir çağrı".
 *
 * Bir çift için `condition !== 'ROUTE_EXISTS'` ise o eleman `null`.
 * HTTP/ağ hatası → fırlatır; çağıran yakalayıp heuristic'e düşer.
 */
export async function routeMatrixLegs(
  pairs: { from: Coords; to: Coords }[],
): Promise<(MatrixLeg | null)[]>;
```

- Uç nokta: `https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix`
  (POST), başlık `X-Goog-Api-Key` + `X-Goog-FieldMask:
  originIndex,destinationIndex,duration,distanceMeters,condition`.
- Anahtar: `env.googleDirectionsApiKey` (routing.ts ile aynı; Routes API
  zaten etkin, computeRouteMatrix aynı API — yeni Console adımı beklenmiyor,
  ilk uygulama görevi bir test çağrısıyla doğrular). **Bu test çağrısını
  Selim/Mirza yapar, ajan değil.**
- Yanıtta her hücre `{originIndex, destinationIndex, condition, duration,
  distanceMeters}`. Grup içi `originIndex` daima 0; `destinationIndex` ile
  girdi sırasına geri eşlenir.
- **Oturum önbelleği:** modül-seviyesi `Map<string, MatrixLeg | null>`,
  anahtar `${from}->${to}` (5 basamağa yuvarlı koordinatlar). Aynı rotayı
  yeniden planlamak / alternatifler arası geçiş = API yok. Oturum boyunca;
  `routeStations` bunu kullanır. Önbellekte olan çiftler gruptan düşülür,
  yalnız eksikler API'ye gider.

## 6. Track A / Track B ayrımı

**Phase 0 (sözleşme, tek küçük commit, ikisi de buradan dallanır):**
`src/types/route.ts` (yeni `RouteStation`), `src/utils/geo.ts`
(`projectOntoPolyline`) + testleri.

**Track A — hesap çekirdeği (Mirza; `src/services/`, `src/config/`):**

- `src/services/routeMatrix.ts` (yeni) — `routeMatrixLegs` + oturum önbelleği.
- `src/services/routeStations.ts` (yeniden yaz) — aşama 1/2 boru hattı,
  segment gruplama, 250-tavan (Firestore), nihai eleme, sıra, `connectorMatch`.
- `src/config/env.ts` — gerekiyorsa (yeni anahtar yok; muhtemelen dokunulmaz).
- Testler: `routeMatrix` (mock fetch: köşegen okuma, önbellek, hata),
  `routeStations` (aday geçidi, heuristic sapma, 10 dk eleme, sıra,
  `connectorMatch`, 250-tavan → Matrix atla).
- **Gerçek Matrix çağrısı yok — hepsi mock.**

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
- mock `findStationsAlongRoute` (Phase 0 şekli) ile tüm UI kurulur.
- Testler: `RouteStationList` rozet render (match/mismatch/unknown), `~`
  işareti, sıra.

**Çakışma yüzeyi:** yalnız `route.ts` + `geo.ts` (Phase 0'da biter).
`routeStations.ts`/`routeMatrix.ts` yalnız Track A; `useRouteStations.ts` +
UI yalnız Track B. Sonrası tamamen paralel.

## 7. Ön koşullar (kod dışı — Selim/Mirza)

1. **Route Matrix test çağrısı:** mevcut `EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY`
   ile `computeRouteMatrix`'e bir istek at, `ROUTE_EXISTS` dönüyor mu bak.
   `REQUEST_DENIED` gelirse Cloud Console → APIs & Services → anahtar
   kısıtlamasına "Routes API" ekli mi kontrol et. **Ajan bu çağrıyı
   yapmaz.**
2. **`firestore.rules`** → `usage/routeMatrix` bloğu Console'a publish.

## 8. Sabitler (tek yerde, `routeStations.ts`)

| Sabit                         | Değer   | Anlamı                                       |
| ----------------------------- | ------- | -------------------------------------------- |
| `CANDIDATE_PERP_M`            | 600     | Aşama-1 dik geçidi                           |
| `CLEAR_ROADSIDE_M`            | 150     | Bunun altı API'siz, yol kenarı sayılır       |
| `SEGMENT_M`                   | 15 000  | Matrix dilim uzunluğu                        |
| `MANEUVER_MPS`                | 8       | Yol-kenarı heuristic sapma hızı (~29 km/s)   |
| `MAX_DETOUR_SECONDS`          | 600     | Bunun üstü sapma → listeden düşer            |
| `MAX_MATRIX_PLANS_PER_MONTH`  | 250     | Aylık Route Matrix tavanı (maliyet = $0)     |

## 9. Test stratejisi

- `geo.projectOntoPolyline` — bilinen polyline'da progress/perpendicular/snap;
  polyline ucundaki/ötesindeki nokta.
- `routeStations` saf parçalar (mock `routeMatrixLegs`, mock `getStations`):
  dik geçit; `<150 m` API'siz heuristic; `150–600 m` Matrix çağrılıyor;
  `>600 m` aday değil; 10 dk üstü sapma eleniyor; `progressMeters` sırası;
  `connectorMatch` üç durumu; 250-tavan → `routeMatrixLegs` çağrılmıyor,
  hepsi `approximate`.
- `routeMatrix` — mock `fetch`: köşegen çift eşleme, `condition` filtresi,
  oturum önbelleği ikinci çağrıda fetch yok, HTTP hata → fırlatır.
- `RouteStationList` — rozet render, `~` işareti, 'detour' sırası
  `addedSeconds`'a göre.
- **Ajan gerçek Google Matrix çağrısı yapmaz; uçtan uca rota testi
  gerektiğinde kullanıcıya bildirir.**

## 10. Açık noktalar (plan aşamasında netleşir)

- `StationListItem` biçimlemeyi kendi mi yapsın, `RouteStationList` hazır
  metin mi geçsin? (Track B kararı.)
- `usage/routeMatrix` okuması her plan başına 1 Firestore okuması — kabul
  edilebilir; oturumda bir kez önbelleklenebilir (ay sınırında hafif
  gecikmeli sıfırlama, sorun değil).
- Segment ortası origin yerine gerçek projeksiyon noktası kullanmak "gidiş"
  hatasını ~1 dk düşürür ama dilim başına tek origin'i bozar (her istasyon
  ayrı origin → element = aday sayısı yine, ama grid 1×1'ler). Ölçülüp
  karar verilebilir; varsayılan: segment ortası.
