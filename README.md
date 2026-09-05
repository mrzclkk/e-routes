# E-Route

Elektrikli araç kullanıcıları için şarj istasyonu bulma ve rota planlama mobil uygulaması.

Geliştirme planı: [`docs/e-route-roadmap.md`](docs/e-route-roadmap.md)
Görev bölüşümü ve git düzeni: [`docs/e-route-gorev-bolusumu.md`](docs/e-route-gorev-bolusumu.md)

## Teknoloji Yığını

| Katman                | Seçim                                                                  |
| --------------------- | ---------------------------------------------------------------------- |
| Mobil framework       | React Native + Expo (SDK 57, TypeScript)                               |
| Navigasyon            | React Navigation _(Faz 1)_                                             |
| Backend / veritabanı  | Firebase — Auth + Firestore _(Faz 2)_                                  |
| Harita & rota         | Google Maps Platform — react-native-maps + Directions API _(Faz 3, 7)_ |
| Şarj istasyonu verisi | Open Charge Map API _(Faz 4)_                                          |
| State yönetimi        | Zustand _(Faz 2+)_                                                     |

## Gereksinimler

- **Node.js 20+** (bu proje Node 26 ile geliştirildi) ve npm
- **iOS** için: macOS + Xcode ve en az bir iOS Simulator
- **Android** için: Android Studio + bir emülatör
- Ya da hiçbiri: kendi telefonuna **Expo Go** uygulamasını kurup QR kodu okutabilirsin

## Kurulum

```bash
git clone <repo-url>
cd e-routes
npm install
cp .env.example .env    # sonra .env içindeki anahtarları doldur
```

### API anahtarları

Anahtarlar repoya **girmez**. `.env` dosyası `.gitignore`'da; hangi değişkenlerin
gerektiğini `.env.example` gösterir. Anahtarları birbirinize git üzerinden değil,
ayrı bir kanaldan (mesaj / parola yöneticisi) iletin.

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

### Firestore'da ne duruyor

```
users/{uid}                        profil: ad, e-posta, sıralama tercihi, varsayılan araç
users/{uid}/vehicles/{vehicleId}   araçlar: marka, model, kWh, soketler, maks. güç
```

Araçlar kullanıcının **altında** duruyor (alt koleksiyon), ayrı bir kök
koleksiyonda değil — bir araç her zaman tek bir kişinin. Gerekçe:
[`kararlar.md`](kararlar.md) → "Alınan Kararlar — Faz 2".

## Çalıştırma

```bash
npm run ios        # iOS Simulator'da derle ve aç
npm run android    # Android emülatöründe derle ve aç
npm start          # sunucu zaten derlenmiş uygulama için (Expo Go DEĞİL)
```

**Expo Go artık yeterli değil.** Faz 3'ten itibaren uygulama Google Maps SDK'sını
kullanıyor ve bu SDK Expo Go'nun içinde yok — Expo Go'da harita boş görünür, hata
da vermez. `npm run ios` artık native derleme yapıyor (`expo run:ios`).

İlk derleme birkaç dakika sürer. Sonrasında Fast Refresh normal çalışıyor; sadece
**native bağımlılık eklendiğinde** yeniden derlemek gerekir.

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
