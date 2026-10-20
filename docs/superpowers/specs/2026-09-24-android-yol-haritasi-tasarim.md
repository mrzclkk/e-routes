# Android — yol haritası — tasarım

**Tarih:** 2026-09-24 · **Taban:** `main` @ `419f95f` · **Dal:** `selim/android-yol-haritasi`
**Sahipler:** Selim (arayüz: `src/screens`, `src/components`, `src/navigation`, `src/theme`, mağaza görselleri) +
Mirza (servis/yapılandırma: `src/services`, `src/hooks`, `src/store`, `src/config`, imzalama, Play hesabı ve formları)
**Onay:** Dört bölüm sohbette tek tek onaylandı (2026-09-24). Bu belge onların birleşimi.
**Durum (2026-10-20):** kutular `kararlar.md` → "Android" kayıtlarına göre işaretlendi; işaretsiz olan = yapılmadı, kısmen yapıldı ya da kanıtı yok.

## Amaç

E-Route'u **aynı kod tabanından** Android'e çıkarmak:

1. **Önce Play kapalı test**, herkese açık yayın ikinci aşama.
2. Harita, liste, arama, rota ve sürüş Android'de iOS'la **aynı işlevle** çalışır.
3. Ekran düzeni iOS'la aynı kalır; bileşenler **Android'in görsel diline**
   uyarlanır ("uyarlanmış" tasarım, bkz. [Android tasarım dili](#android-tasarım-dili)).

**Başarı ölçütü:** 12+ kapalı test kullanıcısı uygulamayı Play'den kurup
kullanabiliyor; 14 günlük zorunlu test dolduğunda üretim erişimi başvurusu
yapılabiliyor; iOS sürümü bu süreçte hiç bozulmuyor.

## Alınan kararlar

| Konu              | Karar                                                                              | Gerekçe                                                                                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hedef             | Önce kapalı test, sonra üretim                                                     | Yeni kişisel Play hesabı zaten 12 test kullanıcısı × 14 gün kapalı test istiyor                                                                                      |
| Play hesabı       | **Mirza** açar (kişisel), Selim'i Play Console'a kullanıcı olarak davet eder       | Apple hesabı da Mirza'da; geliştirici adı mağazada görünür ve hesap sahibi sonradan değişmez                                                                         |
| Hesabın zamanı    | Bu hafta içinde (kodu beklemeden, kodla paralel)                                   | Kod hesaba bağlı değil; ama kimlik doğrulaması günler sürebilir ve Faz 3'te (~1,5 hafta sonra) hesap hazır olmalı                                                    |
| Derleme hattı     | **Tamamen yerel**: Android Studio + JDK 17, `.aab` Gradle ile, Play Console'a elle | iOS'taki Xcode akışıyla aynı; yeni servis yok, `.env` makineden çıkmıyor. EAS bilinçli olarak yok                                                                    |
| Paket adı         | **`com.eroutes.app`** (iOS bundle kimliğiyle aynı)                                 | Kod zaten bunu kullanıyor; `kararlar.md`'deki "`com.eroute.app` bilerek farklı" notu Play kaydı yokken yazılmıştı, artık geçersiz. **Play kaydı açılınca değişmez** |
| Tasarım derinliği | **Uyarlanmış**: düzen tek, bileşenler Android dilinde                              | Tam Material 3 düzeni iki ekran yapısı bakımı + 1–2 hafta gecikme demekti                                                                                            |
| Dinamik renk      | **Yok** (Material You duvar kâğıdı rengi kullanılmaz)                              | Marka renkleri ve anlamlar korunur — turuncu = "yüksek gerilim / DC şarj"                                                                                            |
| Çalışma düzeni    | Android işi **ayrı git worktree'de**; dallar her zamanki gibi `selim/…`, `mirza/…` | Ana klasör main/iOS'ta kalır; Android derlemesi ve dal değişimi onu bozmaz (bkz. [Çalışma düzeni](#çalışma-düzeni))                                                  |
| Kapsam dışı       | Tablet, Android Auto, bildirimler, EAS, tam Material 3 düzeni, dinamik renk        | YAGNI — yayından sonra ayrıca değerlendirilir                                                                                                                        |

## Mevcut durum (2026-09-24 taraması)

**Hazır olanlar**

- Android yedek yolları kodda zaten var: `GlassSurface` (BlurView yıkaması),
  `Icon` (MaterialCommunityIcons), `secimSor` (`Alert`), `externalMaps`
  (Google + `geo:` seçicisi), klavye `behavior: 'height'`, tema fontu `sans-serif`.
- Firebase **JS SDK** → `google-services.json` gerekmiyor; oturum AsyncStorage'da.
- `app.json` Android adaptive icon (üç katman) + `app.config.ts` Maps Android
  anahtarı alanı (`GOOGLE_MAPS_API_KEY_ANDROID`) + `googleMapsAndroidConfigured` bayrağı.
- `npm run android` / `preandroid` (prebuild) betikleri var; özel eklentiler
  (`withSceneLifecycle`, `withUserScriptSandboxingDisabled`) yalnız iOS'a dokunuyor.
- OSRM `https` → Android'in düz metin (cleartext) yasağına takılmıyor.
- RN 0.86 varsayılanları: `targetSdk 36`, `compileSdk 36`, `minSdk 24` (Android 7+).
- `expo-symbols` 57 Android'de **Material Symbols** destekliyor (yeni paket gerekmez).
- Uygulama içi hesap silme var (`SettingsScreen`).

**Eksikler / riskler**

- Mac'te **Android SDK, JDK ve emülatör yok**; `android/` hiç üretilmedi.
- **`GOOGLE_MAPS_API_KEY_ANDROID` `.env`'de boş** — anahtar hiç oluşturulmamış; boşken
  `googleMapsAndroidConfigured` `false` olur ve harita yerine uyarı mesajı çıkar.
- **`BackHandler` hiç yok** — Android geri tuşu/hareketi ana ekranın iç durumlarını
  kapatmıyor; sürüşte onaysız çıkıyor (bugün `navigation.goBack()`).
- **`android.versionCode` tanımlı değil** — iOS `buildNumber` tuzağının eşi:
  her prebuild 1'e düşürür.
- **Konum izni** Android'in "yaklaşık / hassas" ayrımını atıyor
  (`src/services/location.ts` → `toPermission`).
- Form sayfaları `presentation: 'formSheet'` + basamaklar (`fitToContents` dahil) —
  Android davranışı doğrulanmadı.
- Harita pinleri hiç Android'de görüntüye çevrilmedi (boş/kırpık pin riski).
- `app.config.ts` yorumu Android paketini hâlâ `com.eroute.app` diye anlatıyor (yanlış).

## Strateji — 14 günü erken başlat

Yeni kişisel hesapta üretime çıkmak için **12 test kullanıcısının 14 gün
kesintisiz** kapalı testte kayıtlı kalması gerekiyor; bu süre kısaltılamıyor ve
takvimin çoğunu belirliyor. Test sırasında yeni sürüm yüklemek sayacı
sıfırlamıyor. Bu yüzden:

- Kapalı teste **"kullanılabilir"** bir sürümle girilir (Faz 2a'nın bitiş ölçütü),
  **"kusursuz"** bir sürümü beklemeden.
- Cila (Faz 2b + tasarım cilası) **test süresince** yapılır.
- Faz 2a'yı uzatan her gün yayını bir gün geciktirir; 2b'yi uzatmak geciktirmez.

## Çalışma düzeni

**Worktree nedir?** Aynı repodan açılmış ikinci bir çalışma klasörü: kendi dalı
ve dosyaları olur, geçmiş ve commit'ler ortaktır. Birinde dal değiştirmek ya da
derleme almak ötekini etkilemez.

| Klasör                                       | Ne için                                                                     |
| -------------------------------------------- | --------------------------------------------------------------------------- |
| `e-routes/`                                  | `main`, iOS, simülatör, Mirza'nın işlerini inceleme                         |
| `e-routes/.claude/worktrees/android-surumu/` | Android işi (Selim'in makinesinde; `.git/info/exclude` ile yok sayılıyor)   |

- **Worktree'nin adı tam olarak `android` ya da `ios` olamaz.** `.claude/hooks/guard-paths.sh`
  yolun herhangi bir yerindeki `android/` / `ios/` klasörünü "üretilen native klasör"
  sayıp her düzenlemeyi engelliyor (2026-09-24'te yaşandı; klasör bu yüzden `android-surumu`).
- **Her iş yine kendi dalında:** worktree içinde `git switch -c selim/android-<konu> origin/main`,
  bitince her zamanki gibi main'e merge. Uzun ömürlü tek bir `android` dalı **yok** —
  5–6 hafta ayrı kalan dal büyük çakışma üretir.
- **Worktree'ye özel kurulum** (bir kez): `npm ci` (lock dosyasına dokunmaz),
  `.env`'i ana klasörden kopyala (gitignore'da, worktree'ye kendiliğinden gelmez),
  `android/` prebuild ile worktree'nin içinde üretilir.
- **İki Metro aynı anda:** iki klasörde birden sunucu çalışacaksa Android tarafı
  `npx expo start --port 8082`.
- **iOS'u koruma kuralı:** main'e giren Android değişikliği iOS davranışını
  değiştirmemeli. Android'e özel görünüm farkı mümkünse **ayrı `.android.tsx`
  dosyasında** (Metro platforma göre otomatik seçer — ör. `Glass.android.tsx`),
  değilse `Platform.OS` koruması altında. Her merge öncesi iOS simülatöründe kısa kontrol.
- Mirza kendi makinesinde aynı düzeni kurabilir; worktree makineye özeldir, repoya girmez.

## Fazlar — genel bakış

| Faz                     | İçerik                                                                                          | Süre (tahmini)          | Kim                                    |
| ----------------------- | ----------------------------------------------------------------------------------------------- | ----------------------- | -------------------------------------- |
| **0 · Hazırlık**        | Play hesabı, Android araç zinciri, emülatör + cihaz, Maps Android anahtarı, paket adı kaydı     | 1–3 gün (hesap paralel) | Hesap: Mirza · Kurulum: ikisi          |
| **1 · İlk çalıştırma**  | `npm run android`, derleme hataları, duman testi, **Android fark listesi**, tasarım spec'i      | 1–2 gün                 | İkisi                                  |
| **2a · Engelleyiciler** | Geri tuşu, kenardan kenara, form sayfaları, pinler, yaklaşık konum, izinler, **tasarım temeli** | ~1,5 hafta              | Katmana göre                           |
| **3 · İlk test sürümü** | `versionCode`, imzalama, `.aab`, dahili test + Play imza SHA-1, formlar, mağaza sayfası         | 2–4 gün                 | Mirza: imza/formlar · Selim: görseller |
| **4 · Kapalı test**     | ≥14 gün; **Faz 2b + tasarım cilası** bu sürede; haftalık güncelleme                             | ≥14 gün (sabit)         | İkisi                                  |
| **5 · Üretim**          | Üretim erişimi başvurusu, inceleme, kademeli yayın, Android vitals                              | ~1 hafta                | Mirza                                  |

**Toplam: ~5–6 hafta.** Kritik yol: Play hesap onayı → ilk kapalı test sürümü →
14 gün → üretim incelemesi.

## Faz 0 — Hazırlık

- [x] **Mirza:** Play Console kişisel geliştirici hesabı (tek seferlik ücret, kimlik + telefon doğrulaması). Bu hafta.
- [x] **Mirza:** Selim'i Play Console'a kullanıcı olarak davet et (mağaza sayfası + sürüm yetkisi).
- [x] **Mirza:** Google Cloud → Maps SDK for Android etkin; **Android anahtarını oluştur** (bugün `.env`'de boş) ve `com.eroutes.app` + **debug SHA-1** ile kısıtla (prebuild'in ürettiği `android/app/debug.keystore` iki makinede aynı → tek SHA-1; `keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android`). Değeri iki `.env`'e özel kanaldan.
- [x] **İkisi:** Android Studio (SDK Platform 36, Build-Tools 36, platform-tools, Emulator); JDK = **Azul Zulu 17** (`brew install --cask zulu@17` — Expo SDK 57 kurulum belgesi; Android Studio'nun JBR'si değil); `~/.zshrc` → `ANDROID_HOME`, `JAVA_HOME`, `PATH` (`platform-tools`, `emulator`).
- [x] **İkisi:** Emülatör (AVD) — Pixel, API 36, **"Google Play" sistem imajı** (düz AOSP imajında Play Services yok → Google harita çizilmez).
- [ ] **İkisi:** Gerçek telefonda Geliştirici seçenekleri + USB hata ayıklama.
- [x] **Ortak küçük commit:** `kararlar.md` → paket adı kararı (`com.eroutes.app`, eski notun geçersizliği); `app.config.ts` → yanlış `com.eroute.app` yorumunu düzelt.

## Faz 1 — İlk çalıştırma

Dal: `selim/android-ilk-calistirma` (worktree'de).

- [x] `npm run android` → emülatör; derleme hatalarını çöz.
- [x] `package.json` → `"emu:tr": "adb emu geo fix 30.3444 40.7594"` — **dikkat: önce boylam, sonra enlem** (`sim:tr`'nin tersi). Gerçek telefonda konum gerçek GPS'tir.
- [ ] **Duman testi:** giriş/misafir, harita + kümeler, istasyon detayı (canlı doluluk), arama, filtreler + İl/İlçe, rota planlama + rota-üstü istasyonlar, sürüş (gündüz/gece, yeniden hesaplama), araç formu, puanlama, ayarlar/hesap silme, KVKK ve gizlilik bağlantıları, harici harita, destek e-postası.
- [x] **Release derleme** de dene (`npx expo run:android --variant release`) — R8/Hermes sorunları yalnız orada çıkar; performans ölçümü gerçek telefonda release ile yapılır.
- [x] Birleştirilmiş manifest'teki izinleri oku (`android/app/build/intermediates/merged_manifest*/…/AndroidManifest.xml`) — Faz 2a'daki `blockedPermissions` listesinin girdisi.
- [x] **Çıktı — Android fark listesi** (`docs/android-fark-listesi.md`): her madde = gözlem + sahibi (Selim/Mirza) + öncelik (**2a** engelleyici / **2b** cila).
- [x] **Çıktı — Android tasarım dili spec'i** (`docs/superpowers/specs/YYYY-MM-DD-android-tasarim-dili-tasarim.md`, yazıldığı günün tarihiyle; Selim): aşağıdaki özetin ayrıntısı.

**Faz 1'de doğrulanacak şüpheliler:** geri tuşu/hareketi; kenardan kenara ekran
(gesture vs 3 tuşlu gezinme); form sayfası basamakları; pin görüntüye çevirme
(boş/kırpık pin, etiket kapsülü); yaklaşık konum; klavye/formlar; emülatörde
e-posta uygulaması yokluğu; `geo:` seçicisi; gece teması durum/gezinme çubuğu
renkleri; varsayılan gereksiz manifest izinleri; Firestore bağlantısı (takılma).

## Faz 2a — Engelleyiciler (ilk kapalı testin kapısı)

### Selim (arayüz)

- [x] **Geri tuşu/hareketi.** Kural: _geri, ekrandaki en üst geçici durumu kapatır; hiçbiri yoksa sistem davranışı._
  - Ana ekran sırası: arama odağı/klavye → panel yığını (`pop`) → rota planlama → seçili istasyon → çıkış.
  - Sürüş: geri = mevcut **"Navigasyonu bitir?"** onayını aç (doğrudan `goBack` değil).
  - Yığın ve form sayfası ekranlarını React Navigation zaten geri alıyor — dokunulmaz.
  - Karar mantığı saf fonksiyon (`geriKarari(durum)`, `sheetPanels.ts` gibi) + **Vitest**; çağıran kanca `src/navigation/useAndroidBack.ts`.
  - `predictiveBackGestureEnabled: false` şimdilik kalır (Faz 4'te yeniden bakılır).
- [ ] **Kenardan kenara ekran:** çekmece kapalı basamak boşluğu (`collapsedBottomGap`), sürüş ekranı alt boşluğu, durum/gezinme çubuğu ikon renkleri (gece dahil) — gesture ve 3 tuşlu gezinmede.
- [x] **Form sayfaları** (Ayarlar, Hesap, Araçlar, Tercihler, Harita modları): basamaklar Android'de bozuksa Android'e özel `presentation: 'modal'`. _(Yapıldı 2026-09-28: basamaklar bozuk değildi, `modal`'a gerek kalmadı; tutamaç + üst boşluk düzeltildi — `kararlar.md` "Android cila 1".)_
- [x] **Harita pinleri:** boş/kırpık çıkarsa `tracksViewChanges` ilk çizimde açık → `onLayout` sonrası kapalı; etiket kapsülü genişliği.
- [x] **Tasarım temeli** (bkz. aşağıdaki bölüm): `GlassSurface`, `Icon`, `PressableScale`, `theme`. _(Yapıldı 2026-09-25; sapma: `Icon` Material Symbols'e geçmedi, MaterialCommunityIcons kaldı — `kararlar.md` "Android tasarım dili".)_
- [x] Yaklaşık konumda gösterilecek uyarı/istem arayüzü (Mirza'nın `precise` bilgisini tüketir).

### Mirza (servis / yapılandırma)

- [x] **Yaklaşık konum:** `LocationPermission` tipine `precise: boolean` (tip Mirza'da; `toPermission` Android `accuracy: 'fine' | 'coarse'` okur) + Vitest. Yaklaşıkta yakındaki listesi çalışır; **"Başlat"tan önce hassas konum** istenir (Android 12+ "hassasa yükselt" penceresi).
- [x] **Manifest izinleri:** `app.config.ts` → `android.blockedPermissions`. Hedef: yalnız konum (hassas + yaklaşık), internet, titreşim, ekranı açık tutma. Gerçek liste Faz 1'deki manifest okumasından.
- [x] **Dış bağlantılar:** Google Haritalar + `geo:` seçicisi; `expo-mail-composer` kullanılamıyorsa yedek (`mailto:` ya da adresi kopyala).
- [ ] **Koşullu** (yalnız Faz 1 gösterirse): Firestore takılıyorsa `initializeFirestore` + long-polling ayarı; gerçek cihazda release kasıyorsa ertelenen iki iş öne çekilir — `HomeContext` konum referansı + liste sanallaştırma (`kararlar.md`, 2026-09-23 performans taraması).

### Bitiş ölçütü (= ilk kapalı test sürümüne izin)

- Gerçek telefonda **release** derleme çökmüyor.
- Geri tuşu kurala uyuyor (ana ekran + sürüş).
- Harita, pinler, rota ve sürüş hassas konumla çalışıyor.
- Tasarım temeli yerinde.
- Dört kapı yeşil (`typecheck`, `lint`, `format:check`, `test`); her dal diğer kişinin gözünden geçti; iOS simülatöründe davranış değişmedi.

## Android tasarım dili

Ayrıntısı Faz 1'de yazılacak ayrı spec'te; buradaki kapsam:

- **Düzen iOS'la aynı** (çipler üstte, arama sayfada, sağda harita kontrolleri); ekranlar tek.
- Arayüz zaten dört bileşenden geçtiği için değişiklik oralarda toplanır:

| Bileşen          | iOS (bugün)                          | Android (hedef)                                                                    | Faz |
| ---------------- | ------------------------------------ | ---------------------------------------------------------------------------------- | --- |
| `GlassSurface`   | Yerel Liquid Glass / BlurView yedeği | **Material tonal yüzey** (bugünkü BlurView yedeği Android'de gerçek blur yapmıyor) | 2a  |
| `Icon`           | SF Symbols                           | **Material Symbols** (`expo-symbols` → `{ ios, android }` adları)                  | 2a  |
| `PressableScale` | Ölçek/saydamlık animasyonu           | **Ripple** (`android_ripple`)                                                      | 2a  |
| `theme`          | Sistem fontu, iOS gölgeleri          | **Roboto yazı ölçeği**, Android elevation tokenları                                | 2a  |
| `secimSor`       | `ActionSheetIOS`                     | Material **alt menü** (bugün `Alert`)                                              | 4   |
| Geri bildirim    | —                                    | Snackbar, anahtar/diyalog görünümü                                                 | 4   |
| Sürüş ekranı     | Gece teması                          | Gece teması + gezinme çubuğu uyumu                                                 | 4   |

- Marka renkleri korunur; dinamik renk yok. Harita `Marker`'ları içinde `Icon`
  kullanılmaz (bitmap tuzağı; `Icon.tsx` notu Android için de geçerli — Material
  Symbols da async yüklenen bir font).

## Faz 3 — İlk kapalı test sürümü

### Mirza (yapılandırma)

- [x] `app.config.ts` → **`android.versionCode`** (her yükleme benzersiz ve artan; `app.json` `version` iki platformda ortak kalır).
- [ ] **Upload keystore:** `keytool` ile üret, **repo dışında** sakla, yedeği + şifreleri şifre yöneticisinde (ikiniz de derleme alabilesiniz diye).
- [x] **CNG'ye dayanıklı imzalama:** `plugins/withAndroidReleaseSigning.js` — `android/app/build.gradle`'a release `signingConfig` ekler, değerleri `~/.gradle/gradle.properties`'ten okur (`EROUTE_UPLOAD_STORE_FILE`, `…_PASSWORD`, `…_KEY_ALIAS`, `…_KEY_PASSWORD`). Elle `build.gradle` düzenlemesi bir sonraki prebuild'de kaybolur.
- [x] `package.json` → `"android:aab"`: `expo prebuild --clean --platform android --no-install && cd android && ./gradlew bundleRelease` (çıktı: `android/app/build/outputs/bundle/release/app-release.aab`).
- [x] **Önce dahili test kanalı** (incelemesiz, anında): `.aab` yükle → ikiniz Play'den kurun → Play Console → Uygulama bütünlüğü → **Play imza anahtarı SHA-1** + upload anahtarı SHA-1'i Maps Android anahtarına ekle. Eklenmezse Play'den kurulan uygulamada **harita zemini boş** kalır (iOS'ta 2026-09-10'da yaşanan sorunun eşi). Harita görünene kadar kapalı teste geçme. _(Yapıldı 2026-10-20: `.aab` yüklendi, Mirza telefonda kurdu, SHA-1'ler eklendi, harita çiziliyor; Selim'in kendi kurulumu kayıtta yok.)_
- [ ] **Uygulama içeriği formları:** gizlilik politikası (mevcut sayfa); uygulama erişimi (incelemeciler misafir modunu kullanabilir); reklam: yok; içerik derecelendirme; hedef kitle; **Veri güvenliği** (iOS App Privacy cevapları temel — konum, e-posta, kullanıcı kimliği, puan/yorum); **hesap silme web adresi** (Play, uygulama içi silmeye ek olarak istiyor → gizlilik sitesine küçük bir sayfa).

### Selim (görseller)

- [ ] Kısa (≤80 karakter) + uzun açıklama (TR).
- [x] 512×512 ikon, **1024×500 tanıtım görseli**, en az 2 telefon ekran görüntüsü (4–8 önerilir; tasarım temeli bittikten sonra çekilir). _(Üretildi 2026-10-20: `docs/play-magaza-gorselleri/`; Play'e girildiği panelden doğrulanmalı.)_

### Kapalı test kanalı

- [ ] Kapalı test kanalı + test kullanıcıları **Google Grubu** üzerinden; katılım bağlantısını paylaş.
- Play, kapalı test yayınından önce mağaza sayfası ve formların tamamlanmasını istiyor;
  eksikler Console'daki "Uygulamanızı ayarlayın" panosunda listelenir.

## Faz 4 — Kapalı test (≥14 gün)

- [ ] **15–20 kişi** topla (12'nin altına düşerse sayaç riske girer).
- [ ] Geri bildirim: Play özel geri bildirimi + bir grup. Haftalık güncelleme (`versionCode` her seferinde artar).
- [ ] **Faz 2b + tasarım cilası:** Material alt menü, snackbar, anahtar/diyalog, sürüş gece teması, predictive back yeniden değerlendirme, fark listesindeki 2b maddeleri.
- [ ] `docs/android-kapali-test-notlari.md`: ne geldi, ne düzeltildi, hangi sürümde. Üretim başvurusu tam bunu soruyor (test kullanıcıları nasıl bulundu, geri bildirim, değişiklikler).

## Faz 5 — Üretim

- [ ] 14 gün dolunca Play Console'dan **üretim erişimi başvurusu**; Google incelemesi birkaç gün–1 hafta.
- [ ] Üretim sürümü **kademeli**: %20 → %50 → %100; her adımda Android vitals (çökme + ANR oranı).
- [ ] `buildNumber` (iOS) ve `versionCode` (Android) bağımsız ilerler; `version` ortak.

## Riskler

| Risk                                                | Önlem                                                                     |
| --------------------------------------------------- | ------------------------------------------------------------------------- |
| Hesap doğrulaması gecikir                           | Mirza hesabı bu hafta açar, kodla paralel                                 |
| Test sırasında kullanıcı sayısı 12'nin altına düşer | 15–20 kişi toplanır                                                       |
| Play imza SHA-1'i unutulur → harita boş             | Dahili test adımında yakalanır; kapalı teste harita görünmeden geçilmez   |
| Keystore kaybolur                                   | Şifre yöneticisinde yedek; gerekirse Play'den upload anahtarı sıfırlanır  |
| Android'de harita kasar                             | Faz 1'de gerçek telefonda release ölçümü; koşullu performans işleri hazır |
| Android değişikliği iOS'u bozar                     | `.android.tsx` / `Platform.OS` koruması + her merge öncesi iOS kontrolü   |
| İmza ayarı prebuild'de silinir                      | Config eklentisi (`withAndroidReleaseSigning`), elle `build.gradle` yok   |

## Belgeleme (tüm fazlarda)

- `kararlar.md` → yeni **"Android"** bölümü: paket adı, yerel derleme, imza
  eklentisi, SHA-1 listesi (debug / upload / Play imza), tasarım dili, worktree düzeni.
- `CLAUDE.md` → Komutlar: `npm run android`, `npm run emu:tr`, `npm run android:aab`;
  tuzaklar: "Google Play" emülatör imajı, `emu:tr`'de boylam önce, `versionCode`,
  worktree adı `android`/`ios` olamaz (guard hook).
- `.env.example` değişmiyor (`GOOGLE_MAPS_API_KEY_ANDROID` zaten var).

## Açık sorular

1. Play hesabının açılış tarihi ve geliştirici adı (Mirza).
2. 15–20 test kullanıcısını kim topluyor, hangi grup/kanal kullanılacak?
3. Hesap silme web sayfası nerede barındırılacak (mevcut gizlilik politikası sitesiyle aynı yer mi)?
4. iOS App Privacy cevapları nerede kayıtlı? (Veri güvenliği formunun temeli.)
