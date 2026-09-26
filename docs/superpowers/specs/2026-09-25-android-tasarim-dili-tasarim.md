# Android tasarım dili — tasarım

**Tarih:** 2026-09-25 · **Taban:** `main` @ `6868714` · **Dal:** `selim/android-tasarim-dili`
**Sahip:** Selim (arayüz: `src/components`, `src/navigation`, `src/theme`)
**Üst belge:** [`2026-09-24-android-yol-haritasi-tasarim.md`](2026-09-24-android-yol-haritasi-tasarim.md) → Faz 2a, alt iş **A**
**Girdi:** [`docs/android-fark-listesi.md`](../../android-fark-listesi.md) → S12, N2, N3
**Onay:** Üç bölüm ve iki görsel karar sohbette onaylandı (2026-09-25).

## Amaç

Android sürümü **Android'e özgü görünsün, ama ekran düzeni iOS'la aynı kalsın** ("uyarlanmış" tasarım,
yol haritası kararı). Bu alt iş yalnız görsel temeli kapsar: yüzeyler, seçim menüsü, dokunma geri
bildirimi ve tipografi ayarı.

**Başarı ölçütü**

- Çekmece, çipler ve harita kontrolleri Android'de **opak ve okunur** (S12).
- Seçim menülerinde **bütün seçenekler + "Vazgeç"** görünür; gereksiz boşluk yok (N2, N3).
- Dokunma geri bildirimi Android'de **ripple**.
- **iOS'ta hiçbir piksel değişmez.**

## Faz 2a içindeki yeri

Faz 2a dört bağımsız alt işe bölündü (2026-09-25, kullanıcı onayı): **A** tasarım dili (bu belge) →
**B** geri tuşu (S1, S2) → **C** harita pinleri (S5, N5). **D** (Mirza'nın katmanı: S6, N11, N13, S8,
izinler) için sahip kararı sonraya bırakıldı. B ve C bu belgenin kapsamı dışında.

## Kararlar

| Konu            | Karar                                                                                                     | Gerekçe                                                                                                                                                                                                        |
| --------------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Yüzey           | **A1 · Opak Material**: beyaz zemin, ince kenarlık, Material gölge; gece sürüşünde opak koyu              | Google Haritalar Android deseni; okunurluk kesin; performans maliyeti yok. A2 (gerçek blur) reddedildi: `expo-blur`'un Android blur'u deneysel, haritada kasma riski, Android 12 altında yine saydam, ölçecek telefon yok |
| Seçim menüsü    | **Alttan açılan sayfa menü**: sınırsız satır, yıkıcı seçenek kırmızı, "Vazgeç"; geri tuşu / zemin kapatır | Android `Alert` en fazla 3 düğme gösteriyor (N2); alt sayfa iOS'taki alttan açılan menüyle aynı yerde, başparmağa yakın. Ortada diyalog listesi reddedildi                                                   |
| İkonlar         | **MaterialCommunityIcons kalır** (yol haritasındaki "Material Symbols" maddesi düştü)                      | Zaten Material ailesi, görsel kazanç küçük; `expo-symbols` Android'de ek bir async font — pin bitmap tuzağına yeni kapı; doğrudan MCI kullanan 12 dosyayla tutarlılık                                       |
| Dokunma         | Android'de **ripple**, ölçek/solma animasyonu yok; titreşim aynen                                         | Material deseni; titreşim tablosu (spec K8) tek kaynakta kalır                                                                                                                                                  |
| Tipografi       | Boyutlar **aynı**; Android'de negatif harf aralığı **0**                                                  | Tek ekran düzeni (satır kırılmaları iki platformda aynı); Roboto'da negatif aralık sıkışık                                                                                                                     |
| Dinamik renk    | **Yok**                                                                                                   | Yol haritası kararı: marka renkleri ve anlamlar (turuncu = DC) korunur                                                                                                                                          |

## Dosya stratejisi

**Temel kural:** iOS'un çalışan kodu değişmez. Android'e özel görünüm ya ayrı **`.android.tsx` /
`.android.ts`** dosyasına gider (Metro platforma göre seçer) ya da mevcut dosyada
**`Platform.OS === 'android'`** kontrolünün arkasına yazılır.

| Bileşen                                   | Android'de                                                                | Nasıl                                                                    | iOS dosyası   |
| ----------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------- |
| `src/components/Glass.tsx` (`GlassSurface`) | A1 opak yüzey                                                             | **Yeni** `src/components/Glass.android.tsx`                              | Dokunulmaz    |
| `src/components/SheetBackground.tsx`      | `GlassSurface` üzerinden kendiliğinden opak; düzen aynı (küçük/orta basamakta yüzer) | Değişiklik yok                                                           | Dokunulmaz    |
| `src/components/actionSheet.ts` (`secimSor`) | Alttan açılan menü                                                        | **Yeni** `actionSheet.android.ts` + `secimMenusu.ts` + `SecimMenusu.tsx` | Dokunulmaz    |
| `src/components/PressableScale.tsx`       | Ripple, ölçek/solma yok                                                   | Aynı dosyada `Platform.OS` dalı (24 kullanım + titreşim tablosu tek kaynak) | iOS yolu aynen |
| `src/theme/index.ts`                      | Yeni tokenlar; başlıklarda harf aralığı 0                                 | Token ekleme + `Platform.select`                                          | iOS değerleri aynen |
| `src/navigation/RootNavigator.tsx`        | `SecimMenusu` bir kez bağlanır                                            | `{Platform.OS === 'android' && <SecimMenusu />}`                         | Etkisiz       |

`Glass.tsx` içindeki mevcut `Platform.OS === 'android'` dalları, Android artık `Glass.android.tsx`'i
kullandığı için ölü kod olur; **iOS dosyasına dokunmama kuralı gereği bu işte temizlenmez**
(ayrı küçük iş).

## Bileşen ayrıntıları

### 1. `Glass.android.tsx`

- **Props:** iOS'takiyle aynı (`radius`, `strong`, `interactive`, `koyu`, `style`, `children`, `...rest`).
  Tip iOS dosyasından alınır: `import type GlassIOS from './Glass'` →
  `type Props = ComponentProps<typeof GlassIOS>`. `import type` derlemede silindiği için çalışma
  anında iOS dosyasına bağımlılık yok; iki dosyanın arayüzü ayrışamaz (tip denetimi `Glass.tsx`'e
  göre yapılıyor).
- **Görünüm:** `backgroundColor: colors.surface`, `borderRadius: radius`,
  `borderWidth: StyleSheet.hairlineWidth`, `borderColor: colors.line` (mevcut token — tasarımda
  önerilen yeni `surfaceBorder` yerine), `overflow: 'hidden'` (çocuklar köşeye kırpılır), gölge
  `elevation.floating`.
- **Gece (`koyu`):** `backgroundColor: colors.surfaceNight` (yeni, `#0B1A26` — `glassDarkStrong`'un
  opak hâli), `borderColor: colors.glassDarkBorder`.
- **`strong`:** opak yüzeyde yıkama farkı kalmadığı için görünümü değiştirmez (props uyumluluğu için kabul edilir).
- **`interactive`:** Android'de karşılığı yok, yok sayılır.
- Gölge emülatörde ağır görünürse (8dp) uygulama sırasında `elevation: 3`'e indirilir — görsel kontrol adımı.

### 2. Seçim menüsü

Üç parça; `secimSor(baslik, secenekler, mesaj?)` imzası ve 6 çağrı yeri **değişmez**.

**`src/components/secimMenusu.ts`** — platformdan bağımsız, saf depo (Zustand değil; React'in
`useSyncExternalStore`'u yeter):

```ts
export type SecimIstegi = { baslik: string; mesaj?: string; secenekler: SecimSecenegi[] };

export function secimIste(istek: SecimIstegi): void;   // aktif isteği yazar, dinleyicilere haber verir
export function secimSec(sira: number): void;           // önce kapatır, SONRA secenekler[sira].onPress()
export function secimKapat(): void;                     // onPress çağırmadan kapatır
export function useSecimIstegi(): SecimIstegi | null;   // bileşen tarafı
```

- **Sıra kuralı:** seçimde menü **önce kapanır, sonra** seçeneğin `onPress`'i çağrılır — seçenek
  başka bir menü ya da uygulama açarsa (ör. Google Haritalar) üst üste açılma olmaz.
- **Yerine geçme kuralı:** menü açıkken gelen yeni istek eskisinin yerine geçer.
- Geçersiz sıra numarası hata fırlatmaz, yalnız kapatır.
- `SecimSecenegi` tipi `import type { SecimSecenegi } from './actionSheet'` ile tek kaynaktan gelir.

**`src/components/actionSheet.android.ts`** — `secimSor`'u aynı imzayla dışa aktarır, yalnız
`secimIste({ baslik, secenekler, mesaj })` çağırır. `SecimSecenegi` tipini yeniden dışa aktarır.

**`src/components/SecimMenusu.tsx`** — mevcut (kullanılmayan) `Sheet` bileşeni üzerine:
`visible={istek !== null}`, `onClose={secimKapat}`, `title={istek.baslik}`, `closeLabel="Vazgeç"`.
İçerik: varsa `mesaj` metni, her seçenek için bir satır (`PressableScale feedback="row"`;
`destructive` → `colors.danger`). `Sheet`, React Native `Modal`'ını `onRequestClose` ile kullandığı
için Android geri tuşu menüyü kapatır. `RootNavigator`'a bir kez, `Platform.OS === 'android'`
koşuluyla bağlanır.

### 3. `PressableScale`

- Android'de animasyon hedefleri sabitlenir (`olcek: 1`, `opaklik: 1`) — mevcut animasyon kodu ve
  **statik opaklık çarpanı** (pasif düğmelerin %45 soluk hâli) aynen çalışır, yalnız hareket olmaz.
- `android_ripple={{ color: colors.ripple, foreground: true }}`; `feedback="none"` → ripple yok.
- Titreşim tablosu (spec K8) aynen.
- **Risk — ripple'ın yuvarlak köşeye kırpılması:** planın ilk adımı emülatörde doğrulamak. Kırpılmıyorsa
  Android'de, düğmenin kendi stilindeki `borderRadius` ile `overflow: 'hidden'` eklenir.

### 4. `theme`

- Yeni tokenlar: `colors.surfaceNight: '#0B1A26'`, `colors.ripple: 'rgba(13, 34, 51, 0.12)'`.
- Negatif `letterSpacing` taşıyan 5 tip tokenı (`src/theme/index.ts` satır 188, 196, 204, 237, 246;
  iOS değerleri sırasıyla −0.4, −0.3, −0.2, −0.4, −0.26): her biri
  `letterSpacing: Platform.select({ ios: <o satırın mevcut değeri>, default: 0 })` olur.
- Boyutlar ve iOS değerleri aynı.

## Test ve doğrulama

### Birim testleri (Vitest, önce kırmızı) — `tests/secimMenusu.test.ts`

1. `secimIste` isteği aktif yapar ve dinleyiciye haber verir.
2. `secimSec(i)` menüyü kapatır, `secenekler[i].onPress`'i **tam bir kez** çağırır ve `onPress` çalıştığı anda aktif istek zaten `null`dır (sıra kuralı).
3. `secimKapat` hiçbir `onPress` çağırmadan kapatır.
4. Menü açıkken gelen yeni istek eskisinin yerine geçer.
5. Geçersiz sıra numarası hata fırlatmadan yalnız kapatır.

Görsel parçalar (`Glass.android`, ripple, tipografi) emülatörde doğrulanır — projede bileşen çizim
testi altyapısı yok, bu iş için kurmak gereksiz ağırlık.

### Android (emülatör, önce/sonra ekran görüntüsü)

- **S12:** çekmece üç basamakta da opak; harita yazıları içinden görünmüyor; farklı tonlu iç kutu yok.
- Çipler, harita kontrolleri, İl/İlçe şeridi, yükleniyor kutusu opak ve okunur; gece sürüşünde çekmece + kontroller opak koyu.
- **N2/N3:** "Sırala" 6 seçenek + "Vazgeç"; seçim listeyi yeniden sıralıyor; Vazgeç / geri tuşu / zemine dokunma kapatıyor; boşluk yok; "Haritalarda aç" → Google Haritalar üst üste açılma olmadan; rota-üstü sıralama menüsü tam.
- **Ripple:** satırlar, çipler, yuvarlak düğmeler — görünüyor, köşeye kırpılıyor; pasif düğmeler soluk.
- Başlıklar sıkışık değil.

### iOS

- `git diff main -- src/components/Glass.tsx src/components/actionSheet.ts` boş.
- Simülatörde ana ekran, cam çekmece, "Sırala" (iOS'un kendi menüsü), bir düğmenin basma animasyonu öncekiyle aynı.

## Bitiş ölçütü

- Dört kapı yeşil (`typecheck`, `lint`, `format:check`, `test`); yeni testler RED → GREEN.
- Android ve iOS doğrulamalarının hepsi tamam.
- `react-compiler-purity-reviewer` (`PressableScale`, `SecimMenusu`) ve `repo-conventions-reviewer` engelleyici bulgu vermedi.
- `docs/android-fark-listesi.md`'de S12, N2, N3 → "düzeltildi".
- `kararlar.md`'ye "Android tasarım dili" kararları işlendi (A1, alt sayfa menü, MCI kalır, ripple, tokenlar).

## Riskler

| Risk                                                  | Önlem                                                                                   |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Ripple yuvarlak köşeye kırpılmaz                      | İlk adımda emülatörde doğrula; gerekirse Android'de `overflow: 'hidden'`                 |
| `.android.tsx` ile iOS dosyasının arayüzü ayrışır      | Android dosyası tipi `import type` ile iOS dosyasından alır                              |
| Opak yüzeyde gölge fazla ağır                         | Görsel kontrolde `elevation: 3`'e indir                                                  |
| Menüden açılan ikinci menü/uygulama üst üste biner    | Sıra kuralı (önce kapat, sonra `onPress`) + birim testi                                  |
| iOS'ta istemeden değişiklik                            | iOS dosyalarına dokunulmaz; `git diff` + simülatör kontrolü                              |

## Kapsam dışı

Material You dinamik renk, ekran düzeni değişikliği, yeni bağımlılık, ikonların Material Symbols'e
geçişi, `Glass.tsx`'teki ölü Android dallarının temizliği, harita pinleri (alt iş C), geri tuşu
(alt iş B), Mirza'nın katmanı (alt iş D).
