@AGENTS.md

# E-Route

Elektrikli araç kullanıcıları için şarj istasyonu bulma ve rota planlama
uygulaması. React Native + Expo (SDK 57, TypeScript).

## Bu repo PUBLIC

Commit'lenen her şey herkese açık. Repoya **girmeyecekler**: anahtar ve
kimlik bilgisi, sunucu adresi, test hesabı, kişisel e-posta/ad, sözleşme ve
mağaza süreci notları, iç plan/denetim/devir belgeleri.

- İç karar kaydı `kararlar.md` ve iç belgeler (`docs/` altı) yalnızca
  **yerelde** durur, `.gitignore`'dadır. Varsa oku; yoksa sormadan yeniden
  oluşturma. `docs/` altında yalnız mağaza görselleri takip edilir.
- Kod yorumu, commit mesajı ve PR metni bu dosyalara atıf yapmaz; gerekçeyi
  yorumun kendisi anlatır.

## Çalışma biçimi

- İş başına bir dal; doğrudan `main`'de çalışma. Bir iş bitince özetle, nasıl
  test edileceğini söyle ve onay bekle.
- Katmanlar: arayüz (`src/screens`, `components`, `navigation`, `theme`,
  `data`, `utils`) ve servis (`src/services`, `hooks`, `store`, `config`).
  Veri tiplerini (`src/types`) servis katmanı tanımlar, arayüz kullanır. Bir
  değişikliği mümkünse tek katmanda tut.
- Ortak dosyalar (`app.config.ts`, `.env.example`, `package.json`) küçük ve
  tek amaçlı commit'lerle değişir.

## Komutlar

```bash
npm install           # bağımlılıklar
cp .env.example .env  # sonra anahtarları doldur

npm run ios           # iOS Simulator'da DERLE ve aç (native build)
                      #   pod install boş LANG'de çöker →
                      #   export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 npm run ios
npm run android       # Android emülatöründe/telefonda derle ve aç (önce prebuild)
npm start             # derlenmiş uygulama için sunucu (Expo Go DEĞİL)
npm run sim:tr        # iOS simülatör konumunu Türkiye'ye ayarla (her sim açılışında)
npm run emu:tr        # Android emülatör konumu (adb: önce BOYLAM)
npm run android:aab   # Play için .aab (temiz prebuild + bundleRelease; android/ silinir)
                      #   imza: ~/.gradle/gradle.properties → EROUTE_UPLOAD_* (yoksa debug imzalı!)

npm run typecheck     # tsc --noEmit
npm run lint          # ESLint
npm run format:check  # biçim kontrolü (düzeltmek için: npm run format)
npm test              # Vitest (vitest run)
```

Bir işi bitmiş saymadan önce **dördü de** temiz geçmeli: `typecheck`, `lint`,
`format:check`, `test`.

### İstasyon verisi bakımı — elle, Firebase Admin SDK

```bash
npm run sync-epdk                      # EPDK listesini indir, yalnız raporla
npm run sync-epdk -- --yaz             # Firestore'a yaz (il sayılarını da günceller)
npm run sync-epdk -- --yaz --il=Konya  # tek il
```

`--yaz` ön koşulu: `scripts/.credentials/firebase-adminsdk.json` (git'te yok —
Firebase Console → Servis Hesapları). TomTom ya da Google sonuçları Firestore'a
YAZILMAZ; kalıcı istasyon listesinin tek kaynağı EPDK.

## Bu projeye özgü tuzaklar

- **Sürümleri elle yükseltme.** RN / React / TypeScript sürümleri Expo SDK 57'nin
  test ettiği matristen geliyor; sapınca native kod derlenmiyor. Gerekirse
  `npx expo install --fix`, `npm install <paket>@latest` değil.
  **`npm audit fix --force` ÇALIŞTIRMA:** Expo ve React Native'i yıllar öncesine
  düşürür. `package.json` → `overrides` güvenlik yamaları için bilerek var;
  `expo.install.exclude` içindeki `react-native-worklets` 0.10.2'de SABİT
  (0.10.1 debug açılışta çöküyor).
- **Ortam değişkenleri `process.env.EXPO_PUBLIC_X` biçiminde, birebir
  okunmalı.** Dinamik erişim (`process.env[ad]`) derlemede gömülmez. Tüm
  okumalar [`src/config/env.ts`](src/config/env.ts) içinde toplu.
- **`.env` asla commit'lenmez.** Yeni anahtar eklendiğinde `.env.example`
  güncellenir, değer değil. `EXPO_PUBLIC_` önekli her değer uygulama paketinden
  okunabilir; gizli kalması gereken bir şeyi bu önekle ekleme.
- **`docs/` ve `.claude/` Prettier/ESLint kapsamı dışında.**
- **`.claude/` otomasyonu aktif** (ayrıntı `.claude/hooks/README.md`):
  hook'lar `.env`/`package-lock.json`/`ios/`/`android/` düzenlemesini bloklar,
  kayıtta Prettier çalıştırır, Stop'ta `src/`/`tests/` değiştiyse dört kapıyı
  koşar. Subagent'lar: `react-compiler-purity-reviewer`,
  `repo-conventions-reviewer`. Skill'ler: `/gates`, `/istasyon-verisi`.
- **`@/` takma adı** `src/`'ye işaret eder: `import X from '@/components/X'`.
- **Ekranlar dış servisleri doğrudan çağırmaz.** `firebase/*`, `expo-location`
  ve tüm API/DB istekleri yalnızca `src/services/` içinde; veri `@/hooks`,
  tipler `@/types` üzerinden gelir. Yeni bir Firestore koleksiyonu eklerken
  `firestore.rules`'a kuralını ekle ve Firebase Console'da yayınla (salt-Admin
  koleksiyonlar `allow write: if false`).
- **İstasyon verisi DB öncelikli.** Harita, liste, en yakın istasyonlar ve rota
  koridoru `provinceStations/{il}` Firestore önbelleğinden okur:
  `stationRepository.loadProvince` → `stationStore` (Zustand, il başına, oturum
  boyunca) → hook'lar (`useMapStations`, `useProvinceStations`,
  `useLiveLocation`, `findStationsAlongRoute`) → istemcide süzme. Hangi ilin
  yükleneceğini `src/data/turkeyProvinces.ts` (saf) söyler. **Canlı TomTom
  yalnızca:** okunamayan il yedeği (`regionSearch.liveGridSearch`), yer araması ve
  TomTom kaynaklı istasyonun canlı doluluğu. Bu sonuçlar saklanmaz.
- **İstasyon kaynağı:** kalıcı liste EPDK Şarj@TR; canlı yedek TomTom, sonra OCM.
  EPDK kayıtları `source: 'ocm'` + `epdk:` kimliğiyle yazılır, çünkü yayındaki
  sürüm başka kaynak adı tanımıyor (bkz. `scripts/epdkStations.ts`). Yeni bir
  `Station` alanı `scripts/epdkStations.ts` ile `src/services/providers/`
  içindeki iki sağlayıcıda da eşlenmeli.
- **Harita Google, rota OSRM.** Harita `react-native-maps` `PROVIDER_GOOGLE`
  (iOS + Android). Rota (`/route`) ve sapma matrisi (`/table`) self-host OSRM
  (`EXPO_PUBLIC_OSRM_URL`): `src/services/routing.ts` + `routeStations.ts`.
  Rota ya da sapma süresi gösteren her yüzeyde ODbL atfı zorunlu:
  "© OpenStreetMap katkıcıları · OSRM". TomTom kaynaklı istasyon gösteren
  yüzeyde TomTom atfı zorunlu.
- **Asenkron veriyle form kurarken `useState(veri?.alan ?? '')` yazma.** Bu
  yalnızca ilk render'da çalışır; cevap sonra geldiği için form boş açılır.
  Çözüm: formu ayrı bileşene alıp `key={veri?.id ?? 'yeni'}` vermek.
- **React Compiler kuralları açık** (`eslint-config-expo`): render'da
  `ref.current` okuma yok, senkron effect-içi `setState` yok, saf render. Kabul
  edilen desenler: tembel `useState`, render'da türetme, açıklamalı
  `eslint-disable`.
- **Simülatörde GPS sahte** — `npm run sim:tr` ile ayarlanır ve yalnızca
  simülatörün kendisi yeniden başlarsa sıfırlanır. Konum şüpheli görününce
  **önce hangi koordinatın ayarlı olduğuna bak**, kodu değil. Harita ilk konuma
  bir kez odaklanır, sonrası "beni bul" butonunun işi (bilinçli).
- **Ekran dosyalarına doğrudan hex renk yazma.** Renk, boşluk, tipografi
  `src/theme/index.ts` içinden gelir. Turuncu (`colors.dc`) bu uygulamada
  "yüksek gerilim / DC şarj" demektir — dekorasyon olarak kullanma.
- **Koyu tema: renk MODÜL DÜZEYİNDE alınmaz.** `colors`/`type`'ı `@/theme`'den
  import edip `StyleSheet.create` içinde kullanma; açık palettir, koyu temada
  yanlış renk çizer. Bileşende `makeStyles((c, t) => ({…}))`
  (`@/theme/useTheme`) + `const styles = useStyles()`; satır içi renk için
  `useColors()`. `tests/temaKurali.test.ts` ihlali yakalar. Dolgu için
  `brandFill`/`dangerFill` (üstünde `onInk`), koyu yüzey için `inkSurface` —
  `ink` koyu temada AÇIK renktir, zemin olarak kullanma. Tema yalnız
  Tercihler'den elle seçilir, sistemi izlemez (`src/store/themeMode.ts`).
- **Android.** JDK **Azul Zulu 17**, Android Studio'nun JBR'si değil. Emülatör
  imajı **"Google Play"** olmalı — AOSP imajında Google harita çizilmez.
  `GOOGLE_MAPS_API_KEY_ANDROID` boşsa harita yerine uyarı çıkar; anahtar paket
  adı + imza SHA-1'leriyle kısıtlanmalı. `react-native-maps` eklentisine
  `androidGoogleMapsApiKey` verilmezse anahtar manifest'ten **silinir**
  (`tests/appConfig.test.ts` korur). Worktree adı tam olarak `android`/`ios`
  **olamaz** — `guard-paths.sh` yolu native klasör sanıp düzenlemeyi bloklar.
