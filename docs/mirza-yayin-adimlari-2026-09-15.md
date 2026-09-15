# Mirza — E-Route'u App Store'a gönderme adımları

**Tarih:** 15 Eylül 2026 · **Hazırlayan:** Selim (Claude ile)

**Nasıl kullanılır:** Mirza, Claude Code'a şunu yaz:

> `docs/mirza-yayin-adimlari-2026-09-15.md` dosyasını oku ve adımları sırayla benimle yap.
> Her adımın sonundaki DUR kontrolünü geçmeden sonrakine geçme.

Bu belge eski runbook'un (`mirza-release-runbook-2026-09-11.md`) **güncel ve
kısaltılmış** hâlidir. Çakışırsa bu belge geçerli.

---

## Claude için kurallar (önce oku)

- Adımları **sırayla** yap. Her adım bitince Mirza'ya ne olduğunu 1–2 cümleyle
  söyle ve bir sonrakine geçmek için onay bekle.
- **Mirza'nın yapması gerekenler** (Claude yapamaz / yapmamalı): Apple hesabına
  şifreyle giriş, iki adımlı doğrulama kodu, Xcode'da Apple hesabı ekleme,
  telefonda ekran kaydı, App Store Connect'te "Submit / Resubmit" düğmesine basma,
  DSA için kişisel adres/telefon girme. Bunlara gelince Mirza'ya **tam olarak
  nereye tıklayacağını** söyle ve bitirmesini bekle.
- `app.config.ts` içindeki `bundleIdentifier` (`com.eroutes.app`) ve
  `appleTeamId` (`2U56CW5JDG`) **değiştirilmez**.
- `.env` içeriği ekrana yazdırılmaz, commit'lenmez, kimseye gönderilmez.
- Debug için kullanılan `EROUTE_LOCAL_NETWORK_DEBUG=1` release build'de
  **kullanılmaz**. `npm run ios` release için kullanılmaz.
- Bir komut hata verirse düzeltmeye çalışmadan önce hatayı Mirza'ya göster ve
  nedenini açıkla.

---

## Şu an durum (tekrar yapma)

| İş | Durum |
|---|---|
| Firestore kuralları + indeks üretimde | ✅ Mirza yaptı (15 Eylül) |
| Eski Google Places kayıtları silindi | ✅ Mirza yaptı (721 kayıt) |
| Uygulamada KVKK / Gizlilik / Kullanım Koşulları bağlantıları, kayıtta zorunlu kabul, misafir sekmesi | ✅ `main`'de |
| Rota ekranı "konumuma dön" ilk dokunuş hatası | ✅ `main`'de (`f7a1c95`) |
| eroute.tr: `/kvkk`, `/gizlilik-sozlesmesi`, `/kullanim-kosullari`, `/destek` | ✅ Canlı |
| App Store Connect: Support/Marketing/Privacy URL, Copyright, Subtitle, Content Rights, ikincil kategori, Review Notes | ✅ Selim doldurdu |
| App Store Connect: yalnız Türkiye, ücretsiz, Mac + Vision Pro kapalı, yaş 9+ | ✅ |
| **DSA (trader) bilgisi** | ❌ Adım 5 |
| **Yeni build (build 4) yükleme** | ❌ Adım 1–3 |
| **Sürüme build 4'ü seçme** | ❌ Adım 6 |
| **Fiziksel cihaz testi + ekran kaydı** | ❌ Adım 4 |
| **Apple'a cevap + yeniden gönderme** | ❌ Adım 7 |

Apple'ın reddi: **Guideline 2.1 — Information Needed**. Apple bir ekran kaydı ve
6 maddelik bilgi istiyor (Adım 7'deki cevap metninde hazır).

---

## Adım 0 — Kodu güncelle ve kontrol et

Claude şu komutları repo kökünde çalıştırır:

```bash
git checkout main
git pull --ff-only origin main
git log --oneline -1
git status --short
```

- `git log` çıktısı `f7a1c95` veya daha yeni bir commit göstermeli.
- `git status --short` boş olmalı.

```bash
npm ci
npm run typecheck && npm run lint -- --max-warnings=0 && npm run format:check && npm test
npx expo-doctor
```

`.env`'de iOS harita anahtarının dolu olduğunu **değerini göstermeden** kontrol et:

```bash
grep -c '^GOOGLE_MAPS_API_KEY_IOS=.\+' .env
grep -c '^EXPO_PUBLIC_FIREBASE_PROJECT_ID=e-routes$' .env
```

İkisi de `1` yazmalı.

Build numarasını kontrol et:

```bash
grep -n "buildNumber" app.config.ts
```

`buildNumber: '4'` olmalı. App Store Connect'te şu an yalnız **build 3** var, yani
4 kullanılabilir. (Mirza App Store Connect → E-Route → TestFlight'ta 4 görüyorsa
`app.config.ts`'de 5 yap, commit'le, push'la.)

**DUR:** Testlerden biri kırmızıysa, `.env` kontrolü `0` verdiyse veya çalışma
ağacı temiz değilse devam etme.

---

## Adım 1 — Native iOS projesini release için üret

```bash
npm run prebuild:ios:release
cd ios && LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 pod install && cd ..
```

Kontroller:

```bash
/usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" ios/ERoute/Info.plist
/usr/libexec/PlistBuddy -c "Print :CFBundleVersion" ios/ERoute/Info.plist
grep -c NSLocalNetworkUsageDescription ios/ERoute/Info.plist
```

Beklenen: `1.0.0`, `4`, `0`.

**DUR:** `NSLocalNetworkUsageDescription` varsa (`1`) prebuild'i
`EROUTE_LOCAL_NETWORK_DEBUG` olmadan tekrar çalıştır.

---

## Adım 2 — Arşiv al (Apple Distribution imzası)

**Mirza yapar (bir kez):** Xcode → Settings → Accounts → Apple hesabının ekli ve
**Melik Mirza ÇELİK (2U56CW5JDG)** takımının göründüğünü doğrula.

Claude arşivi komutla alır:

```bash
xcodebuild -workspace ios/ERoute.xcworkspace -scheme ERoute \
  -configuration Release -destination 'generic/platform=iOS' \
  -archivePath build/ERoute-1.0.0-4.xcarchive \
  -allowProvisioningUpdates archive
```

Kontrol:

```bash
ls build/ERoute-1.0.0-4.xcarchive/Products/Applications/ERoute.app/main.jsbundle
/usr/libexec/PlistBuddy -c "Print :CFBundleVersion" build/ERoute-1.0.0-4.xcarchive/Products/Applications/ERoute.app/Info.plist
```

`main.jsbundle` var olmalı, sürüm `4` olmalı.

**Alternatif (komut çalışmazsa):** `open ios/ERoute.xcworkspace` → üstte hedef
**Any iOS Device (arm64)** → **Product → Archive**.

**DUR:** `ARCHIVE SUCCEEDED` görmeden devam etme. İmza hatası çıkarsa Mirza
Xcode'da Target **ERoute → Signing & Capabilities**'te Team'in 2U56CW5JDG
olduğunu ve "Automatically manage signing"in açık olduğunu kontrol etsin.

---

## Adım 3 — App Store Connect'e yükle

Claude `build/ExportOptions.plist` dosyasını oluşturur:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>teamID</key><string>2U56CW5JDG</string>
  <key>signingStyle</key><string>automatic</string>
  <key>uploadSymbols</key><true/>
</dict>
</plist>
```

```bash
xcodebuild -exportArchive \
  -archivePath build/ERoute-1.0.0-4.xcarchive \
  -exportOptionsPlist build/ExportOptions.plist \
  -exportPath build/export-4 \
  -allowProvisioningUpdates
```

**Alternatif:** Xcode → Window → Organizer → arşivi seç → **Distribute App →
App Store Connect → Upload**.

Yükleme bitince Apple build'i 5–30 dakika işler. Mirza App Store Connect →
E-Route → **TestFlight** sekmesinde build **1.0.0 (4)** "Ready to Submit" /
"Testing" olana kadar bekler. Şifreleme sorusu çıkmamalı (build'de
`ITSAppUsesNonExemptEncryption=false` var); çıkarsa "None of the algorithms
mentioned above" / muaf şifreleme seçilir.

**DUR:** Build TestFlight'ta işlenmiş görünmeden Adım 4'e geçme. E-posta ile
"ITMS-..." hatası gelirse Mirza'ya göster.

---

## Adım 4 — Telefonda test + ekran kaydı (Mirza yapar)

1. App Store Connect → TestFlight → **Internal Testing** grubuna Mirza ve
   Selim'i ekle, build 4'ü gruba ver.
2. iPhone'da TestFlight uygulamasından E-Route'u yükle (telefon **en güncel
   iOS** olmalı).
3. Kısa kontrol (hepsi çalışmalı): misafir giriş → Harita, İstasyonlar, Rota;
   Misafir sekmesinde Yasal bağlantılar açılıyor; kayıt ekranında kutu
   işaretlenmeden hesap açılmıyor; demo hesapla giriş; bir istasyona yorum;
   başka yorumda "Şikâyet et" ve "Kullanıcıyı engelle"; Ayarlar → Hesabı sil.

### Ekran kaydı (tek parça, kesintisiz)

iPhone'da Denetim Merkezi → Ekran Kaydı. Kayıt **uygulamayı ana ekrandan
açarak başlamalı**. Sırayla göster:

1. E-Route simgesine dokun, uygulama açılsın, konum izni penceresi.
2. **Misafir olarak devam et** → Harita, filtre (HPC/DC/AC), bir istasyon
   detayı, İstasyonlar listesi, Rota'da bir hedef seçip rota oluştur.
3. **Misafir** sekmesi → Yasal bağlantılar → **Giriş yap veya hesap oluştur** →
   **Devam et** (misafir hesabı silinir, giriş ekranına döner).
4. **Hesap oluştur** → kutu işaretlenmeden hata → geçici bir test e-postasıyla
   kayıt ol.
5. Bir istasyona puan/yorum yaz; başka birinin yorumunda **Şikâyet et** ve
   **Kullanıcıyı engelle**.
6. **Profil → ⚙️ Ayarlar → Yasal** kartını göster → **Hesabı sil** → şifre →
   onayla → giriş ekranına dönüş.
7. Çıkış, **Şifremi unuttum** düğmesini göster.

Kişisel şifre veya gerçek kişisel veri görünmesin. Videoyu Google Drive'a
yükle, paylaşımı **"Bağlantıya sahip olan herkes görüntüleyebilir"** yap
(veya YouTube'da **Liste dışı**). Bağlantıyı Adım 7 için sakla.

**DUR:** Test sırasında çökme, kırmızı hata veya silinemeyen hesap varsa
gönderme; hatayı Selim'e/Claude'a ilet.

---

## Adım 5 — DSA (Dijital Hizmetler Yasası) bilgisi (Mirza yapar)

App Store Connect → E-Route → **App Information** → en altta **Digital Services
Act → Set Up** (veya üst menü **Business**).

- Durum: **Trader** (Selim ile karar verildi).
- Adres, telefon, e-posta: Mirza'nın kendi bilgileri. Apple telefon ve e-postaya
  doğrulama kodu gönderir.
- Uygulama yalnız Türkiye'de yayında olduğu için bu bilgiler AB mağazasında
  gösterilmez, ama beyan zorunlu.

**DUR:** Durum "Verified" / tamamlandı görünmeli.

---

## Adım 6 — Sürüm sayfasında build'i değiştir

App Store Connect → E-Route → sol menü **iOS App 1.0** (Rejected):

1. **Build** bölümünde build **3**'ün yanındaki **Delete** (çöp) → **+ / Add
   Build** → **1.0.0 (4)** seç → **Done**.
2. **App Review Information → Sign-In Information**: kullanıcı
   `eroute@test.com`. Mirza şifrenin doğru olduğunu ve bu hesapla uygulamada
   giriş yapılabildiğini, hesapta bir araç (BMW iX1) olduğunu **telefonda
   denesin**. Çalışmıyorsa hesabı uygulamadan yeniden oluşturup buraya yaz.
3. **Contact Information**: ad, e-posta, **ulaşılabilir telefon** dolu olmalı.
4. **Notes** alanı dolu (Selim yazdı) — değiştirme.
5. **App Store Version Release**: **Manually release this version** seç
   (onaydan sonra yayın zamanını siz seçersiniz).
6. Sağ üst **Save**.

**DUR:** Build 4 seçili ve Save yeşil tik vermeli.

---

## Adım 7 — Apple'a cevap ver ve yeniden gönder (Mirza basar)

App Store Connect → E-Route → **App Review** → "Thursday at 10:14 PM"
gönderisi → **Reply to App Review**. Aşağıdaki metni yapıştır, ilk satırdaki
`[VIDEO LINK]` yerine Adım 4'teki bağlantıyı koy:

```
Hello App Review Team,

Thank you for the feedback. We have uploaded a new build (1.0.0 (4)) and answered each item below. The same information is in the App Review Notes.

1. Screen recording (physical iPhone, latest iOS, starts from launching the app): [VIDEO LINK]
It shows guest access, map/stations/route, the Guest tab with legal links and guest account deletion, registration with required Terms acceptance, posting a rating, reporting and blocking another user's comment, and account deletion from Profile > Settings.

2. Purpose and audience: E-Route is a free app for electric-vehicle drivers in Turkey. It solves "where can I charge and how do I get there": users find nearby charging stations, filter by connector and charging power, see station details, approximate prices, live availability and community ratings, save their vehicle, and plan routes with charging stations along the way.

3. Access: Core features need no account — tap "Misafir olarak devam et" (Continue as guest). Demo account: see Sign-In Information (it has a saved vehicle and can post ratings). Account deletion: Profil > gear icon (Ayarlar) > "Hesabı sil" > password > confirm. Guest accounts are deleted from the "Misafir" tab > "Giriş yap veya hesap oluştur" > "Devam et".

4. External services: Firebase Authentication and Cloud Firestore (accounts, vehicles, ratings, reports, station reference data); Google Maps SDK for iOS (map display); TomTom Search and EV availability APIs (station search, live availability); Open Charge Map (fallback station data); a self-hosted OSRM routing server using OpenStreetMap data. No advertising, analytics/tracking SDKs, payments, subscriptions, In-App Purchases or AI services.

5. Regional differences: The app is distributed only in Turkey. The interface is Turkish, place search is limited to Turkey and station coverage is Turkey-focused; features are the same for all users in Turkey.

6. Regulated industry / third-party material: E-Route is not a charging operator, does not sell charging sessions and does not process payments. Station, price and availability data is informational and comes from licensed APIs (TomTom, Google Maps Platform, Open Charge Map with per-item provider/license attribution); OpenStreetMap ODbL attribution is shown on routes.

User-generated content: comments are filtered before posting, every comment can be reported and its author blocked, users must accept the Terms of Use (zero tolerance for objectionable content) when registering, and reports are reviewed within 24 hours. Contact: eroute.dev@gmail.com

Privacy Policy: https://eroute.tr/gizlilik-sozlesmesi
Terms of Use: https://eroute.tr/kullanim-kosullari
Support: https://eroute.tr/destek

Best regards,
Melik Mirza Çelik
```

Sonra aynı gönderi sayfasında **Resubmit to App Review** (veya sürüm sayfasında
**Update Review / Add for Review → Submit**).

**DUR:** Durum **Waiting for Review** olmalı. Apple genelde 1–3 gün içinde
döner; yeni mesaj gelirse metni Selim'e/Claude'a ilet.

---

## Sürekli iş — Şikâyet kuyruğu (her gün, Mirza veya Selim)

Firebase Console → Firestore → `contentReports` koleksiyonu → `status: open`
kayıtlar. 24 saat içinde incele; uygunsuz yorumu sil, raporu `resolved` veya
`dismissed` yap. Ağır ihlalde Authentication'dan hesabı devre dışı bırak.
Ayrıntı: [`content-moderation.md`](./content-moderation.md). `eroute.dev@gmail.com`
kutusu da her gün kontrol edilmeli.

---

## Kaynaklar

- App Store Connect metinleri ve App Privacy tablosu: [`app-store-connect-2026-09-15.md`](./app-store-connect-2026-09-15.md)
- Ayrıntılı eski runbook (Firebase kısmı artık bitti): [`mirza-release-runbook-2026-09-11.md`](./mirza-release-runbook-2026-09-11.md)
- Kararlar: `kararlar.md` → "2026-09-15" başlıkları
