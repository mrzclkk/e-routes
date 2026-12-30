# E-Route

Türkiye'deki elektrikli araç kullanıcıları için şarj istasyonu bulma ve rota planlama uygulaması. İki kişi, [Selim Şen](https://github.com/seelimsenn) ve [Melik Mirza Çelik](https://github.com/mrzclkk), birlikte geliştirdik ve App Store'da yayınladık.

[App Store'dan indir](https://apps.apple.com/tr/app/id6810215748) · [eroute.tr](https://eroute.tr)

> _E-Route helps EV drivers in Turkey find charging stations and plan routes with charging stops. Built by two developers with React Native, Expo, TypeScript, Firebase and a self-hosted OSRM routing server. Live on the App Store._

<p>
  <img src="docs/app-store-ekran-goruntuleri/magaza-1206x2622/01-harita-istasyonlar.png" width="24%" alt="Harita ve yakındaki istasyonlar" />
  <img src="docs/app-store-ekran-goruntuleri/magaza-1206x2622/02-filtreli-liste-dc.png" width="24%" alt="Hızlı şarj filtresi ve istasyon listesi" />
  <img src="docs/app-store-ekran-goruntuleri/magaza-1206x2622/05-rota-ustu-istasyonlar.png" width="24%" alt="Rota üstü istasyonlar" />
  <img src="docs/app-store-ekran-goruntuleri/magaza-1206x2622/06-surus-ekrani.png" width="24%" alt="Sürüş ekranı" />
</p>

## Özellikler

- **Harita ve liste:** Türkiye'deki şarj istasyonları; soket tipi, güç ve erişim filtreleri, yakınlığa göre kümeleme
- **İstasyon detayı:** soketler, güç, operatör tarifesi, kullanıcı puan ve yorumları
- **Rota planlama:** alternatif rotalar, durak ekleme, rota üstündeki istasyonlar ve gerçek yol verisine göre sapma süresi
- **Sürüş ekranı:** adım adım yönlendirme, rotadan çıkınca yeniden hesaplama
- **Hesap:** araçlar, tercihler, açık/koyu tema, misafir girişi

iOS sürümü App Store'da. Android aynı kod tabanından derlenip çalışıyor, mağazada yayınlanmadı.

## Teknoloji

| Katman          | Seçim                                               |
| --------------- | --------------------------------------------------- |
| Uygulama        | React Native + Expo SDK 57, TypeScript              |
| Navigasyon      | React Navigation                                    |
| State           | Zustand                                             |
| Backend         | Firebase Auth + Firestore                           |
| Harita          | Google Maps SDK (`react-native-maps`)               |
| Rota            | Self-host [OSRM](https://project-osrm.org)          |
| İstasyon verisi | EPDK Şarj@TR; canlı yedek TomTom ve Open Charge Map |
| Yer araması     | TomTom Search API                                   |
| Test            | Vitest, ESLint, Prettier, `tsc`                     |

## Mimari

```
Ekranlar / bileşenler  →  hook'lar  →  store (Zustand)  →  servisler  →  Firebase · OSRM · TomTom · OCM
```

- **Dış dünyaya tek kapı `src/services/`.** Ekranlar Firebase'i, konumu ya da bir API'yi doğrudan çağırmaz.
- **Sağlayıcılar ortak tipe eşlenir.** EPDK, TomTom ve OCM kayıtları aynı `Station` tipine çevrilir; harita, liste ve rota kaynağa göre dallanmaz.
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

## Üzerinde en çok uğraştığımız kısımlar

- **Rota üstündeki istasyonlar** ([`routeStations.ts`](src/services/routeStations.ts)): Kuş uçuşu yakın görünen bir istasyon, yolun ters tarafında kalabiliyor. Önce ucuz bir geometrik eleme yapıyoruz, belirsiz kalanlar için OSRM'den gerçek sürüş süresini alıyoruz. Gidiş dönüş 10 dakikadan fazla sapma isteyen istasyon listeden düşüyor.
- **İstasyon verisi** ([`epdkStations.ts`](scripts/epdkStations.ts)): EPDK'nın resmî listesi (Aralık 2026'da 17.465 kayıt) tek istekte indirilip il il Firestore'a yazılıyor. Adresi ile konumu çelişen kayıtlar sürücüyü yanlış şehre götürmesin diye eleniyor.
- **Ana yol önceliği** ([`anaYol.ts`](src/services/anaYol.ts)): En hızlı rota bazen birkaç saniye için ara sokaklara giriyor. Ara yol payını adım hızlarından hesaplayıp makul süre farkında ana yolu seçiyoruz.
- **Harita kümeleme** ([`stationClusters.ts`](src/services/stationClusters.ts)): İstasyonlar sabit kilometreye göre değil, ekrandaki mesafeye göre birleşiyor; her yakınlıkta okunaklı kalıyor.
- **Sürüş rehberi** ([`navGuide.ts`](src/utils/navGuide.ts)): İlerleme, rotadan sapma ve sıradaki dönüş saf fonksiyonlarla hesaplanıyor. Bu yüzden telefon ve GPS olmadan test edilebiliyor.

## Yaparken öğrendiklerimiz

- **Veri kaynağını ölçmeden seçme.** Open Charge Map ile başlamayı planlamıştık. Sakarya'da 5 km içinde 6 istasyon verdi, TomTom 90; TomTom'a geçtik. Sonra kalıcı listeyi, lisanslı istasyonların resmî kaydı olan EPDK'ya taşıdık. Bu geçişi uygulamaya yeni sürüm çıkarmadan yaptık.
- **Her ekran açılışında API çağırma.** İstasyonları il il Firestore'dan okuyup oturum boyunca bellekte tutuyoruz; harita, liste ve rota aynı veriyi paylaşıyor.
- **Asenkron veriyle form kurmak tuzaklı.** `useState(veri?.alan ?? '')` yalnız ilk render'da çalıştığı için form boş açılıyordu. Aynı hatayı iki kez yaptık; çözüm, formu ayrı bileşene alıp `key` vermek oldu.
- **Dış servise bağımlılığı tek yerde tut.** Rota hesabını Google'dan kendi OSRM sunucumuza taşıdık. Ekranlar servisleri doğrudan çağırmadığı için değişiklik servis katmanında kaldı.
- **İki kişi katmana göre bölüşünce az çakışıyor.** Arayüz ve servisler ayrı klasörlerde, aradaki anlaşma ortak tipler (`src/types`).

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
| `EXPO_PUBLIC_TOMTOM_API_KEY`           | Yer araması ve canlı istasyon yedeği   |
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

- **[Selim Şen](https://github.com/seelimsenn):** arayüz; ekranlar, bileşenler, navigasyon ve tema
- **[Melik Mirza Çelik](https://github.com/mrzclkk):** servisler; Firebase, istasyon ve rota entegrasyonları, durum yönetimi

Soru ve geri bildirim: [eroute.dev@gmail.com](mailto:eroute.dev@gmail.com)

## Atıf

Rota verisi © OpenStreetMap katkıcıları (ODbL), rota motoru OSRM. İstasyon verisi: EPDK Şarj@TR; canlı yedek © TomTom ve Open Charge Map katkıcıları. Yer araması © TomTom. Harita © Google.

## Lisans

Tüm hakları saklıdır, ayrıntı: [LICENSE](LICENSE). Kaynak kod incelenmek üzere paylaşılmıştır; izin alınmadan kopyalanamaz, dağıtılamaz veya ticari amaçla kullanılamaz.
