# Liquid Glass Arayüz Uyarlaması — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** E-Route'un tüm arayüzünü Apple Liquid Glass tasarım diline uyarlamak — saf görsel, hiçbir işlev bozulmadan.

**Architecture:** Token-önce yaklaşım. `src/theme/index.ts` yeni sözlükle yeniden yazılır (hiçbir anahtar silinmez, değerler değişir + cam anahtarları eklenir), tek bir `GlassSurface` primitifi eklenir, sonra ~24 ortak bileşen bu ikisine bağlanır. Ekranlar sona kalır çünkü o noktada görünümlerinin çoğunu bileşenlerden miras almış olurlar.

**Tech Stack:** React Native 0.86.3 · Expo SDK 57 · TypeScript · `expo-blur` (yeni) · `react-native-maps`

**Spec:** [`docs/superpowers/specs/2026-09-09-liquid-glass-arayuz-tasarim.md`](../specs/2026-09-09-liquid-glass-arayuz-tasarim.md)

## Global Constraints

- **Dal:** `selim/liquid-glass` (tabanı `f0303b6`). `main` ve `feature/liquid-glass-redesign` ellenmez.
- **Temel kural:** Canlı içeriğin üstünde yüzen kısmi katmanlar cam; içeriği tamamen devralan yüzeyler düz.
- **Token güvenliği:** `colors`, `type`, `radius`, `spacing`, `elevation` içindeki mevcut anahtarların **hiçbiri silinmez**. Yalnız değer değişir, yeni anahtar eklenir.
- **Dokunulmaz klasörler:** `src/hooks/`, `src/services/`, `src/store/`, `src/config/`, `src/utils/`, `src/data/`. Bunlar diff'te görünürse görev reddedilir.
- **Mantık değişmez:** state yönetimi, Firebase/TomTom/OSRM çağrıları, navigasyon akışları, prop imzaları aynı kalır. Yalnız `style`, `layout`, renk, efekt.
- **Sürüm yönetimi:** Paket eklerken `npx expo install <paket>`. Asla `package.json`'a elle sürüm yazma.
- **Tema kuralı:** Ekran/bileşen dosyalarına hardcoded hex yazma. Renk, boşluk, tipografi `@/theme`'den gelir. **Tek istisna:** `src/theme/mapStyle.ts` (Google Maps stil dizisi ham hex ister).
- **Köşe eğrisi:** `borderRadius` verilen **her** yüzeye `borderCurve: 'continuous'` de eklenir. Apple'ın gerçek köşe eğrisi budur; dairesel köşe uygulamayı anında "RN uygulaması" gibi gösterir.
- **Koyu mod kapsam dışı.** Uygulama açık temada.
- **Test döngüsü:** Bu görsel bir refactor; **yeni birim testi yok**. Vitest `react-native`'i parse edemediği için tema/bileşen test edilemez (repo deseni: yalnız saf modüller test edilir). Her görevin döngüsü: **dört kapı + simülatörde göz kontrolü**.
- **Dört kapı:** `npm run typecheck && npm run lint && npm run format:check && npm test` — dördü de yeşil olmadan commit yok.
- **Simülatör:** `xcrun simctl io booted screenshot <yol>`. Metro'ya DOKUNMA (`kill`/`pkill`/yeni Metro yok) — kullanıcının fiziksel telefonu 8081'e bağlı. Uygulamayı ayakta olan Metro'ya bağla:
  `xcrun simctl openurl booted "com.eroutes.app://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081"`
- **Commit mesajı:** `style(<katman/ekran>): <ne değişti>` · Co-Authored-By satırı **eklenmez**.

---

## File Structure

**Oluşturulacak:**
- `src/components/Glass.tsx` — tek sorumluluk: cam yüzey primitifi (`GlassSurface`)

**Yeniden yazılacak:**
- `src/theme/index.ts` — token sözlüğü

**Değiştirilecek (yalnız stil):**
- `App.tsx` — Barlow yüklemesi kaldırılır
- `src/components/index.ts` — `GlassSurface` dışa açılır
- 24 bileşen + 2 navigasyon dosyası + 10 ekran

**Sınıflandırma** (spec'ten, görev sınırlarını bu belirler):

| Sınıf | Dosyalar |
| --- | --- |
| **Cam** | `SearchField`, `MapControls`, `BackButton`, `DestinationBar`, `Sheet`, `BottomDrawer` (tutamaç+başlık), `RoutePlanSheet`, `MapAppButtons` |
| **Düz — küçük primitifler** | `Card`, `Button`, `Input`, `ChipSelect`, `OptionRow`, `Badge`, `ScreenPlaceholder` |
| **Düz — liste/içerik** | `StationListItem`, `RouteStationList`, `PlaceResultList`, `ProvincePicker`, `VehiclePicker`, `StarRating` |
| **Dokunulmaz** | `StationPin`, `RouteStartDot` (harita çizim öğeleri) |
| **Özel** | `ManeuverBanner` — yüzen ama koyu düz |

---

## Task 1: Token sözlüğü + Barlow'un kaldırılması

**Files:**
- Rewrite: `src/theme/index.ts`
- Modify: `App.tsx` (Barlow `useFonts` bloğu)

**Interfaces:**
- Produces: `colors.glass`, `colors.glassStrong`, `colors.glassEdge`, `colors.glassBorder`, `colors.separator`, `radius.xl`, `elevation.resting`, `elevation.lifted`, `glassBlur` — sonraki tüm görevler bunları tüketir.
- Korunur (kırılmamalı): `colors.{ink,inkPressed,inkSoft,inkMuted,brand,brandPressed,brandSoft,paper,surface,surfaceSunken,line,dc,dcSoft,ac,acSoft,danger,dangerSoft,onInk,scrim,routeTraveled}`, `spacing.{xs..xxxl}`, `radius.{sm,md,lg,pill}`, `type.{display,title,subtitle,body,bodySoft,small,caption,data}`, `elevation.floating`, `HIT_SLOP_MIN`.

- [ ] **Step 1: `src/theme/index.ts` içindeki `colors`'a cam + ayraç anahtarlarını ekle, `line`'ı yumuşat**

```ts
  paper: '#F1F4F6',
  surface: '#FFFFFF',
  surfaceSunken: '#E7EDF1',
  /** Girdi kenarlığı gibi taşıyıcı çizgiler. Liquid Glass'ta daha yumuşak. */
  line: 'rgba(13, 34, 51, 0.10)',
  /** Liste içi ince ayraçlar — `line`'dan daha silik. */
  separator: 'rgba(13, 34, 51, 0.06)',

  /**
   * Cam yüzey katmanları. `GlassSurface` dışında doğrudan kullanma —
   * cam bir yüzey her zaman o primitiften geçer.
   */
  glass: 'rgba(255, 255, 255, 0.55)',
  glassStrong: 'rgba(255, 255, 255, 0.78)',
  glassEdge: 'rgba(255, 255, 255, 0.90)',
  glassBorder: 'rgba(13, 34, 51, 0.06)',
```

- [ ] **Step 2: `radius` ölçeğini büyüt, `xl` ekle**

```ts
export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  /** Sheet ve çekmece — Apple'ın en yuvarlak kademesi. */
  xl: 28,
  pill: 999,
} as const;
```

- [ ] **Step 3: `fonts`'u sistem fontuna çevir (Barlow çıkıyor)**

Yorum bloğunu da güncelle — gerekçe artık "SF Pro, Apple Liquid Glass tipografisi".

```ts
export const fonts = {
  display: Platform.select({ ios: 'System', default: 'sans-serif' }),
  displayMedium: Platform.select({ ios: 'System', default: 'sans-serif' }),
  body: Platform.select({ ios: 'System', default: 'sans-serif' }),
} as const;
```

- [ ] **Step 4: `type` ölçeğini Apple ölçeğine taşı (8 anahtarın hepsi korunur)**

Ağırlık artık `fontFamily` yerine `fontWeight`'te.

```ts
export const type = {
  display: { fontFamily: fonts.display, fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: -0.4, color: colors.ink },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.3, color: colors.ink },
  subtitle: { fontFamily: fonts.displayMedium, fontSize: 20, lineHeight: 25, fontWeight: '600', letterSpacing: -0.2, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 17, lineHeight: 22, color: colors.ink },
  bodySoft: { fontFamily: fonts.body, fontSize: 17, lineHeight: 22, color: colors.inkSoft },
  small: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.inkSoft },
  caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.inkSoft },
  data: { fontFamily: fonts.display, fontSize: 17, lineHeight: 22, fontWeight: '600', fontVariant: ['tabular-nums'], color: colors.ink },
} satisfies Record<string, TextStyle>;
```

- [ ] **Step 5: `elevation`'ı üç kademeye çıkar, `glassBlur` ekle**

`floating` adı korunur (mevcut 6 kullanım kırılmasın).

```ts
export const elevation = {
  /** Kağıt zemin üstündeki kart — neredeyse görünmez. */
  resting: Platform.select({
    ios: { shadowColor: colors.ink, shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
    default: { elevation: 2 },
  }),
  /** Haritanın üstünde yüzen yüzey. */
  floating: Platform.select({
    ios: { shadowColor: colors.ink, shadowOpacity: 0.1, shadowRadius: 16, shadowOffset: { width: 0, height: 4 } },
    default: { elevation: 8 },
  }),
  /** Sheet / modal — en yüksek katman. */
  lifted: Platform.select({
    ios: { shadowColor: colors.ink, shadowOpacity: 0.14, shadowRadius: 28, shadowOffset: { width: 0, height: 8 } },
    default: { elevation: 16 },
  }),
} as const;

/** BlurView parametreleri tek yerde — `GlassSurface` bunu kullanır. */
export const glassBlur = { intensity: 40, tint: 'systemThinMaterialLight' } as const;

export const theme = { colors, spacing, radius, type, fonts, elevation, glassBlur } as const;
```

- [ ] **Step 6: `App.tsx`'ten Barlow yüklemesini kaldır**

`useFonts`, `BarlowSemiCondensed_600SemiBold`, `BarlowSemiCondensed_700Bold` import'larını ve `fontsLoaded`/`fontError` gate'ini sil. Font yüklenmeyi beklemeden render edilir — sistem fontu anında hazır. `@expo-google-fonts/barlow-semi-condensed` bağımlılığını `package.json`'dan **çıkarma** (ayrı commit; şimdi dokunma).

- [ ] **Step 7: Dört kapı**

```bash
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
npm run typecheck && npm run lint && npm run format:check && npm test
```

Beklenen: dördü de yeşil. `fontWeight: '700'` `satisfies Record<string, TextStyle>` altında literal olarak korunur; typecheck hata vermemeli. Verirse `as const` ekleme — `satisfies`'ı bozar; bunun yerine `fontWeight: '700' as const` yaz.

- [ ] **Step 8: Simülatörde göz kontrolü**

Uygulamayı ayakta olan Metro'ya bağla, dört sekmeyi de gez, ekran görüntüsü al. Beklenen: tipografi belirgin şekilde büyümüş ve SF Pro, köşeler daha yuvarlak, ayraçlar silikleşmiş. **Aranan kusur:** taşan/kesilen metin — özellikle tab etiketleri ve dar kartlar.

- [ ] **Step 9: Commit**

```bash
git add src/theme/index.ts App.tsx
git commit -m "style(theme): Liquid Glass token sözlüğü + SF Pro tipografi"
```

---

## Task 2: `expo-blur` + `GlassSurface` primitifi + ilk tüketici

**Files:**
- Create: `src/components/Glass.tsx`
- Modify: `src/components/index.ts`, `src/components/SearchField.tsx`, `package.json` (expo install ile)

**Interfaces:**
- Consumes: Task 1'in `colors.glass*`, `glassBlur`, `radius`, `elevation.floating`.
- Produces: `export default function GlassSurface(props: ViewProps & { radius?: number; strong?: boolean })` — Task 3–11 boyunca her cam yüzey bunu kullanır.

**Neden SearchField bu göreve dahil:** primitif tek başına görünmez. İlk tüketicisiyle birlikte inince görev bağımsız olarak doğrulanabilir hale gelir.

- [ ] **Step 1: `expo-blur`'ü kur**

```bash
npx expo install expo-blur
```

Sürümü elle yazma — Expo SDK 57 matrisinden gelsin.

- [ ] **Step 2: `src/components/Glass.tsx`'i yaz**

```tsx
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors, elevation, glassBlur, radius as radiusOlcegi } from '@/theme';

type Props = ViewProps & {
  /** Köşe yarıçapı. Blur bu yarıçapa kırpılır. */
  radius?: number;
  /** Yoğun harita üstünde okunabilirlik için daha opak yıkama. */
  strong?: boolean;
};

/**
 * Liquid Glass yüzeyi — buzlu cam arka plan + beyaz yıkama + üst parlaklık.
 *
 * SADECE canlı içeriğin (harita, alttaki ekran) üstünde YÜZEN katmanlar için.
 * İçeriği tamamen devralan yüzeyler düz kalır (`colors.surface`); kaydırılan
 * bir listede her satırın arkasında blur olması hem metin kontrastını
 * düşürür hem kare hızını.
 *
 * Android'de blur yok: `expo-blur`'ün Android yolu her çağrı yerinin
 * `BlurTargetView` + ref tesisatı kurmasını istiyor. Onun yerine burada
 * sessizce yoğun yıkamaya düşüyoruz — ileride Android blur istenirse
 * değişiklik bu dosyanın İÇİNDE kalır, 15 çağrı yerinde değil.
 */
export default function GlassSurface({
  radius = radiusOlcegi.lg,
  strong = false,
  style,
  children,
  ...rest
}: Props) {
  const yikama = strong || Platform.OS === 'android' ? colors.glassStrong : colors.glass;

  return (
    <View {...rest} style={[styles.dis, { borderRadius: radius }, style]}>
      {/* Arka plan yığını: dokunuşları yutmaz, yuvarlak köşeye kırpılır.
          Gölge DIŞ katmanda çünkü iOS `overflow:'hidden'` olan bir View'in
          gölgesini de kırpıyor. */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.kirp, { borderRadius: radius }]}
      >
        <BlurView
          intensity={glassBlur.intensity}
          tint={glassBlur.tint}
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: yikama }]} />
        {/* Işığın yüzeyin üstünden geçtiği hissini veren 1px şerit.
            Köşelerden taşmasın diye yarıçapın yarısı kadar içeriden başlar. */}
        <View style={[styles.parlaklik, { marginHorizontal: radius / 2 }]} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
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

- [ ] **Step 3: Barrel'a ekle**

`src/components/index.ts` içine alfabetik sırada:

```ts
export { default as GlassSurface } from '@/components/Glass';
```

- [ ] **Step 4: `SearchField`'ı `GlassSurface`'e taşı**

`styles.kutu`'daki `backgroundColor: colors.surface`, `borderWidth`, `borderColor`, `borderRadius`, `...elevation.floating` kaldırılır — hepsini `GlassSurface` sağlıyor. Dış `<View style={styles.kutu}>` yerine:

```tsx
<GlassSurface radius={radius.pill} style={styles.kutu}>
  {/* magnify ikonu, TextInput, ✕ aynen kalır */}
</GlassSurface>
```

`styles.kutu` yalnız layout'u tutar: `flexDirection`, `alignItems`, `gap`, `minHeight`, `paddingHorizontal`. **`onCancel`, `autoFocus`, `selectTextOnFocus`, ✕ davranışı dahil hiçbir prop/mantık değişmez.**

- [ ] **Step 5: Dev-client'ı yeniden derle (tek seferlik — native modül geldi)**

```bash
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
npm run ios
```

`expo-blur` native olduğu için Metro tek başına yetmez. Bundle kimliği `com.eroutes.app` olduğundan **ayrı bir uygulama** olarak kurulur; eski `com.eroute.app` simülatörde kalır, karıştırma.

- [ ] **Step 6: Dört kapı**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```

`borderCurve` RN 0.86 tiplerinde var; typecheck hata verirse RN sürümünü doğrula, prop'u silme.

- [ ] **Step 7: Simülatörde doğrula**

Harita sekmesindeki "İstasyon ara" kutusu artık cam olmalı: haritanın rengi içinden sızıyor, üstte ince parlaklık şeridi var, tam yuvarlak. **Kritik dokunma testi:** kutuya dokun → klavye açılıyor, yazabiliyorsun, ✕ çalışıyor. Cam arka plan dokunuşu yutuyorsa `pointerEvents="none"` eksiktir.

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json src/components/Glass.tsx src/components/index.ts src/components/SearchField.tsx
git commit -m "style(ui): GlassSurface primitifi + expo-blur, ilk tüketici SearchField"
```

---

## Task 3: Kalan cam bileşenler

**Files:**
- Modify: `src/components/MapControls.tsx`, `BackButton.tsx`, `DestinationBar.tsx`, `Sheet.tsx`, `BottomDrawer.tsx`, `RoutePlanSheet.tsx`, `MapAppButtons.tsx`

**Interfaces:**
- Consumes: Task 2'nin `GlassSurface`.
- Produces: — (yaprak değişiklik)

**Desen (her dosyada aynı):** dış kap `<View>` → `<GlassSurface radius={...}>`; o View'den `backgroundColor`, `borderWidth`, `borderColor`, `borderRadius`, `...elevation.*` kaldırılır; stilde yalnız layout kalır. Prop imzaları, handler'lar, koşullu render mantığı **aynen** korunur.

Yarıçap seçimi: yuvarlak butonlar `radius.pill` · kartlar `radius.lg` · sheet/çekmece `radius.xl`.

- [ ] **Step 1: `MapControls` — üç yuvarlak buton**

Her buton `<GlassSurface radius={radius.pill}>`. `onRecenter`/`onZoomIn`/`onZoomOut` ve `style` prop'u değişmez.

- [ ] **Step 2: `BackButton` — pill**

`<GlassSurface radius={radius.pill}>`, `onPress` varsayılanı (`navigation.goBack()`) ve `style` prop'u korunur.

- [ ] **Step 3: `DestinationBar` — harita üstünde yüzen iki satırlı kart**

`<GlassSurface radius={radius.lg} strong>` — üstünde metin okunacağı için `strong`. `onEditOrigin`/`onEditDestination`/`onSwap` korunur.

- [ ] **Step 4: `Sheet` ve `BottomDrawer`**

`Sheet`: dış kap `<GlassSurface radius={radius.xl}>`.
`BottomDrawer`: **yalnız tutamaç + başlık bandı** cam; içerik alanı `colors.surface` düz kalır (kaydırılan içerik). Mirza'nın üç basamaklı "küçültülmüş" mantığına (`f0303b6`) ve PanResponder'a dokunma.

- [ ] **Step 5: `RoutePlanSheet` ve `MapAppButtons`**

`RoutePlanSheet`: `<GlassSurface radius={radius.xl}>`. `ROUTE_SHEET_PEEK` dışa aktarımı ve değeri değişmez — `RouteScreen` `mapPadding` için kullanıyor.
`MapAppButtons`: her buton `radius.pill` cam.

- [ ] **Step 6: Dört kapı + simülatör**

Harita ve Rota sekmelerinde: kontroller, geri tuşu, DestinationBar, rota kartı cam mı? Her birine **dokun** — hepsi çalışıyor mu? Çekmeceyi sürükle — üç basamak da çalışıyor mu?

- [ ] **Step 7: Commit**

```bash
git add src/components/
git commit -m "style(components): yüzen bileşenler cam yüzeye taşındı"
```

---

## Task 4: Düz küçük primitifler

**Files:**
- Modify: `src/components/Card.tsx`, `Button.tsx`, `Input.tsx`, `ChipSelect.tsx`, `OptionRow.tsx`, `Badge.tsx`, `ScreenPlaceholder.tsx`

**Interfaces:** Consumes Task 1 tokenları. Produces — .

Bunlar cam **değil**. İş: yeni yarıçap/gölge/ayraç token'larına uymak ve boşlukları Apple'ın nefes alan ritmine açmak.

- [ ] **Step 1: `Card` ve `Badge`**

`Card`: `borderRadius: radius.lg`, `borderCurve: 'continuous'`, kenarlık yerine `...elevation.resting`, iç boşluk `spacing.lg` → `spacing.xl`.
`Badge`: `radius.sm`, `caption` tipografisi.

- [ ] **Step 2: `Button`**

`radius.pill` (Apple'ın dolgu butonu tam yuvarlak), dikey boşluk `spacing.md` → `spacing.lg` (min 50pt yükseklik), `subtitle` ağırlığında etiket. `onPress`, `disabled`, varyant prop'ları değişmez.

- [ ] **Step 3: `Input` ve `ChipSelect`**

`Input`: `radius.md`, `borderColor: colors.line` (artık yumuşak), odakta `colors.brand`. Asenkron veri deseni (`key={veri?.id ?? 'yeni'}`) korunur — dokunma.
`ChipSelect`: `radius.pill`, seçili durum `colors.brandSoft` zemin.

- [ ] **Step 4: `OptionRow` ve `ScreenPlaceholder`**

`OptionRow`: ayraç `colors.separator`, satır yüksekliği `HIT_SLOP_MIN`'in altına inmesin.
`ScreenPlaceholder`: `display` başlık + `bodySoft` açıklama, bol boşluk.

- [ ] **Step 5: Dört kapı + simülatör**

Profil ve Araç formu ekranlarında butonlar/girdiler doğru mu? **Form gönderimi hâlâ çalışıyor mu?**

- [ ] **Step 6: Commit**

```bash
git add src/components/
git commit -m "style(components): düz primitifler yeni yarıçap/gölge ölçeğine"
```

---

## Task 5: Liste ve içerik bileşenleri

**Files:**
- Modify: `src/components/StationListItem.tsx`, `RouteStationList.tsx`, `PlaceResultList.tsx`, `ProvincePicker.tsx`, `VehiclePicker.tsx`, `StarRating.tsx`

**Interfaces:** Consumes Task 1 + Task 4. Produces — .

- [ ] **Step 1: `StationListItem`**

En görünür liste satırı. `radius.lg`, `...elevation.resting`, ayraç `colors.separator`, kW değeri `type.data`. Mirza'nın `f0303b6`'da eklediği "Durağa ekle" butonunu ve genişleme davranışını **koru**.

- [ ] **Step 2: `RouteStationList` ve `PlaceResultList`**

İkisi de düz. `PlaceResultList`'in yuvarlak ikon çipi `colors.surfaceSunken`'de kalır, çapı 40 → 44 (Apple'ın liste ikonu daha iri). Ayraçlar `colors.separator`. `onSelect`/`onOpenDetail` imzaları değişmez.

- [ ] **Step 3: `ProvincePicker`, `VehiclePicker`, `StarRating`**

Modal/sheet kapları `radius.xl`, satırlar `separator` ayraçlı. Seçim mantığına dokunma.

- [ ] **Step 4: Dört kapı + simülatör**

İstasyonlar sekmesinde liste, Rota'da koridor listesi ve arama sonuçları. **Filtreleme/sıralama ve il/ilçe seçimi hâlâ çalışıyor mu?**

- [ ] **Step 5: Commit**

```bash
git add src/components/
git commit -m "style(components): liste ve içerik yüzeyleri"
```

---

## Task 6: Navigasyon — cam tab bar

**Files:**
- Modify: `src/navigation/TabNavigator.tsx`, `src/navigation/RootNavigator.tsx`

**Interfaces:** Consumes `GlassSurface`, Task 1 tokenları.

**Bu görevin özel riski:** `TabNavigator.tsx:40`'ta *"Barlow dar olduğu için 'İstasyonlar' sığıyor"* yorumu var. SF Pro daha geniş — bu görevde etiket taşmasını ölçmek zorunlu.

- [ ] **Step 1: Önce `main`'i dala merge et**

```bash
git merge main
```

Mirza aktif; çakışmayı burada küçükken çöz, sonda değil.

- [ ] **Step 2: Tab bar'ı cam yap**

`screenOptions` içine — `tabBarActiveTintColor: colors.brand` ve ikon tanımları korunur:

```tsx
tabBarBackground: () => (
  <GlassSurface radius={0} strong style={StyleSheet.absoluteFill} />
),
tabBarStyle: {
  position: 'absolute',   // altındaki içerik camdan sızsın
  backgroundColor: 'transparent',
  borderTopWidth: 0,      // cam kendi hairline kenarını taşıyor
  elevation: 0,
},
```

`strong` şart: tab bar yoğun harita üstünde duruyor, ince yıkamada etiketler okunmuyor. `radius={0}` çünkü tam genişlik bant — köşe yuvarlaması ekranın kenarına taşar.

- [ ] **Step 3: Etiket taşmasını ölç ve karşıla**

Simülatörde dört etiketi de kontrol et: `Harita`, `İstasyonlar`, `Rota`, `Profil`. "İstasyonlar" taşıyor/kırpılıyorsa `tabBarLabelStyle`'ı `type.caption` ölçeğine indir (13pt). Taşma yoksa dokunma. `TabNavigator.tsx:40`'taki Barlow yorumunu güncelle — artık geçerli değil.

- [ ] **Step 4: Tab bar altındaki içerik boşluğunu düzelt**

Tab bar artık `absolute` olduğu için ekranların altındaki içerik onun arkasına girer. Her ekranın kendi `contentContainerStyle`/`mapPadding`'i 7–11. görevlerde ayarlanacak; burada yalnız `RootNavigator`'ın `headerShown: false` ayarını ve ekran geçiş animasyonunu koru.

- [ ] **Step 5: Dört kapı + simülatör**

Dört sekmeye de geç — hepsi açılıyor mu, tab bar cam mı, etiketler tam mı?

- [ ] **Step 6: Commit**

```bash
git add src/navigation/
git commit -m "style(navigation): cam tab bar + SF etiket ölçeği"
```

---

## Task 7: MapScreen + açık harita stili

**Files:**
- Modify: `src/screens/MapScreen.tsx`
- Create: `src/theme/mapStyle.ts` — Google Maps `customMapStyle` dizisi

**Interfaces:**
- Produces: `export const acikHaritaStili` — `MapView`'ın `customMapStyle` prop'una verilir. `RouteScreen` (Task 8) ve `NavScreen` (Task 10) da tüketir.

- [ ] **Step 1: `src/theme/mapStyle.ts`'i yaz**

Apple'ın soluk haritasına yaklaşan sade stil. Zemin bilinçli olarak sessiz — şarj istasyonu pinleri (turuncu DC / mavi AC) kendi renkleriyle öne çıksın diye.

```ts
/**
 * Google Maps için açık/sade stil — Apple Maps'in soluk zeminine yaklaşır.
 *
 * Ham hex kullanan TEK yer: Google'ın stil şeması tema token'ı kabul etmiyor,
 * `stylers` yalnız string bekliyor. Değerler `@/theme` paletinden türetildi.
 */
export const acikHaritaStili = [
  // Ticari POI etiketleri tamamen kapalı — haritayı istasyon pinleri okusun.
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  // Zemin ve yeşil alan
  { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: '#F4F6F7' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#E4EFE3' }] },
  // Su
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#CDE3EF' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#8DA0AD' }] },
  // Yollar: otoyol biraz daha belirgin, gerisi silik
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#E2E8EC' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#FAFBFC' }] },
  { featureType: 'road.local', elementType: 'geometry', stylers: [{ color: '#FAFBFC' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#5A7183' }] },
  { featureType: 'road', elementType: 'labels.text.stroke', stylers: [{ color: '#FFFFFF' }] },
  // İdari sınır ve yer adları
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#DAE2E7' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#0D2233' }] },
];
```

- [ ] **Step 2: `MapView`'a bağla**

`customMapStyle={acikHaritaStili}`. `PROVIDER_GOOGLE`, `mapPadding`, `onRegionChangeComplete` ve tüm marker mantığı **değişmez**.

- [ ] **Step 3: Üst yüzen bloğu düzenle**

Arama kutusu (zaten cam, Task 2) + HPC/DC/AC çipleri. Çipler `ChipSelect` üzerinden geliyorsa Task 4'ten mirası aldı; harita üstünde yüzdükleri için **cam** olmaları gerekir → burada `GlassSurface radius={radius.pill}` ile sar. Filtre mantığına dokunma.

- [ ] **Step 4: Çekmece ve alt boşluk**

`BottomDrawer` Task 3'te camlandı. Tab bar artık `absolute` olduğu için çekmecenin en alt basamağı tab bar yüksekliği kadar yukarı kalkmalı — `useSafeAreaInsets` + tab bar yüksekliğiyle hesapla. Mirza'nın "küçültülmüş" basamağı korunur.

- [ ] **Step 5: Dört kapı + simülatör**

Harita açık/sade mi? Çipler cam mı? **HPC/DC/AC filtreleri hâlâ süzüyor mu? İstasyona dokununca detay açılıyor mu? Çekmece üç basamakta da çalışıyor mu?**

- [ ] **Step 6: Commit**

```bash
git add src/screens/MapScreen.tsx src/theme/mapStyle.ts
git commit -m "style(MapScreen): cam üst katman + açık harita stili"
```

---

## Task 8: RouteScreen

**Files:**
- Modify: `src/screens/RouteScreen.tsx` (933 satır — en büyük dosya)

**Interfaces:** Consumes `GlassSurface`, `acikHaritaStili`.

**Bu ekranda korunması gereken üç yeni özellik var** — hepsi son iki günde eklendi, hiçbiri bozulmamalı:
1. "Durağı Değiştir" tam ekran editörü (`stopDuzenleAc`/`stopDuzenleKapat`/`konumSec`, `oncekiSecimRef` geri-alma)
2. Mirza'nın canlı takibi + geçilen/kalan yol rengi (`routeTraveled`) + durak ekleme (`waypoints`)
3. Apple stili arama sonuç listesi + alaka filtresi

- [ ] **Step 1: Önce `main`'i dala merge et**

```bash
git merge main
```

- [ ] **Step 2: `customMapStyle` ve harita katmanı**

`customMapStyle={acikHaritaStili}`. İki `Polyline` (geçilen gri / kalan yeşil) ve `RouteStartDot`/varış marker'ları **aynen** kalır.

- [ ] **Step 3: Yüzen üst blok**

DestinationBar (Task 3'te cam) + Harita/İstasyonlar toggle. Toggle harita üstünde yüzüyor → `GlassSurface radius={radius.pill}`. `UST_KAPLAMA` sabiti tipografi büyüdüğü için yeniden ölçülmeli (yorumundaki gerekçeyi koru).

- [ ] **Step 4: Düz kalan yüzeyler**

"Durağı Değiştir" editörü, `PlaceResultList`, `RouteStationList` — hepsi içeriği devraldığı için **düz**. Editörün başlık satırı (`duzenleUst`) `type.title` ile büyür; ✕ dokunma hedefi `HIT_SLOP_MIN` altına düşmesin.

- [ ] **Step 5: Dört kapı + simülatör**

**Tam işlev turu:** rota oluştur → durak satırına dokun → editör açılıyor mu, liste dolu mu → sonuç seç → rota yeniden hesaplanıyor mu → ✕ ile çık → önceki durak geri geliyor mu → koridor listesinden "Durağa ekle" çalışıyor mu.

- [ ] **Step 6: Commit**

```bash
git add src/screens/RouteScreen.tsx
git commit -m "style(RouteScreen): cam yüzen katman, düz editör ve listeler"
```

---

## Task 9: StationsScreen + StationDetailScreen

**Files:**
- Modify: `src/screens/StationsScreen.tsx`, `src/screens/StationDetailScreen.tsx`

İkisi de **tamamen düz** — içeriği devralıyorlar.

- [ ] **Step 1: `StationsScreen`**

Başlık `type.display` (34pt, Apple Large Title). Arama kutusu harita üstünde olmadığı için düz: `colors.surfaceSunken` zemin, `radius.md`. Filtre çipleri `ChipSelect` mirasını alır. Liste satır arası boşluk `spacing.md` → `spacing.lg`.

- [ ] **Step 2: `StationDetailScreen`**

`BackButton` (Task 3'te cam) üstte kalır. Apple'ın "Nüfus / Yükseklik / Alan" istatistik şeridi desenini kW / soket / mesafe için uygula: üç sütun, üstte `caption` etiket, altta `type.data` değer. Soket listesi ve puanlama bölümleri `Card` mirasını alır.

- [ ] **Step 3: Alt boşluk**

Tab bar `absolute` olduğu için `ScrollView`'ların `contentContainerStyle`'ına tab bar yüksekliği kadar `paddingBottom` ekle — yoksa son satır camın arkasında kalır.

- [ ] **Step 4: Dört kapı + simülatör**

**Sıralama/filtreleme, il-ilçe seçimi, istasyon detayında puan verme ve harita uygulaması açma çalışıyor mu?**

- [ ] **Step 5: Commit**

```bash
git add src/screens/StationsScreen.tsx src/screens/StationDetailScreen.tsx
git commit -m "style(Stations+Detail): düz içerik yüzeyleri ve istatistik şeridi"
```

---

## Task 10: NavScreen + ManeuverBanner

**Files:**
- Modify: `src/screens/NavScreen.tsx`, `src/components/ManeuverBanner.tsx`

**Kural burada bilinçli olarak bükülüyor:** manevra bandı yüzen ama **cam değil** — koyu ve düz. Direksiyon başında okunabilirlik cam estetiğini yener; Apple da öyle yapıyor.

- [ ] **Step 1: Önce `main`'i dala merge et**

```bash
git merge main
```

Mirza'nın pusula/heading işi (`useCompassHeading`, `useNavGuide`) burada; **hooks'a dokunma**, yalnız görünüm.

- [ ] **Step 2: `ManeuverBanner` — koyu düz**

Zemin `colors.ink`, metin `colors.onInk`, `radius.lg`, `borderCurve: 'continuous'`, `...elevation.lifted`. Manevra ikonu ve `yonMetni` mantığı (`src/utils/maneuver.ts`) değişmez.

- [ ] **Step 3: Alt durum barı — cam**

Varış saati / kalan süre / km üçlüsü `GlassSurface radius={radius.xl} strong`. Değerler `type.data`. "Rotadan çıktın" bandı ve `BackButton` satırı (`ustRow`) korunur.

- [ ] **Step 4: Harita stili**

`customMapStyle={acikHaritaStili}`. Kamera/heading mantığına dokunma.

- [ ] **Step 5: Dört kapı + simülatör**

Rota oluştur → "Rotayı Başlat" → sürüş ekranı açılıyor mu, manevra bandı okunaklı mı, alt bar cam mı? `xcrun simctl location booted set <lat>,<lon>` ile rota üstünde bir nokta ver, rehberin güncellendiğini gör.

- [ ] **Step 6: Commit**

```bash
git add src/screens/NavScreen.tsx src/components/ManeuverBanner.tsx
git commit -m "style(NavScreen): koyu manevra bandı + cam durum barı"
```

---

## Task 11: ProfileScreen, VehicleFormScreen, auth/

**Files:**
- Modify: `src/screens/ProfileScreen.tsx`, `src/screens/VehicleFormScreen.tsx`, `src/screens/auth/AuthLayout.tsx`, `auth/LoginScreen.tsx`, `auth/RegisterScreen.tsx`

Hepsi **düz**. En küçük ve en düşük riskli grup.

- [ ] **Step 1: `ProfileScreen`**

Kimlik kartı ve araç kartı `Card` mirasını alır. Başlık `type.display`. Kart arası boşluk `spacing.xl`.

- [ ] **Step 2: `VehicleFormScreen`**

`BackButton` + `type.title` başlık satırı korunur. Form alanları `Input` mirasını alır. **Asenkron veri deseni (`key={vehicle?.id ?? 'yeni'}`) kesinlikle korunur** — bu hata projede iki kez yaşandı.

- [ ] **Step 3: `auth/AuthLayout` + Login + Register**

Ortalanmış, bol boşluklu Apple düzeni: marka satırı üstte, form `Card` içinde, birincil eylem `Button` (pill). `onBack` prop'u ve `BackButton` yerleşimi korunur. Hata mesajları `colors.danger` + `type.small`.

- [ ] **Step 4: Dört kapı + simülatör**

**Giriş/kayıt akışı baştan sona çalışıyor mu? Araç ekleme ve düzenleme kaydediyor mu?** (Düzenlemede form dolu açılmalı — asenkron desen kontrolü.)

- [ ] **Step 5: Commit**

```bash
git add src/screens/
git commit -m "style(Profile+Vehicle+auth): düz form ve kart yüzeyleri"
```

---

## Task 12: Kapanış — tam tur, kayıt, birleştirme

**Files:**
- Modify: `kararlar.md`, `package.json` (Barlow bağımlılığının kaldırılması)

- [ ] **Step 1: Son `main` merge'ü**

```bash
git merge main
```

- [ ] **Step 2: Barlow bağımlılığını kaldır**

`@expo-google-fonts/barlow-semi-condensed` artık hiçbir yerde kullanılmıyor. Doğrula, sonra kaldır:

```bash
grep -rn "barlow" --include="*.ts" --include="*.tsx" src/ App.tsx
npm uninstall @expo-google-fonts/barlow-semi-condensed
```

Sonuç boşsa kaldır; değilse önce kalan kullanımı temizle.

- [ ] **Step 3: `kararlar.md`'ye kararları işle**

İki karar kaydedilmeli:
1. **Tipografi Faz 1 kararı geri alındı** — Barlow Semi Condensed çıktı, SF Pro geldi. Gerekçe: Liquid Glass uyarlaması, Apple tipografisine sadakat. Bedeli: marka tipografisi ve Türkçe kelime darlığı avantajı gitti.
2. **Cam kuralı** — yüzen katmanlar cam, devralan yüzeyler düz; `ManeuverBanner` bilinçli istisna (sürüş okunabilirliği); Android'de blur yok, yoğun yıkamaya düşülüyor.

- [ ] **Step 4: Dört kapı + tam simülatör turu**

On ekranın hepsini gez. Kabul ölçütü:
- Her ekranda mevcut tüm işlevler çalışıyor
- Dört kapı yeşil
- Hiçbir ekranda taşma, kesilme, okunamayan metin yok
- `git diff main --stat` çıktısında `src/hooks/`, `src/services/`, `src/store/`, `src/config/` **yok**

- [ ] **Step 5: Commit**

```bash
git add kararlar.md package.json package-lock.json
git commit -m "docs: Liquid Glass kararları + Barlow bağımlılığının kaldırılması"
```

- [ ] **Step 6: Kullanıcıya devret**

`main`'e merge etmeden önce Selim'in görsel onayını al. Merge kararı kullanıcınındır.
