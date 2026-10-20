@AGENTS.md

# E-Route

Elektrikli araç kullanıcıları için şarj istasyonu bulma ve rota planlama
uygulaması. React Native + Expo (SDK 57, TypeScript).

## Önce bunları oku

[`kararlar.md`](kararlar.md) **canlı kaynaktır**: bir şeyin neden böyle
olduğunu oradan öğren, yeni bir karar alındığında oraya işle. Büyük bir
özelliğe girmeden önce `docs/superpowers/specs/` + `plans/` altındaki ilgili
tasarım/plan dosyasına bak (ör. DB öncelikli istasyon verisi).

| Dosya                                                              | İçerik                                                                               |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| [`kararlar.md`](kararlar.md)                                       | **Önce burayı oku.** Alınan kararlar ve açık sorular.                                |
| [`docs/e-route-roadmap.md`](docs/e-route-roadmap.md)               | Faz faz **ne** yapılacak                                                             |
| [`docs/e-route-gorev-bolusumu.md`](docs/e-route-gorev-bolusumu.md) | **Kim** yapacak + git düzeni                                                         |
| `docs/audit-2026-09-07.md`, `docs/claude-handoff-2026-09-07.md`    | 7 Eylül denetimi — tarihsel; korunması gereken asenkron/yarış davranışlarını açıklar |

## İki kişilik ekip — dosya sahipliği

Bu repoda iki kişi paralel çalışıyor ve bölüşüm **katmana göre**. Sana ait
olmayan klasörlere dokunma; çakışmayı önleyen tek şey bu.

|              | Selim — Arayüz (UI)                                                                           | Mirza — Servis/Entegrasyon                                 |
| ------------ | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Klasörler    | `src/screens/`, `src/components/`, `src/navigation/`, `src/theme/`, `src/data/`, `src/utils/` | `src/services/`, `src/hooks/`, `src/store/`, `src/config/` |
| `src/types/` | Sadece **kullanır**                                                                           | **Tanımlar**                                               |

Katman kuralına ters düşen dosyalar (örn. `src/store/stationStore.ts` — DB
öncelikli iş, "Selim yönlendirdi") ve Mirza'nın `src/theme/`+`src/components/`
girişleri `kararlar.md` → "Sahiplik" bölümünde istisna olarak kayıtlı.

Ortak dosyalar (`app.config.ts`, `.env.example`, `kararlar.md`, `package.json`):
değiştirmen gerekiyorsa küçük ve tek amaçlı bir commit at, fazın ortasına yayma.

## Çalışma biçimi

- **İş parçaları arasında dur.** Bir işi bitirince özetle, nasıl test
  edileceğini söyle, onay bekle. Onaysız sonrakine geçme. (Roadmap fazları
  bitti; artık iş özellik bazlı ama kural aynı.)
- **Branch:** iş başına bir tane — `selim/<konu>`, `mirza/<konu>`. Direkt
  `main`'de çalışma.
- Karmaşık kısımları (state yönetimi, API entegrasyonu, harita mantığı) kod
  dışında kısaca açıkla — ekip yeni öğreniyor.

## Komutlar

```bash
npm install           # bağımlılıklar
cp .env.example .env  # sonra anahtarları doldur

npm run ios           # iOS Simulator'da DERLE ve aç (native build)
                      #   pod install boş LANG'de çöker →
                      #   export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 npm run ios
npm run android       # Android emülatöründe/telefonda derle ve aç (önce prebuild)
                      #   ana klasörde Metro açıksa: npm run android -- --port 8082
npm start             # derlenmiş uygulama için sunucu (Expo Go DEĞİL)
npm run sim:tr        # simülatör konumunu Serdivan'a ayarla (her sim açılışında)
npm run emu:tr        # Android emülatör konumunu Serdivan'a ayarla (adb: önce BOYLAM)
npm run android:aab   # Play için .aab (temiz prebuild + bundleRelease; android/ silinir)
                      #   imza: ~/.gradle/gradle.properties → EROUTE_UPLOAD_* (yoksa debug imzalı!)

npm run typecheck     # tsc --noEmit
npm run lint          # ESLint
npm run format:check  # biçim kontrolü (düzeltmek için: npm run format)
npm test              # Vitest (vitest run)
```

Bir işi bitmiş saymadan önce **dördü de** temiz geçmeli: `typecheck`, `lint`,
`format:check`, `test`.

### İstasyon verisi tarama — elle, Firebase Admin SDK

```bash
npm run scan-provinces        # TomTom -> provinceStations/{il}. --force yeniden tara, --il=Konya tek il
npm run remove-google-stations # Eski Google Places ön-tarama kayıtlarını raporla; -- --apply ile temizle
npm run dedupe-provinces      # tarama sonrası yinelenenleri ayıkla
```

Ön koşul: `scripts/.credentials/firebase-adminsdk.json` (git'te yok — Firebase
Console → Servis Hesapları). Ayrıntı: `kararlar.md` → "İl-atama ve dedup".

Google Places ile toplu ön-tarama (pre-fetch) politika gereği YAPILMAZ; bunun
için eskiden duran devre dışı `scanGoogleStations.ts` 2026-10-13'te silindi.
Uygulama eski Google kayıtlarını da yayın veri yolundan çıkarır.

## Bu projeye özgü tuzaklar

- **Sürümleri elle yükseltme.** RN / React / TypeScript sürümleri Expo SDK 57'nin
  test ettiği matristen geliyor. Sapınca Expo'nun native Swift glue kodu
  derlenmiyor (daha önce 28 Swift hatasıyla yaşandı). Sürüm değişikliği
  gerekiyorsa `npx expo install --fix`, `npm install <paket>@latest` değil.
  **`npm audit fix --force` ÇALIŞTIRMA:** "düzeltme" olarak `expo@44` /
  `react-native@0.72`'ye düşürür. `package.json` → `overrides` (`@grpc/grpc-js`,
  `uuid`) güvenlik yamaları için bilerek var; `expo.install.exclude` içindeki
  `react-native-worklets` 0.10.2'de SABİT (0.10.1 debug açılışta çöküyor,
  `kararlar.md` → 2026-09-17) — `expo install --fix` onu geri indirmesin diye.
- **Ortam değişkenleri `process.env.EXPO_PUBLIC_X` biçiminde, birebir
  okunmalı.** Dinamik erişim (`process.env[ad]`) derlemede gömülmez. Tüm
  okumalar [`src/config/env.ts`](src/config/env.ts) içinde toplu; yeni anahtar
  oraya eklenir. Ayrıntı: `kararlar.md` → "API anahtarı yönetimi nasıl çalışıyor".
- **`.env` asla commit'lenmez.** Yeni bir anahtar eklendiğinde `.env.example`
  güncellenir, değer değil.
- **`docs/` ve `.claude/` Prettier/ESLint kapsamı dışında** — ortak belgeler +
  Claude çalışma alanı; biçim farkı gereksiz çakışma üretiyor.
- **`.claude/` otomasyonu aktif** (ayrıntı `.claude/hooks/README.md`):
  hook'lar `.env`/`package-lock.json`/`ios/`/`android/` düzenlemesini bloklar,
  kayıtta Prettier çalıştırır, Stop'ta `src/`/`tests/` değiştiyse dört kapıyı
  koşar (tur sonu duraklaması bu). Subagent'lar:
  `react-compiler-purity-reviewer`, `repo-conventions-reviewer`. Skill'ler:
  `/gates` (dört kapı), `/il-taramasi` (istasyon taraması yordamı).
- **`@/` takma adı** `src/`'ye işaret eder: `import X from '@/components/X'`.
- **Ekranlar dış servisleri doğrudan çağırmaz.** `firebase/*`, `expo-location`
  ve tüm API/DB istekleri yalnızca `src/services/` içinde; veri `@/hooks`,
  tipler `@/types` üzerinden gelir. Yeni bir Firestore koleksiyonu eklerken
  `firestore.rules`'a kuralını ekle + Firebase Console → Firestore → Rules'a
  yapıştır (salt-Admin koleksiyonlar — `provinceStations` gibi —
  `allow write: if false`).
- **İstasyon verisi DB öncelikli.** Harita / İstasyonlar listesi / en yakın
  çekmecesi / rota koridoru istasyonları canlı API'den değil,
  `provinceStations/{il}` Firestore önbelleğinden okur:
  `stationRepository.loadProvince` → `stationStore` (Zustand, il başına, oturum
  boyunca) → hook'lar (`useMapStations`, `useProvinceStations`,
  `useLiveLocation`, `findStationsAlongRoute`) → istemcide süzme. Hangi ilin
  yükleneceğini `provinceForPoint` / `provincesForBounds` /
  `provincesForPolyline` (`src/data/turkeyProvinces.ts`, saf) söyler. **Canlı
  TomTom yalnızca:** taranmamış il yedeği (`regionSearch.liveGridSearch`) +
  istasyon detayındaki canlı doluluk.
- **İstasyon kaynağı:** TomTom birincil, OCM yedek, Google yalnızca tarama
  script'inde konum tamamlama. Roadmap OCM diyor ama TR kapsaması %7
  (`kararlar.md`). Yeni bir `Station` alanı `src/services/providers/` içinde
  iki sağlayıcıda da eşlenmeli.
- **Harita Google, rota OSRM.** Harita `react-native-maps` `PROVIDER_GOOGLE`
  (iOS + Android). Rota hesabı ve Spec 1 sapma matrisi **self-host OSRM**
  (`EXPO_PUBLIC_OSRM_URL`): `computeRoutes` (`/route`) ve `/table`, ikisi de
  `src/services/routing.ts` + `routeStations.ts` içinde. Google Directions
  KALDIRILDI. Rota ya da sapma süresi gösteren her yüzeyde ODbL atfı zorunlu:
  "© OpenStreetMap katkıcıları · OSRM". Ayrıntı: `kararlar.md` → "Rota-üzeri
  istasyon + canlı yol tarifi — routing sağlayıcı".
- **Asenkron veriyle form kurarken `useState(veri?.alan ?? '')` yazma.** Bu
  yalnızca ilk render'da çalışır; Firestore/TomTom cevabı sonra geldiği için
  form boş açılır. Bu hata projede **iki kez** yaşandı (araç formu, puan
  formu). Çözüm: formu ayrı bileşene alıp `key={veri?.id ?? 'yeni'}` vermek.
- **React Compiler kuralları açık** (`eslint-config-expo`): render'da
  `ref.current` okuma yok (`react-hooks/refs`), senkron effect-içi `setState`
  yok, saf render. İhlalleri `/gates` (lint) yakalar,
  `react-compiler-purity-reviewer` subagent'ı denetler; kabul edilen çözüm
  desenleri (tembel `useState`, render'da türetme, açıklamalı
  `eslint-disable`) → `kararlar.md` → "React Compiler ve PanResponder".
- **Simülatörde GPS sahte** — konum senin verdiğin koordinattır, bulunduğun
  şehirle ilgisi yoktur. `npm run sim:tr` Serdivan'a ayarlar; **her simülatör
  açılışından sonra çalıştır.** Ayar kalıcı değil ama yalnızca simülatörün
  KENDİSİ yeniden başlarsa sıfırlanır (Mac restart, Simulator.app kapanışı,
  `simctl erase`) — `npm run ios` / Fast Refresh tek başına sıfırlamaz. Konum
  şüpheli görününce **önce hangi koordinatın ayarlı olduğuna bak**, kodu değil.
  Harita ilk konuma bir kez odaklanır, sonrası "beni bul" butonunun işi
  (bilinçli).
- **Ekran dosyalarına doğrudan hex renk yazma.** Renk, boşluk, tipografi
  `src/theme/index.ts` içinden gelir. Turuncu (`colors.dc`) bu uygulamada
  "yüksek gerilim / DC şarj" demektir — dekorasyon olarak kullanma.
- **Koyu tema (2026-10-14): renk MODÜL DÜZEYİNDE alınmaz.** `colors`/`type`'ı
  `@/theme`'den import edip `StyleSheet.create` içinde kullanma; açık palettir,
  koyu temada yanlış renk çizer. Bileşende `makeStyles((c, t) => ({…}))`
  (`@/theme/useTheme`) + `const styles = useStyles()`; satır içi renk için
  `useColors()`. `tests/temaKurali.test.ts` ihlali yakalar. Dolgu rengi gerekirse
  `brandFill`/`dangerFill` (üstünde `onInk`), koyu yüzey için
  `inkSurface` — `ink` koyu temada AÇIK renktir, zemin olarak kullanma. Tema
  yalnız Tercihler'den elle seçilir, sistemi izlemez (`src/store/themeMode.ts`).
- **Android (2026-09-24).** Yol haritası:
  `docs/superpowers/specs/2026-09-24-android-yol-haritasi-tasarim.md`. JDK
  **Azul Zulu 17** (`brew install --cask zulu@17`), Android Studio'nun JBR'si
  değil. Emülatör imajı **"Google Play"** olmalı — AOSP imajında Play Services
  yok, Google harita çizilmez. `GOOGLE_MAPS_API_KEY_ANDROID` boşsa harita yerine
  uyarı çıkar; anahtar `com.eroutes.app` + imza SHA-1'leriyle kısıtlanmalı (durum ve
  liste: `kararlar.md` → "Android"). `react-native-maps` eklentisine
  `androidGoogleMapsApiKey` verilmezse anahtar manifest'ten **silinir**
  (`tests/appConfig.test.ts` korur). Android işi artık `main`'de (eski
  `android-surumu` worktree'si 2026-10-20'de kaldırıldı); yeni bir worktree
  açarsan adı tam olarak `android`/`ios` **olamaz** — `guard-paths.sh` yolu
  native klasör sanıp düzenlemeyi bloklar.
