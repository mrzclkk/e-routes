# E-Route iOS simülatör uçtan uca QA raporu

**Test tarihi:** 11 Eylül 2026

**Test edilen kaynak:** `main` / `fd464fa271f10997eb54784163efc68395e71aa7`

**Sonuç:** Uygulamanın misafir ana akışları çalışıyor; üretim Firestore kuralları
güncellenmeden yayın ve App Review yeniden gönderimi **bloke**.

Bu rapor, App Store'a verilecek fiziksel cihaz kaydının yerine geçmez. Apple'ın
istediği nihai kanıt en güncel iOS sürümünü kullanan fiziksel cihazda, yüklenen
TestFlight build'iyle ayrıca kaydedilmelidir.

## Test ortamı

| Alan | Değer |
|---|---|
| Derleme | Native iOS Debug / Expo development client; Expo Go değil |
| Bundle ID | `com.eroutes.app` |
| Xcode | 26.6 |
| Simülatör | iPhone 17 Pro, iOS 26.5 |
| Test konumu | `40.7594, 30.3444` |
| Kurulum | Uygulama silinip temiz kurulum yapıldı |
| Başlatma | `EROUTE_LOCAL_NETWORK_DEBUG=1 npx expo run:ios --device 5F7E99E2-A7F4-48A4-A3A2-608556171A2E --no-bundler` |

Native derleme tamamlandı: 0 hata, 1 adet zararsız yinelenen `-lc++` linker
uyarısı. Test boyunca uygulama işlemi çalışır kaldı; crash, `Fatal`, `RCTFatal`
veya React Native RedBox görülmedi.

## Özet karar

| Durum | Sayı | Açıklama |
|---|---:|---|
| Geçti | 19 | Temiz açılış, misafir erişimi, konum, harita, istasyon, filtre, rota, navigasyon, native destek ve form doğrulamaları |
| Başarısız | 2 | İstasyon detayındaki engel listesi okuması ve misafir hesabı temizliği üretim Firestore kurallarınca reddediliyor |
| Bloke | 5 | Kayıtlı hesap yaşam döngüsü, gerçek mail composer, dış uygulama geçişleri, fiziksel cihaz kaydı ve ertelenmiş hukuk/gizlilik işleri |

Uygulama kodu bu iki Firestore erişimini destekliyor ve repodaki
[`firestore.rules`](../firestore.rules) gerekli izinleri içeriyor. Üretim
Firebase projesindeki kurallar bu sürümle aynı olmadığı için hata oluşuyor.
Çözüm mobil kodu gevşetmek değil, kuralları ve indeksi üretime dağıtıp akışları
yeniden test etmektir.

## Geçen senaryolar

1. Temiz kurulum Login ekranında açıldı.
2. **Misafir olarak devam et** ilk dokunuşta çalıştı.
3. Misafir ana navigasyonunda yalnız Harita, İstasyonlar ve Rota göründü;
   Profil sekmesi gösterilmedi.
4. Uygulama içi konum açıklamasındaki ilk dokunuş iOS sistem izin penceresini
   açtı; **Uygulamayı Kullanırken İzin Ver** seçeneği çalıştı.
5. Harita, cihaz konumu, harita karoları, 58 yakın istasyon, arama, HPC/DC/AC
   filtreleri ve `+`, `−`, konum kontrolleriyle yüklendi.
6. İstasyon kartı çekmecesi hedeflenen sınırlı yüksekliğe açıldı; bilgiler ve
   eylemler görünür kaldı.
7. İstasyon detayı; harita, adres, soketler, harici harita eylemleri, puan alanı
   ve TomTom atfıyla açıldı.
8. İstasyonlar sekmesi 218 istasyon yükledi.
9. Filtre çekmecesi açıldı; DC filtresi sonucu 122/218 istasyona düştü.
10. İl/ilçe seçicisi açıldı.
11. Rota ekranı ilk açılışta mevcut konuma yakın ölçekte haritayı gösterdi ve
    arama ekranını kendiliğinden açmadı.
12. Rota arama alanına dokunulunca tam ekran arama açıldı.
13. “Sakarya” araması sonuç üretti; seçimden sonra 9,2 km / 12 dk rota ve rota
    koridorunda 20 istasyon hesaplandı.
14. Rota üzerindeki istasyon listesi açıldı.
15. Navigasyon öncesi sürüş güvenliği uyarısı gösterildi.
16. Navigasyon ekranında rota çizgisi, yönlendirme, çekmece ve harita
    kontrolleri açıldı; navigasyonu bitirme onayı çalıştı.
17. Native destek e-postası eylemi çalıştı. Simülatörde e-posta hesabı olmadığı
    için beklenen “E-posta hesabı gerekli” geri dönüşü ve
    `eroute.dev@gmail.com` adresi gösterildi.
18. Kayıt ekranı açıldı; boş gönderim alan doğrulamalarını gösterdi.
19. Şifre sıfırlama, boş/geçersiz e-posta doğrulamasını gösterdi.

## Bulunan iki üretim hatası

### 1. İstasyon detayında genel hata

İstasyon detayının puan bölümünde kırmızı **“Bir şeyler ters gitti. Tekrar
dene.”** mesajı görünüyor. Engellenmiş kullanıcı aboneliğinin
`users/{uid}/blockedUsers` okuması üretimde `permission-denied` alıyor.

### 2. Misafir hesabından çıkılamıyor

Misafir kullanıcı **Giriş yap** → misafir hesabını sil onayından sonra
**“Geçici hesap silinemedi”** mesajını alıyor. Misafir temizliği sırasında
kullanıcının rapor/engel verilerini sorgulayan okumalar üretim kurallarınca
reddediliyor. Uygulamayı silip yeniden kurmadan Login ekranına dönülemiyor.

Tanı amaçlı doğrudan Firebase erişim kontrolünün sonucu:

```text
blockedUsers=permission-denied
ownReports=permission-denied
temporaryAnonymousAccount=deleted
```

Son satır, doğrudan oluşturulan geçici anonim Auth hesabının silinebildiğini;
asıl sorunun Firestore okuma izinleri olduğunu gösterir. Repodaki güncel
kurallar `blockedUsers` için kullanıcı sahipliğinde okumaya, `contentReports`
için rapor sahibinin okuma/silmesine izin veriyor.

## Bloke kalan senaryolar

Aşağıdakiler, üretim kuralları dağıtıldıktan ve kalıcı bir demo hesabı
hazırlandıktan sonra TestFlight'ta tamamlanmalıdır:

- gerçek kayıt, e-posta doğrulama gereksinimi varsa doğrulama, çıkış ve tekrar
  giriş;
- şifre sıfırlama e-postasının gerçekten ulaşması;
- Profil ve Ayarlar; görünen ad/parola değişikliği;
- araç ekleme, düzenleme, varsayılan yapma ve silme;
- puan/yorum ekleme, sakıncalı içerik filtresi, şikâyet ve kullanıcı engelleme;
- normal hesabın Auth ve ilişkili tüm Firestore verileriyle silinmesi;
- gerçek iPhone'da iOS native mail composer;
- Apple Maps/Google Maps gibi harici uygulamalara geçiş;
- en güncel iOS'lu fiziksel cihazda App Review ekran kaydı;
- Gizlilik Politikası, KVKK ve Kullanım Koşulları bağlantıları. Bu işler ürün
  sahibinin isteğiyle ertelendi ancak App Store gönderiminin blokeridir.

## Kanıt ekranları

Ekranlar ham simülatör çıktılarıdır; kırpılmadı veya görsel olarak
değiştirilmedi. Başarısız iki ekran özellikle saklandı; yalnız başarılı
ekranları gösteren yanıltıcı bir kanıt paketi oluşturulmadı.

| # | Kanıt | Ne gösteriyor |
|---:|---|---|
| 1 | [Temiz açılış](./evidence/simulator-qa-2026-09-11/01-clean-launch.png) | Login ekranı |
| 2 | [Misafir konum açıklaması](./evidence/simulator-qa-2026-09-11/02-guest-location-gate.png) | Misafir girişi sonrası uygulama içi izin açıklaması |
| 3 | [iOS konum izni](./evidence/simulator-qa-2026-09-11/03-ios-location-prompt.png) | İlk dokunuşta açılan sistem penceresi |
| 4 | [Misafir haritası](./evidence/simulator-qa-2026-09-11/04-guest-map.png) | Harita, konum, istasyonlar ve kontroller |
| 5 | [İstasyon çekmecesi](./evidence/simulator-qa-2026-09-11/05-station-drawer-expanded.png) | Sınırlı genişletilmiş yükseklik |
| 6 | [İstasyon detayı](./evidence/simulator-qa-2026-09-11/06-station-detail.png) | Adres, soket ve harita eylemleri |
| 7 | [İstasyon detay hatası](./evidence/simulator-qa-2026-09-11/07-station-detail-permission-error.png) | Üretim `blockedUsers` izni blokeri |
| 8 | [İstasyon listesi](./evidence/simulator-qa-2026-09-11/08-stations-list.png) | 218 istasyon |
| 9 | [Filtre çekmecesi](./evidence/simulator-qa-2026-09-11/09-filter-sheet.png) | Bağlantı/hız filtresi |
| 10 | [DC filtresi sonucu](./evidence/simulator-qa-2026-09-11/10-dc-filter-result.png) | 122/218 sonuç |
| 11 | [İl/ilçe seçicisi](./evidence/simulator-qa-2026-09-11/11-province-district-picker.png) | Bölgesel tarama |
| 12 | [Rota ilk ekranı](./evidence/simulator-qa-2026-09-11/12-route-initial-map.png) | Mevcut konuma yakın harita; arama kapalı |
| 13 | [Rota araması](./evidence/simulator-qa-2026-09-11/13-route-search.png) | Dokunmayla açılan arama |
| 14 | [Rota arama sonuçları](./evidence/simulator-qa-2026-09-11/14-route-search-results.png) | Sakarya sonuçları |
| 15 | [Hesaplanan rota](./evidence/simulator-qa-2026-09-11/15-route-calculated.png) | 9,2 km / 12 dk rota |
| 16 | [Rota istasyonları](./evidence/simulator-qa-2026-09-11/16-route-stations.png) | Koridordaki 20 istasyon |
| 17 | [Güvenlik uyarısı](./evidence/simulator-qa-2026-09-11/17-navigation-safety-alert.png) | Navigasyon öncesi uyarı |
| 18 | [Navigasyon](./evidence/simulator-qa-2026-09-11/18-navigation-screen.png) | Canlı navigasyon arayüzü |
| 19 | [Misafir silme onayı](./evidence/simulator-qa-2026-09-11/19-guest-delete-confirmation.png) | Açık kullanıcı onayı |
| 20 | [Misafir silme hatası](./evidence/simulator-qa-2026-09-11/20-guest-delete-permission-error.png) | Üretim Firestore izni blokeri |
| 21 | [Native mail geri dönüşü](./evidence/simulator-qa-2026-09-11/21-native-mail-fallback.png) | Adres ve e-posta hesabı gereksinimi |
| 22 | [Kayıt ekranı](./evidence/simulator-qa-2026-09-11/22-registration-screen.png) | Hesap oluşturma formu |
| 23 | [Kayıt doğrulaması](./evidence/simulator-qa-2026-09-11/23-registration-validation.png) | Boş alan hataları |
| 24 | [Şifre sıfırlama doğrulaması](./evidence/simulator-qa-2026-09-11/24-password-reset-validation.png) | Geçersiz e-posta hatası |

## Firebase sonrası tekrar kabul ölçütü

Yayın sorumlusu [Mirza yayın runbook'unu](./mirza-release-runbook-2026-09-11.md)
uyguladıktan sonra şu sonuçların tamamı görülmelidir:

- İstasyon detayında kırmızı genel hata yok.
- Misafir hesabı silme onayından sonra Login ekranı açılıyor.
- Silinen anonim uid Firebase Authentication'ta yok.
- Şikâyet `contentReports` altında `open` olarak oluşuyor.
- Engellenen kullanıcının yorumu anında gizleniyor ve yeniden açılışta gizli
  kalıyor.
- Normal hesap silindikten sonra Auth kullanıcısı, profil, araçlar, puanlar,
  engeller ve kullanıcının raporları yok.
- Konsolda `permission-denied`, eksik indeks, crash veya RedBox yok.

Bu ölçütler gerçek üretim backend'i ve App Store'a yüklenecek aynı TestFlight
build'inde geçmeden durum **GO** olarak değiştirilemez.
