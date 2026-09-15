# E-Route App Store yayın hazırlığı

**Denetim tarihi:** 11 Eylül 2026

**Kapsam:** iOS uygulaması, App Review 2.1 bilgi talebi, kullanıcı üretimli içerik,
hesap akışları, üçüncü taraf veri lisansları ve App Store Connect teslim adımları.

**Kapsam dışı (ürün sahibinin isteğiyle ertelendi):** KVKK aydınlatma metni,
gizlilik politikası ve kullanım koşullarının nihai metni/yayını.

> **15 Eylül 2026 güncellemesi:** Firestore rules/indeks dağıtımı ve Google
> kayıt temizliği Mirza tarafından yapıldı ve REST ile doğrulandı; build
> numarası 4. KVKK (`https://eroute.tr/kvkk`) ve Gizlilik Sözleşmesi
> (`https://eroute.tr/gizlilik-sozlesmesi`) yayında ve uygulamaya bağlandı:
> Login (giriş + misafir), Register (zorunlu kabul kutusu), misafir Profil
> sekmesi, Ayarlar → Yasal. Web metinlerinde kalan eksikler için
> `kararlar.md` → "2026-09-15 — KVKK / Gizlilik Sözleşmesi" bölümüne bak.
> Bu kod değişikliği build 4 `.ipa`'sından **sonra** geldiği için yeni
> arşiv gerekir (build 4 yüklenmediyse 4, yüklendiyse 5).

**Bu rapora bağlı teslimler:**

- [iOS simülatör uçtan uca QA raporu ve 24 kanıt ekranı](./simulator-qa-2026-09-11.md)
- [Mirza için eksiksiz yayın runbook'u](./mirza-release-runbook-2026-09-11.md)
- [Firebase Rules'a tamamen yapıştırılacak tarihli metin](./firebase-console-rules-2026-09-11.txt)
- [Dağıtılacak Firestore indeks tanımı](./firebase-console-indexes-2026-09-11.json)

## Sonuç

Uygulamanın kod tarafındaki başlıca App Review eksikleri giderildi, aynı
kaynakla gerçek bir iOS **Release archive** başarıyla üretildi ve misafir ana
akışları native iOS simülatöründe uçtan uca çalıştırıldı. Uygulama henüz yeniden
incelemeye gönderilmemeli. Simülatör testi, üretim Firebase kurallarının repodaki
sürümden geri kaldığını ve iki gerçek `permission-denied` hatası oluşturduğunu
kanıtladı. Aşağıdaki dış işlemler tamamlanmadan Apple'ın bilgi talebi ve Google
Maps Platform koşulları karşılanmış sayılmaz:

1. Ertelenen gizlilik/KVKK/kullanım koşulları sayfalarının herkese açık URL'leri
   hazırlanmalı ve uygulamaya bağlanmalı.
2. Mirza, yeni Firestore kurallarını ve indeksleri Firebase projesine dağıtmalı;
   üretimde hesap silme, şikâyet ve engelleme akışlarını doğrulamalı.
3. Mirza'nın Apple hesabıyla Apple Distribution imzalı yeni bir build yüklenmeli.
4. Gerçek cihaz ekran kaydı, kalıcı demo hesabı ve App Review Notes hazırlanmalı.
5. App Store Connect'te gizlilik beyanları, yeni yaş derecelendirme soruları,
   DSA trader durumu, Content Rights ve zorunlu metadata tamamlanmalı.

Apple, gönderilen uygulamanın nihai ve fiziksel cihazda denenmiş olmasını,
çalışan backend'i, tam inceleme erişimini ve ayrıntılı inceleme notlarını ister.
Kaynak: [App Review Guidelines — Before You Submit ve 2.1](https://developer.apple.com/app-store/review/guidelines/).

## Kodda tamamlanan işler

| Alan | Yapılan | Durum / kanıt |
|---|---|---|
| Misafir erişimi | Harita, İstasyonlar ve Rota hesap oluşturmadan kullanılabiliyor; yalnız profil hesap gerektiriyor. | Tamamlandı |
| Misafir hesabı silme | “Giriş yap” seçildiğinde otomatik Firebase anonim hesabının ve misafir şikâyet/engel verilerinin silineceği açıkça onaylatılıyor. | Kod tamam; üretim kuralları eski olduğu için gerçek akış şu an bloke |
| Normal hesap silme | Ayarlar içinden tekrar kimlik doğrulamayla Auth hesabı, profil, araçlar, yorum/puanlar, engeller ve kullanıcının raporları siliniyor. | Kod tamam; üretim Firebase testi gerekli |
| Şifre kurtarma | Giriş ekranına e-posta ile şifre sıfırlama eklendi; hesap varlığını açığa çıkarmayan genel cevap kullanılıyor. | Tamamlandı |
| Destek | Giriş ve Ayarlar ekranlarından iOS'un native e-posta penceresi `eroute.dev@gmail.com` için açılıyor. | Tamamlandı |
| Kullanıcı içeriği | Yorum/ad metni gönderilmeden sakıncalı içerik filtresi, yorum şikâyeti, kullanıcı engelleme ve engelleneni gizleme eklendi. | Kod tamam; moderasyon operasyonu gerekli |
| Sürüş güvenliği | Uygulama içi navigasyon başlamadan trafik kuralları ve sürüşte telefon kullanmama uyarısı gösteriliyor. | Tamamlandı |
| Veri atıfları | TomTom dinamik telif metni, Google Maps, Open Charge Map/veri sağlayıcı/lisans ve OpenStreetMap/OSRM atıfları gösteriliyor. | Tamamlandı |
| Google Places ön-taraması | Önceden toplu çekilmiş Google Places istasyonları yaşı ne olursa olsun yayın veri yolundan çıkarıldı; tarama script'i devre dışı bırakıldı. | Uygulama tamam; Firestore'daki eski kayıtlar Mirza tarafından silinmeli |
| Konum açıklaması | Yanlış “konum cihazından çıkmıyor” iddiası kaldırıldı; konumun istasyon/rota için kullanıldığı ve hesaba kaydedilmediği yazıldı. | Tamamlandı |
| iOS izinleri | Yalnız uygulamadayken konum izni bırakıldı; kullanılmayan sürekli konum, hareket ve üretim yerel-ağ izinleri kaldırıldı. | Arşiv içinden doğrulandı |
| İhracat uyumu | Yalnız standart/muaf iOS-Firebase-HTTPS şifrelemesi için `ITSAppUsesNonExemptEncryption=false`. | Arşiv içinden doğrulandı |
| Native e-posta | Expo Go yerine native `expo-mail-composer` kullanılıyor. | Fiziksel native build içinde mevcut |

Apple'ın kullanıcı üretimli içerik kuralı filtreleme, raporlama ve zamanında
yanıt, kullanıcı engelleme ve yayımlanmış iletişim bilgisi ister. Uygulamadaki
dört teknik mekanizma hazırdır; rapor kuyruğunun gerçekten işletilmesi ayrıca
zorunludur. Kaynak: [App Review Guideline 1.2](https://developer.apple.com/app-store/review/guidelines/#user-generated-content).

Hesap oluşturan uygulamalar hesap silmeyi uygulama içinden başlatmalı ve hesapla
ilişkili verileri silmelidir. Apple, otomatik oluşturulan misafir hesapları için
de bunu açıkça ister. Kaynak:
[Offering account deletion in your app](https://developer.apple.com/support/offering-account-deletion-in-your-app/).

## Teknik doğrulama sonucu

- Bundle ID: `com.eroutes.app`
- Sürüm/build: `1.0.0 (3)`
- Minimum iOS: `16.4`
- Mimari: `arm64`
- Derleme ortamı: Xcode `26.6`, iOS SDK `26.5`
- Release archive: `/tmp/ERoute-AppStore-ready-2026-09-11.xcarchive`
- `main.jsbundle`: arşivde mevcut (`4,508,859` bayt); yayın build'i Metro'ya
  ihtiyaç duymuyor.
- Kod imzası ve bundle bütünlüğü: yerel doğrulama geçti.
- Yerel arşivin imzası: Apple Development. Bu bir derleme kanıtıdır, doğrudan
  App Store'a yüklenecek dağıtım paketi değildir.
- `expo-doctor`: 21/21 kontrol geçti.
- TypeScript: geçti.
- ESLint (`--max-warnings=0`): geçti.
- Vitest: 25 dosya / 185 test geçti. Normal hesap silmenin profil, araç,
  puan/yorum, engel ve rapor kapsamı ayrıca birim testle doğrulandı.
- `git diff --check`: geçti.
- İkon: 1024×1024, alpha yok.
- Kaynakta takip edilen `.env`, `.p8` veya `.p12` yok.
- Uygulama istekleri HTTPS; yapılandırılmış OSRM adresi HTTPS.
- Kullanılmayan sürekli konum, hareket ve üretim yerel-ağ izin anahtarları
  arşivde yok.

### Native simülatör kabul testi

Temiz kurulmuş iPhone 17 Pro / iOS 26.5 simülatöründe native Debug build ile
Login'den başlayarak misafir Harita, konum izni, istasyon/filtre/detay, rota,
navigasyon, destek e-postası geri dönüşü, kayıt ve şifre sıfırlama alan
doğrulamaları denendi. Uygulama çökmedi; 19 senaryo geçti.

Üretim backend'inde iki hata tekrarlandı:

- `users/{uid}/blockedUsers` okuması `permission-denied`; istasyon detayında
  kırmızı genel hata gösteriyor.
- kullanıcının kendi `contentReports` kayıtlarını okuma/silme isteği
  `permission-denied`; misafir hesap temizliği tamamlanamıyor.

Doğrudan tanı sonucu `blockedUsers=permission-denied`,
`ownReports=permission-denied`, `temporaryAnonymousAccount=deleted` oldu.
Repodaki kurallar bu izinleri zaten doğru kapsamda içeriyor; üretim deploy'u ve
sonrasındaki tekrar test zorunludur. Tam senaryolar ve ham ekranlar:
[simülatör QA raporu](./simulator-qa-2026-09-11.md).

Apple, 28 Nisan 2026'dan beri yüklemelerin Xcode 26+ ve iOS 26 SDK ile
derlenmesini istiyor; mevcut ortam bunu karşılıyor. Aynı sayfa 31 Ocak 2026'dan
beri güncel yaş derecelendirme sorularının cevaplanmasını da zorunlu tutuyor.
Kaynak: [Apple Upcoming Requirements](https://developer.apple.com/news/upcoming-requirements/).

### Kalan bağımlılık riski

`npm audit --omit=dev` yüksek veya kritik açık bulmadı; 18 orta seviye uyarı
buldu. Bunlar ağırlıklı olarak Expo yapılandırma/CLI zincirindeki `uuid` ile
React Navigation zincirindeki `decode-uri-component` paketlerinden geliyor.
`npm audit fix --force` Expo'yu 46'ya düşürmeyi ve navigation paketlerini kıran
majör değişiklikler yapmayı önerdiği için uygulanmadı. Expo 57'nin uyumlu
güncellemeleri izlenmeli; SDK uyumluluğunu bozan zorunlu düşürme yapılmamalı.

## Göndermeden önce zorunlu dış işlemler

### 1. Firebase — Mirza yapacak

Adımların açıklamalı ve konsol üzerinden alternatifli sürümü
[`mirza-release-runbook-2026-09-11.md`](./mirza-release-runbook-2026-09-11.md)
dosyasındadır. Mirza, üretim Firebase projesinin bulunduğu repo/proje
klasöründe:

```sh
firebase login
firebase use <gercek-proje-id>
firebase deploy --only firestore:rules,firestore:indexes
```

Console'dan elle yayınlanacaksa Rules editörünün tamamı
[`firebase-console-rules-2026-09-11.txt`](./firebase-console-rules-2026-09-11.txt)
ile değiştirilmelidir; eski metnin altına eklenmemelidir. İndeks tanımı ayrıca
[`firebase-console-indexes-2026-09-11.json`](./firebase-console-indexes-2026-09-11.json)
dosyasındadır ve Rules alanına yapıştırılmaz.

Eski Google Places ön-tarama kayıtlarını temizlemek için önce rapor, sonra yazma
çalıştırılmalı:

```sh
npm run remove-google-stations
npm run remove-google-stations -- --apply
```

Ardından TestFlight build'inde şu uçtan uca testler yapılmalı:

1. Yeni e-posta hesabı aç, çıkış yap, tekrar giriş yap.
2. “Şifremi unuttum” e-postasının geldiğini doğrula.
3. Araç oluştur, ad değiştir, puan ve yorum yaz.
4. İkinci hesapla yorumu şikâyet et ve yazarı engelle; yorumun kaybolduğunu
   doğrula.
5. Birinci hesabı Ayarlar'dan sil; Firebase Authentication kaydının, profil,
   araç ve yorum belgelerinin kaldırıldığını Console'dan doğrula.
6. Misafir oturum aç, kullanıcı engelle/şikâyet et, sonra “Giriş yap” akışıyla
   misafiri sil; anonim Auth kaydının kaldırıldığını doğrula.
7. Firebase Authentication'ta **Email/Password** ve **Anonymous** sağlayıcıların
   açık olduğunu doğrula.

Firestore deploy edilmezse yeni mobil kod, yerelde doğru olsa bile üretimde
`permission-denied` veya eksik indeks hatası verebilir. Bu yüzden bu adım
App Review öncesi blokerdir.

### 2. Moderasyon operasyonu — Mirza/yayın sorumlusu yapacak

Kod tek başına “zamanında yanıt” koşulunu karşılamaz. `contentReports`
kuyruğunu en az günlük izleyen gerçek bir sorumlu belirlenmeli ve
[`docs/content-moderation.md`](./content-moderation.md) içindeki 24 saat hedefi
uygulanmalıdır. İnceleme sırasında bir raporun nasıl ele alındığı kanıtlanabilir
olmalı. Ağır ihlalde yorum kaldırılmalı ve hesap Firebase Authentication'dan
devre dışı bırakılmalıdır.

### 3. Dağıtım build'i — Mirza yapacak

1. Bu değişiklikleri kendi Mac'ine al.
2. `.env` üretim değerlerinin dolu olduğunu ve Google iOS anahtarının yalnız
   `com.eroutes.app` bundle kimliğine kısıtlandığını doğrula.
3. `npm ci` çalıştır.
4. `npm run prebuild:ios:release` ve `cd ios && pod install` çalıştır.
5. `ERoute.xcworkspace` dosyasını Xcode ile aç.
6. Team olarak ücretli takım `2U56CW5JDG` seçili olmalı.
7. Build 3 daha önce App Store Connect'e yüklendiyse `app.config.ts` içindeki
   build numarasını 4 yap; yüklenmediyse 3 kullanılabilir. Yüklenmiş bir build
   numarası tekrar kullanılamaz.
8. **Any iOS Device (arm64) → Product → Archive → Distribute App → App Store
   Connect → Upload** yolunu izle.
9. Xcode Organizer doğrulamasında dağıtım imzasının Apple Distribution olduğunu
   kontrol et.

Bu Mac'te Apple Distribution özel anahtarı yok; geliştirici sertifikalı arşiv
başarılı olsa da son yükleme Mirza'nın hesabı/makinesiyle yapılmalıdır.

### 4. TestFlight fiziksel cihaz QA

Apple, App Review'dan önce desteklenen fiziksel cihazlarda kendi kalite
kontrolünüzü yapmanızı özellikle istedi. En az iki kişi şu senaryoları uçtan uca
TestFlight build'inde denemeli:

- temiz kurulum ve ilk açılış;
- konum iznini verme, reddetme ve Ayarlar'dan sonradan açma;
- misafir Harita / İstasyonlar / Rota;
- rota arama, rota oluşturma, istasyon ekleme, güvenlik uyarısı, navigasyon;
- kayıt, giriş, şifre sıfırlama;
- araç ekleme/düzenleme/silme;
- puan/yorum, filtreleme, şikâyet ve kullanıcı engelleme;
- normal hesap silme ve misafir hesap silme;
- uçak modu, zayıf ağ ve backend/API kesintisinde anlaşılır hata gösterimi;
- en güncel iOS sürümü ve en az bir iOS 16.4 cihaz/simülatör uyumluluğu.

### 5. App Store Connect teslim alanları

Apple'ın zorunlu alan listesindeki uygulama/sürüm öğeleri arasında yaş
derecelendirmesi, bundle ID, Content Rights, kategoriler, DSA durumu, Support
URL, copyright ve App Review Information bulunur. Kaynak:
[Required, localizable, and editable properties](https://developer.apple.com/help/app-store-connect/reference/app-information/required-localizable-and-editable-properties/).

Kontrol listesi:

- [ ] Uygulama adı, alt başlık, açıklama ve anahtar kelimeler gerçeği yansıtıyor.
- [ ] Primary Category: öneri **Navigation**; Secondary: **Travel** veya boş.
- [ ] Content Rights beyanı, TomTom/Google Maps/Open Charge Map/OpenStreetMap
      kullanımını dikkate alarak doğru cevaplandı.
- [ ] Güncel yaş derecelendirme soruları dürüstçe cevaplandı. Kullanıcı yorumları
      bulunduğundan UGC soruları “yok” denmemeli.
- [ ] Support URL herkese açık, çalışan ve `eroute.dev@gmail.com` iletişimini
      gösteriyor.
- [ ] Gizlilik politikası URL'si ve App Privacy cevapları tamamlandı — **ertelendi**.
- [ ] DSA trader/non-trader durumu hesap sahibi tarafından beyan edildi.
- [ ] Fiyat/availability ve yayın yöntemi seçildi.
- [ ] App Review irtibat adı, e-posta ve erişilebilir telefon numarası güncel.
- [ ] Süresi dolmayan, incelemeye özel demo hesabı oluşturuldu; gerçek kişi
      verisi içermiyor.
- [ ] App Review Notes'a aşağıdaki metin ve demo şifresi eklendi.
- [ ] Apple'ın mesajına aynı bilgi ve ekran kaydıyla cevap verildi.
- [ ] Yeni build seçildi ve Export Compliance cevabı doğrulandı.
- [ ] Agreements/Tax/Banking bölümünde bekleyen sözleşme yok.

AB'de yayınlansa da yayınlanmasa da trader durumu beyan edilmelidir. Trader
olarak AB'de dağıtımda Apple adres, telefon ve e-postayı doğrulayıp ürün
sayfasında gösterir. Kaynak:
[DSA trader requirements](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/).

### 6. Ekran görüntüleri

App Store ekran görüntüleri splash/login görseli değil, uygulamanın gerçek
kullanımını göstermeli. En az şu dört sahne önerilir:

1. Harita ve yakındaki istasyonlar,
2. filtreli istasyon listesi,
3. rota alternatifleri ve rota üzerindeki istasyonlar,
4. istasyon detayı, soketler ve puanlar.

Apple iPhone için 1–10 görüntü kabul eder; en yüksek çözünürlük grubu verilirse
küçük boyutlara ölçekler. Mevcut 6.9 inç portre boyutlarından biri kullanılmalı:
1260×2736, 1290×2796 veya 1320×2868. Alpha/transparency olmamalı. Kaynaklar:
[Upload screenshots](https://developer.apple.com/help/app-store-connect/manage-app-information/upload-app-previews-and-screenshots/) ve
[Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/).

## Apple'ın 2.1 bilgi talebine verilecek paket

### Fiziksel cihaz ekran kaydı akışı

Kayıt tek parça ve en güncel iOS kullanan fiziksel cihazda olsun:

1. Ana ekrandan E-Route simgesine dokunarak uygulamayı aç.
2. Konum açıklamasını ve sistem iznini göster.
3. Misafir devam et; harita, istasyon filtresi, istasyon detayı ve rota oluşturmayı
   göster.
4. İstasyonda puan/yorum alanını, başka yorumdaki “Şikâyet et” ve “Kullanıcıyı
   engelle” eylemlerini göster.
5. Misafirden giriş ekranına geçerken misafir hesabı silme onayını göster.
6. Kayıt ol, çıkış yap, giriş yap ve şifre sıfırlama düğmesini göster.
7. Profil → Ayarlar → Hesabı sil akışını ve son onayı göster. Kayıtta kullanılan
   geçici hesabı gerçekten silmek en güçlü kanıttır.
8. Ücretli özellik/IAP olmadığını, uygulamanın bilgi ve rota planlama aracı
   olduğunu notlarda belirt.

### App Review Notes / cevap taslağı (İngilizce)

Köşeli parantezleri Mirza gerçek bilgilerle doldurmalıdır:

> E-Route is a free EV charging-station discovery and route-planning app for
> drivers in Turkey. It helps users find nearby charging stations, filter them
> by connector and charging speed, review station details and community ratings,
> save vehicle compatibility information, and plan routes with charging stops.
>
> Core features do not require registration. On launch, choose “Misafir devam
> et” to access Map, Stations, and Route. Location permission is used to show
> nearby stations and calculate routes; users can still browse stations by
> province after denying location permission. Registered account features are
> vehicle profiles and posting ratings/comments.
>
> Review account: [DEMO EMAIL] / [DEMO PASSWORD]. The account is permanent for
> review and has a sample vehicle. To delete an account: Profile → Ayarlar →
> Hesabı sil → enter the current password → confirm. Guest accounts are deleted
> when leaving guest mode to sign in.
>
> User-generated station comments are filtered before posting. Every other
> user's comment offers “Şikâyet et” (report) and “Kullanıcıyı engelle” (block).
> Reports are reviewed with a target response time of 24 hours. Support and
> moderation contact: eroute.dev@gmail.com.
>
> External services used: Firebase Authentication and Cloud Firestore for
> accounts, vehicle profiles, ratings, reports and reference datasets; Google
> Maps SDK for map display; TomTom Search/availability/copyright services; Open Charge Map as
> a fallback station data source; and a self-hosted OSRM service using
> OpenStreetMap road data for route calculation. The app has no advertising,
> payment processing, subscriptions, In-App Purchases, or AI service.
>
> The app is intended primarily for Turkey. The interface is Turkish, place
> search is restricted to Turkey, and charging-station/reference coverage is
> Turkey-focused. The app is not a charging-network operator, does not sell
> charging sessions, and does not process energy payments. Station availability,
> pricing and routing are informational and may change; users should verify
> details with the charging operator and follow traffic laws.
>
> The attached physical-device screen recording starts with a cold launch and
> demonstrates the typical guest flow, registration/login, password reset entry
> point, comment reporting/blocking, and account deletion. No special hardware
> or sample files are required.

## Üçüncü taraf hizmet koşulları

### Google Maps / Places

Google Places kullanan uygulamalar herkese açık kullanım koşulları ve gizlilik
politikası yayımlamalı, Google koşul/politikasını bunlara dahil etmeli; Places
içeriğini izin verilen istisnalar dışında önceden çekip kalıcı saklamamalı ve
atıf göstermelidir. Kaynak:
[Places API policies and attribution](https://developers.google.com/maps/documentation/places/web-service/policies).

Google'ın güncel hizmet koşulları Places lat/lng değerlerini en fazla 30 gün
saklamaya izin verir ve Places içeriğini Google olmayan haritayla birlikte
kullanmayı yasaklar. Daha önemlisi, ürün politikası sonuçların toplu olarak
önceden çekilmesine izin vermez. Bu nedenle yayın uygulaması Firestore'daki tüm
`source:'google'` istasyonları yaşı ne olursa olsun dışlar; tarama script'i
çalışmadan önce durur. Harita gösterimi Google Maps SDK ile devam eder. Kaynak:
[Google Maps Platform Service Specific Terms, §14](https://cloud.google.com/maps-platform/terms/maps-service-terms).

Operasyonel olarak:

- Mirza `npm run remove-google-stations -- --apply` ile Firestore'daki eski
  Google Places istasyonlarını kalıcı olarak silmeli.
- iOS Maps anahtarı yalnız `com.eroutes.app` bundle ID'sine ve Maps SDK for iOS
  API'sine kısıtlanmalı; kota/bütçe alarmı açılmalı.
- Places toplu taraması yeniden çalıştırılmamalı. İleride Places verisi istenirse
  son kullanıcı eylemine bağlı, Google politikalarına uygun yeni bir akış ayrıca
  tasarlanmalı.
- Ertelenen kullanım koşulları ve gizlilik politikası Google Maps koşullarını
  ve Google Privacy Policy'yi içermeden uygulama gönderilmemeli.

### TomTom, Open Charge Map ve OpenStreetMap/OSRM

- TomTom kaynaklı istasyon varsa TomTom'un Copyright API metni gösteriliyor.
- Open Charge Map öğelerinde veri sağlayıcı adı ve lisans gösteriliyor.
- Rota ve sapma sonuçlarında “© OpenStreetMap katkıcıları · OSRM” gösteriliyor.
- API hesaplarındaki kullanım planı, kota ve üretim anahtarı kısıtları Mirza
  tarafından kontrol edilmeli.

## Gizlilik tarafında ertelenen fakat gönderimi bloke edenler

Bu bölüm uygulanmadı; unutulmaması için yalnız envanterdir:

- herkese açık Gizlilik Politikası URL'si;
- KVKK aydınlatma metni ve gerekiyorsa açık rıza/başvuru yöntemi;
- herkese açık Kullanım Koşulları/Topluluk Kuralları;
- uygulama içinden bu sayfalara erişim;
- App Store Connect App Privacy cevapları;
- uygulama kök `PrivacyInfo.xcprivacy` veri toplama beyanlarının son veri
  envanteriyle uyumlu hale getirilmesi;
- Google Terms of Service ve Google Privacy Policy atıfları.

Apple, yeni uygulama ve güncellemelerde uygulamanın ve üçüncü taraf SDK'ların
topladığı verilerin App Store Connect'te açıklanmasını zorunlu tutar. Kaynak:
[Apple User Privacy and Data Use](https://developer.apple.com/app-store/user-privacy-and-data-use/).

Ön App Privacy envanteri — nihai cevap değil:

- Contact Info: e-posta, ad;
- Identifiers: Firebase kullanıcı kimliği;
- User Content: puanlar, yorumlar ve şikâyetler;
- Location: hassas konum (istasyon ve rota işlevi için dış servislere gider,
  hesaba kaydedilmez);
- Firebase/Google Maps SDK beyanlarına göre Device ID, crash/performance ve
  product-interaction verileri;
- takip/reklam kullanılmıyor; ATT izni istenmiyor.

Bu cevaplar Firebase ve Google SDK'larının üretim ayarlarıyla karşılaştırılmadan
App Store Connect'e girilmemelidir.

## Son yayın sırası

1. Firestore rules/index deploy ve üretim uçtan uca doğrulama.
2. Gizlilik/KVKK/kullanım koşulları + uygulama içi bağlantılar.
3. App Privacy, yaş derecelendirmesi, DSA ve metadata.
4. Yeni build numarasıyla Apple Distribution archive ve upload.
5. TestFlight fiziksel cihaz QA.
6. Fiziksel cihaz ekran kaydı ve demo hesabı.
7. Apple'ın Resolution Center mesajına cevap + aynı metni Review Notes'a ekleme.
8. Yeni build'i incelemeye gönderme.

Bu sekiz adım tamamlanmadan “yayına hazır” kabul edilmemelidir.

## Kaynaklar

- [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Apple — Offering account deletion in your app](https://developer.apple.com/support/offering-account-deletion-in-your-app/)
- [Apple — Upcoming Requirements](https://developer.apple.com/news/upcoming-requirements/)
- [App Store Connect — Required properties](https://developer.apple.com/help/app-store-connect/reference/app-information/required-localizable-and-editable-properties/)
- [App Store Connect — Upload screenshots](https://developer.apple.com/help/app-store-connect/manage-app-information/upload-app-previews-and-screenshots/)
- [App Store Connect — Screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
- [App Store Connect — DSA trader requirements](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/)
- [Apple — User Privacy and Data Use](https://developer.apple.com/app-store/user-privacy-and-data-use/)
- [Google Places API policies and attributions](https://developers.google.com/maps/documentation/places/web-service/policies)
- [Google Maps Platform Service Specific Terms](https://cloud.google.com/maps-platform/terms/maps-service-terms)
