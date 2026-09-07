# E-Route

Elektrikli araç kullanıcıları için şarj istasyonu bulma ve rota planlama mobil uygulaması.

Geliştirme planı: [`docs/e-route-roadmap.md`](docs/e-route-roadmap.md)
Görev bölüşümü ve git düzeni: [`docs/e-route-gorev-bolusumu.md`](docs/e-route-gorev-bolusumu.md)

## Teknoloji Yığını

| Katman                | Seçim                                                 |
| --------------------- | ----------------------------------------------------- |
| Mobil framework       | React Native + Expo (SDK 57, TypeScript)              |
| Navigasyon            | React Navigation _(Faz 1)_                            |
| Backend / veritabanı  | Firebase — Auth + Firestore _(Faz 2)_                 |
| Harita & rota         | Google Maps Platform — react-native-maps + Routes API |
| Şarj istasyonu verisi | TomTom (birincil), Open Charge Map (yedek)            |
| State yönetimi        | Zustand _(Faz 2+)_                                    |

## Gereksinimler

- **Node.js 22.13+** ve npm (Expo SDK 57 gereksinimi)
- **iOS** için: macOS + Xcode ve en az bir iOS Simulator
- **Android** için: Android Studio + bir emülatör
- Fiziksel cihazda native geliştirme derlemesi gerekir; iOS Google Maps yapılandırması için Expo Go yeterli değildir.

### Doğrulama

```bash
npm ci
npm test
npm run typecheck
npm run lint
npm run format:check
npx expo-doctor
npx expo export --platform ios --platform android
```

Testler gerçek Firebase hesabına veya ücretli API'lere istek göndermez. Hook,
servis ve veri doğrulama regresyonlarını çalıştırır. Native cihaz testi ve
Firestore Rules emülatör testinin yerini tutmaz. Uygulama mobil odaklıdır;
`npm run web`, native harita için desteklenen bir doğrulama yolu değildir.

Kapsamlı inceleme ve kalan işler: [denetim raporu](docs/audit-2026-09-07.md).

## Kurulum

```bash
git clone <repo-url>
cd e-routes
npm install
cp .env.example .env    # sonra .env içindeki anahtarları doldur
```

### API anahtarları

Anahtarlar repoya **girmez**. `.env` dosyası `.gitignore`'da; hangi değişkenlerin
gerektiğini `.env.example` gösterir.

**Hangi anahtar paylaşılır, hangisi kişisel:**

| Anahtar                                 | Kim alır                 | Neden                                                                                                                         |
| --------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_FIREBASE_*`                | **Paylaşımlı** (zorunlu) | Aynı Firebase projesi = aynı veri. Farklı proje kullanırsanız birbirinizin kullanıcılarını ve araçlarını göremezsiniz         |
| `GOOGLE_MAPS_API_KEY_*`                 | **Paylaşımlı**           | Tek Cloud projesi, tek faturalandırma hesabı. Anahtar paket adına (`com.eroute.app`) kısıtlı olduğu için paylaşmak güvenli    |
| `EXPO_PUBLIC_TOMTOM_API_KEY`            | **Herkes kendi**         | Ücretsiz, self-servis, faturalandırma yok. Kota **kişi başı günde 2500** — ayrı anahtarla test ederken birbirinizi yemezsiniz |
| `EXPO_PUBLIC_OPEN_CHARGE_MAP_API_KEY`   | **Herkes kendi**         | Aynı gerekçe. OCM zaten "uygulamanı kaydet" diyor                                                                             |
| `EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY` | **Paylaşımlı**           | Google Maps ile aynı Cloud projesi ve aynı faturalandırma hesabı. Aylık 10.000 istek ücretsiz                                 |

Paylaşımlı olanları birbirinize **git üzerinden değil**, ayrı bir kanaldan
(mesaj / parola yöneticisi) iletin. Kişisel olanları kimseye vermeyin — zaten
iki dakikada ücretsiz alınıyor.

Faz 0'da `.env` boş olabilir — karşılama ekranı anahtarsız da açılır. Anahtarlar
ilgili fazlarda gerekecek (Firebase → Faz 2, Google Maps → Faz 3, Open Charge Map →
Faz 4, Directions → Faz 7).

İki tür değişken var:

- **Ön eksiz** (`GOOGLE_MAPS_API_KEY_IOS` gibi) — sadece [`app.config.ts`](app.config.ts)
  okur ve native yapılandırmaya enjekte eder; JavaScript paketine gömülmez.
- **`EXPO_PUBLIC_` ön ekli** — Expo bunları JS paketine gömer; koddan
  [`src/config/env.ts`](src/config/env.ts) üzerinden okunur.

> `.env` dosyasını her değiştirdiğinde Expo'yu önbelleği temizleyerek yeniden başlat:
> `npm start -- --clear`

### Firebase kurulumu (Faz 2)

Firebase projesi bir kez kurulur, ikiniz de **aynı** projeyi kullanırsınız.

**1. Web uygulaması ekle ve anahtarları al**

Firebase Console → projeni aç → sol üstteki ⚙ → **Project settings** →
sayfanın altındaki **Your apps** → **`</>`** (Web) simgesi.

- Takma ad: `E-Route`
- "Also set up Firebase Hosting" **işaretleme** — mobil uygulama için gerekmiyor.
- Kaydedince ekranda bir `firebaseConfig` nesnesi çıkar. Zaten eklediysen aynı
  yerde **SDK setup and configuration → Config** ile tekrar görebilirsin.

Oradaki değerleri `.env` dosyasına şöyle taşı:

| `firebaseConfig` alanı | `.env` değişkeni                           |
| ---------------------- | ------------------------------------------ |
| `apiKey`               | `EXPO_PUBLIC_FIREBASE_API_KEY`             |
| `authDomain`           | `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`         |
| `projectId`            | `EXPO_PUBLIC_FIREBASE_PROJECT_ID`          |
| `storageBucket`        | `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`      |
| `messagingSenderId`    | `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` |
| `appId`                | `EXPO_PUBLIC_FIREBASE_APP_ID`              |

> **Bu anahtarlar gizli değil.** Firebase'in web anahtarı bir parola değil, bir
> adres: hangi projeyle konuşulacağını söylüyor ve uygulamanın paketinden zaten
> okunabiliyor. Veriyi koruyan şey anahtar değil, aşağıdaki **güvenlik
> kuralları**. Yine de `.env` git'e girmiyor — anahtarların kotanı harcaması
> için başkasının eline geçmesine gerek yok.
>
> Google Maps anahtarları (Faz 3) bunun tersi: onları Google Cloud Console'da
> paket adına (`com.eroute.app`) kısıtlamak gerekiyor.

**2. E-posta/şifre girişini aç**

Authentication → **Get started** → **Sign-in method** sekmesi →
**Email/Password** → Enable → Save. (İkinci satırdaki "Email link" kapalı kalsın.)

Bu adım atlanırsa kayıt ekranı `auth/operation-not-allowed` hatası verir —
uygulama bunu Türkçe olarak "Firebase konsolunda açık değil" diye söyler.

**2b. Misafir girişini aç**

Aynı sayfada **Anonymous** satırı → Enable → Save.

Misafir girişi hesapsız kullanım değil: Firebase'in anonim oturumuyla gerçek
bir uid alınıyor, çünkü güvenlik kurallarının tamamı `request.auth.uid`
üzerine kurulu. Misafire yalnızca harita açılıyor; profil ve araç
kaydedemiyor. Kapalıysa uygulama "Misafir girişi Firebase konsolunda kapalı"
diyor.

> Anonim hesaplar birikir. Authentication → Settings altında "30 gün sonra
> otomatik sil" seçeneği var; sayı artarsa aç.

**3. Firestore veritabanını oluştur**

Firestore Database → **Create database**

- Mod: **Production mode** (test modu 30 gün sonra her şeyi kapatır ve o güne
  kadar herkese açıktır).
- Konum: `eur3` ya da `europe-west3` — Türkiye'ye en yakın olanlar. **Konum
  sonradan değiştirilemez.**

**4. Güvenlik kurallarını yükle**

Firestore Database → **Rules** sekmesi → repodaki
[`firestore.rules`](firestore.rules) dosyasının içeriğini yapıştır → **Publish**.

Bu dosya "kim neyi okuyabilir/yazabilir"i tanımlıyor: herkes yalnızca kendi
profilini ve kendi araçlarını görebiliyor. Yüklemeden gerçek veriyle çalışma.

**5. Uygulamayı önbelleği temizleyerek başlat**

```bash
npm start -- --clear
```

`.env` her değiştiğinde bu gerekiyor: Expo, `EXPO_PUBLIC_` değişkenlerini
derleme sırasında koda gömüyor, eski paket eski değerleri taşır.

### Google Maps anahtarı ve maliyet (Faz 3)

**Harita gösterimi ücretsiz.** Google'ın belgesi net: _"All mobile usage of the
Maps SDK for iOS is unlimited"_ — native mobil haritada istek başına ücret
yok. Faz 3'te kota yakma riskimiz yok.

**Asıl maliyet Faz 7'de**, Directions API ile geliyor: rota isteği başına
ücretli. O faza gelmeden önce fiyatlandırma tekrar okunacak.

Buna rağmen anahtarı **şimdi kısıtla** — kısıtlanmamış bir anahtar paketten
çıkarılıp başkasının senin faturana istek atmasına yol açar:

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) →
   projeni seç → **Credentials** → anahtarına tıkla.
2. **Application restrictions** → **iOS apps** → Bundle ID olarak
   `com.eroute.app` ekle. (Android anahtarı için **Android apps** → paket adı
   `com.eroute.app` + SHA-1 parmak izi.)
3. **API restrictions** → **Restrict key** → yalnızca **Maps SDK for iOS**
   (Android anahtarında **Maps SDK for Android**). Faz 7'de Directions API
   eklenecek; o zaman buraya eklenir.
4. **Save.**

**Bütçe uyarısı kur** — Billing → Budgets & alerts → Create budget. Küçük bir
tutar (ör. 5 USD) ve %50/%90/%100 eşikleri yeter; amaç fatura kesmek değil,
beklenmedik kullanımı erken görmek.

### Routes API anahtarı (Faz 7 — rota)

Harita anahtarı burada **işe yaramaz**: o iOS uygulamasına ve Maps SDK'sına
kısıtlı. Rota hesabı bir web servisi çağrısı, ayrı bir anahtar istiyor.

1. [Cloud Console → API Library](https://console.cloud.google.com/apis/library)
   → **Routes API** → **Enable**. (Eski **Directions API** değil — Google onu
   eski sürüm ilan etti ve yeni projelere açmıyor.)
2. **Credentials** → **Create credentials** → **API key**.
3. Yeni anahtar → **API restrictions** → **Restrict key** → yalnızca
   **Routes API**.
4. **Application restrictions** → **None** bırak.
5. `.env` içine: `EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY=...`

> **4. madde bilinçli bir taviz.** Mobil uygulamadan yapılan web servisi
> çağrısı paket adına kısıtlanamıyor; anahtar uygulama paketinden çıkarılıp
> başkası tarafından kullanılabilir. Tek savunma anahtarı **yalnızca Routes
> API'ye** kısıtlamak ve **bütçe uyarısı** kurmak. Okul projesi ölçeğinde
> kabul edilebilir; gerçek yayında bu çağrı bir sunucu üzerinden geçmeli.

**Maliyet:** aylık **10.000 istek ücretsiz**, sonrası 1000 istek başına 5 USD.
Rota isteği yalnızca kullanıcı rota planlarken atılıyor, ekran açılışında
değil — bu ölçekte ücretsiz sınırın yanına yaklaşmıyoruz.

### Firestore'da ne duruyor

```
users/{uid}                        profil: ad, e-posta, sıralama tercihi, varsayılan araç
users/{uid}/vehicles/{vehicleId}   araçlar: marka, model, kWh, soketler, maks. güç
stations/{stationId}/ratings/{uid} puanlar: 1-5 yıldız, yorum, puanı verenin adı
```

Araçlar kullanıcının **altında** duruyor (alt koleksiyon), ayrı bir kök
koleksiyonda değil — bir araç her zaman tek bir kişinin. Gerekçe:
[`kararlar.md`](kararlar.md) → "Alınan Kararlar — Faz 2".

## Çalıştırma

```bash
npm run ios        # iOS Simulator'da derle ve aç
npm run android    # Android emülatöründe derle ve aç
npm start          # sunucu zaten derlenmiş uygulama için (Expo Go DEĞİL)
npm run sim:tr      # simülatör konumunu Türkiye'ye (Serdivan) ayarla
```

**iOS Simulator'da gerçek GPS yok.** Konum simülatör her yeniden açıldığında
(Mac yeniden başladığında, Simulator.app kapanıp açıldığında) Apple'ın
varsayılanına — ABD, San Francisco civarı — döner ve `npm run ios` bunu
düzeltmez. Harita ABD'de/boş açılırsa önce `npm run sim:tr` çalıştır.

**Expo Go artık yeterli değil.** Faz 3'ten itibaren uygulama Google Maps SDK'sını
kullanıyor ve bu SDK Expo Go'nun içinde yok — Expo Go'da harita boş görünür, hata
da vermez. `npm run ios` artık native derleme yapıyor (`expo run:ios`).

İlk derleme birkaç dakika sürer. Sonrasında Fast Refresh normal çalışıyor; sadece
**native bağımlılık, uygulama ikonu, açılış görseli veya native yapılandırma
değiştiğinde** yeniden derlemek gerekir. `npm run ios` ve `npm run android`,
derlemeden önce `expo prebuild` çalıştırarak yerel native dosyaları günceller.
Arkadaşının eklediği logo sende görünmüyorsa `npm start` ile yenilemek yerine
ilgili platformun derleme komutunu çalıştır.

Açılış ekranını iOS simülatöründe Metro'dan bağımsız test etmek için:

```bash
npm run ios -- --configuration Release --no-bundler
```

### macOS'ta CocoaPods hatası alırsan

`pod install` şuna benzer bir hata verirse:

```
Unicode Normalization not appropriate for ASCII-8BIT
```

Kabuğunun UTF-8 olmaması yüzünden. Derlemeden önce:

```bash
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
```

Kalıcı olsun istersen `~/.zshrc` dosyana ekle.

### `ios/` ve `android/` klasörleri

Bunlar `expo prebuild` çıktısı, **kaynak kod değil** ve `.gitignore`'da. Elle
düzenleme; native yapılandırma değişikliği [`app.config.ts`](app.config.ts)
üzerinden yapılır, sonra `npx expo prebuild -p ios` ile yeniden üretilir.

**Beklenen sonuç:** Giriş yaptıktan sonra alt sekmeli bir uygulama — Harita,
İstasyonlar, Rota, Profil. Harita sekmesi konum izni isteyip Google Maps üzerinde
konumunu gösteriyor; diğer sekmeler henüz placeholder.

## Kod kalitesi

```bash
npm run typecheck     # TypeScript tip kontrolü
npm run lint          # ESLint
npm run lint:fix      # düzeltilebilir ESLint hatalarını düzelt
npm run format        # Prettier ile biçimlendir
npm run format:check  # biçim bozuk mu diye kontrol et (düzeltmez)
```

## Yayına hazırlık — EAS Build

Mağazaya gidecek ya da telefona kurulacak bir paket EAS Build ile alınıyor;
derleme Expo'nun sunucusunda çalışıyor, kendi makinende Xcode kurulu olması
gerekmiyor.

### 1. Hazırlık

```bash
npm install -g eas-cli
eas login              # expo.dev hesabı gerekiyor (ücretsiz)
eas build:configure    # eas.json'u üretir, ilk seferde bir kez
```

`eas.json`'u elle yazma — `build:configure` kurulu EAS sürümüne uygun olanı
üretiyor. Üç profil geliyor: `development` (dev client), `preview` (ekipte
paylaşılan test paketi), `production` (mağaza).

### 2. Anahtarları yükle — bu adımı atlarsan derleme boş bir uygulama üretir

**Derleme Expo'nun sunucusunda çalışıyor ve `.env` dosyası git'e girmediği için
oraya hiç gitmiyor.** Anahtarları yüklemezsen derleme başarılı görünür ama
uygulamada harita boş açılır, istasyon ve rota istekleri sessizce başarısız
olur. Her anahtarı bir kez tanımla:

```bash
# Uygulama kodunun okuduğu anahtarlar (EXPO_PUBLIC_ önekli, pakete gömülüyor)
eas env:set --name EXPO_PUBLIC_TOMTOM_API_KEY --value <değer> \
  --environment production --visibility plaintext

# app.config.ts'in derleme sırasında okuduğu native anahtarlar (öneksiz)
eas env:set --name GOOGLE_MAPS_API_KEY_IOS --value <değer> \
  --environment production --visibility sensitive
```

Aynı şeyi `.env.example`'daki **her** anahtar için tekrarla; `production` dışında
`preview` ile de derleyeceksen o ortam için de tanımlaman gerekiyor.

```bash
eas env:list --environment production   # ne yüklenmiş, kontrol et
eas env:pull --environment production   # sunucudakini yerel .env'e çek
```

**Görünürlük ne demek:** `plaintext` pakete giren, zaten herkesin okuyabileceği
değerler için (`EXPO_PUBLIC_*` önekliler tanımı gereği böyle — bkz.
[`kararlar.md`](kararlar.md) → API anahtarı yönetimi). `sensitive`, yalnızca
derleme sırasında okunan öneksiz anahtarlar için.

### 3. Derle

```bash
eas build --platform android --profile preview     # test için APK
eas build --platform ios --profile preview         # test için
eas build --platform all --profile production      # mağaza paketi
```

Derleme Expo'nun kuyruğunda çalışıyor, bitince indirme bağlantısı veriyor.

**iOS notu:** gerçek bir iPhone'a kurmak ya da App Store'a göndermek için
ücretli Apple Developer hesabı ($99/yıl) gerekiyor. Yalnızca simülatörde
denemek yeterliyse `eas.json`'daki profile `"ios": { "simulator": true }`
ekleyip hesapsız derleyebilirsin.

**Android notu:** `preview` profilinde `"android": { "buildType": "apk" }`
varsa doğrudan kurulabilen bir APK çıkıyor; `production` varsayılan olarak
Play Store'un istediği AAB üretiyor ve o telefona elle kurulamıyor.

## Klasör yapısı

```
app.config.ts        Dinamik Expo yapılandırması (.env → native anahtarlar)
app.json             Statik Expo yapılandırması (isim, ikon, yönlendirme)
App.tsx              Uygulamanın kökü
index.ts             Expo giriş noktası
assets/              İkon, splash görselleri
docs/                Yol haritası ve görev bölüşümü
src/
  components/        Yeniden kullanılabilir UI bileşenleri   [Selim]
  config/            Ortam değişkenleri (env.ts)             [ortak]
  hooks/             React hook'ları                         [Mirza]
  navigation/        Tab & stack navigasyon                  [Selim]
  screens/           Ekranlar                                [Selim]
  services/          API entegrasyonları (Firebase, OCM…)    [Mirza]
  store/             Zustand state yönetimi                  [Mirza]
  theme/             Renk, tipografi, boşluk belirteçleri     [Selim]
  types/             Ortak TypeScript tipleri                [Mirza tanımlar]
```

`src/` içinde `@/` takma adı kullanılabilir: `import WelcomeScreen from '@/screens/WelcomeScreen'`.

## Katkı akışı

Faz başına bir branch (`selim/faz-2`, `mirza/faz-2`), faz bitince PR, karşılıklı
gözden geçirme, sonra `main`'e merge. Ayrıntılar:
[`docs/e-route-gorev-bolusumu.md`](docs/e-route-gorev-bolusumu.md).
