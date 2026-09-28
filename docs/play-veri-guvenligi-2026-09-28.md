# Play Console — Veri güvenliği formu cevap taslağı (2026-09-28)

**Kim doldurur:** Mirza (Play Console → Uygulama içeriği → Veri güvenliği). **Kim hazırladı:** Selim, koddan
(`main` @ `d363595`). Yol haritası Faz 3 → "Uygulama içeriği formları". Devir notu:
[`mirza-devir-notu-2026-09-27.md`](mirza-devir-notu-2026-09-27.md).

**Temel:** iOS App Privacy cevapları ([`app-store-connect-2026-09-15.md`](app-store-connect-2026-09-15.md) →
"App Privacy"), 2026-09-28'de koda karşı yeniden doğrulandı. Aşağıdaki **SDK satırları iOS cevabında eksik** —
bkz. en alttaki "iOS için de düzeltilmeli".

Play'in kuralları (resmî yardım sayfası): cihazdan dışarı giden veri "toplama" sayılır — **uygulamaya gömülü
SDK'ların topladığı dahil**. Veriyi senin adına işleyen **hizmet sağlayıcıya** aktarmak ve kullanıcının
kendi başlattığı, beklediği aktarım (ör. yorum yazmak, e-posta uygulamasını açmak) "paylaşma" sayılmaz. Beyan
bütün sürümler, bölgeler ve kullanıcılar için geçerli olmalı.

## 1. Veri toplama ve güvenlik (genel sorular)

| Soru                                                                              | Cevap                        | Dayanak                                                                                                                                                            |
| --------------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Uygulama zorunlu kullanıcı veri türlerinden herhangi birini topluyor/paylaşıyor mu? | **Evet**                     | Aşağıdaki tablo                                                                                                                                                    |
| Toplanan bütün veriler aktarım sırasında şifreleniyor mu?                           | **Evet**                     | Tüm uç noktalar HTTPS: Firebase, TomTom, Open Charge Map, OSRM (`https://…`, `.env` doğrulandı), Google Maps SDK. `src/`'de düz `http://` yok                        |
| Kullanıcılar verilerinin silinmesini isteyebiliyor mu?                              | **Evet**                     | Uygulama içi silme (`deleteUserData`, `deleteGuestUserData`) + e-posta `eroute.dev@gmail.com`                                                                       |
| Hesap oluşturma                                                                    | **Evet** — e-posta + şifre; ayrıca misafir (anonim) | Firebase Authentication (`src/services/auth.ts`)                                                                                                     |
| Hesap silme **web bağlantısı**                                                     | **Gerekli — henüz yok**      | Bkz. §4. Play, uygulama içi silmeye EK olarak web bağlantısı istiyor                                                                                               |
| Bağımsız güvenlik incelemesi                                                       | Hayır                        | —                                                                                                                                                                  |
| Aile politikasına uyum (çocuklara yönelik)                                          | Hayır / hedef kitle 18+ öner | Kullanıcı üretimi içerik (yorum) var; hedef kitle formuyla tutarlı olmalı                                                                                          |

## 2. Veri türleri

Sütunlar: **T** = toplanıyor · **P** = paylaşılıyor · **Geçici** = "geçici olarak işleniyor mu?" ·
**Z/İ** = zorunlu / isteğe bağlı · **Amaç** (Play'deki kutucuklar).

| Kategori → veri türü                                                   | T   | P       | Geçici   | Z/İ  | Amaç                                              | Nereden (kod)                                                                                                                                                                                                                                                     |
| ---------------------------------------------------------------------- | --- | ------- | -------- | ---- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Konum → **Yaklaşık konum**                                              | Evet | Hayır   | Hayır¹   | İ    | Uygulama işlevselliği                             | Yaklaşık izinde cihaz konumu aynı yollardan gider (aşağı)                                                                                                                                                                                                          |
| Konum → **Hassas konum**                                                | Evet | Hayır   | Hayır¹   | İ    | Uygulama işlevselliği                             | Rota başlangıcı → OSRM (`routing.ts`); yer aramasında yakınlık → TomTom (`tomtom.searchPlaces`, `lat/lon`). Firestore'a **yazılmıyor**. İzinsiz de kullanılabiliyor (arama, başlangıcı elle seçme) → isteğe bağlı |
| Kişisel bilgiler → **Ad**                                                | Evet | Hayır²  | Hayır    | İ    | Uygulama işlevselliği, Hesap yönetimi             | Kayıtta görünen ad → `users/{uid}.displayName`; yorumda `authorName`. Misafir modunda istenmiyor → isteğe bağlı                                                                                                                                                 |
| Kişisel bilgiler → **E-posta adresi**                                    | Evet | Hayır   | Hayır    | İ    | Uygulama işlevselliği, Hesap yönetimi             | Firebase Auth + `users/{uid}.email`. Misafirde yok. Destek e-postası kullanıcının kendi e-posta uygulamasından gider (kullanıcı başlatıyor, bizim toplamamız değil)                                                                                                |
| Kişisel bilgiler → **Kullanıcı kimlikleri**                              | Evet | Hayır   | Hayır    | **Z** | Uygulama işlevselliği, Hesap yönetimi             | Firebase `uid` — misafir dahil herkese oluşuyor                                                                                                                                                                                                                   |
| Kişisel bilgiler → **Diğer bilgiler**                                    | Evet | Hayır   | Hayır    | İ    | Uygulama işlevselliği                             | Araç bilgileri: `users/{uid}/vehicles` (marka, model, batarya kWh, soketler, azami güç). Play'de araç için ayrı tür yok                                                                                                                                          |
| Uygulama etkinliği → **Uygulama içi arama geçmişi**                       | Evet | Hayır   | Hayır¹   | İ    | Uygulama işlevselliği                             | Yer araması metni → TomTom (`searchPlaces`). "Son Arananlar" **yalnız cihazda** (AsyncStorage, `src/data/recents.ts`)                                                                                                                                            |
| Uygulama etkinliği → **Kullanıcı tarafından oluşturulan diğer içerikler** | Evet | Hayır²  | Hayır    | İ    | Uygulama işlevselliği; Dolandırıcılığı önleme, güvenlik ve uyumluluk | Puan + yorum (`stations/{id}/ratings/{uid}`), şikâyet (`contentReports`: şikâyet eden/edilen kimlik, istasyon, yorum, sebep — serbest metin yok), engel listesi (`users/{uid}/blockedUsers`) |
| Uygulama etkinliği → **Uygulama etkileşimleri**                           | Evet | **Evet** | Hayır    | **Z** | Uygulama işlevselliği, Analizler                  | **Google Maps SDK** — harita kamerası API'leri kullanılınca (bizde `animateCamera`/`setCamera`) kaydırma/yakınlaştırma etkileşimleri                                                                                                                             |
| Uygulama bilgileri ve performans → **Kilitlenme günlükleri**               | Evet | **Evet** | Hayır    | **Z** | Uygulama işlevselliği                             | **Google Maps SDK** — çökme yığın izleri                                                                                                                                                                                                                         |
| Uygulama bilgileri ve performans → **Teşhis**                              | Evet | **Evet** | Hayır    | **Z** | Uygulama işlevselliği                             | **Google Maps SDK** — çökme metrikleri. (Kendi analitik/Crashlytics'imiz yok)                                                                                                                                                                                    |
| **Cihaz veya diğer kimlikler**                                            | Evet | **Evet** | Hayır    | **Z** | Uygulama işlevselliği, Analizler                  | **Google Maps SDK** — istek meta verisi (işletim sistemi, cihaz modeli, SDK sürümü) + SDK'ya özgü takma adlı kimlik. Firebase de kimlik doğrulama/Firestore isteklerinde cihaz ve sürüm bilgisi (user agent) ile IP'yi güvenlik için topluyor |

¹ **Geçici işleme:** konum ve arama metni istek anında kullanılıp bizim tarafımızda saklanmıyor — ama TomTom'un ve
`osrm.cihatsengun.com` sunucusunun istek günlüklerinde (URL'de koordinat/sorgu) ne kadar tutulduğunu bilmiyoruz.
Play'in tanımı "yalnız bellekte, isteğe hizmet ettiği süre kadar". **Doğrulanana kadar "Hayır" (temkinli).**
OSRM sunucusunun erişim günlüğü koordinat tutmuyorsa ve TomTom'un saklama koşulu uygunsa "Evet"e çevrilebilir.

² **Diğer kullanıcılara görünen içerik:** yorum ve yorumdaki ad, istasyon detayında diğer kullanıcılara görünüyor.
Kullanıcının kendi başlattığı ve beklediği bir paylaşım olduğu için Play'in "paylaşma" istisnasına giriyor.

**Hizmet sağlayıcılar (paylaşma sayılmaz):** Google Firebase (kimlik doğrulama, veritabanı), TomTom (istasyon ve
yer araması), `osrm.cihatsengun.com` (rota hesabı, ekibin kendi barındırdığı OSRM). Maps SDK satırlarındaki
"Paylaşılıyor: Evet", **Google'ın kendi beyan rehberinden** geliyor (SDK veriyi Google hizmetlerini
iyileştirmek için kullanıyor).

**Toplanmayanlar:** finansal bilgi, sağlık, mesajlar, fotoğraf/video, ses, dosya/doküman, takvim, kişiler, web
geçmişi, yüklü uygulamalar, SMS/arama kayıtları, adres, telefon numarası, reklam kimliği. Reklam, analitik ve
çökme raporlama SDK'sı yok (`package.json`).

**Konumla ilgili ek notlar:**

- Arka plan konumu yok (yalnız "uygulama kullanılırken").
- Haritaya uzun basıp seçilen noktanın adı işletim sisteminin geocoder'ına gidiyor
  (`reverseGeocode`, Android'de Google). Bu kullanıcının kendi konumu değil, kendi seçtiği bir nokta.
- "Haritalarda aç" ve destek e-postası, kullanıcının açtığı başka uygulamalara aktarım (kullanıcı
  başlatıyor).

## 3. Silme — ne siliniyor

| Kim                    | Uygulama içi yol                                    | Silinen (kod)                                                                                                                  |
| ---------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Kayıtlı kullanıcı      | Profil dairesi → **Hesap Ayarları** → **Hesabı sil** | Profil, araçlar, engel listesi, gönderdiği şikâyetler, **bütün istasyonlardaki** puan/yorumları (`deleteUserData`), ardından Firebase Auth hesabı |
| Misafir                | Profil dairesi → **Misafir hesabını sil**            | Engel listesi, gönderdiği şikâyetler (`deleteGuestUserData`), anonim Auth hesabı                                                |
| Uygulamaya erişemeyen  | `eroute.dev@gmail.com`                              | Aynı kapsam, elle                                                                                                              |

Konum sunucuda saklanmıyor. Cihazda: "Son Arananlar" ve harita tercihleri (AsyncStorage) — uygulama silinince
gider; Android'de `allowBackup: false`, Google yedeğine girmiyor.

## 4. Hesap silme web bağlantısı — yapılacak

Play, hesap oluşturulabilen uygulamalardan uygulama içi silmeye **ek olarak** bir web bağlantısı istiyor.
Bağlantının içinde mağaza sayfasındaki uygulama/geliştirici adı geçmeli, silme talebi yolu belirgin olmalı.
Gerekirse güvenlik veya mevzuat için tutulan veri açıklanmalı.

- `https://eroute.tr/hesap-silme` **yok** (404, 2026-09-28). Gizlilik sözleşmesinin 4. bölümünde silme yordamı
  ve e-posta yolu var. Ama uygulama içi yol **eskimiş**: sözleşme "Profil → Ayarlar → Hesabı sil" diyor, V2'de
  **"Profil dairesi → Hesap Ayarları → Hesabı sil"**. Misafir silme yolu da yazılmalı.
- Öneri: siteye kısa bir `/hesap-silme` sayfası (siteyi Cihat Şengün yayınlıyor).
  - İçerik: "E-Route" + mağaza sayfasındaki geliştirici adı.
  - Kayıtlı kullanıcı ve misafir için uygulama içi adımlar (§3).
  - E-posta yolu `eroute.dev@gmail.com`: konu "Hesap silme", hesabın e-postası.
  - Silinen veriler (§3) ve konumun hiç saklanmadığı.
  - Gizlilik sözleşmesine bağlantı.
- Aynı düzeltme gizlilik sözleşmesindeki yol metnine de uygulanmalı.

## 5. iOS için de düzeltilmeli (App Store Connect → App Privacy)

iOS cevabı (2026-09-15) "Diagnostics / Usage Data / Device ID: **Hayır**" diyor. Oysa iOS'taki Google Maps SDK'sı
kendi gizlilik manifestosunda (`ios/Pods/GoogleMaps/…/PrivacyInfo.xcprivacy`, 2026-09-28'de okundu) şunları
beyan ediyor: **Crash Data**, **Performance Data**, **Product Interaction** (üçü de kimliğe bağlı değil, amaç
Analytics); **Device ID** ve **Other Data Types** (kimliğe bağlı, amaç Analytics + App Functionality). Takip yok.
Apple, SDK'ların topladığı verinin de uygulamanın App Privacy cevabında yer almasını istiyor → bir sonraki iOS
gönderiminden önce App Privacy'ye bu beş tür eklenmeli (Mirza, App Store Connect).

## Kaynaklar (2026-09-28'de okundu)

- Play Console Yardım — Veri güvenliği bölümü: <https://support.google.com/googleplay/android-developer/answer/10787469>
- Play Console Yardım — Hesap silme şartı: <https://support.google.com/googleplay/android-developer/answer/13327111>
- Maps SDK for Android — Play veri beyanı: <https://developers.google.com/maps/documentation/android-sdk/play-data-disclosure>
- Firebase — Play veri beyanı (Android SDK'ları; biz JS SDK kullanıyoruz, yol gösterici): <https://firebase.google.com/docs/android/play-data-disclosure>
