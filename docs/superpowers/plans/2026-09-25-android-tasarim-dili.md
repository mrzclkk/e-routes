# Android tasarım dili — uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Android'de yüzeyler opak Material, seçim menüleri alttan açılan sayfa (bütün seçenekler + Vazgeç), dokunma geri bildirimi ripple, başlık harf aralığı 0 olsun — iOS'ta hiçbir şey değişmeden.

**Architecture:** Android'e özel görünüm Metro platform uzantılı dosyalarda (`Glass.android.tsx`, `actionSheet.android.ts`) ya da `Platform.OS === 'android'` dalında (`PressableScale`, `theme`) duruyor. Seçim menüsü platformdan bağımsız, saf bir depo (`secimMenusu.ts`) + mevcut `Sheet` üzerine çizen tek bir `SecimMenusu` bileşeninden oluşuyor; `secimSor` imzası ve 6 çağrı yeri değişmiyor.

**Tech Stack:** Expo SDK 57 · React Native 0.86 · React 19 (`useSyncExternalStore`) · Reanimated 4 · Vitest · Android emülatör (Pixel_9_API_36) + iOS Simulator (iPhone 17 Pro).

**Spec:** [`docs/superpowers/specs/2026-09-25-android-tasarim-dili-tasarim.md`](../specs/2026-09-25-android-tasarim-dili-tasarim.md)

**Kim:** Bu planın bütün task'ları **Selim**'in katmanında (`src/components`, `src/navigation`, `src/theme`, `tests`, belgeler). Mirza'nın dosyasına dokunulmuyor.

### Spec'ten sapmalar (plan kararı)

1. **Gece yüzeyi için yeni `surfaceNight` tokenı yok** — mevcut `colors.groupedBackgroundDark` (`#101F2C`, "Gece sürüşünde sayfanın opak zemini") kullanılıyor. Gece sürüşündeki bütün opak zeminler tek renkte buluşur, bir token daha az.
2. **Depo arayüzü:** spec'teki `useSecimIstegi(): SecimIstegi | null` yerine `useSecimMenusu(): { istek, acik }`. Menü kapanırken (Modal aşağı kayarken) içerik boşalmasın diye istek kapanınca da tutuluyor; "kapalı mı" bilgisi `acik` alanında. Spec'teki "onPress çalıştığı anda aktif istek `null`" koşulu "onPress çalıştığı anda `acik === false`" oldu. Ek dışa aktarımlar: `secimDurumu()` (anlık durum) ve `secimAboneOl()` (hook'un kullandığı abonelik — test için de).

## Global Constraints

- iOS'un çalışan kodu değişmez: `src/components/Glass.tsx` ve `src/components/actionSheet.ts` bu dalda **hiç** değişmez.
- Android'e özel görünüm: `.android.tsx`/`.android.ts` dosyası ya da `Platform.OS === 'android'` dalı.
- Yeni bağımlılık yok.
- Dinamik renk yok; marka renkleri ve anlamlar korunur (turuncu = DC).
- Ekran düzeni ve yazı boyutları değişmez; yalnız Android'de negatif `letterSpacing` → 0.
- İkonlar MaterialCommunityIcons'ta kalır.
- Renkler yalnız `src/theme/index.ts`'ten (ekran/bileşen dosyasına hex yazılmaz).
- React Compiler kuralları: render'da `ref.current` yok, effect-içi senkron `setState` yok, saf render.
- Dal: `selim/android-tasarim-dili` (worktree `.claude/worktrees/android-surumu/`); upstream yok — push ayrıca sorulur.
- Bitti sayılmak için dört kapı yeşil: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`.

## Review Focus

1. **Kapanma animasyonu sırasında satıra ikinci dokunuş** — menü kapanırken (Modal aşağı kayarken ~300 ms) kullanıcı aynı satıra tekrar dokunursa seçenek **iki kez çalışmamalı**. → Task 2, test "kapalıyken secimSec hiçbir şey yapmaz".
2. **Seçenek yeni bir menü açıyor** — bir seçeneğin `onPress`'i yeniden `secimSor` çağırırsa (zincir menü), kapanış yeni menüyü **ezmemeli**, yeni menü açık kalmalı. → Task 2, test "onPress içinden açılan yeni menü açık kalır".
3. **Pasif düğmeler Android'de soluk kalmalı** — ripple dalında animasyon kapansa da statik opaklık çarpanı (ör. pasif %45) korunmalı. → Task 5, emülatör adımı (Filtreler ekranında `disabled={!defaultVehicle}` düğmesi, misafirde araç yok → pasif).
4. **Gece sürüşünde koyu yüzey** — `koyu` yüzeyler opak koyu olmalı, üstündeki açık yazılar okunmalı (beyaz zemine düşmemeli). → Task 4, emülatör adımı (gece saati, sürüş ekranı).
5. **iOS'ta istemeden değişiklik** — tema ve `PressableScale`'deki platform dalları iOS değerlerini değiştirmemeli. → Task 1 testi (iOS'ta `letterSpacing` −0.4 korunur) + Task 6 iOS simülatör kontrolü.

---

### Task 1: Tema — ripple rengi ve Android'de harf aralığı 0

**Files:**
- Modify: `src/theme/index.ts` (renkler: `scrim` satırından sonra; tipler: satır 188, 196, 204, 237, 246)
- Test: `tests/theme.test.ts` (yeni)

**Interfaces:**
- Consumes: —
- Produces: `colors.ripple: string` (Task 5). `type.display|title|subtitle|largeTitle|title2.letterSpacing` Android'de `0`.

- [ ] **Step 1: Dalı doğrula**

```bash
cd /Users/selimsen/Desktop/Projects/e-routes/.claude/worktrees/android-surumu
git branch --show-current
git status --short
```

Expected: `selim/android-tasarim-dili`; `git status` boş.

- [ ] **Step 2: Başarısız testi yaz** — `tests/theme.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from 'vitest';

// react-native kaynağı Vitest'te ayrıştırılamıyor (tests/externalMaps.test.ts
// ile aynı yol): Platform'u her testte istenen işletim sistemiyle taklit edip
// temayı taze yüklüyoruz.
async function temaYukle(os: 'ios' | 'android') {
  vi.resetModules();
  vi.doMock('react-native', () => ({
    Platform: {
      OS: os,
      select: (secenekler: Record<string, unknown>) =>
        os in secenekler ? secenekler[os] : secenekler.default,
    },
  }));
  return import('@/theme');
}

afterEach(() => {
  vi.doUnmock('react-native');
});

describe('tema — Android tasarım dili (spec 2026-09-25)', () => {
  it("Android'de başlıkların harf aralığı 0", async () => {
    const { type } = await temaYukle('android');
    for (const ad of ['display', 'title', 'subtitle', 'largeTitle', 'title2'] as const) {
      expect(type[ad].letterSpacing, ad).toBe(0);
    }
  });

  it("iOS'ta harf aralıkları aynen korunur", async () => {
    const { type } = await temaYukle('ios');
    expect(type.display.letterSpacing).toBe(-0.4);
    expect(type.title.letterSpacing).toBe(-0.3);
    expect(type.subtitle.letterSpacing).toBe(-0.2);
    expect(type.largeTitle.letterSpacing).toBe(-0.4);
    expect(type.title2.letterSpacing).toBe(-0.26);
  });

  it('ripple rengi tanımlı', async () => {
    const { colors } = await temaYukle('android');
    expect(colors.ripple).toBe('rgba(13, 34, 51, 0.12)');
  });
});
```

- [ ] **Step 3: Testin başarısız olduğunu gör**

Run: `npx vitest run tests/theme.test.ts`
Expected: FAIL — "Android'de başlıkların harf aralığı 0" (`expected -0.4 to be 0`) ve "ripple rengi tanımlı" (`expected undefined`); iOS testi PASS.

- [ ] **Step 4: Ripple rengini ekle** — `src/theme/index.ts`, `scrim` satırından hemen sonra:

Eski:

```ts
  /** Modal/overlay arka plan karartması (NavScreen çıkış onayı). */
  scrim: 'rgba(13, 34, 51, 0.45)',
```

Yeni:

```ts
  /** Modal/overlay arka plan karartması (NavScreen çıkış onayı). */
  scrim: 'rgba(13, 34, 51, 0.45)',
  /**
   * Android dokunma dalgası (Material ripple) — mürekkebin %12'si. Yalnız
   * `PressableScale`'in Android dalı kullanıyor (spec 2026-09-25, alt iş A).
   */
  ripple: 'rgba(13, 34, 51, 0.12)',
```

- [ ] **Step 5: Beş harf aralığını platforma göre yap** — `src/theme/index.ts`'te şu beş satırı değiştir (her biri kendi token bloğunda, satır 188 / 196 / 204 / 237 / 246):

| Token        | Eski                     | Yeni                                                         |
| ------------ | ------------------------ | ------------------------------------------------------------ |
| `display`    | `letterSpacing: -0.4,`   | `letterSpacing: Platform.select({ ios: -0.4, default: 0 }),` |
| `title`      | `letterSpacing: -0.3,`   | `letterSpacing: Platform.select({ ios: -0.3, default: 0 }),` |
| `subtitle`   | `letterSpacing: -0.2,`   | `letterSpacing: Platform.select({ ios: -0.2, default: 0 }),` |
| `largeTitle` | `letterSpacing: -0.4,`   | `letterSpacing: Platform.select({ ios: -0.4, default: 0 }),` |
| `title2`     | `letterSpacing: -0.26,`  | `letterSpacing: Platform.select({ ios: -0.26, default: 0 }),` |

`display` bloğunun üstündeki tip ölçeği açıklamasına tek satır ekle:

```ts
 * Android'de negatif harf aralığı 0 (Roboto'da sıkışık duruyor; boyutlar aynı —
 * spec 2026-09-25, alt iş A).
```

(`Platform` dosyanın başında zaten `react-native`'den içe aktarılıyor.)

- [ ] **Step 6: Testin geçtiğini gör**

Run: `npx vitest run tests/theme.test.ts`
Expected: PASS (3/3).

- [ ] **Step 7: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/theme/index.ts tests/theme.test.ts
git commit -m "feat(tema): Android ripple rengi; başlıklarda Android harf aralığı 0"
```

Expected: dört kapı hatasız; `npm test` 252 test (249 + 3).

---

### Task 2: Seçim menüsü deposu (`secimMenusu.ts`)

**Files:**
- Create: `src/components/secimMenusu.ts`
- Test: `tests/secimMenusu.test.ts` (yeni)

**Interfaces:**
- Consumes: `type SecimSecenegi` — `src/components/actionSheet.ts` (`{ label: string; onPress: () => void; destructive?: boolean }`).
- Produces:
  - `type SecimIstegi = { baslik: string; mesaj?: string; secenekler: SecimSecenegi[] }`
  - `type SecimDurumu = { istek: SecimIstegi | null; acik: boolean }`
  - `secimIste(istek: SecimIstegi): void`
  - `secimSec(sira: number): void` — önce kapatır, sonra `onPress`
  - `secimKapat(): void`
  - `secimDurumu(): SecimDurumu`
  - `secimAboneOl(dinleyici: () => void): () => void`
  - `useSecimMenusu(): SecimDurumu`

- [ ] **Step 1: Başarısız testleri yaz** — `tests/secimMenusu.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Depo = typeof import('@/components/secimMenusu');
let depo: Depo;

// Depo modül düzeyinde durum tutuyor; her test taze bir kopyayla başlasın.
beforeEach(async () => {
  vi.resetModules();
  depo = await import('@/components/secimMenusu');
});

function istek(onPresler: (() => void)[] = [vi.fn(), vi.fn()]) {
  return {
    baslik: 'Sırala',
    secenekler: onPresler.map((onPress, i) => ({ label: `Seçenek ${i}`, onPress })),
  };
}

describe('secimMenusu — Android seçim menüsü deposu (spec 2026-09-25)', () => {
  it('secimIste isteği açar ve dinleyiciye haber verir', () => {
    const dinleyici = vi.fn();
    depo.secimAboneOl(dinleyici);
    const i = istek();
    depo.secimIste(i);
    expect(depo.secimDurumu()).toEqual({ istek: i, acik: true });
    expect(dinleyici).toHaveBeenCalledTimes(1);
  });

  it("secimSec önce kapatır, sonra onPress'i tam bir kez çağırır", () => {
    let onPressAnindaAcik: boolean | null = null;
    const onPress = vi.fn(() => {
      onPressAnindaAcik = depo.secimDurumu().acik;
    });
    depo.secimIste(istek([vi.fn(), onPress]));
    depo.secimSec(1);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPressAnindaAcik).toBe(false);
    expect(depo.secimDurumu().acik).toBe(false);
  });

  it("secimKapat hiçbir onPress'i çağırmadan kapatır", () => {
    const a = vi.fn();
    const b = vi.fn();
    depo.secimIste(istek([a, b]));
    depo.secimKapat();
    expect(depo.secimDurumu().acik).toBe(false);
    expect(a).not.toHaveBeenCalled();
    expect(b).not.toHaveBeenCalled();
  });

  it('menü açıkken gelen yeni istek eskisinin yerine geçer', () => {
    const eski = istek();
    const yeni = { ...istek(), baslik: 'Haritalarda aç' };
    depo.secimIste(eski);
    depo.secimIste(yeni);
    expect(depo.secimDurumu()).toEqual({ istek: yeni, acik: true });
  });

  it('geçersiz sıra numarası hata fırlatmadan yalnız kapatır', () => {
    depo.secimIste(istek());
    expect(() => depo.secimSec(99)).not.toThrow();
    expect(depo.secimDurumu().acik).toBe(false);
  });

  // Review Focus 1: kapanma animasyonu sırasında ikinci dokunuş.
  it('kapalıyken secimSec hiçbir şey yapmaz (çift dokunma)', () => {
    const onPress = vi.fn();
    depo.secimIste(istek([onPress]));
    depo.secimSec(0);
    depo.secimSec(0);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  // Review Focus 2: zincir menü.
  it('onPress içinden açılan yeni menü açık kalır', () => {
    const ikinci = { ...istek(), baslik: 'Araç seç' };
    depo.secimIste(istek([() => depo.secimIste(ikinci)]));
    depo.secimSec(0);
    expect(depo.secimDurumu()).toEqual({ istek: ikinci, acik: true });
  });

  it('kapanınca son istek içerik için tutulur (kapanma animasyonu boşalmasın)', () => {
    const i = istek();
    depo.secimIste(i);
    depo.secimKapat();
    expect(depo.secimDurumu().istek).toBe(i);
  });

  it('abonelikten çıkınca dinleyici çağrılmaz', () => {
    const dinleyici = vi.fn();
    const cik = depo.secimAboneOl(dinleyici);
    cik();
    depo.secimIste(istek());
    expect(dinleyici).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Testlerin başarısız olduğunu gör**

Run: `npx vitest run tests/secimMenusu.test.ts`
Expected: FAIL — `Failed to resolve import "@/components/secimMenusu"` (dosya yok).

- [ ] **Step 3: Depoyu yaz** — `src/components/secimMenusu.ts`:

```ts
import { useSyncExternalStore } from 'react';
import type { SecimSecenegi } from '@/components/actionSheet';

/**
 * Android seçim menüsünün deposu (spec 2026-09-25, alt iş A).
 *
 * `secimSor` bir fonksiyon — ekrana menü basacak bir bileşeni kendisi
 * çağıramaz. Android'de `actionSheet.android.ts` isteği buraya yazar,
 * `RootNavigator`'a bir kez bağlanan `SecimMenusu` buradan okuyup çizer.
 * Zustand gerekmiyor: tek bir değer + React'in `useSyncExternalStore`'u yeter.
 *
 * İki kural:
 * - Seçimde menü ÖNCE kapanır, SONRA `onPress` çağrılır — seçenek başka bir
 *   menü ya da uygulama açarsa (Google Haritalar) üst üste açılma olmaz.
 * - Kapanınca `istek` silinmez: Modal aşağı kayarken içerik boşalmasın.
 *   "Kapalı mı" bilgisi `acik`ta; kapalıyken `secimSec` hiçbir şey yapmaz
 *   (kapanma animasyonunda ikinci dokunuş seçeneği iki kez çalıştırmasın).
 */
export type SecimIstegi = { baslik: string; mesaj?: string; secenekler: SecimSecenegi[] };
export type SecimDurumu = { istek: SecimIstegi | null; acik: boolean };

let durum: SecimDurumu = { istek: null, acik: false };
const dinleyiciler = new Set<() => void>();

function yaz(yeni: SecimDurumu): void {
  durum = yeni;
  dinleyiciler.forEach((dinleyici) => dinleyici());
}

export function secimIste(istek: SecimIstegi): void {
  yaz({ istek, acik: true });
}

export function secimKapat(): void {
  if (durum.acik) yaz({ ...durum, acik: false });
}

export function secimSec(sira: number): void {
  if (!durum.acik) return;
  const secenek = durum.istek?.secenekler[sira];
  yaz({ ...durum, acik: false });
  secenek?.onPress();
}

export function secimDurumu(): SecimDurumu {
  return durum;
}

export function secimAboneOl(dinleyici: () => void): () => void {
  dinleyiciler.add(dinleyici);
  return () => {
    dinleyiciler.delete(dinleyici);
  };
}

export function useSecimMenusu(): SecimDurumu {
  return useSyncExternalStore(secimAboneOl, secimDurumu);
}
```

- [ ] **Step 4: Testlerin geçtiğini gör**

Run: `npx vitest run tests/secimMenusu.test.ts`
Expected: PASS (9/9).

- [ ] **Step 5: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/components/secimMenusu.ts tests/secimMenusu.test.ts
git commit -m "feat(android): seçim menüsü deposu — önce kapat sonra onPress, çift dokunma korumalı"
```

Expected: dört kapı hatasız; `npm test` 261 test.

---

### Task 3: Android seçim menüsü (`actionSheet.android.ts` + `SecimMenusu` + bağlama)

**Files:**
- Create: `src/components/actionSheet.android.ts`
- Create: `src/components/SecimMenusu.tsx`
- Modify: `src/navigation/RootNavigator.tsx:1` (import) ve `:146-148` (bağlama)

**Interfaces:**
- Consumes: Task 2 — `secimIste`, `secimSec`, `secimKapat`, `useSecimMenusu`, `type SecimIstegi`.
- Produces: Android'de `secimSor(baslik, secenekler, mesaj?)` alttan açılan menüyü açar (6 çağrı yeri değişmeden).

- [ ] **Step 1: Android `secimSor`** — `src/components/actionSheet.android.ts`:

```ts
import { secimIste } from '@/components/secimMenusu';
import type { SecimSecenegi } from '@/components/actionSheet';

export type { SecimSecenegi };

/**
 * Android `secimSor` (spec 2026-09-25, alt iş A). iOS `actionSheet.ts`
 * `ActionSheetIOS` kullanıyor; Android'de `Alert` en fazla 3 düğme gösterdiği
 * için (fark listesi N2 — "Sırala" 7 düğmeden 3'ünü gösteriyordu, Vazgeç
 * yoktu) istek `secimMenusu` deposuna yazılıyor, `SecimMenusu` alttan açılan
 * sayfada bütün seçenekleri + "Vazgeç"i çiziyor. İmza iOS'la aynı.
 *
 * `import type` derlemede siliniyor: Metro bu dosyada `@/components/actionSheet`'i
 * kendisine çözse bile çalışma anında döngü yok; tip denetimi iOS dosyasına
 * göre yapılıyor, iki imza ayrışamaz.
 */
export function secimSor(baslik: string, secenekler: SecimSecenegi[], mesaj?: string): void {
  secimIste({ baslik, secenekler, mesaj });
}
```

- [ ] **Step 2: Menü bileşeni** — `src/components/SecimMenusu.tsx`:

```tsx
import { StyleSheet, Text } from 'react-native';
import ListRow from '@/components/ListRow';
import ListSection from '@/components/ListSection';
import Sheet from '@/components/Sheet';
import { secimKapat, secimSec, useSecimMenusu } from '@/components/secimMenusu';
import { colors, type as typeScale } from '@/theme';

/**
 * Android seçim menüsü (spec 2026-09-25, alt iş A): alttan açılan sayfa,
 * bütün seçenekler + "Vazgeç". `RootNavigator`'a yalnız Android'de bir kez
 * bağlanıyor. `Sheet` React Native `Modal`'ını `onRequestClose` ile kullandığı
 * için geri tuşu ve zemine dokunma menüyü kapatıyor. Kapanınca içerik son
 * istekten çizilmeye devam ediyor ki Modal aşağı kayarken boşalmasın.
 */
export default function SecimMenusu() {
  const { istek, acik } = useSecimMenusu();
  return (
    <Sheet visible={acik} onClose={secimKapat} title={istek?.baslik ?? ''} closeLabel="Vazgeç">
      {istek?.mesaj ? <Text style={styles.mesaj}>{istek.mesaj}</Text> : null}
      {istek ? (
        <ListSection>
          {istek.secenekler.map((secenek, sira) => (
            <ListRow
              key={`${sira}-${secenek.label}`}
              title={secenek.label}
              destructive={secenek.destructive}
              onPress={() => secimSec(sira)}
            />
          ))}
        </ListSection>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  mesaj: { ...typeScale.bodySoft, color: colors.inkSoft },
});
```

- [ ] **Step 3: `RootNavigator`'a bağla** — `src/navigation/RootNavigator.tsx`:

Satır 1, eski:

```ts
import { ActivityIndicator, View, StyleSheet } from 'react-native';
```

Yeni:

```ts
import { ActivityIndicator, Platform, View, StyleSheet } from 'react-native';
```

`import PreferencesScreen …` satırının altına:

```ts
import SecimMenusu from '@/components/SecimMenusu';
```

Dosya sonu, eski:

```tsx
      </Stack.Navigator>
    </NavigationContainer>
```

Yeni:

```tsx
      </Stack.Navigator>
      {/* Android seçim menüsü (spec 2026-09-25): `secimSor` Android'de buraya çizer. */}
      {Platform.OS === 'android' ? <SecimMenusu /> : null}
    </NavigationContainer>
```

- [ ] **Step 4: Tip ve lint**

```bash
npm run typecheck && npm run lint
```

Expected: hatasız.

- [ ] **Step 5: Emülatörü ve Metro'yu hazırla**

```bash
/Users/selimsen/Library/Android/sdk/platform-tools/adb devices
lsof -iTCP:8082 -sTCP:LISTEN | awk 'NR>1{print $1, $2}'
```

Emülatör yoksa: `/Users/selimsen/Library/Android/sdk/emulator/emulator -avd Pixel_9_API_36` (arka planda). 8082'de Metro yoksa worktree'de: `npx expo start --dev-client --port 8082` (arka planda). Sonra uygulamayı taze aç:

```bash
/Users/selimsen/Library/Android/sdk/platform-tools/adb reverse tcp:8082 tcp:8082
/Users/selimsen/Library/Android/sdk/platform-tools/adb shell am force-stop com.eroutes.app
/Users/selimsen/Library/Android/sdk/platform-tools/adb shell am start -n com.eroutes.app/.MainActivity
```

Konum Serdivan değilse: `PATH=/Users/selimsen/Library/Android/sdk/platform-tools:$PATH npm run emu:tr`.

- [ ] **Step 6: N2/N3'ü emülatörde doğrula** — ekran görüntüleriyle (`adb exec-out screencap -p > …`):
  - "Yakındaki İstasyonlar ›" → İstasyonlar paneli → **Sırala** çipi. Expected: alttan açılan sayfada **6 seçeneğin hepsi** + altta "Vazgeç"; başlıkla satırlar arasında boşluk yok (N3).
  - "Fiyat: yüksekten düşüğe"yi seç. Expected: menü kapanır, çip yeni sıralamayı gösterir, liste yeniden sıralanır.
  - Menüyü tekrar aç → **Vazgeç**. Expected: kapanır, sıralama değişmez. Tekrar aç → **geri tuşu** (`adb shell input keyevent KEYCODE_BACK`). Expected: yalnız menü kapanır, uygulama açık kalır. Tekrar aç → üstteki karartılmış haritaya dokun. Expected: kapanır.
  - Bir istasyonun detayı → **Haritalarda aç**. Expected: "Google Haritalar / Başka bir uygulama" satırları + Vazgeç; "Google Haritalar" → Google Haritalar açılır, menü üstte kalmaz.
  - Rota planla → "Rota üzerindeki istasyonlar ›" → sıralama çipi. Expected: 3 seçenek + Vazgeç.
  - **Görsel not:** `Sheet`'in "Vazgeç" düğmesi marka yeşili (tam genişlik). Menü için fazla vurgulu görünürse bunu adım 8'deki rapora yaz (spec kapsamında değiştirilmiyor; karar kullanıcıda).

- [ ] **Step 7: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/components/actionSheet.android.ts src/components/SecimMenusu.tsx src/navigation/RootNavigator.tsx
git commit -m "feat(android): seçim menüsü alttan açılan sayfa — bütün seçenekler + Vazgeç (N2, N3)"
```

- [ ] **Step 8: Gözlemleri not al** — N2/N3 sonucu ve "Vazgeç düğmesi vurgusu" notu Task 6'da fark listesine ve kullanıcı raporuna girer.

---

### Task 4: Opak Material yüzey (`Glass.android.tsx`)

**Files:**
- Create: `src/components/Glass.android.tsx`

**Interfaces:**
- Consumes: `colors.surface`, `colors.line`, `colors.groupedBackgroundDark`, `colors.glassDarkBorder`, `elevation.floating`, `radius.lg` (tema); iOS `GlassSurface`'in props tipi (`import type`).
- Produces: Android'de `GlassSurface` — aynı props (`radius`, `strong`, `interactive`, `koyu`, `style`, `children`, `...ViewProps`).

- [ ] **Step 1: Android yüzeyi yaz** — `src/components/Glass.android.tsx`:

```tsx
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import type GlassIOS from '@/components/Glass';
import { colors, elevation, radius as radiusOlcegi } from '@/theme';

/**
 * Props iOS `GlassSurface`'ten — `import type` derlemede siliniyor, çalışma
 * anında iOS dosyasına bağımlılık yok; tip denetimi `Glass.tsx`'e göre, iki
 * dosyanın arayüzü ayrışamaz.
 */
type Props = ComponentProps<typeof GlassIOS>;

/**
 * Android yüzeyi (spec 2026-09-25, alt iş A — karar A1 · opak Material).
 *
 * iOS'ta yerel Liquid Glass / BlurView yedeği var; Android'de BlurView gerçek
 * blur yapmıyordu, saydam yıkamanın içinden harita yazıları okunuyordu (fark
 * listesi S12). Burada Google Haritalar Android deseni: opak beyaz zemin,
 * ince kenarlık, Material gölge. Gece sürüşünde (`koyu`) opak koyu zemin —
 * sürüş sayfasının büyük basamaktaki opak zeminiyle aynı renk.
 *
 * `strong` opak yüzeyde fark yaratmıyor, `interactive` Android'de karşılıksız;
 * ikisi de props uyumluluğu için kabul edilip yok sayılıyor.
 */
export default function GlassSurface({
  radius = radiusOlcegi.lg,
  strong,
  interactive,
  koyu = false,
  style,
  children,
  ...rest
}: Props) {
  return (
    <View {...rest} style={[styles.yuzey, koyu && styles.koyu, { borderRadius: radius }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  yuzey: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    overflow: 'hidden',
    ...elevation.floating,
  },
  koyu: { backgroundColor: colors.groupedBackgroundDark, borderColor: colors.glassDarkBorder },
});
```

(`strong` ve `interactive` kullanılmıyor; `eslint-config-expo` `ignoreRestSiblings: true` olduğu için `...rest` yanında lint uyarısı vermez. Verirse satırı `strong: _strong` yerine yorumla bırakma — `npm run lint` çıktısına göre `// eslint-disable-next-line @typescript-eslint/no-unused-vars` + gerekçe.)

- [ ] **Step 2: Tip ve lint**

```bash
npm run typecheck && npm run lint
```

Expected: hatasız.

- [ ] **Step 3: S12'yi emülatörde doğrula** — uygulamayı taze aç (Task 3 Step 5'teki `force-stop` + `start`), ekran görüntüleriyle:
  - Ana ekran, çekmece **orta** basamak. Expected: çekmece opak beyaz; arkadaki harita yazıları görünmüyor; farklı tonlu iç dikdörtgen yok.
  - Çekmeceyi **küçük** ve **büyük** basamağa sürükle (`adb shell input swipe …`). Expected: üçünde de opak; düzen aynı (küçük/orta basamakta kenarlardan içeride yüzüyor).
  - Çipler (Hızlı/Ultra/AC/İl-İlçe), sağdaki harita kontrolleri, yükleniyor kutusu: opak beyaz, okunur.
  - Uzaklaştır (Türkiye görünümü): çiplerin altındaki ipucu kapsülü okunur.
  - **Gölge kontrolü:** gölge ağır/kirli görünüyorsa `yuzey`'deki `...elevation.floating` → `elevation: 3` yap, adımı tekrarla.
- [ ] **Step 4: Gece yüzeyini doğrula** (Review Focus 4) — istasyon → yol tarifi → Başlat → sürüş (koyu tema güneşe göre akşam/gece devreye girer; gündüz test ediliyorsa emülatörde Ayarlar → Sistem → Tarih ve saat → "Saati otomatik ayarla" kapalı → saat 22:00). Expected: alt çekmece ve harita kontrolleri **opak koyu**; üstlerindeki yazılar/ikonlar açık renkte ve okunur. Kontrol sonrası saati otomatiğe geri al.

- [ ] **Step 5: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/components/Glass.android.tsx
git commit -m "feat(android): opak Material yüzey — GlassSurface Android dalı (S12)"
```

---

### Task 5: Ripple (`PressableScale` Android dalı)

**Files:**
- Modify: `src/components/PressableScale.tsx` (import satırı 1-8, tema importu, sabit tanımları `AYAR`'ın altı, satır 72, `AnimatedPressable` props'u)

**Interfaces:**
- Consumes: Task 1 — `colors.ripple`.
- Produces: Android'de her `PressableScale` ripple verir (`feedback="none"` hariç), ölçek/solma animasyonu yok; titreşim ve statik opaklık çarpanı aynen.

- [ ] **Step 1: Android dalını ekle** — `src/components/PressableScale.tsx`:

İmport, eski:

```ts
import {
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
```

Yeni:

```ts
import {
  Platform,
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
```

Tema importu, eski: `import { motion } from '@/theme';` → yeni: `import { colors, motion } from '@/theme';`

`const AnimatedPressable = …` satırından hemen önce:

```ts
/**
 * Android (spec 2026-09-25, alt iş A): Material dokunma dalgası; ölçek ve
 * solma yok. Animasyon hedefleri 1'e sabitleniyor ki çağıranın statik
 * opaklığı (pasif düğmenin %45'i) aşağıdaki çarpanla aynen korunsun.
 * Titreşim tablosu iki platformda ortak.
 */
const ANDROID = Platform.OS === 'android';
const RIPPLE = { color: colors.ripple, foreground: true } as const;
```

Satır 72, eski:

```ts
  const { olcek, opaklik, titresim } = AYAR[feedback];
```

Yeni:

```ts
  const ayar = AYAR[feedback];
  const olcek = ANDROID ? 1 : ayar.olcek;
  const opaklik = ANDROID ? 1 : ayar.opaklik;
  const { titresim } = ayar;
```

`AnimatedPressable` açılışı, eski:

```tsx
    <AnimatedPressable
      {...rest}
      style={[style, animasyon]}
```

Yeni:

```tsx
    <AnimatedPressable
      {...rest}
      android_ripple={rest.android_ripple ?? (ANDROID && feedback !== 'none' ? RIPPLE : undefined)}
      style={[style, animasyon]}
```

- [ ] **Step 2: Tip ve lint**

```bash
npm run typecheck && npm run lint
```

Expected: hatasız.

- [ ] **Step 3: Ripple'ı emülatörde doğrula** — uygulamayı taze aç; basılı tutma için `adb shell input swipe X Y X Y 600` (aynı noktada 600 ms), basılıyken ekran görüntüsü:
  - Liste satırı ("Yakındaki İstasyonlar" satırı), çip ("Hızlı şarj"), yuvarlak harita kontrolü, arama kutusu.
  - Expected: ripple görünüyor ve **yuvarlak köşelere kırpılıyor**; ölçek küçülmesi yok.
- [ ] **Step 4 (yalnız ripple köşeden taşıyorsa):** `PressableScale`'de Android'de, düğmenin kendi stilinde `borderRadius` varsa kırp:

`const tabanOpaklik = …` satırının altına:

```ts
  // Android ripple'ı düğmenin yuvarlak köşesine kırpılsın (köşe taşması
  // emülatörde görüldü, spec 2026-09-25 risk tablosu).
  const kirp = ANDROID && typeof StyleSheet.flatten(style)?.borderRadius === 'number';
```

ve `style={[style, animasyon]}` → `style={[style, kirp && styles.kirp, animasyon]}`; dosya sonuna:

```ts
const styles = StyleSheet.create({ kirp: { overflow: 'hidden' } });
```

Step 3'ü tekrarla. Taşmıyorsa bu adımı atla ve ledger'a "ripple köşeye kırpılıyor, fallback gerekmedi" yaz.
- [ ] **Step 5: Pasif düğmeyi doğrula** (Review Focus 3) — İstasyonlar paneli → **Filtrele** (misafirde araç yok). Expected: `disabled={!defaultVehicle}` düğmesi (StationFiltersScreen:88) soluk görünüyor, dokununca ripple ve işlem yok.

- [ ] **Step 6: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add src/components/PressableScale.tsx
git commit -m "feat(android): PressableScale Android'de ripple; ölçek/solma yok, titreşim aynı"
```

---

### Task 6: iOS kontrolü, gözden geçirme ve belgeler

**Files:**
- Modify: `docs/android-fark-listesi.md` (S12, N2, N3 durumları)
- Modify: `kararlar.md` (dosya sonuna yeni bölüm)

**Interfaces:**
- Consumes: Task 1–5.
- Produces: dalın incelemeye hazır hâli.

- [ ] **Step 1: iOS dosyalarının değişmediğini göster**

```bash
git diff main -- src/components/Glass.tsx src/components/actionSheet.ts
```

Expected: boş çıktı.

- [ ] **Step 2: iOS'u simülatörde doğrula** — ana klasördeki (`e-routes/`) Metro 8081'i bu dalın kodunu görmüyor; iOS kontrolü **worktree'den**: iOS simülatöründeki uygulama 8081'e bağlanıyor, bu yüzden ana klasörün Metro'sunu durdurup worktree'de `npx expo start --dev-client` (8081) aç, sonra:

```bash
xcrun simctl terminate booted com.eroutes.app
xcrun simctl launch booted com.eroutes.app
```

Ekran görüntüleriyle Expected: ana ekranda **cam** çekmece ve çipler (Liquid Glass) aynen; "Sırala" iOS'un kendi alttan açılan menüsü (ActionSheetIOS); bir çipe basınca **küçülme animasyonu** var, ripple yok; başlık harf aralığı eskisi gibi sıkı. Kontrol bitince worktree Metro'sunu durdurup ana klasörün Metro'sunu (8081) geri aç.

- [ ] **Step 3: Gözden geçiriciler** — `CLAUDE.md`'deki proje alt ajanları:
  - `react-compiler-purity-reviewer`: `src/components/PressableScale.tsx`, `src/components/SecimMenusu.tsx`, `src/components/secimMenusu.ts`.
  - `repo-conventions-reviewer`: dalın tamamı (`git diff main`).
  Engelleyici bulgu varsa düzelt (TDD), commit'le.

- [ ] **Step 4: Fark listesini güncelle** — `docs/android-fark-listesi.md`:
  - S12 satırı Durum: `düzeltildi (selim/android-tasarim-dili — opak Material yüzey)`
  - N2 satırı Durum: `düzeltildi (selim/android-tasarim-dili — alttan açılan menü)`
  - N3 satırı Durum: `düzeltildi (selim/android-tasarim-dili)`
  - Task 3 Step 6'daki "Vazgeç düğmesi vurgusu" gözlemi varsa yeni satır (N14, Selim, 2b).

- [ ] **Step 5: Kararları kaydet** — `kararlar.md` sonuna:

```markdown

## 2026-09-25 — Android tasarım dili (Faz 2a, alt iş A) (Selim)

Spec: [`docs/superpowers/specs/2026-09-25-android-tasarim-dili-tasarim.md`](docs/superpowers/specs/2026-09-25-android-tasarim-dili-tasarim.md) ·
Plan: [`docs/superpowers/plans/2026-09-25-android-tasarim-dili.md`](docs/superpowers/plans/2026-09-25-android-tasarim-dili.md)

| Konu         | Karar                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| Yüzey        | Opak Material (`Glass.android.tsx`): beyaz + `colors.line` kenarlık + `elevation.floating`; gece `groupedBackgroundDark` |
| Seçim menüsü | Android'de alttan açılan sayfa (`actionSheet.android.ts` → `secimMenusu.ts` → `SecimMenusu`, `Sheet` üzerine) |
| İkonlar      | MaterialCommunityIcons kalır (Material Symbols'e geçilmedi)                                            |
| Dokunma      | Android'de ripple (`colors.ripple`), ölçek/solma yok; titreşim aynı                                    |
| Tipografi    | Boyutlar aynı; Android'de negatif harf aralığı 0                                                       |

**Tuzaklar:**

- Android `Alert` en fazla 3 düğme gösteriyor, fazlası sessizce kayboluyor — Android'de seçim
  için `secimSor` kullan, `Alert.alert`'e 3'ten fazla düğme verme.
- Platform dosyası (`X.android.tsx`) tipini iOS dosyasından `import type` ile alır; tip denetimi
  iOS dosyasına göre yapılıyor (TypeScript platform uzantılarını bilmiyor).
- `Glass.tsx` içindeki eski `Platform.OS === 'android'` dalları artık ölü kod (Android
  `Glass.android.tsx`'i kullanıyor) — iOS dosyasına dokunmama kuralı gereği temizlenmedi.
```

- [ ] **Step 6: Dört kapı + commit**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
git add docs/android-fark-listesi.md kararlar.md
git commit -m "docs(android): tasarım dili kararları; fark listesinde S12, N2, N3 düzeltildi"
```

- [ ] **Step 7: Dur ve onay bekle** (CLAUDE.md: iş parçaları arasında dur) — kullanıcıya: ne değişti, önce/sonra ekran görüntüleri (Android + iOS), nasıl test edilir. Push ve `main`'e birleştirme **ayrıca sorulur**. Onaydan sonra sıradaki: alt iş **B** (geri tuşu).
