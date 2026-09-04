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

## Çalıştırma

```bash
npm start          # Expo geliştirme sunucusu (QR kod / tuş kısayolları)
npm run ios        # doğrudan iOS Simulator'da aç
npm run android    # doğrudan Android emülatöründe aç
```

`npm start` çalışırken terminalde `i` (iOS), `a` (Android), `r` (yeniden yükle),
`shift+m` (menü) tuşları kullanılabilir.

**Beklenen sonuç:** Alt sekmeli bir uygulama — Harita, İstasyonlar, Rota, Profil.
Her sekme o ekranın ne yapacağını ve hangi fazda dolacağını anlatan bir
placeholder gösteriyor.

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
