# E-Route

Elektrikli araç kullanıcıları için şarj istasyonu bulma ve rota planlama uygulaması. iOS ve Android, tek kod tabanı.

[App Store'dan indir](https://apps.apple.com/tr/app/id6810215748) · [eroute.tr](https://eroute.tr)

<p>
  <img src="docs/app-store-ekran-goruntuleri/magaza-1206x2622/01-harita-istasyonlar.png" width="24%" alt="Harita ve yakındaki istasyonlar" />
  <img src="docs/app-store-ekran-goruntuleri/magaza-1206x2622/03-istasyon-detayi.png" width="24%" alt="İstasyon detayı" />
  <img src="docs/app-store-ekran-goruntuleri/magaza-1206x2622/05-rota-ustu-istasyonlar.png" width="24%" alt="Rota üstü istasyonlar" />
  <img src="docs/app-store-ekran-goruntuleri/magaza-1206x2622/06-surus-ekrani.png" width="24%" alt="Sürüş ekranı" />
</p>

## Özellikler

- **Harita ve liste:** Türkiye'deki şarj istasyonları; soket tipi, güç ve erişim filtreleri, yakınlığa göre kümeleme
- **İstasyon detayı:** soketler, güç, sağlayıcı verdiğinde canlı doluluk, kullanıcı puan ve yorumları
- **Rota planlama:** alternatif rotalar, durak ekleme, rota üstündeki istasyonlar ve gerçek yol verisine göre sapma süresi
- **Sürüş ekranı:** adım adım yönlendirme, rotadan çıkınca yeniden hesaplama
- **Hesap:** araçlar, tercihler, açık/koyu tema, misafir girişi

## Teknoloji

| Katman          | Seçim                                      |
| --------------- | ------------------------------------------ |
| Uygulama        | React Native + Expo SDK 57, TypeScript     |
| Navigasyon      | React Navigation                           |
| State           | Zustand                                    |
| Backend         | Firebase Auth + Firestore                  |
| Harita          | Google Maps SDK (`react-native-maps`)      |
| Rota            | Self-host [OSRM](https://project-osrm.org) |
| İstasyon verisi | TomTom (birincil), Open Charge Map (yedek) |
| Test            | Vitest, ESLint, Prettier, `tsc`            |

## Mimari

```
Ekranlar / bileşenler  →  hook'lar  →  store (Zustand)  →  servisler  →  Firebase · TomTom · OCM · OSRM
```

- **Dış dünyaya tek kapı `src/services/`.** Ekranlar Firebase'i, konumu ya da bir API'yi doğrudan çağırmaz.
- **Sağlayıcılar ortak tipe eşlenir.** TomTom ve OCM cevapları aynı `Station` tipine çevrilir; arayüz kaynağı bilmez.
- **Yetki Firestore kurallarında.** Kurallar varsayılan olarak kapalıdır, kullanıcı yalnız kendi verisine yazar: [`firestore.rules`](firestore.rules).

```
app.config.ts     Dinamik Expo yapılandırması (.env → native anahtarlar)
plugins/          Expo config plugin'leri
scripts/          Bakım betikleri (uygulamanın parçası değil)
src/
  components/     Yeniden kullanılabilir arayüz bileşenleri
  config/         Ortam değişkenleri
  data/           Sabit veri (iller, araç kataloğu)
  hooks/          React hook'ları
  navigation/     Navigasyon
  screens/        Ekranlar
  services/       API ve veritabanı
  store/          Zustand store'ları
  theme/          Renk, tipografi, boşluk
  types/          Ortak tipler
  utils/          Saf yardımcılar
tests/            Vitest testleri
```

## Kurulum

**Gerekenler:** Node.js 22.13+; iOS için macOS + Xcode; Android için Android Studio + JDK 17.

```bash
git clone https://github.com/mrzclkk/e-routes.git
cd e-routes
npm install
cp .env.example .env
```

`.env` dosyasını kendi anahtarlarınla doldur, sonra:

```bash
npm run ios      # iOS Simulator'da derle ve aç
npm run android  # Android emülatöründe derle ve aç
npm start        # derlenmiş uygulama için geliştirme sunucusu
```

Uygulama Google Maps SDK'sını kullandığı için **Expo Go'da çalışmaz**, native derleme gerekir. `.env` değişince sunucuyu `npm start -- --clear` ile yeniden başlat.

### Ortam değişkenleri

| Değişken                               | Ne için                                |
| -------------------------------------- | -------------------------------------- |
| `EXPO_PUBLIC_FIREBASE_*`               | Firebase web uygulaması yapılandırması |
| `GOOGLE_MAPS_API_KEY_IOS` / `_ANDROID` | Harita                                 |
| `EXPO_PUBLIC_TOMTOM_API_KEY`           | İstasyon verisi                        |
| `EXPO_PUBLIC_OPEN_CHARGE_MAP_API_KEY`  | Yedek istasyon verisi                  |
| `EXPO_PUBLIC_OSRM_URL`                 | Kendi OSRM sunucunun adresi            |

- **Repoda anahtar yoktur**; `.env` commit'lenmez.
- `EXPO_PUBLIC_` önekli değerler uygulama paketine gömülür, yani **gizli değildir**. Google anahtarlarını Cloud Console'da uygulama kimliğine ve yalnız gereken API'ye kısıtla, bütçe uyarısı kur.
- Firebase'de Email/Password ve Anonymous girişini aç, `firestore.rules` içeriğini yayınla.

### Kalite kontrolleri

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
```

Testler gerçek Firebase'e ya da ücretli API'lere istek göndermez.

### Sık karşılaşılanlar

- **Simülatörde harita ABD'de açılıyor:** `npm run sim:tr` (iOS) ya da `npm run emu:tr` (Android) konumu Türkiye'ye ayarlar.
- **`pod install` "Unicode Normalization" hatası veriyor:** `export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8` ile tekrar dene.
- **`ios/` ve `android/` klasörleri** `expo prebuild` çıktısıdır; elle düzenlenmez, `app.config.ts` üzerinden değişir.

## Ekip

- [Selim](https://github.com/seelimsenn): arayüz
- [Mirza](https://github.com/mrzclkk): servisler ve entegrasyon

Soru ve geri bildirim: [eroute.dev@gmail.com](mailto:eroute.dev@gmail.com)

## Atıf

Rota verisi © OpenStreetMap katkıcıları (ODbL), rota motoru OSRM. İstasyon verisi © TomTom ve Open Charge Map katkıcıları. Harita © Google.

## Lisans

Tüm hakları saklıdır. Kaynak kod incelenmek üzere paylaşılmıştır; izin alınmadan kopyalanamaz, dağıtılamaz veya ticari amaçla kullanılamaz.
