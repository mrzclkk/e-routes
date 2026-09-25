# Android Faz 0–1 — ilk çalıştırma — uygulama planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Android araç zinciri iki Mac'te kurulu; E-Route Android emülatöründe ve gerçek telefonda (debug + release) çalışıyor; Faz 2a planının girdisi olan **Android fark listesi** çıkmış.

**Architecture:** Bu fazda uygulama kodu değişmiyor. İş; makine kurulumu, Google Cloud'da Maps Android anahtarı, Play hesabı, emülatör/telefonda gözlem ve üç küçük ortak-dosya commit'i (paket adı belgesi, `emu:tr` betiği, `CLAUDE.md`). `android/` CNG klasörüdür — prebuild üretir, hiç commit'lenmez, elle düzenlenmez. Tüm Selim işi `e-routes/.claude/worktrees/android-surumu/` worktree'sinde.

**Tech Stack:** Expo SDK 57.0.23 · React Native 0.86.3 · Android SDK 36 (targetSdk/compileSdk 36, minSdk 24) · Azul Zulu JDK 17 · `react-native-maps` (`PROVIDER_GOOGLE`) · Google Maps SDK for Android · Firebase JS SDK.

**Spec:** [`docs/superpowers/specs/2026-09-24-android-yol-haritasi-tasarim.md`](../specs/2026-09-24-android-yol-haritasi-tasarim.md) — bu plan onun **Faz 0 ve Faz 1**'ini uygular. Faz 2a planı, bu planın çıktısı olan fark listesi hazır olunca ayrıca yazılır.

## Global Constraints

- Paket adı **`com.eroutes.app`** — değiştirilmez (Play kaydı açılınca kalıcı).
- `targetSdk 36`, `compileSdk 36`, `minSdk 24` RN 0.86 varsayılanı — elle değiştirilmez.
- JDK: **Azul Zulu 17** (`brew install --cask zulu@17`) — Android Studio'nun JBR'si değil.
- Emülatör: API 36, **"Google Play" sistem imajı**, `arm64-v8a` (Mac'ler Apple Silicon).
- Sürüm yükseltme yok; bağımlılık değişikliği yalnız `npx expo install` ile (bu planda gerekmiyor).
- `android/` ve `ios/` üretilen klasör — commit yok, elle düzenleme yok (`.claude/hooks/guard-paths.sh` bloklar). Native değişiklik gerekirse `app.config.ts` / config plugin.
- `.env` asla commit'lenmez; worktree'ye `cp` ile kopyalanır; değerler özel kanaldan paylaşılır, belgeye yazılmaz.
- Worktree klasörünün adı tam olarak `android` ya da `ios` olamaz (guard hook).
- Dal: `selim/android-ilk-calistirma`, `selim/android-yol-haritasi`'nden açılır.
- Ortak dosyalar (`app.config.ts`, `package.json`, `kararlar.md`, `CLAUDE.md`): küçük, tek amaçlı commit.
- Bitti sayılmak için dört kapı yeşil: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`.
- iOS davranışı değişmez.

## Review Focus

1. **Metro port çakışması** — ana klasörde (`e-routes/`) 8081'de Metro açıkken worktree'den `npm run android` çalıştırılırsa uygulama **ana klasörün** kodunu yükleyebilir. Beklenen: worktree kendi Metro'sunu 8082'de açar ve uygulama onu yükler. → Task 5, Adım 2 ve 6.
2. **Worktree'de `.env` yok ya da eksik** — Firebase/TomTom istekleri başarısız olur, harita yerine "Google Maps anahtarı yok" uyarısı çıkar. Beklenen: `.env` kopyalanmış, üç kritik anahtar dolu. → Task 5, Adım 1.
3. **Maps anahtarı kısıtı yanlış** (paket adı ya da SHA-1) — harita zemini boş/gri, pinler yine çizilir (iOS'ta 2026-09-10'da yaşandı). Beklenen: yollar ve yer adları görünür. → Task 4, Adım 6 + Task 5, Adım 7.
4. **AVD imajı "Google Play" değil** — Play Services yok, Google harita hiç çizilmez. Beklenen: AVD yapılandırmasında `google_apis_playstore`. → Task 3, Adım 8.
5. **`emu:tr` enlem/boylam sırası ters** — `adb emu geo fix` önce boylam alır; ters verilirse konum Suudi Arabistan çölüne düşer. Beklenen: harita Serdivan'da, "Yakındaki İstasyonlar" dolu. → Task 6, Adım 3.

## Kim ne yapar

| Task | Konu | Kim | Nasıl |
| ---- | ---- | --- | ----- |
| 1 | Paket adı kararını belgele | Selim | 🤖 Claude yapabilir |
| 2 | Play Console hesabı | **Mirza** | 👤 elle (tarayıcı, kimlik) — diğer işleri beklemez |
| 3 | Android araç zinciri | **İkisi** (kendi Mac'inde) | 👤 elle (Android Studio arayüzü) + komutlar |
| 4 | Maps Android anahtarı | **Mirza** (+ Selim SHA-1 verir) | 👤 elle (Google Cloud Console) |
| 5 | İlk `npm run android` | Selim | 🤖 Claude + 👤 emülatörde bakış |
| 6 | `emu:tr` + `CLAUDE.md` | Selim | 🤖 Claude yapabilir |
| 7 | Duman testi → fark listesi | Selim (+ Mirza kendi katmanı) | 👤 gözlem + 🤖 belgeleme |
| 8 | Release derleme + izin listesi | Selim | 🤖 Claude + 👤 telefonda bakış |
| 9 | Faz 1 teslimi | Selim | 🤖 kapılar + 👤 onay |

Sıra: Task 2 hemen başlar ve paralel yürür. Task 3 → 4 → 5 → 6 → 7 → 8 → 9 sıralı. Task 1 her an yapılabilir.

---

### Task 1: Paket adı kararını belgele

**Files:**
- Modify: `kararlar.md:102` (proje kurulum tablosu, "Bundle ID / package" satırı)
- Modify: `kararlar.md:2396-2397` ("Android paketi `com.eroute.app` olarak bilerek farklı bırakıldı" paragrafı)
- Modify: `kararlar.md` (dosya sonu — yeni "2026-09-24 — Android" bölümü)
- Modify: `app.config.ts:98-99` (iOS bloğundaki yanlış yorum)
- Modify: `app.config.ts:151` (üstüne yorum)

**Interfaces:**
- Consumes: —
- Produces: `kararlar.md` → `## 2026-09-24 — Android: kararlar ve çalışma düzeni (Selim)` bölümü. Task 4 (SHA-1 satırı) ve Task 2 (hesap bilgisi) bu bölüme ekleme yapar.

- [ ] **Step 1: Worktree'de dalı aç**

```bash
cd /Users/selimsen/Desktop/Projects/e-routes/.claude/worktrees/android-surumu
git switch selim/android-yol-haritasi
git switch -c selim/android-ilk-calistirma
git branch --show-current
```

Expected: `selim/android-ilk-calistirma`

- [ ] **Step 2: `kararlar.md:102` tablo satırını güncelle**

Eski satır:

```markdown
| Bundle ID / package   | `com.eroute.app`                                                                              | Faz 3'te native harita derlemesi için gerekecek; şimdiden sabitlendi                                                                                                                                                                               |
```

Yeni satır:

```markdown
| Bundle ID / package   | `com.eroutes.app` (iOS **ve** Android)                                                        | İlk karar `com.eroute.app` idi; App Store kaydı `com.eroutes.app` ile açıldı (2026-09-10), Android de ona eşitlendi (2026-09-24) — bkz. dosya sonundaki "Android" bölümü |
```

- [ ] **Step 3: `kararlar.md:2396-2397` paragrafını güncelle**

Eski:

```markdown
Android paketi `com.eroute.app` olarak **bilerek farklı bırakıldı** — Play
kaydı henüz yok, iOS'la eşleştirmek gereksiz risk.
```

Yeni:

```markdown
~~Android paketi `com.eroute.app` olarak bilerek farklı bırakıldı.~~
**Güncellendi (2026-09-24):** kod zaten `com.eroutes.app` kullanıyordu
(`793da6e`, 2026-09-09) ve Play kaydı hâlâ yok; Android paketi de
**`com.eroutes.app`** olarak kesinleşti — bkz. dosya sonundaki "Android" bölümü.
```

- [ ] **Step 4: `kararlar.md` sonuna Android bölümünü ekle**

Dosyanın en sonuna (son satırdan sonra bir boş satır bırakarak):

```markdown

## 2026-09-24 — Android: kararlar ve çalışma düzeni (Selim)

Yol haritası: [`docs/superpowers/specs/2026-09-24-android-yol-haritasi-tasarim.md`](docs/superpowers/specs/2026-09-24-android-yol-haritasi-tasarim.md) ·
Faz 0–1 planı: [`docs/superpowers/plans/2026-09-24-android-faz-0-1-ilk-calistirma.md`](docs/superpowers/plans/2026-09-24-android-faz-0-1-ilk-calistirma.md)

| Konu           | Karar                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------- |
| Hedef          | Önce Play kapalı test (12 kişi × 14 gün zorunlu), sonra üretim                              |
| Paket adı      | `com.eroutes.app` — iOS bundle kimliğiyle aynı; **Play'e ilk yüklemeden sonra değişmez**    |
| Derleme        | Tamamen yerel: Android Studio + **Azul Zulu 17**, `.aab` Gradle ile; EAS yok                |
| Tasarım        | "Uyarlanmış": düzen iOS'la aynı, bileşenler Android dilinde; dinamik renk yok               |
| Play hesabı    | Mirza açar (kişisel), Selim'i kullanıcı olarak davet eder                                   |
| Çalışma düzeni | Android işi `.claude/worktrees/android-surumu/` worktree'sinde; dallar `selim/…`, `mirza/…` |

**Tuzaklar (Faz 0'da bulunanlar):**

- `GOOGLE_MAPS_API_KEY_ANDROID` `.env`'de **boştu** — anahtar hiç oluşturulmamıştı.
  Boşken `googleMapsAndroidConfigured` `false` → harita yerine uyarı.
- Worktree adı tam olarak `android`/`ios` olamaz: `guard-paths.sh` yoldaki
  `android/` klasörünü "üretilen native klasör" sanıp her düzenlemeyi blokluyor.
- JDK Zulu 17 olmalı (Expo SDK 57 belgesi); Android Studio'nun gömülü JBR'si daha yeni bir sürüm.
- Emülatör imajı "Google Play" olmalı; AOSP imajında Play Services yok → Google harita çizilmez.

**SHA-1 listesi** (Maps Android anahtarının kısıtı; SHA-1 gizli değildir):

| Anahtar           | SHA-1        | Eklendiği tarih |
| ----------------- | ------------ | --------------- |
| Debug (prebuild)  | _(Task 4)_   | _(Task 4)_      |
| Upload            | _(Faz 3)_    |                 |
| Play imza anahtarı | _(Faz 3)_   |                 |
```

- [ ] **Step 5: `app.config.ts:98-99` yanlış yorumu düzelt**

Eski:

```ts
        // düzeltmek kalıcı olmaz. Android paketi (`com.eroute.app`) ayrı ve
        // bilinçli olarak farklı -- Play kaydı henüz yok.
```

Yeni:

```ts
        // düzeltmek kalıcı olmaz. Android paketi de aynı (`com.eroutes.app`,
        // aşağıdaki `android` bloğu; karar 2026-09-24, kararlar.md → "Android").
```

- [ ] **Step 6: `app.config.ts:151` üstüne yorum ekle**

Eski:

```ts
      android: {
        ...config.android,
        package: 'com.eroutes.app',
```

Yeni:

```ts
      android: {
        ...config.android,
        // DEĞİŞTİRME (Play'e ilk yüklemeden sonra kalıcı). iOS bundle kimliğiyle
        // bilerek aynı -- karar 2026-09-24, kararlar.md → "Android". Maps Android
        // anahtarının kısıtı da bu ada + imza SHA-1'lerine bağlı; ad değişirse
        // harita zemini boş kalır (iOS'ta 2026-09-10'da yaşandı).
        package: 'com.eroutes.app',
```

- [ ] **Step 7: Dört kapıyı çalıştır**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```

Expected: dördü de hatasız; `Tests 245 passed (245)`.

- [ ] **Step 8: Commit**

```bash
git add kararlar.md app.config.ts
git commit -m "docs(android): paket adı com.eroutes.app kararı, eski com.eroute.app notu düzeltildi"
```

---

### Task 2: Play Console geliştirici hesabı (Mirza)

**Files:**
- Modify: `kararlar.md` (Task 1'in Android bölümüne tek satır — hesap açılınca)

**Interfaces:**
- Consumes: —
- Produces: Play Console hesabı + Selim'in erişimi. Faz 3 (dahili test, formlar, mağaza sayfası) buna bağlı. **Bu planın diğer task'ları bunu beklemez.**

- [ ] **Step 1: Hesabı aç** — https://play.google.com/console/signup → hesap türü **"Kendim"** (kişisel) → tek seferlik kayıt ücreti → yasal ad/adres, kimlik belgesi ve telefon doğrulaması. Geliştirici adı mağazada görünür; iletişim e-postası ayrı belirlenebilir.
- [ ] **Step 2: Onayı bekle** — kimlik doğrulaması birkaç gün sürebilir; Console'daki durum bildirimini takip et.
- [ ] **Step 3: Selim'i davet et** — Play Console → **Kullanıcılar ve izinler** → **Yeni kullanıcı davet et** → Selim'in Google hesabı e-postası (Selim ayrıca iletir, belgeye yazılmaz) → uygulama izinleri en az: *Test kanallarına sürüm yayınlama*, *Mağaza varlığını yönetme*.
- [ ] **Step 4: Doğrula** — Selim https://play.google.com/console adresine kendi hesabıyla girip geliştirici hesabını görebiliyor.
- [ ] **Step 5: Kaydet ve commit** — `kararlar.md` Android bölümündeki karar tablosunun altına:

```markdown
**Play hesabı:** açıldı YYYY-AA-GG (onay: YYYY-AA-GG), geliştirici adı "<mağazada görünen ad>"; Selim davet edildi.
```

```bash
git add kararlar.md
git commit -m "docs(android): Play Console hesabı açıldı"
```

---

### Task 3: Android araç zinciri (her iki Mac)

**Files:** — (makine kurulumu; commit yok)

**Interfaces:**
- Consumes: —
- Produces: `java` (Zulu 17), `adb`, `emulator`, `sdkmanager` PATH'te; `ANDROID_HOME`, `JAVA_HOME` tanımlı; `Pixel_9_API_36` adlı AVD. Task 4 (`keytool`) ve Task 5 (`npm run android`) bunları kullanır.

- [ ] **Step 1: JDK 17 (Azul Zulu)**

```bash
brew install --cask zulu@17
/usr/libexec/java_home -V
```

Expected: listede `17.x ... Zulu 17 ... /Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home`

- [ ] **Step 2: Android Studio**

```bash
brew install --cask android-studio
```

Android Studio'yu aç → kurulum sihirbazında **Standard** → SDK'yı varsayılan yere (`~/Library/Android/sdk`) indirsin.

- [ ] **Step 3: SDK bileşenleri** — Android Studio → **Settings → Languages & Frameworks → Android SDK**:
  - **SDK Platforms**: "Android 16 (Baklava)" → *Android SDK Platform 36* + *Sources for Android 36*
  - **SDK Tools**: *Android SDK Build-Tools 36*, *Android SDK Platform-Tools*, *Android Emulator*, *Android SDK Command-line Tools (latest)*
  - **Apply**. (NDK `27.1.12297006` ve CMake'i Gradle ilk derlemede kendisi indirir; indirmezse aynı sekmeden *NDK (Side by side)* ve *CMake* elle işaretlenir.)

- [ ] **Step 4: Ortam değişkenleri** — `~/.zshrc` sonuna ekle:

```bash
# Android (E-Route, 2026-09-24)
export JAVA_HOME=/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
export PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin
```

```bash
source ~/.zshrc
```

- [ ] **Step 5: Lisansları kabul et**

```bash
yes | sdkmanager --licenses
```

Expected: `All SDK package licenses accepted.`

- [ ] **Step 6: Emülatör (AVD)** — Android Studio → **More Actions → Virtual Device Manager → Create virtual device** → **Pixel 9** → sistem imajı: **API 36, "Google Play"** etiketli, `arm64-v8a` (indir) → AVD adı: `Pixel_9_API_36` → **Finish**.

- [ ] **Step 7: Araçları doğrula**

```bash
java -version
echo $ANDROID_HOME
adb version
emulator -list-avds
```

Expected:
- `openjdk version "17...` ve satırda `Zulu17`
- `/Users/<kullanıcı>/Library/Android/sdk`
- `Android Debug Bridge version 1.0.41` (ya da üstü)
- `Pixel_9_API_36`

- [ ] **Step 8: AVD imajının "Google Play" olduğunu doğrula** (Review Focus 4)

```bash
grep -E "^image.sysdir|^PlayStore.enabled" ~/.android/avd/Pixel_9_API_36.avd/config.ini
```

Expected: `image.sysdir.1=system-images/android-36/google_apis_playstore/arm64-v8a/` ve `PlayStore.enabled=true`. `google_apis_playstore` yoksa AVD'yi sil, Step 6'yı "Google Play" imajıyla tekrarla.

- [ ] **Step 9: Emülatörü aç**

```bash
emulator -avd Pixel_9_API_36 >/dev/null 2>&1 &
adb wait-for-device && adb devices
```

Expected: `emulator-5554	device`

- [ ] **Step 10: Gerçek telefon** — Ayarlar → Telefon hakkında → **Yapım numarası**'na 7 kez dokun → Geliştirici seçenekleri → **USB hata ayıklama** açık → USB ile bağla → telefonda "USB hata ayıklamaya izin ver" → **Her zaman izin ver**.

```bash
adb devices
```

Expected: telefonun seri numarası + `device` (`unauthorized` görünüyorsa telefondaki izin penceresini onayla).

---

### Task 4: Google Maps Android anahtarı (Mirza; Selim SHA-1 verir)

**Files:**
- Modify: `kararlar.md` (Android bölümündeki SHA-1 tablosunun "Debug" satırı)
- (`.env` — elle, commit yok)

**Interfaces:**
- Consumes: Task 3 (`keytool` — Zulu 17 ile gelir).
- Produces: `.env` → `GOOGLE_MAPS_API_KEY_ANDROID=<değer>` (iki Mac'te). Task 5 bunu `app.config.ts` üzerinden Android manifest'ine gömer.

- [ ] **Step 1: Debug keystore'u üret ve SHA-1'i al (Selim, worktree'de)**

```bash
cd /Users/selimsen/Desktop/Projects/e-routes/.claude/worktrees/android-surumu
npx expo prebuild --platform android --no-install
keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android | grep "SHA1:"
```

Expected: `SHA1: XX:XX:...` (20 bayt). Bu değeri Mirza'ya ilet — gizli değildir. Prebuild'in `debug.keystore`'u Expo şablonundan gelir, Mirza'nın makinesinde de aynıdır (Mirza isterse aynı komutla doğrular).

- [ ] **Step 2: Maps SDK for Android'i etkinleştir (Mirza)** — Google Cloud Console → iOS Maps anahtarının bulunduğu **aynı proje** → **APIs & Services → Library** → "Maps SDK for Android" → **Enable**.

- [ ] **Step 3: Anahtarı oluştur ve kısıtla (Mirza)** — **APIs & Services → Credentials → Create credentials → API key** → anahtarı düzenle:
  - Ad: `E-Route Android (Maps SDK)`
  - **Application restrictions**: *Android apps* → **Add** → Package name: `com.eroutes.app`, SHA-1: Step 1'deki değer
  - **API restrictions**: *Restrict key* → yalnız **Maps SDK for Android**
  - **Save**. (Kısıtın yayılması birkaç dakika sürebilir.)

- [ ] **Step 4: Değeri paylaş (Mirza → Selim)** — özel kanaldan (git, belge, commit mesajı **değil**).

- [ ] **Step 5: `.env`'e yaz (ikisi, elle)** — ana klasördeki `.env`'de `GOOGLE_MAPS_API_KEY_ANDROID=` satırını doldur (Claude'un hook'u `.env` düzenlemesini bloklar — bu adım insan eliyle). Doğrula:

```bash
grep -cE '^GOOGLE_MAPS_API_KEY_ANDROID=.+' /Users/selimsen/Desktop/Projects/e-routes/.env
```

Expected: `1`

- [ ] **Step 6: SHA-1'i kaydet ve commit** — `kararlar.md` SHA-1 tablosunda "Debug (prebuild)" satırını Step 1'deki değer ve bugünün tarihiyle doldur. (Harita zemininin gerçekten çizildiği Task 5, Step 7'de doğrulanır — Review Focus 3.)

```bash
git add kararlar.md
git commit -m "docs(android): Maps Android anahtarı debug SHA-1 kaydı"
```

---

### Task 5: Worktree'de ilk `npm run android`

**Files:** — (`android/` üretilir, commit yok; derleme hatası çıkarsa düzeltme `app.config.ts`/plugin üzerinden ve ayrı commit)

**Interfaces:**
- Consumes: Task 3 (SDK, JDK, AVD), Task 4 (`.env` anahtarı).
- Produces: emülatörde çalışan debug derleme; Task 6–8 bunun üzerinde çalışır.

- [ ] **Step 1: `.env`'i worktree'ye kopyala ve doğrula** (Review Focus 2)

```bash
cd /Users/selimsen/Desktop/Projects/e-routes/.claude/worktrees/android-surumu
cp /Users/selimsen/Desktop/Projects/e-routes/.env .env
grep -cE '^(GOOGLE_MAPS_API_KEY_ANDROID|EXPO_PUBLIC_FIREBASE_API_KEY|EXPO_PUBLIC_TOMTOM_API_KEY)=.+' .env
git status --short .env
```

Expected: `3`; `git status` hiçbir şey göstermez (`.env` gitignore'da).

- [ ] **Step 2: Port durumunu kontrol et** (Review Focus 1)

```bash
lsof -iTCP:8081 -sTCP:LISTEN | awk 'NR>1{print $1, $2}'
```

Çıktı varsa ana klasörde Metro açıktır → aşağıda `--port 8082` kullanılır (çıktı yoksa da 8082 kullanmak zararsız).

- [ ] **Step 3: Emülatörün açık olduğunu doğrula**

```bash
adb devices
```

Expected: `emulator-5554	device` (yoksa Task 3, Step 9).

- [ ] **Step 4: Derle ve aç**

```bash
npm run android -- --port 8082
```

`preandroid` önce `expo prebuild --platform android` çalıştırır. İlk Gradle derlemesi 10–20 dk sürebilir. Birden fazla cihaz bağlıysa Expo hangisini soracağını sorar → emülatörü seç.

- [ ] **Step 5: Derleme hatası çıkarsa** — hatayı Task 7'deki fark listesine yazılmak üzere not al. Sık görülenler:
  - `SDK location not found` → `echo $ANDROID_HOME` boş; Task 3, Step 4.
  - `Unsupported class file major version` / Gradle JDK hatası → `java -version` 17 değil; Task 3, Step 1 ve 4.
  - `License for package ... not accepted` → `yes | sdkmanager --licenses`.
  - `NDK ... did not have a source.properties` → SDK Tools'tan *NDK (Side by side) 27.1.12297006* elle kur.
  Native düzeltme gerekiyorsa **`android/` elle düzenlenmez**; `app.config.ts` ya da `plugins/` üzerinden, ayrı commit.

- [ ] **Step 6: Worktree'nin kodunun yüklendiğini doğrula** (Review Focus 1) — Metro çıktısının başında:

```
Starting project at /Users/selimsen/Desktop/Projects/e-routes/.claude/worktrees/android-surumu
```

ve ardından `Android Bundled ... index.ts` satırı **bu terminalde** görünmeli. Proje yolu `…/e-routes` (ana klasör) ise durdur, ana klasörün Metro'sunu kapat, Step 4'ü tekrarla.

- [ ] **Step 7: Açılış ve harita zemini** (Review Focus 3)
  - Açılış ekranı → ana ekran; konum izni penceresinde **"Uygulamayı kullanırken"** + **"Tam"** seç.
  - Emülatörün varsayılan konumu Mountain View (ABD) — istasyon yok, bu normal.
  - Expected: harita zemininde **yollar ve yer adları** görünür. Gri/boş zemin → anahtar kısıtı (paket/SHA-1) yanlış ya da henüz yayılmadı: 5 dk bekle, uygulamayı yeniden aç; hâlâ boşsa Task 4, Step 3'ü kontrol et. Zemin yerine "Google Maps anahtarı" uyarısı → `.env` anahtarı boş (Step 1).

---

### Task 6: `emu:tr` betiği + `CLAUDE.md` Android notları

**Files:**
- Modify: `package.json:72` (`"sim:tr"` satırından sonra)
- Modify: `CLAUDE.md:59-61` (Komutlar bloğu)
- Modify: `CLAUDE.md` ("Bu projeye özgü tuzaklar" listesinin sonu)

**Interfaces:**
- Consumes: Task 5 (çalışan emülatör).
- Produces: `npm run emu:tr` — Task 7'deki duman testi konumu buna dayanır.

- [ ] **Step 1: Betiği ekle** — `package.json`:

Eski:

```json
    "sim:tr": "xcrun simctl location booted set 40.7594,30.3444"
  },
```

Yeni:

```json
    "sim:tr": "xcrun simctl location booted set 40.7594,30.3444",
    "emu:tr": "adb emu geo fix 30.3444 40.7594"
  },
```

- [ ] **Step 2: Çalıştır**

```bash
npm run emu:tr
```

Expected: `OK`

- [ ] **Step 3: Konumu uygulamada doğrula** (Review Focus 5) — uygulamada "beni bul" tuşuna dokun. Expected: harita **Serdivan**'a gider; "Yakındaki İstasyonlar" listesi dolar (ör. solarşarj, TEDY, Charge Mahal). Harita **Suudi Arabistan çölünü** gösteriyorsa sıra terstir — betik `30.3444 40.7594` (önce boylam) olmalı.

- [ ] **Step 4: `CLAUDE.md` Komutlar bloğu**

Eski:

```bash
npm run android       # Android emülatöründe derle ve aç
npm start             # derlenmiş uygulama için sunucu (Expo Go DEĞİL)
npm run sim:tr        # simülatör konumunu Serdivan'a ayarla (her sim açılışında)
```

Yeni:

```bash
npm run android       # Android emülatöründe/telefonda derle ve aç (önce prebuild)
                      #   ana klasörde Metro açıksa: npm run android -- --port 8082
npm start             # derlenmiş uygulama için sunucu (Expo Go DEĞİL)
npm run sim:tr        # simülatör konumunu Serdivan'a ayarla (her sim açılışında)
npm run emu:tr        # Android emülatör konumunu Serdivan'a ayarla (adb: önce BOYLAM)
```

- [ ] **Step 5: `CLAUDE.md` tuzaklar listesinin sonuna ekle**

```markdown
- **Android (2026-09-24).** Yol haritası:
  `docs/superpowers/specs/2026-09-24-android-yol-haritasi-tasarim.md`. JDK
  **Azul Zulu 17** (`brew install --cask zulu@17`), Android Studio'nun JBR'si
  değil. Emülatör imajı **"Google Play"** olmalı — AOSP imajında Play Services
  yok, Google harita çizilmez. `GOOGLE_MAPS_API_KEY_ANDROID` boşsa harita yerine
  uyarı çıkar; anahtar `com.eroutes.app` + imza SHA-1'leriyle kısıtlı (liste:
  `kararlar.md` → "Android"). Android işi ayrı worktree'de
  (`.claude/worktrees/android-surumu/`); worktree adı tam olarak `android`/`ios`
  **olamaz** — `guard-paths.sh` yolu native klasör sanıp düzenlemeyi bloklar.
```

- [ ] **Step 6: Dört kapı**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```

Expected: dördü de hatasız; `Tests 245 passed (245)`. `format:check` `package.json`'u şikâyet ederse `npx prettier --write package.json` ve tekrar.

- [ ] **Step 7: Commit**

```bash
git add package.json CLAUDE.md
git commit -m "chore(android): emu:tr betiği; CLAUDE.md Android komutları ve tuzakları"
```

---

### Task 7: Duman testi → Android fark listesi

**Files:**
- Create: `docs/android-fark-listesi.md`

**Interfaces:**
- Consumes: Task 5–6 (emülatörde Serdivan konumlu debug derleme), Task 3 Step 10 (telefon).
- Produces: `docs/android-fark-listesi.md` — satır biçimi `| # | Ekran/akış | Gözlem | Beklenen | Sahip | Öncelik | Durum |`; **Faz 2a planının tek girdisi**. Öncelik değerleri yalnız `2a` (ilk kapalı testten önce şart) ya da `2b` (test sırasında cila).

- [ ] **Step 1: Dosyayı oluştur**

```markdown
# Android fark listesi

Faz 1 duman testinin çıktısı; Faz 2a planının girdisi. Yol haritası:
[`docs/superpowers/specs/2026-09-24-android-yol-haritasi-tasarim.md`](superpowers/specs/2026-09-24-android-yol-haritasi-tasarim.md)

**Nasıl eklenir:** her gözlem bir satır. **Sahip** = dosyanın katmanı (`src/screens|components|navigation|theme` → Selim,
`src/services|hooks|store|config` → Mirza, ortak dosya → ikisi). **Öncelik** = `2a` (ilk kapalı testten önce şart) ya da
`2b` (test sırasında cila). **Durum** = `doğrulanacak` / `var` / `yok` / `düzeltildi (<commit>)`.
Cihaz sütununda: `emü` (Pixel_9_API_36, debug) · `tel-debug` · `tel-release`.

## Şüpheliler (spec'ten — doğrula ya da ele)

| #   | Ekran/akış          | Gözlem                                                              | Beklenen                                          | Sahip | Öncelik | Durum        |
| --- | ------------------- | ------------------------------------------------------------------- | ------------------------------------------------- | ----- | ------- | ------------ |
| S1  | Geri tuşu — ana ekran | Panel açıkken / rota planlarken / istasyon seçiliyken geri         | En üst geçici durum kapanır, uygulama kapanmaz    | Selim | 2a      | doğrulanacak |
| S2  | Geri tuşu — sürüş   | Sürüşte geri                                                        | "Navigasyonu bitir?" onayı                         | Selim | 2a      | doğrulanacak |
| S3  | Kenardan kenara     | Çekmece kapalı basamak + sürüş alt boşluğu; gesture ve 3 tuşlu gezinme | İçerik gezinme çubuğunun altında kalmaz          | Selim | 2a      | doğrulanacak |
| S4  | Form sayfaları      | Ayarlar, Hesap, Araçlar, Tercihler, Harita modları basamakları      | iOS'taki gibi açılır, kaydırılır, kapanır          | Selim | 2a      | doğrulanacak |
| S5  | Harita pinleri      | Pin içi ikon, etiket kapsülü, küme sayısı                           | Boş/kırpık pin yok                                 | Selim | 2a      | doğrulanacak |
| S6  | Yaklaşık konum      | İzinde "Yaklaşık" seçilince yakındaki liste + sürüş                  | Liste çalışır; sürüşten önce hassas konum istenir  | Mirza | 2a      | doğrulanacak |
| S7  | Klavye / formlar    | Araç formu, puan formu, giriş/kayıt, ayarlar                        | Alan klavyenin altında kalmaz                      | Selim | 2a      | doğrulanacak |
| S8  | Destek e-postası    | Emülatörde e-posta uygulaması yok                                    | Çökme yok; yedek yol (`mailto:`/kopyala)           | Mirza | 2a      | doğrulanacak |
| S9  | Harici harita       | "Haritalarda aç" → Google Haritalar / `geo:` seçicisi               | Seçilen uygulama hedefle açılır                    | Mirza | 2a      | doğrulanacak |
| S10 | Gece sürüş          | Durum çubuğu + gezinme çubuğu ikon renkleri                          | Koyu haritada okunur                               | Selim | 2b      | doğrulanacak |
| S11 | Firestore           | İlk açılışta istasyon yükleme, puan yazma                            | Takılma/zaman aşımı yok                            | Mirza | 2a      | doğrulanacak |
| S12 | Cam yüzeyler        | Çip, çekmece, harita kontrolleri (bugünkü BlurView yedeği)          | Okunur; tasarım temeli (2a) ile Material yüzeye geçecek | Selim | 2a | doğrulanacak |

## Duman testi kontrol listesi

- [ ] Giriş (e-posta) ve misafir girişi; çıkış
- [ ] Harita: kümeler → yakınlaşınca pinler → etiketler (zoom ≥ 15)
- [ ] İstasyon detayı (canlı doluluk, puanlar, "Haritalarda aç")
- [ ] Arama (istasyon + yer), "Son Arananlar"
- [ ] Filtreler + çipler (Hızlı/Ultra/AC) + İl/İlçe
- [ ] Rota planlama, rota-üstü istasyonlar, durak ekleme, OSRM atfı görünür
- [ ] Sürüş: gündüz/gece, sonraki manevra, rotadan çıkınca yeniden hesaplama, "Bitir"
- [ ] Araç formu (ekle/düzenle), araç seçici
- [ ] Puanlama formu
- [ ] Ayarlar, hesap silme (misafir + kayıtlı), KVKK ve gizlilik bağlantıları
- [ ] Destek e-postası

## Yeni gözlemler

| #  | Ekran/akış | Gözlem | Beklenen | Sahip | Öncelik | Cihaz | Durum |
| -- | ---------- | ------ | -------- | ----- | ------- | ----- | ----- |

## Derleme notları

_(Task 5'te karşılaşılan derleme hataları ve çözümleri)_

## Manifest izinleri

_(Task 8 — release derlemenin birleştirilmiş manifest'inden; her izin için `tut` / `blokla`)_

## Performans (gerçek telefon, release)

_(Task 8)_
```

- [ ] **Step 2: Emülatörde duman testi** — kontrol listesini baştan sona yürü. Her şüpheliyi `var` / `yok` olarak işaretle, gözlem sütununu ne gördüğünle güncelle. Listede olmayan her farkı "Yeni gözlemler"e satır olarak ekle (N1, N2, …). Task 5'teki derleme hatalarını "Derleme notları"na yaz.

- [ ] **Step 3: Telefonda tekrarla (debug)** — telefonu bağla, `npm run android -- --port 8082` → cihaz olarak telefonu seç. Harita, pinler, arama, rota ve sürüş akışlarını tekrarla; yalnız telefonda görülen farkları `tel-debug` cihazıyla ekle. S3'ü telefonun gezinme ayarında hem **hareketler** hem **3 düğmeli** gezinmeyle dene.

- [ ] **Step 4: Mirza'nın katmanı** — Mirza S6, S8, S9, S11'i kendi makinesinde/telefonunda doğrular ve sonuçları aynı dosyaya işler (kendi dalında ya da bu dala commit).

- [ ] **Step 5: Commit**

```bash
git add docs/android-fark-listesi.md
git commit -m "docs(android): Faz 1 fark listesi — duman testi bulguları"
```

---

### Task 8: Release derleme + izin listesi + performans

**Files:**
- Modify: `docs/android-fark-listesi.md` ("Manifest izinleri" ve "Performans" bölümleri)

**Interfaces:**
- Consumes: Task 7'nin dosyası.
- Produces: izin listesi (Faz 2a'da Mirza'nın `android.blockedPermissions` işi bunu kullanır) + performans bulguları (Faz 2a'nın koşullu performans işlerini tetikler ya da elenir).

- [ ] **Step 1: Telefonda release derleme**

```bash
npx expo run:android --variant release --port 8082
```

Cihaz sorulursa telefonu seç. Expo şablonunda release derleme **debug keystore ile imzalanır** — bu yüzden Task 4'teki debug SHA-1 kısıtıyla harita çalışır (Play'e giden sürüm için upload/Play imza SHA-1'leri Faz 3'te eklenir). Release derleme Metro'ya bağlanmaz; JS pakete gömülüdür.

- [ ] **Step 2: Release'e özgü sorunlar** — uygulama açılıyor mu, çökme var mı? Kontrol listesindeki harita, arama, rota ve sürüş akışlarını hızlıca tekrarla; yalnız release'te görülen farkları `tel-release` cihazıyla "Yeni gözlemler"e ekle. Çökme olursa:

```bash
adb logcat -d -s AndroidRuntime:E ReactNativeJS:E | tail -40
```

çıktısını satıra ekle (öncelik `2a`).

- [ ] **Step 3: Performans gözlemi** — Serdivan'da, zoom 12–15 arasında pin yoğun bölgede:
  - Haritayı hızlı kaydır/yakınlaştır — takılma var mı?
  - Çekmeceyi üç basamak arasında sürükle — akıcı mı?
  - Aramaya hızlı yaz — tuşlar gecikiyor mu?
  - Sürüş ekranında 5 dk (emülatörde değil, telefonda) — ısınma/takılma?
  Her gözlemi "Performans" bölümüne yaz: `akıcı` / `hafif takılma` / `belirgin kasma`. **Belirgin kasma** varsa Faz 2a'daki koşullu işler (Mirza: `HomeContext` konum referansı + liste sanallaştırma) `2a` olarak "Yeni gözlemler"e eklenir.

- [ ] **Step 4: Birleştirilmiş manifest izinlerini çıkar**

```bash
M=$(find android/app/build/intermediates -path '*merged_manifest*' -name AndroidManifest.xml | grep -i release | head -1)
echo "$M"
grep -oE 'uses-permission[^>]*android:name="[^"]+"' "$M" | sed -E 's/.*android:name="([^"]+)"/\1/' | sort -u
```

Expected: ilk satır bir dosya yolu, ardından izin listesi (ör. `android.permission.ACCESS_FINE_LOCATION`, `android.permission.INTERNET`, …). Listeyi "Manifest izinleri" bölümüne tablo olarak yaz: `| İzin | Kimden (tahmin) | tut/blokla |`. Hedef küme (spec): konum (hassas + yaklaşık), internet, titreşim, ekranı açık tutma → bunlar `tut`, geri kalanlar `blokla` adayı.

- [ ] **Step 5: Commit**

```bash
git add docs/android-fark-listesi.md
git commit -m "docs(android): release derleme, izin listesi ve performans bulguları"
```

---

### Task 9: Faz 1 teslimi

**Files:** —

**Interfaces:**
- Consumes: Task 1–8.
- Produces: `selim/android-ilk-calistirma` dalı Mirza'nın incelemesine hazır; Faz 2a planı ve Android tasarım dili spec'i için girdi.

- [ ] **Step 1: Dört kapı**

```bash
npm run typecheck && npm run lint && npm run format:check && npm test
```

Expected: dördü de hatasız; `Tests 245 passed (245)`.

- [ ] **Step 2: iOS'un etkilenmediğini doğrula** — bu fazın kod değişikliği yalnız `app.config.ts` yorumları ve `package.json` betiği. Ana klasörde (`e-routes/`, main) değil, worktree'de iOS prebuild'in hâlâ çalıştığını gör:

```bash
npx expo prebuild --platform ios --no-install
```

Expected: hatasız biter (Xcode derlemesi gerekmez — yalnız yapılandırma üretimi).

- [ ] **Step 3: Dalı gönder ve Mirza'ya haber ver**

```bash
git push -u origin selim/android-ilk-calistirma
```

Mirza'ya: fark listesi (`docs/android-fark-listesi.md`), kendi satırları (S6, S8, S9, S11 + "Mirza" sahipli yeni gözlemler) ve Task 2/4 durumu.

- [ ] **Step 4: Dur ve onay bekle** (CLAUDE.md: iş parçaları arasında dur) — kullanıcıya özet: ne kuruldu, fark listesinde kaç `2a` / `2b` madde var, nasıl test edildi. Onaydan sonra sıradaki iki iş:
  1. **Android tasarım dili spec'i** — `superpowers:brainstorming` ile (Selim; spec'teki "Android tasarım dili" tablosu başlangıç noktası).
  2. **Faz 2a planı** — `superpowers:writing-plans` ile; girdi = fark listesindeki `2a` satırları + tasarım dili spec'i.
