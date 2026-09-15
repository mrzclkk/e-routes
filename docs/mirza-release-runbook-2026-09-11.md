# Mirza için E-Route yayın runbook'u

> **15 Eylül 2026:** Bu belgenin güncel, adım adım ve kısaltılmış hâli
> [`mirza-yayin-adimlari-2026-09-15.md`](./mirza-yayin-adimlari-2026-09-15.md).
> Firebase adımları (1–2) tamamlandı. Önce o belgeyi izle.

**Tarih:** 11 Eylül 2026

**Sorumlu:** Melik Mirza ÇELİK / Apple Team `2U56CW5JDG` / üretim Firebase hesabı

**Amaç:** `com.eroutes.app` uygulamasını tekrar App Review'a güvenli biçimde
göndermek.

Bu belge sırayla uygulanmalıdır. Bir **DUR** maddesi geçmiyorsa sonraki adıma
geçilmemeli ve yeni build incelemeye gönderilmemelidir.

## 0. Başlamadan önce

- Mac'te Xcode 26 veya daha yenisi ve güncel iOS 26 SDK bulunmalı.
- Apple Developer üyeliği aktif olmalı; Xcode'da ücretli takım
  **Melik Mirza ÇELİK (`2U56CW5JDG`)** görünmeli.
- Üretim Firebase projesine Rules, Indexes, Authentication ve Firestore erişimi
  olmalı.
- `.env` üretim anahtarları yerel makinede olmalı; hiçbiri mesajla veya Git'e
  gönderilmemeli.
- Firebase Admin servis hesabı gerekiyorsa yalnız
  `scripts/.credentials/firebase-adminsdk.json` yoluna konmalı; bu dosya Git'e
  alınmamalı.
- App Store Connect'teki son kullanılmış build numarası not edilmeli.

Kodun en güncel ve temiz olduğundan emin ol:

```sh
git checkout main
git pull --ff-only origin main
git status --short
npm ci
npm run typecheck
npm run lint -- --max-warnings=0
npm test
npx expo-doctor
```

Beklenen: Git çalışma ağacı temiz, bütün komutlar başarılı. Testlerden biri
başarısızsa devam etme.

## 1. Firebase kurallarını ve indeksi üretime gönder

Bu adım şu anda zorunlu blokerdir. Simülatör testi üretimde
`blockedUsers=permission-denied` ve `ownReports=permission-denied` sonucunu
verdi. Kanıt: [simülatör QA raporu](./simulator-qa-2026-09-11.md).

### 1A. Önerilen yöntem: Firebase CLI

Repo kökünde çalıştır:

```sh
firebase login
firebase projects:list
firebase use <gercek-uretim-proje-id>
firebase deploy --only firestore:rules,firestore:indexes
```

`<gercek-uretim-proje-id>` yerine Firebase Console'da E-Route için görünen
gerçek Project ID yazılmalı. Tahminî veya test projesi kullanılmamalı. Deploy
çıktısında hem **rules** hem **indexes** başarılı görünmeli.

Dağıtılan kaynakların tek doğru kopyaları:

- kurallar: [`firestore.rules`](../firestore.rules);
- indeksler: [`firestore.indexes.json`](../firestore.indexes.json).

### 1B. Kuralları Firebase Console'dan elle yapıştırma

CLI kullanılamıyorsa:

1. [Firebase Console](https://console.firebase.google.com/) içinde doğru E-Route
   üretim projesini aç.
2. **Firestore Database → Rules** bölümüne gir.
3. Mevcut kuralları önce tarihli bir yerel yedek dosyaya kopyala.
4. Editördeki içeriğin **tamamını sil**.
5. [`firebase-console-rules-2026-09-11.txt`](./firebase-console-rules-2026-09-11.txt)
   dosyasının **tamamını**, ilk `rules_version = '2';` satırından son `}`
   karakterine kadar yapıştır. Eski kuralların altına ekleme yapma.
6. **Publish** düğmesine bas.
7. Yayın sonrası Console'u yenileyip yeni metnin durduğunu doğrula.

Bu tarihli yapıştırma dosyası kökteki `firestore.rules` ile bayt düzeyinde
aynıdır. Her ikisinin SHA-256 değeri:

```text
db37e0789dc80cde9cb2319f65bf59fe2b5a4c7579751a735d28b3733ce469a5
```

İndeks, Rules editörüne yapıştırılmaz. En güvenli yol CLI ile deploy etmektir.
Kullanılacak eksiksiz JSON ayrıca
[`firebase-console-indexes-2026-09-11.json`](./firebase-console-indexes-2026-09-11.json)
dosyasındadır ve kökteki dosyayla aynı SHA-256 değerine sahiptir:

```text
e380702f81e251bab2188a8de33993bf97d221dad5d82e854828be993f06e083
```

Manuel kontrol için gereken indeks, `ratings.userId` alanında **Collection
group / Ascending** kapsamlı tek-alan indeksidir. Bu ayar JSON'da composite
`indexes` girdisi olarak değil `fieldOverrides` altında tutulur; tek alanlı bir
composite indeks Firebase tarafından `this index is not necessary` hatasıyla
reddedilir. Console indeksi oluşturuyorsa durum **Enabled** olana kadar bekle.

### 1C. Authentication ayarları

Firebase Console → **Authentication → Sign-in method** altında:

- **Email/Password:** Enabled;
- **Anonymous:** Enabled.

Yetkili alan/şablon ayarlarında `eroute.dev@gmail.com` destek adresi ve E-Route
adı doğru olmalı. Şifre sıfırlama e-posta şablonunu gerçek bir adrese göndererek
bağlantının çalıştığını doğrula.

### 1D. Firebase üretim kabul testi

Kurallar dağıtıldıktan sonra App Store'a yüklenecek build'in bağlı olduğu aynı
Firebase projesinde iki test hesabı kullan:

1. Temiz kurulum → misafir devam et → konum izni → istasyon detayı aç. Kırmızı
   genel hata görünmemeli.
2. Misafirle başka bir kullanıcının yorumunu şikâyet et ve yazarı engelle.
   Yorum hemen gizlenmeli.
3. Console'da `contentReports` belgesinin `status: open` ile oluştuğunu ve
   `users/{guestUid}/blockedUsers/{reportedUserId}` belgesini doğrula.
4. Misafirden **Giriş yap** seç → silme onayını ver. Login ekranına dönmeli.
5. Misafir uid'sinin Authentication'dan, engel ve rapor belgelerinin
   Firestore'dan silindiğini doğrula.
6. Birinci e-posta hesabını oluştur, çıkış yap, tekrar giriş yap ve şifre
   sıfırlama e-postasını al.
7. Profil adını değiştir; araç ekle, düzenle, varsayılan yap ve sil.
8. Bir istasyona puan/yorum ekle. İkinci hesapla bu yorumu şikâyet et ve yazarı
   engelle; yorum ikinci hesapta görünmemeli.
9. Birinci hesapta **Profil → Ayarlar → Hesabı sil** akışını tamamla.
10. Console'da Auth kullanıcısı, `users/{uid}` profili, araçları, farklı
    istasyonlara dağılmış puan/yorumları, engelleri ve o kullanıcının raporları
    kalmadığını doğrula.

**DUR:** Herhangi bir `permission-denied`, eksik indeks, kırmızı genel hata,
crash veya silinemeyen hesap varsa yayın sürecine devam etme.

## 2. Eski Google Places ön-tarama verisini temizle

Uygulama artık toplu ve kalıcı Google Places ön-taraması kullanmıyor. Çalışma
zamanı bu kayıtları dışlıyor; ancak üretim Firestore'daki eski `source:
'google'` kayıtları da kaldırılmalıdır.

Önce Firebase/Google Cloud tarafında uygun geri dönüş imkânı veya yedek olduğuna
emin ol. Ardından repo kökünde önce salt-okunur raporu çalıştır:

```sh
npm run remove-google-stations
```

Çıktıdaki proje, koleksiyon ve silinecek kayıt sayılarını incele. Doğru üretim
projesi olduğundan emin olduktan sonra kalıcı silmeyi çalıştır:

```sh
npm run remove-google-stations -- --apply
```

Son olarak tekrar rapor modunu çalıştır:

```sh
npm run remove-google-stations
```

Beklenen: silinecek Google kaydı `0`. Bu işlem veri siler; yanlış Project ID
veya yanlış servis hesabıyla çalıştırılmamalıdır. Eski toplu Places tarama
script'i yeniden çalıştırılmamalı.

## 3. Harita ve veri sağlayıcı hesapları

### Google Cloud

- Billing hesabı aktif olmalı.
- **Maps SDK for iOS** etkin olmalı.
- iOS API anahtarında Application restriction **iOS apps** olmalı.
- Bundle ID listesinde `com.eroutes.app` bulunmalı.
- Eski `com.eroute.app` kısıtı yalnız hâlâ kullanılan başka bir uygulama varsa
  tutulmalı.
- API restrictions altında yalnız gerçekten kullanılan API'ler açık olmalı.
- Kota ve bütçe uyarıları kurulmalı.
- Anahtar `.env` dışında repoya veya App Review notuna yazılmamalı.

### TomTom, Open Charge Map ve OSRM

- TomTom üretim anahtarı aktif, kotası yeterli ve mümkün olan kısıtlarla
  korunmuş olmalı.
- Open Charge Map erişim anahtarı/limiti kontrol edilmeli.
- OSRM HTTPS adresi dış ağdan erişilebilir olmalı; sertifikası geçerli olmalı.
- Uygulamada TomTom, Open Charge Map ve OpenStreetMap/OSRM atıfları görünür
  kalmalı.

## 4. Gizlilik ve hukuk işleri

Bu metinlerin hazırlanması ürün sahibinin isteğiyle şimdilik ertelendi. Buna
rağmen aşağıdaki işler bitmeden App Store'a yeniden gönderim yapılamaz:

- herkese açık, mobilde çalışan **Gizlilik Politikası** URL'si;
- **KVKK Aydınlatma Metni** ve gerekiyorsa başvuru/açık rıza yöntemi;
- **Kullanım Koşulları / Topluluk Kuralları**;
- bu sayfalara uygulama içinden erişim;
- Support URL içinde `eroute.dev@gmail.com` iletişimi;
- Google Terms of Service ve Google Privacy Policy atıfları;
- App Store Connect **App Privacy** cevaplarının gerçek üretim veri akışı ve
  `PrivacyInfo.xcprivacy` ile karşılaştırılması.

Ön veri envanteri: e-posta/ad, Firebase uid, puan/yorum/şikâyet, hassas konum
(rota ve yakın istasyon için işlenir; hesaba kaydedilmez) ve kullanılan SDK'ların
cihaz/performans/etkileşim beyanları. Reklam, takip ve ATT yoktur. Nihai cevaplar
üretim SDK ayarları görülmeden tahmin edilmemelidir.

**DUR:** Herkese açık Gizlilik Politikası ve Support URL hazır değilse gönderme.

## 5. Apple Distribution build'i oluştur

### Build numarası

App Store Connect'te yüklenen her build numarası tek kullanımlıktır.
[`app.config.ts`](../app.config.ts) şu anda build `3` üretir. Build 3 daha önce
yüklenmişse bu değeri `4` veya App Store Connect'teki son build'den büyük bir
sayı yap, değişikliği commit/push et ve ancak sonra prebuild al. Xcode içinden
elle değiştirmek kalıcı değildir; sonraki Expo prebuild bunu ezer.

### Native projeyi üret ve arşivle

Üretim `.env` değerleri doluyken:

```sh
npm ci
npm run prebuild:ios:release
cd ios
pod install
open ERoute.xcworkspace
```

Xcode'da:

1. Target `ERoute` → Signing & Capabilities.
2. Bundle Identifier tam olarak `com.eroutes.app`.
3. Team tam olarak **Melik Mirza ÇELİK (`2U56CW5JDG`)**.
4. Release yapılandırmasında geçerli Apple Distribution sertifikası ve App
   Store provisioning profile bulunmalı.
5. Hedef **Any iOS Device (arm64)**.
6. **Product → Archive**.
7. Organizer → **Validate App**; kritik hata/uyarıları çöz.
8. İmzanın **Apple Distribution** olduğunu doğrula.
9. **Distribute App → App Store Connect → Upload**.

Debug için kullanılan `EROUTE_LOCAL_NETWORK_DEBUG=1` release komutunda
verilmemeli. Release uygulamasında Metro gerekmemeli; JS bundle uygulama içine
gömülü olmalı.

## 6. TestFlight fiziksel cihaz kalite kontrolü

İşlem tamamlanınca build'i önce Internal Testing'e aç. En az bir en güncel iOS
cihazı ve mümkünse ikinci desteklenen fiziksel iPhone'da şunları dene:

- temiz kurulum, ilk açılış;
- konum iznini verme, reddetme ve Ayarlar'dan sonradan açma;
- misafir Harita / İstasyonlar / Rota;
- arama, filtre, istasyon detayı, çekmece ve harita kontrolleri;
- rota oluşturma, rota istasyonları, güvenlik uyarısı ve navigasyon;
- kayıt, giriş, çıkış ve gerçek şifre sıfırlama e-postası;
- Profil/Ayarlar ve araçların tam yaşam döngüsü;
- puan/yorum, uygunsuz metin filtresi, şikâyet ve engelleme;
- normal hesap ve misafir hesap silme;
- native destek mail composer;
- harici harita uygulamasına geçiş;
- uçak modu, zayıf ağ ve servis kesintisinde anlaşılır hata;
- uygulamayı öldürüp yeniden açınca oturum/veri kalıcılığı.

Sonuçları cihaz modeli, iOS sürümü, build numarası ve test eden kişiyle kaydet.
Kritik akışların tamamı geçmeden External Testing veya App Review'a ilerleme.

## 7. Apple'ın istediği fiziksel cihaz ekran kaydı

En güncel iOS kullanan fiziksel cihazda tek parça kayıt al. Kayıt ana ekrandan
E-Route'u açmayla başlamalı ve şunları göstermeli:

1. soğuk açılış, konum açıklaması ve sistem izni;
2. misafir Harita, İstasyonlar, filtre, istasyon detayı ve rota;
3. navigasyon güvenlik uyarısı ve navigasyon ekranı;
4. yorum şikâyeti ve kullanıcı engelleme;
5. misafir hesabını silerek Login'e dönüş;
6. kayıt, çıkış, giriş ve şifre sıfırlama giriş noktası;
7. Profil → Ayarlar → Hesabı sil ve gerçek silme sonucu;
8. uygulamada ücretli özellik/IAP bulunmadığı bilgisi.

Kayıtta gerçek kişinin şifresi, e-postası veya başka kişisel verisi
görünmemeli. App Review için ayrılmış demo hesap kullanılmalı. Video erişim
bağlantısı inceleme süresince parola/izin istemeden açılabilmeli.

## 8. App Store Connect alanları

- Uygulama adı, alt başlık, açıklama ve anahtar kelimeler gerçek işlevi
  yansıtmalı.
- Primary Category önerisi **Navigation**; Secondary **Travel** veya boş.
- Gerçek uygulama ekranları yüklenmeli; yalnız splash/login görseli
  kullanılmamalı.
- Güncel yaş derecelendirme sorularında kullanıcı yorumları/UGC doğru
  belirtilmeli.
- Content Rights yanıtı TomTom, Google Maps, Open Charge Map ve OpenStreetMap
  kullanımını dikkate almalı.
- DSA trader/non-trader durumu hesap sahibi tarafından tamamlanmalı.
- Support URL ve Privacy Policy URL herkese açık olmalı.
- App Privacy cevapları gerçek veri envanteriyle uyumlu olmalı.
- Fiyat/availability ve yayın yöntemi seçilmeli.
- App Review irtibat adı, çalışan e-posta ve erişilebilir telefon güncel olmalı.
- Süresi dolmayacak demo hesap ve tüm hesap türleri için gerekli talimatlar
  Review Information alanında bulunmalı.
- Agreements, Tax and Banking altında bekleyen sözleşme olmamalı.
- Yeni yüklenen build seçilmeli; export compliance yanıtı doğrulanmalı.

## 9. Guideline 2.1 yanıtı

Apple'ın Resolution Center mesajına, eksiksiz altı bilgiyle cevap ver:

1. fiziksel cihaz ekran kaydı bağlantısı;
2. uygulamanın amacı, hedef kitlesi, çözdüğü sorun ve sağladığı değer;
3. temel özelliklere erişim talimatı ve kalıcı demo hesap;
4. Firebase, Google Maps, TomTom, Open Charge Map ve OSRM/OpenStreetMap listesi;
5. Türkiye odaklı bölgesel kapsam ve diğer bölgelerdeki davranış;
6. düzenlenmiş sektör/korumalı materyal açıklaması: E-Route şarj operatörü
   değildir, ödeme almaz; istasyon/rota bilgisi bilgilendirme amaçlıdır ve veri
   sağlayıcı atıfları/lisansları gösterilir.

Hazır İngilizce cevap taslağı
[`app-store-readiness-2026-09-11.md`](./app-store-readiness-2026-09-11.md)
dosyasındaki **“App Review Notes / cevap taslağı”** bölümündedir. Köşeli
parantezlerdeki demo e-posta/şifre ve video bağlantısını gerçek değerlerle
doldur. Aynı bilgiler ayrıca **App Review Information → Notes** alanına
eklenmeli.

## 10. Moderasyon operasyonu

Apple'ın kullanıcı üretimli içerik şartı yalnız uygulamadaki düğmelerle bitmez.
[`content-moderation.md`](./content-moderation.md) prosedürünü uygula:

- `contentReports` kuyruğunu her gün kontrol edecek gerçek sorumlu belirle;
- açık raporları hedef 24 saat içinde incele;
- ihlalli puan/yorumu kaldır;
- raporu `resolved` veya `dismissed` yapıp inceleme zamanını kaydet;
- ağır/tekrarlanan ihlalde hesabı devre dışı bırak ve diğer yorumlarını incele;
- `eroute.dev@gmail.com` destek kutusunu düzenli takip et.

## Nihai GO / NO-GO listesi

Yalnız aşağıdaki kutuların tamamı işaretliyse App Review'a gönder:

- [x] `main` güncel; typecheck, lint, test ve Expo Doctor geçti. (2026-09-15)
- [x] Firestore rules ve indexes üretime başarıyla dağıtıldı. (2026-09-15,
      `firebase-tools deploy --project e-routes`, bkz. kararlar.md 2026-09-15)
- [x] İstasyon detayındaki izin hatası düzeldi. (2026-09-15, kök neden —
      `blockedUsers` okuma izni — Firestore REST API ile gerçek kimlik
      doğrulanmış istekle doğrulandı, bkz. kararlar.md 2026-09-15. Ekran
      düzeyinde UI QA hâlâ ayrı madde.)
- [ ] Misafir ve normal hesap silme gerçek üretimde geçti. (izin katmanı
      REST ile doğrulandı — 2026-09-15; uygulama içi tam UI akışı hâlâ
      gerçek cihazda test edilmeli)
- [ ] Şikâyet/engel/moderasyon uçtan uca geçti. (aynı, UI akışı doğrulama bekliyor)
- [x] Eski Google Places kayıtları üretimden temizlendi. (2026-09-15, 721 kayıt
      silindi, 0 kaldığı doğrulandı — bkz. kararlar.md 2026-09-15)
- [ ] Google/TomTom/OCM/OSRM üretim hesapları ve kotaları doğrulandı.
- [ ] Gizlilik Politikası, KVKK, Kullanım Koşulları ve Support URL tamamlandı.
      (15 Eylül: metinler ve uygulama içi bağlantılar hazır; `eroute.tr` deploy
      edilip `/kullanim-kosullari` ve `/destek` 200 dönmeli. ASC metinleri:
      `app-store-connect-2026-09-15.md`.)
- [ ] App Privacy, yaş derecelendirmesi, DSA ve Content Rights tamamlandı.
- [ ] Yeni build numarasıyla Apple Distribution imzalı upload tamamlandı.
- [ ] Aynı TestFlight build'i fiziksel cihazda tam QA'dan geçti.
- [ ] Kalıcı demo hesap çalışıyor.
- [ ] Fiziksel cihaz ekran kaydı hazır ve erişilebilir.
- [ ] Resolution Center cevabı ile Review Notes aynı ve eksiksiz.

Bir kutu bile boşsa durum **NO-GO**'dur.
