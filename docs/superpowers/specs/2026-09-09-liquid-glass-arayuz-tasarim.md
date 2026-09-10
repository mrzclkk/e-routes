# Liquid Glass arayüz uyarlaması — tasarım

**Tarih:** 2026-09-09 · **Dal:** `selim/liquid-glass` (tabanı `f0303b6`) · **Sahip:** Selim (arayüz)

## Amaç

E-Route'un tüm arayüzünü Apple'ın "Liquid Glass" tasarım diline uyarlamak. Bu
**saf görsel** bir refactor: iş mantığı, state yönetimi, Firebase/TomTom/OSRM
çağrıları ve navigasyon akışları değişmez.

## Kapsam

`src/theme/`, `src/components/`, `src/navigation/`, `src/screens/` (10 ekran).

**Kapsam dışı:** `src/hooks/`, `src/services/`, `src/store/`, `src/config/`
(Mirza'nın katmanı), `src/utils/`, `src/data/`. Koyu mod da kapsam dışı —
uygulama açık temada kalıyor, koyu mod desteği token işini ikiye katlar.

## Düzeltilen varsayım

Görev tanımı "uygulama şu an KOYU temada" diyordu; **değil**. Mevcut tema zaten
açık: `paper #F1F4F6`, `surface #FFFFFF`, metin `ink #0D2233`. "Koyudan açığa
çevir" maddesi baştan karşılanmış durumda; iş yalnızca Liquid Glass katmanı.

## Temel kural

> **Canlı içeriğin üstünde yüzen kısmi katmanlar cam; içeriği tamamen
> devralan yüzeyler düz.**

Bu kural referans Apple Maps ekran görüntülerinden çıkarıldı: arama sayfası
kapalıyken sheet buzlu cam ve haritanın rengi içinden sızıyor; arama/sonuç/
detay ekranı devralınca düz beyaz kartlara + açık gri zemine geçiyor;
navigasyonda manevra bandı koyu ve düz, alt bar cam.

Kural estetik değil işlevsel: kaydırılan bir listede her satırın arkasında
`BlurView` olması hem metin kontrastını düşürür hem kare hızını.

## Token sözlüğü (`src/theme/index.ts`)

**Güvenlik ilkesi: mevcut anahtarların hiçbiri silinmez, yalnız değerleri
değişir; yeni anahtarlar eklenir.** 28 tüketici dosya `colors.surface`,
`type.body`, `radius.lg` diye çağırmaya devam eder — hiçbiri kırılmaz, hepsi
yeni görünümü miras alır. Kırılma riskini sıfırlayan tek karar budur.

### Yeni renkler

| Token | Değer | İş |
| --- | --- | --- |
| `glass` | `rgba(255,255,255,0.55)` | blur üstündeki beyaz yıkama |
| `glassStrong` | `rgba(255,255,255,0.78)` | yoğun harita üstünde okunabilirlik; Android yedeği |
| `glassEdge` | `rgba(255,255,255,0.90)` | 1px üst parlaklık şeridi |
| `glassBorder` | `rgba(13,34,51,0.06)` | camı altındaki içerikten ayıran hairline |
| `separator` | `rgba(13,34,51,0.06)` | liste içi ince ayraçlar |

### Değişen değerler

- `line`: `#DAE2E7` → `rgba(13,34,51,0.10)` (yumuşuyor)
- `radius`: `sm 8→10`, `md 10→14`, `lg 14→20`, **yeni** `xl 28` (sheet/çekmece)
- Her yüzeye `borderCurve: 'continuous'` — Apple'ın gerçek köşe eğrisi
  (dairesel değil). RN 0.86 destekliyor.

### Tipografi — Barlow çıkıyor, SF Pro geliyor

`fonts.display` / `fonts.displayMedium` / `fonts.body` üçü de sistem fontuna
işaret eder (`Platform.select({ ios: 'System', default: 'sans-serif' })`);
ayrım `fontWeight`'e taşınır. `App.tsx`'teki `useFonts` çağrısı ve Barlow
bağımlılığı kaldırılır (açılış da hızlanır).

| Anahtar | Eski | Yeni |
| --- | --- | --- |
| `display` | 30/34, Barlow700, -0.3 | **34/41, w700, -0.4** |
| `title` | 22/26, Barlow700, -0.2 | **28/34, w700, -0.3** |
| `subtitle` | 17/22, Barlow600 | **20/25, w600, -0.2** |
| `body` | 16/24 | **17/22** |
| `bodySoft` | 16/24, inkSoft | **17/22, inkSoft** |
| `small` | 14/20, inkSoft | **15/20, inkSoft** |
| `caption` | 12.5/16, inkSoft | **13/18, inkSoft** |
| `data` | 18/22, Barlow700, tabular | **17/22, w600, tabular** |

Sekiz anahtarın hepsi korunur.

### Gölge — tek kademe yerine üç

| Token | Kullanım | iOS | Android |
| --- | --- | --- | --- |
| `resting` | kağıt üstündeki kart | opacity .04, radius 8, offset 0/2 | elevation 2 |
| `floating` | harita üstünde yüzen | opacity .10, radius 16, offset 0/4 | elevation 8 |
| `lifted` | sheet / modal | opacity .14, radius 28, offset 0/8 | elevation 16 |

`floating` adı korunur → mevcut 6 kullanım kırılmaz.

### Blur ayarı

`glassBlur = { intensity: 40, tint: 'systemThinMaterialLight' }` — BlurView
parametreleri tek yerde.

### Değişmeyen

`brand` yeşili ve `dc` turuncusu dahil tüm semantik renkler, `spacing`
ölçeği, `HIT_SLOP_MIN`, `routeTraveled`. Apple mavisine geçmek logo kimliğini
ve "turuncu = DC/yüksek gerilim" anlamını bozardı.

## Cam primitifi (`src/components/Glass.tsx`)

Tek bileşen, tek kavram:

```tsx
<GlassSurface radius={radius.lg} strong style={...}>{children}</GlassSurface>
```

**Neden tek primitif.** `expo-blur`'ün Android yolu (`BlurTargetView` +
`blurTarget` ref'i) her harita ekranının context sarmalayıp ref geçirmesini
gerektirir — 15 çağrı yerine yayılan bir API. Bunun yerine Android'de blur
`GlassSurface`'in **içinde** yoğun yıkamaya (`glassStrong`, blur yok)
düşürülür. iOS'ta `UIVisualEffectView` arkasındakini kendiliğinden örneklediği
için ekstra tesisata gerek yoktur. İleride Android blur istenirse değişiklik
primitifin içinde kalır, çağrı yerlerinde değil.

**Gölge/clipping tuzağı.** Blur'u yuvarlak köşeye kırpmak için
`overflow:'hidden'` gerekir, ama iOS'ta aynı View'de gölge varsa gölgeyi de
kırpar. Bu yüzden iki katman: dışta gölge + yarıçap + hairline kenar, içte
`overflow:'hidden'` + blur yığını.

**Katman sırası** (arkadan öne): `BlurView` → beyaz yıkama (`glass`, `strong`
ise `glassStrong`) → üstte 1px `glassEdge` parlaklık şeridi (köşelerden
taşmasın diye yarıçap kadar içeriden başlar) → `children`. Arka plan yığınının
tamamı `pointerEvents="none"` — dokunuşları yutmaz.

**Cam olmayan yüzen istisna:** sürüş ekranındaki manevra bandı koyu ve düz
kalır. Direksiyon başında okunabilirlik cam estetiğini yener; Apple da öyle
yapıyor.

**Kurulum:** `npx expo install expo-blur` (elle sürüm yazılmaz), ardından bir
kereye mahsus `npm run ios` ile dev-client yeniden derlenir. Bundle kimliği
`com.eroutes.app` olduğu için ayrı bir uygulama olarak kurulur. Sonrası Metro
üzerinden JS.

## Bileşen haritası (3. adım)

Temel kural bileşen seviyesinde de aynı: bileşen canlı içeriğin üstünde
yüzüyorsa cam, içeriğin kendisiyse düz.

**Cam (`GlassSurface` kullanır):** `SearchField`, `MapControls`, `BackButton`,
`DestinationBar`, `Sheet`, `BottomDrawer` (yalnız tutamaç + başlık bandı),
`RoutePlanSheet`, `MapAppButtons`.

**Düz (yalnız yeni token'ları miras alır):** `Card`, `Button`, `Input`,
`ChipSelect`, `OptionRow`, `Badge`, `StationListItem`, `RouteStationList`,
`PlaceResultList`, `ProvincePicker`, `VehiclePicker`, `StarRating`,
`ScreenPlaceholder`.

**Dokunulmaz (harita çizim öğeleri, cam anlamsız):** `StationPin`,
`RouteStartDot`.

**Özel:** `ManeuverBanner` — yüzen ama koyu düz kalır (sürüş okunabilirliği).

## Ekran haritası

| Ekran | Cam | Düz |
| --- | --- | --- |
| `TabNavigator` | **tab bar** (imza değişiklik) | — |
| `MapScreen` | arama kutusu, HPC/DC/AC çipleri, harita kontrolleri, çekmece tutamağı + başlığı | çekmecedeki istasyon kartları |
| `RouteScreen` | DestinationBar, Harita/İstasyonlar toggle, kontroller, RoutePlanSheet | "Durağı Değiştir" editörü, arama sonuçları, koridor listesi |
| `StationsScreen` | — | tamamı |
| `StationDetailScreen` | — | tamamı; kW/soket/mesafe için Apple'ın istatistik şeridi deseni |
| `NavScreen` | alt durum barı (varış/süre/km) | **manevra bandı koyu düz** |
| `ProfileScreen`, `VehicleFormScreen` | — | tamamı |
| `auth/` (AuthLayout, Login, Register) | — | tamamı |

**Ek dokunuş:** `react-native-maps` `customMapStyle` ile açık/sade harita
stili — Apple'ın soluk haritası referansa asıl benzerliği veren şey.

## Sıra

Bağımlılığa göre; ekranlar sona kalır çünkü o noktada görünümlerinin çoğunu
zaten miras almış olurlar.

1. `theme/index.ts` + `App.tsx`'ten Barlow'un kaldırılması
2. `Glass.tsx` + `expo-blur` + tek seferlik native derleme
3. Ortak bileşenler (~24 dosya)
4. `TabNavigator` + `RootNavigator`
5. `MapScreen` (+ `customMapStyle`)
6. `RouteScreen`
7. `StationsScreen`
8. `StationDetailScreen`
9. `NavScreen`
10. `ProfileScreen`, `VehicleFormScreen`
11. `auth/`

Adım başına bir commit; commit mesajında hangi ekran/katman olduğu belirtilir.

## Riskler

| Risk | Karşılık |
| --- | --- |
| `body` 16→17 her ekranı yeniden akıtır | En geniş etkili tek değişiklik; Apple sadakati için doğru. Her ekranda taşma/kesilme kontrolü kabul ölçütünde. |
| SF Pro, Barlow'dan geniş | `TabNavigator.tsx:40` zaten "Barlow dar olduğu için 'İstasyonlar' sığıyor" diye uyarıyor. 4. adımda etiket genişliği ölçülür; gerekirse tab etiketi `caption` ölçeğine iner. |
| `expo-blur` native | Tek seferlik dev-client derlemesi; Metro tek başına yetmez. |
| Mirza aynı dosyalarda aktif | 4., 6. ve 9. adımlardan sonra `main` dala merge edilir — sonda tek seferde değil, küçük parçalar halinde. |
| Cam yüzeyler dokunuşu yutabilir | Arka plan yığını `pointerEvents="none"`; her cam yüzeyde dokunma testi. |

## Kabul ölçütü

- Her ekranda mevcut tüm işlevler birebir çalışıyor: form gönderimi,
  filtreleme/sıralama, rota hesaplama, durak ekleme, giriş/kayıt akışı,
  "Durağı Değiştir" editörü, canlı takip.
- Dört kapı yeşil (`typecheck`, `lint`, `format:check`, `test`).
- Hiçbir ekranda taşma, kesilme veya okunamayan metin yok.
- `src/hooks/`, `src/services/`, `src/store/`, `src/config/` diff'te yok.
