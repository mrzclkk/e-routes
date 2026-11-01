# E-Route — Karar Kaydı

Bu dosya, projenin teknik kararlarını ve **açık kalan soruları** takip eder.
Amaç: ikimizin de (ve Claude Code oturumlarımızın) aynı bilgiye bakması, aynı
şeyi ikinci kez tartışmaması.

Kaynak belgeler:

- Ne yapılacak → [`docs/e-route-roadmap.md`](docs/e-route-roadmap.md)
- Kim yapacak → [`docs/e-route-gorev-bolusumu.md`](docs/e-route-gorev-bolusumu.md)

**Kural:** yeni bir karar alındığında ilgili satır "Açık Sorular"dan "Alınan
Kararlar"a taşınır ve gerekçesi yazılır. Karar değişirse eski satır silinmez,
üstü çizilir ve nedeni eklenir.

---

> ⚠️ **ÖNEMLİ — Selim'in kararı bekleniyor (2026-10-16):** Rotalar ana yol yerine ara sokaklardan geçiyor; kök neden
> OSM verisi. Seçenekler ve öneri: "Açık Sorular" → **S8**.

## Durum

| Faz                                       | Durum                                                                                                                   | Sorumlu                                     |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| **0 — Ortam kurulumu ve proje iskeleti**  | ✅ Tamamlandı (2026-09-04, Selim)                                                                                       | Ortak                                       |
| **1 — Navigasyon iskeleti**               | ✅ Tamamlandı (2026-09-04, Selim)                                                                                       | Selim                                       |
| **2 — Firebase, Auth, Profil**            | ✅ Tamamlandı (2026-09-04, Selim + Mirza)                                                                               | Selim (UI) + Mirza (servis)                 |
| **3 — Harita + konum izni**               | ✅ Tamamlandı (2026-09-05, Selim + Mirza)                                                                               | Selim (UI) + Mirza (servis)                 |
| **4 — Şarj istasyonu verisi**             | ✅ Tamamlandı (2026-09-05, Mirza)                                                                                       | Mirza                                       |
| **5 — İstasyon listesi**                  | ✅ Tamamlandı (2026-09-06, Selim); sonra Türkiye çapı il/ilçe için yeniden yapılandırıldı                               | Selim                                       |
| **6 — İstasyon detay + puanlama**         | ✅ Tamamlandı (2026-09-06, Selim + Mirza)                                                                               | Selim (UI) + Mirza (servis)                 |
| **7 — Rota oluşturma**                    | ✅ Servis + UI bitti (2026-09-06) — gerçek cihaz doğrulaması bekliyor                                                   | Selim (UI) + Mirza (servis)                 |
| **8 — Rota üzerinde istasyon**            | ✅ Servis + UI bitti (2026-09-06) — gerçek cihaz doğrulaması bekliyor                                                   | Selim (UI) + Mirza (servis)                 |
| **9 — Canlı konum / en yakın**            | ✅ Servis + UI bitti — Faz 9 çekmece etkileşimi elle denenmedi                                                          | Selim (UI) + Mirza (servis)                 |
| **10 — Cila / yayına hazırlık**           | ✅ Servis + UI bitti — EAS build + gerçek cihaz kabul turu bekliyor                                                     | Selim (UI) + Mirza (servis)                 |
| **İstasyon verisi — DB öncelikli**        | ✅ Tarama (81/81 il) + Google enrichment (81/81) + okuma katmanı bitti (2026-09-08) — gerçek cihaz kabul turu bekliyor  | Ortak (Selim yönlendirdi)                   |
| **Spec 1 — Rota-üzeri istasyon (akıllı)** | ✅ Phase 0 + Track A + Track B `main`'de — gerçek cihaz/simülatör doğrulaması bekliyor                                  | Selim (Track B) + Mirza (Track A)           |
| **Spec 2A — Rota ekranı + OSRM `/route`** | ✅ Phase 0 + Track A + Track B + B5 simülatör doğrulaması tamamlandı, `main`'de                                         | Selim (Track B) + Mirza (Track A)           |
| **Spec 2B — NavScreen (sessiz rehber)**   | ✅ Phase 0 + Track A + Track B `main`'de + B4 simülatör doğrulaması (2026-09-08) geçti                                  | Mirza (Track A + Track B)                   |
| **V2 — Apple Haritalar arayüzü**          | ✅ Phase 0 + Track A (Mirza, A1–A6) + Track B (Selim, B1–B10) `main`'de (2026-09-17) — gerçek cihaz kabul turu bekliyor | Selim (Phase 0 + Track B) + Mirza (Track A) |

---

## İçindekiler — konuya göre

Dosya uzun; bir konuyu tümünü okumadan bulmak için. Başlıklar `## Alınan
Kararlar — …` biçiminde, aşağıda kısaltıldı.

| Konu                                                                                                                         | Bölüm                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Proje yönü, yığın (Firebase / Google Maps / RN Navigation seçimi)                                                            | "Proje yönü", "Faz 0", "Faz 1"                                                                                                                         |
| Firebase, Auth, araç profili, `firestore.rules`                                                                              | "Faz 2 (servis)", "Faz 2 nasıl bağlandı"                                                                                                               |
| Harita, konum izni akışı                                                                                                     | "Faz 3"                                                                                                                                                |
| Simülatör GPS sahte / `sim:tr` / kalıcı değil                                                                                | "`npm run sim:tr` — simülatör konumu kalıcı değil"                                                                                                     |
| İstasyon sağlayıcı seçimi (TomTom birincil, OCM yedek), kota, misafir girişi                                                 | "Faz 4", "Maliyet ve misafir girişi"                                                                                                                   |
| İl/ilçe bölge araması, `provinceStations/{il}` Firestore önbelleği, tarama script'i                                          | "İl/ilçe bölge araması", "Ek — Firestore önbelleği"                                                                                                    |
| **Tarama şişmesi (iller-arası kopya), `provinceForPoint`, il-atama filtresi**                                                | "İl-atama ve dedup — tarama şişmesi düzeltmesi"                                                                                                        |
| **Harita / liste / rota'nın DB'den okuması, `stationRepository` + `stationStore`**                                           | "DB öncelikli istasyon verisi, okuma tarafı"                                                                                                           |
| Puanlama servisi + istasyon detay + canlı doluluk                                                                            | "Faz 6 (servis)", "Faz 6 eki: adres ve canlı doluluk", "Faz 6 arayüzü"                                                                                 |
| Rota hesaplama + rota koridoru istasyonları                                                                                  | "Faz 7", "Faz 8" (+ arayüz bölümleri)                                                                                                                  |
| Canlı konum / en yakın çekmecesi                                                                                             | "Faz 9", "Faz 9 arayüzü: çekmece + arama"                                                                                                              |
| Hata yönetimi, EAS build, ikon/splash, marka rengi                                                                           | "Faz 10", "Logoya göre marka rengi", "2026-09-07 — değişiklik kayıtları"                                                                               |
| Harita pin şekli + HPC/DC/AC soket filtreleri (+ 150 pin sınırı etkileşimi)                                                  | "Harita filtreleri + pin/splash iterasyonu"                                                                                                            |
| **Araç kataloğu + operatör fiyatları (Firestore referans koleksiyonları)**                                                   | "Firestore referans koleksiyonları + arayüz cilası"                                                                                                    |
| **İstasyon fiyatı neden "yaklaşık" ve operatör bazlı**                                                                       | ↳ "İstasyon fiyatı — neden operatör + tip ve neden yaklaşık"                                                                                           |
| **Harita ölçeği / çekmece yüksekliği / `mapPadding`**                                                                        | ↳ "Harita ölçeği, çekmece yüksekliği, `mapPadding`"                                                                                                    |
| **Rota başlangıç noktası seçimi, `usePlaceSearch`**                                                                          | ↳ "Rota — başlangıç noktası artık seçilebiliyor"                                                                                                       |
| **Ekranlar arası bağlantı (haritada göster / rota oluştur)**                                                                 | ↳ "Ekranlar arası bağlantı denetimi"                                                                                                                   |
| **TomTom kredisinin bitmesi (403 InsufficientFunds)**                                                                        | ↳ "TomTom: günlük kota değil, kredi bitti"                                                                                                             |
| **Rota hesabı Google'dan OSRM'e geçiş (Spec 2A), sessiz canlı rehber (Spec 2B)**                                             | ↳ "Rota-üzeri istasyon + canlı yol tarifi — routing sağlayıcı" (alt not) — ayrıntı `docs/superpowers/plans/2026-09-08-spec-2a-*.md` ve `-spec-2b-*.md` |
| **App Store imzalama (90035), bundle kimliği `com.eroutes.app`, dSYM uyarıları**                                             | "App Store'a ilk yükleme: imzalama"                                                                                                                    |
| **V2: sekmesiz tek ekran, alt sayfa, birleşik arama, kümeleme, dokunma geri bildirimi**                                      | "2026-09-17 — V2: Apple Haritalar arayüzü" — ayrıntı `docs/superpowers/specs/2026-09-17-v2-*.md` ve `plans/2026-09-17-v2-*.md`                         |
| Kim hangi klasöre dokunuyor                                                                                                  | "Sahiplik — kim neye dokunuyor"                                                                                                                        |
| ⚠️ **ÖNEMLİ: ara sokak rotaları — Selim'in kararı (S8)**, cevaplanmamış soru (S7 TomTom verisini 30 gün saklama, Madde 11.4) | "Açık Sorular"                                                                                                                                         |
| **Şu an ne kaldı**                                                                                                           | "2026-09-07 — değişiklik kayıtları + sıradaki iş" → "Sıradaki iş"                                                                                      |

---

## Alınan Kararlar — Proje yönü (eski S1 & S2, 2026-09-04 Mirza cevapladı)

| Konu                         | Karar                                                                                      | Gerekçe                                                                                                                                                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Eski kod tabanının silinmesi | **Bilinçli sıfırlama.** `ffb287f` (62 dosya, 16893 satır) geri alınmayacak                 | Yeni roadmap farklı bir yığın tarif ediyor; eski Supabase monorepo'su o yığına taşınamazdı. Kod kaybolmadı, git geçmişinde duruyor: `git show 341ef19` (silinmeden önceki son commit), `git show 341ef19:kararlar.md` (eski karar kaydı) |
| Backend                      | **Firebase** (Auth + Firestore) — Supabase değil                                           | Roadmap tek doğru kaynak. Eski Supabase kararı geçersiz sayıldı                                                                                                                                                                          |
| Harita & rota                | **Google Maps Platform** (react-native-maps + Directions API) — OSM/OpenRouteService değil | Eski kayıttaki gerekçe ("Google'ın şartları, Directions çıktısının Google olmayan bir haritada gösterilmesini yasaklıyor") **yeni yığında geçerli değil**: hem harita hem rota Google. Lisans sorunu ortadan kalkıyor                    |
| Navigasyon                   | React Navigation — expo-router değil                                                       | Faz 0'da zaten böyle kuruldu; eski expo-router kararı geçersiz                                                                                                                                                                           |

**Açık kalan tek risk:** Google Maps ücretsiz kotayı aştığında ücretli. Eski
karar tam da bunu ücretsiz tutmak için alınmıştı; artık maliyeti **S3** takip
ediyor ve Faz 3'e geçmeden kapanmalı.

---

## Alınan Kararlar — Faz 0

| Konu                  | Karar                                                                                         | Gerekçe                                                                                                                                                                                                                                            |
| --------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mobil çatı            | Expo SDK 57, `blank-typescript` şablonu                                                       | Roadmap'in yığın tablosu React Native + Expo diyor; şablon Xcode/Gradle yapılandırmasıyla boğuşmadan çalışan bir uygulama veriyor                                                                                                                  |
| Sürüm matrisi         | RN 0.86.3, React 19.2.3, TypeScript 6.0.3 — **Expo SDK 57'nin verdiği sürümler**              | Bunları elle "en son sürüme" çekmeyin. Expo'nun native Swift glue kodu yalnızca test edildiği RN sürümüyle uyumlu; sapınca uygulama derlenmiyor. Sürüm değişikliği gerekirse `npx expo install --fix` kullanın, `npm install <paket>@latest` değil |
| Navigasyon            | React Navigation (Faz 1'de kurulacak), **expo-router değil**                                  | Roadmap'in yığın tablosu açıkça React Navigation diyor. Bu yüzden expo-router'lı `default` şablon yerine `blank-typescript` seçildi                                                                                                                |
| Klasör yapısı         | Roadmap'teki 7 klasör + `src/config/`                                                         | `src/config/` roadmap'te yok ama API anahtarı yönetimi (Faz 0 adım 4) bir yere konmalıydı; aşağıdaki "Sahiplik" bölümüne bakın                                                                                                                     |
| API anahtarı yönetimi | `.env` (git'te yok) → `app.config.ts` + `src/config/env.ts`                                   | Ayrıntılı açıklama aşağıda                                                                                                                                                                                                                         |
| Kod kalitesi          | ESLint (`eslint-config-expo`) + Prettier, `eslint-config-prettier` ile çakışmaları kapatılmış | Biçimlendirmeyi Prettier, kural denetimini ESLint yapıyor; ikisi birbirine karışmıyor                                                                                                                                                              |
| İçe aktarma kısayolu  | `@/` → `src/` (`import Button from '@/components/Button'`)                                    | `../../../` zincirlerinden kaçınmak. Expo SDK 50+ takma adları kendisi çözüyor, ek Metro/Babel ayarı gerekmiyor                                                                                                                                    |
| Bundle ID / package   | `com.eroutes.app` (iOS **ve** Android)                                                        | İlk karar `com.eroute.app` idi; App Store kaydı `com.eroutes.app` ile açıldı (2026-09-10), Android de ona eşitlendi (2026-09-24) — bkz. dosya sonundaki "Android" bölümü                                                                           |
| Prettier kapsamı      | `docs/` biçimlendirmeye **dahil değil**                                                       | Ortak koordinasyon belgeleri; biçim farkı gereksiz merge çakışması üretiyor                                                                                                                                                                        |
| `LICENSE` dosyası     | Silindi                                                                                       | Expo şablonunun kendi MIT lisansıydı (650 Industries copyright'ı), bizim projemizin lisansı değil                                                                                                                                                  |
| `.DS_Store`           | Git takibinden çıkarıldı                                                                      | macOS Finder çöpü; `.gitignore`'da zaten vardı ama bir kez commit'lenmiş                                                                                                                                                                           |

### API anahtarı yönetimi nasıl çalışıyor

`.env` dosyasında **iki tür** değişken var, çünkü anahtarların gideceği yer farklı:

1. **Ön eksiz** (`GOOGLE_MAPS_API_KEY_IOS`, `GOOGLE_MAPS_API_KEY_ANDROID`)
   → sadece [`app.config.ts`](app.config.ts) okur. Bu dosya Expo'nun _dinamik
   yapılandırması_: `app.json`'daki statik ayarları alıp üstüne anahtarları
   ekliyor, sonuç **native** yapılandırmaya gidiyor. Harita SDK'sının anahtarı
   bu yoldan gitmek zorunda — JS tarafından verilemiyor. JS paketine gömülmez.

2. **`EXPO_PUBLIC_` ön ekli** (Firebase, Open Charge Map, Directions)
   → Expo bunları derleme sırasında JS kodunun içine gömer.
   [`src/config/env.ts`](src/config/env.ts) hepsini tek yerde, tipli olarak
   topluyor.

**Kritik detay:** gömme işlemi `process.env.EXPO_PUBLIC_X` yazımının birebir
böyle olmasını ister. `process.env[degisken]` gibi dinamik erişim **çalışmaz**
(ESLint kuralı `expo/no-dynamic-env-var` bunu yakalar). Bu yüzden tüm okumalar
`env.ts` içinde düz biçimde toplandı — yeni bir anahtar eklerken oraya, aynı
düz biçimde ekleyin.

`requireEnv()` yardımcısı eksik anahtarı **modül yüklenirken değil,
kullanıldığı anda** yakalar. Aksi halde `.env` boşken (Faz 0'da olduğu gibi)
uygulama hiç açılmazdı.

> `.env` her değiştiğinde Expo'yu önbelleği temizleyerek başlatın:
> `npm start -- --clear`

Anahtarların kendisi git'e **girmez**. Hangi değişkenlerin gerektiğini
[`.env.example`](.env.example) gösterir; değerleri birbirimize git üzerinden
değil, ayrı bir kanaldan (mesaj / parola yöneticisi) iletiriz.

---

## Alınan Kararlar — Faz 1

| Konu                 | Karar                                                                                         | Gerekçe                                                                                                                                                                                                                                           |
| -------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Navigasyon yapısı    | İki katman: `RootStack` içinde `Tabs` + alt sayfalar                                          | İstasyon detayına haritadan, listeden ve rotadan gidilecek. Alt sayfa sekmelerin İÇİNDE olsaydı üç sekmede üç kez tanımlanması gerekirdi; ÜSTÜNDE olunca tek tanım yetiyor                                                                        |
| Sekme kütüphanesi    | `@react-navigation/bottom-tabs` + `native-stack`                                              | Roadmap'in yığın tablosu React Navigation diyor. `native-stack` platformun kendi geçiş animasyonunu kullanıyor, JS ile taklit etmiyor                                                                                                             |
| Navigasyon tipleri   | `src/navigation/types.ts` + global `RootParamList` bildirimi                                  | `navigate('StationDetail', { stationId })` çağrısında ekran adı ve parametreler derlemede denetleniyor. Global bildirim sayesinde her dosyada tip parametresi tekrarlamak gerekmiyor                                                              |
| Tema konumu          | Yeni klasör: `src/theme/` — **Selim'in**                                                      | Renk/tipografi/boşluk belirteçleri bileşen değil; `src/components/` altına koymak yanlış olurdu. UI katmanı olduğu için sahipliği net                                                                                                             |
| Yazı tipi            | **Barlow Semi Condensed** (başlık, sekme etiketi, sayı) + sistem yazı tipi (gövde)            | Barlow, Kaliforniya trafik tabelalarının grotesk harflerinden türetildi — bir yol uygulaması için doğrudan akrabalık. Dar oluşu "İstasyonlar" gibi uzun Türkçe kelimeleri dört sekmeli çubuğa kırpılmadan sığdırıyor                              |
| Ana renk             | Otoyol tabelası lacivert-siyahı `#0D2233`                                                     | Birincil eylemler ve metin. Güneşte yüksek kontrast                                                                                                                                                                                               |
| DC / AC renk kodu    | DC `#E4570D` (turuncu), AC `#0E7490` (teal)                                                   | **Turuncu uydurulmadı:** elektrikli araçlarda yüksek gerilim kabloları ISO/SAE standardı gereği turuncudur. Renk, aracın kendi malzeme dünyasından geliyor. Bu yüzden turuncu SADECE yüksek güç/DC anlamına gelir — dekorasyon olarak kullanılmaz |
| Gölge kullanımı      | Kartlarda gölge yok, saç teli kenarlık var. Tek gölge sekme çubuğunda                         | Gölgeli kart yığını her arayüzü birbirine benzetiyor. Sekme çubuğu haritanın üstünde gerçekten yüzdüğü için gölgeyi hak ediyor                                                                                                                    |
| Sayısal veri         | `tabular-nums` + Barlow                                                                       | Faz 5'te istasyonlar fiyata/güce göre sıralanacak; eşit genişlikli rakamlar alt alta hizalanıyor                                                                                                                                                  |
| Dokunma hedefi       | En az 44pt (`HIT_SLOP_MIN`)                                                                   | Uygulama araçta, tek elle, bazen hareket hâlinde kullanılıyor                                                                                                                                                                                     |
| Placeholder ekranlar | Ortak `ScreenPlaceholder` bileşeni; her ekran adını, işini ve hangi fazda dolacağını söylüyor | Boş ekran özür değil, ne geleceğinin habercisi. İçerik sola hizalı ve yukarıdan başlıyor — gerçek ekranlar da öyle olacak                                                                                                                         |

### Faz 1'de kurulan bileşenler

`src/components/` altında, hepsi `@/components` üzerinden dışa açık:

| Bileşen             | Not                                                                                           |
| ------------------- | --------------------------------------------------------------------------------------------- |
| `Button`            | `primary` / `secondary` / `quiet`, `md` / `lg`, `block`, `loading`, `disabled`                |
| `Card`              | `onPress` verilirse dokunulabilir olur                                                        |
| `Input`             | Etiket her zaman görünür, `error` ve `hint` durumları var                                     |
| `Badge`             | `dc` / `ac` / `neutral` — turuncu yalnızca DC demek                                           |
| `ScreenPlaceholder` | Faz 1 iskeletindeki ekranların ortak gövdesi; sonraki fazlarda ekranlar doldukça kaldırılacak |

**Ekran dosyalarına doğrudan hex renk yazma.** Yeni renk gerekiyorsa `src/theme/index.ts` içine ekle, yoksa tema tek merkez olmaktan çıkar.

---

## Alınan Kararlar — Faz 2 (servis tarafı, Mirza)

| Konu                             | Karar                                                                           | Gerekçe                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Firebase SDK                     | `firebase` JS SDK v12, **`@react-native-firebase` değil**                       | Expo'nun SDK 57 belgesi managed projeler için JS SDK diyor. Native modül gerektirmediği için Expo Go'da çalışıyor; RN Firebase şimdiden development build zorunlu kılardı                                                                                                                                                                                                       |
| Auth oturum kalıcılığı           | `initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })` | Firebase'in varsayılan kalıcılığı tarayıcı için yazılmış. React Native'de yazacak yer bulamayıp oturumu **yalnızca bellekte** tutuyor — yani uygulama kapanınca kullanıcı çıkış yapmış oluyor. Kalıcılığı elle vermek zorunlu                                                                                                                                                   |
| `getReactNativePersistence` tipi | Tek bir `as unknown as` dönüşümü, `src/services/firebase.ts` içinde             | Fonksiyon RN derlemesinde **var**, tipinde **yok**: `@firebase/auth`ın `package.json`ında `"types"` anahtarı `"react-native"` koşulundan önce geliyor, TypeScript her koşulda web tiplerini okuyor. Metro doğru derlemeyi seçiyor (üretilen paketten doğrulandı)                                                                                                                |
| Firestore ayarı                  | Ek ayar yok — düz `getFirestore(app)`                                           | SDK, React Native'de bağlantı yöntemini (long polling) kendisi seçiyor; `experimentalAutoDetectLongPolling` varsayılan olarak açık                                                                                                                                                                                                                                              |
| Araç koleksiyonu                 | `users/{uid}/vehicles/{id}` **alt koleksiyonu**, kök `vehicles` değil           | Bir araç her zaman tek kişinin. Yol sahipliği söylediği için güvenlik kuralı tek satıra iniyor ve "bana ait araçlar" sorgusu bileşik dizin (composite index) istemiyor                                                                                                                                                                                                          |
| Varsayılan araç nerede tutuluyor | `UserProfile.defaultVehicleId` — araç belgesinde `isDefault` alanı **yok**      | Araçta tutulsaydı varsayılanı değiştirmek iki belgeyi birden yazmak olurdu (eskisini kapat, yenisini aç) ve ikisi arasında tutarsızlık penceresi doğardı                                                                                                                                                                                                                        |
| Zaman damgaları                  | Firestore'a `serverTimestamp()`, uygulamada `number` (epoch ms)                 | Zamanı sunucu koyunca telefonun saati yanlış olsa da kayıtlar bozulmuyor. Sınırda sayıya çevirmek de ekranları Firebase'e özgü `Timestamp` tipinden kurtarıyor                                                                                                                                                                                                                  |
| State yönetimi                   | Zustand (`src/store/authStore.ts`), React Context değil                         | Context, uygulamanın tepesine `<AuthProvider>` sarmayı gerektirirdi; o dosyalar (`App.tsx`, `RootNavigator`) Selim'in. Zustand sarmalayıcı istemediği için servis katmanı UI dosyalarına hiç dokunmadan oturum durumu verebiliyor                                                                                                                                               |
| Hata mesajları                   | Firebase kodları → Türkçe sözlük (`src/services/auth.ts`)                       | `auth/invalid-credential` kullanıcıya gösterilecek bir cümle değil. Sözlükte olmayan kod genel mesaja düşüyor. "Kullanıcı yok" ile "şifre yanlış" bilerek ayrılmıyor — ayırmak bir e-postanın kayıtlı olduğunu sızdırır                                                                                                                                                         |
| Hook adı                         | `useVehicles` (çoğul) + tekil seçici `useVehicle(id)`                           | Görev bölüşümü belgesinde `useVehicle` yazıyor ama hook bir **liste** ve üzerindeki işlemleri döndürüyor; çoğul ad doğrusu. Tekil biçim de var, ayrı sorgu atmadan listeden seçiyor                                                                                                                                                                                             |
| Güvenlik kuralları               | `firestore.rules` repoda, Firebase Console'a elle yapıştırılıyor                | Firestore'a istemciden doğrudan yazılıyor; "kim neyi yazabilir" sorusunun tek cevabı bu dosya. Konsola yapıştırma yolu, ekibin Firebase CLI kurmasını beklemeden kuralların yürürlüğe girmesini sağlıyor                                                                                                                                                                        |
| Hook'ların hata biçimi           | Yazma işlemleri `Promise<boolean>` döndürüyor, hata fırlatmıyor                 | Form ekranları her çağrıyı `try/catch` ile sarmak zorunda kalmasın: `if (await signIn(...)) navigate(...)`. Hata mesajı `error` alanına düşüyor, ekranın işi onu göstermek                                                                                                                                                                                                      |
| Araç listesi nerede yaşıyor      | Zustand mağazasında (`src/store/vehicleStore.ts`), hook'un içinde değil         | Hook kendi `onSnapshot`unu açsaydı, onu çağıran HER ekran kendi aboneliğini kurar ve o abonelik **boş listeyle** başlardı. Bu gerçek bir hataya yol açtı: araç düzenleme formu boş açılıyordu, çünkü `useState(arac?.make ?? '')` ilk render'daki boş değeri kilitliyordu. Dinleyici artık oturumla birlikte başlıyor; yan fayda olarak aynı sorgu için iki dinleyici açılmıyor |

### Faz 2'de kurulan servis katmanı

Ekranlar Firebase'i hiç görmez; her şey iki hook'tan geçer.

```tsx
import { useAuth, useVehicles } from '@/hooks';
```

**`useAuth()`**

| Alan                                                                 | Ne işe yarar                                                                            |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `status`                                                             | `'loading'` \| `'signedIn'` \| `'signedOut'`                                            |
| `isLoading`                                                          | Oturum daha bilinmiyor — **giriş ekranı yerine bekleme göster**                         |
| `isSignedIn`                                                         | Navigasyon kapısı bunu okur (roadmap Faz 2, madde 6)                                    |
| `user`                                                               | `{ uid, email, displayName, emailVerified }` — Auth'un bildiği kadarı                   |
| `profile`                                                            | `UserProfile` — ad, `preferredSort`, `defaultVehicleId`. Girişten kısa süre sonra dolar |
| `error`                                                              | Gösterilebilir **Türkçe** mesaj; yoksa `null`                                           |
| `busy`                                                               | Bir işlem sürüyor — butonu kilitle                                                      |
| `register(email, password, displayName)`                             | `Promise<boolean>`                                                                      |
| `signIn(email, password)`                                            | `Promise<boolean>`                                                                      |
| `signOut()`                                                          | `Promise<void>`                                                                         |
| `sendPasswordReset(email)`                                           | `Promise<boolean>`                                                                      |
| `updateProfile({ displayName?, preferredSort?, defaultVehicleId? })` | `Promise<boolean>`                                                                      |
| `clearError()`                                                       | Ekran değişince mesajı temizlemek için                                                  |

**`useVehicles()`**

| Alan                            | Ne işe yarar                                                     |
| ------------------------------- | ---------------------------------------------------------------- |
| `vehicles`                      | `Vehicle[]` — canlı liste, eklenince kendiliğinden güncelleniyor |
| `loading` / `busy` / `error`    | `useAuth` ile aynı anlamda                                       |
| `defaultVehicle`                | Profildeki varsayılana karşılık gelen araç, yoksa `null`         |
| `addVehicle(input)`             | `VehicleInput` alır; **ilk araç kendiliğinden varsayılan olur**  |
| `updateVehicle(id, patch)`      | Kısmi güncelleme                                                 |
| `removeVehicle(id)`             | Silinen araç varsayılansa işaret kalanlardan birine geçer        |
| `setDefaultVehicle(id \| null)` | Profili günceller                                                |

Ayrıca `useVehicle(id)` tek aracı listeden seçer — düzenleme ekranı için, ek sorgu atmadan.

**Form doğrulaması `src/types/vehicle.ts` içinde:** `validateVehicle(input)` alan
adına karşılık Türkçe hata mesajı döndürüyor. Aynı fonksiyonu servis de yazmadan
önce çağırıyor — kuralın iki ayrı yerde iki farklı hâli olmasın diye. Soket
listesi `CONNECTOR_TYPES`, etiketleri ve AC/DC bilgisi `CONNECTOR_INFO` içinde;
`Badge`'in `dc` varyantı (turuncu) yalnızca yüksek gerilim demek, dekorasyon değil.

**Sıralama tercihi** `SORT_PREFERENCES` + `SORT_PREFERENCE_LABELS` ile geliyor;
ekranlarda Türkçe etiketleri elle yazma.

### Faz 2 nasıl bağlandı (eski S6)

İkimiz paralel çalıştık: Selim ekranları `src/gecici/sozlesme.ts` içindeki
**öneriye** göre yazdı, Mirza servisleri kendi tasarımına göre. Ekranlar
bittiğinde iki taraf birebir uyuşmuyordu. 2026-09-04'te şöyle kapatıldı:

| Konu               | Sözleşmedeki öneri                                       | Sonuç                                                                                              |
| ------------------ | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Araç alan adları   | `marka`, `bataryaKwh`, `soketTipleri`, `userId`          | **Servis kazandı**: `make`, `batteryCapacityKwh`, `connectorTypes`, `ownerId`                      |
| Soket değerleri    | `'Type 2'`, `'CCS'`, `'CHAdeMO'`, `'Type 1'`             | **Karma**: küme servisin (`CCS2`, `Tesla` eklendi), yazım sözleşmenin (boşluklu: `'Type 2'`)       |
| Firestore yolu     | kök `vehicles`, `userId` alanıyla                        | **Servis kazandı**: `users/{uid}/vehicles/{id}`                                                    |
| Yükleniyor bayrağı | `initializing`                                           | **Sözleşme kazandı**: `isLoading` yerine `initializing`                                            |
| Kayıt fonksiyonu   | `signUp`                                                 | **Sözleşme kazandı**: `register` yerine `signUp` (`signIn`/`signUp`/`signOut` üçlüsü tutarlı oldu) |
| Hata taşıma        | hook `AuthError` fırlatır, ekran `try/catch` ile yakalar | **Servis kazandı**: çağrı `false` döner, mesaj `error` alanında                                    |

**Neden veri modeli servis tarafında kaldı:** alan adları Firestore
belgelerinin İÇİNE yazılıyor ve `firestore.rules` onlara göre doğrulama
yapıyor — sonradan değiştirmek kayıtlı veriyi taşımak demek. Ayrıca kodun
geri kalanı İngilizce tanımlayıcı + Türkçe yorum düzeninde. `'CCS'` yerine
`'CCS2'` de bilinçli: Faz 4'te Open Charge Map verisi eşlenirken CCS1/CCS2
ayrımı gerekiyor.

**Neden soket değerleri boşluklu:** bu değerler hem Firestore'a yazılan veri
hem de kullanıcının çipte ve rozette gördüğü metin. Boşluksuz olsaydı
`ChipSelect` ve `Badge` bileşenlerine ayrı bir etiket eşlemesi eklemek
gerekirdi — yani UI bileşenlerini servis uğruna değiştirmek. Boşluk koymak
bedavaydı.

**Yapılan değişiklikler:** ekranlardaki `@/gecici/...` import'ları
`@/hooks/...` ve `@/types` oldu, `App.tsx`'teki `GeciciAuthProvider`
sarmalayıcısı kalktı (Zustand sarmalayıcı istemiyor), `src/gecici/` silindi.
Ayrıca gerçek Firestore'un getirdiği iki durum eklendi: profil ekranında araç
listesi yüklenirken gösterge, form ekranında başarısız kaydetmede ekranda
kalma.

## Alınan Kararlar — Faz 3

| Konu                                   | Karar                                                                | Gerekçe                                                                                                                                                                                                                                                 |
| -------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Harita sağlayıcı                       | `PROVIDER_GOOGLE`, iOS'ta da Google                                  | Roadmap'in yığın tablosu Google Maps Platform diyor. Android'de zaten Google; iOS'u da Google yapmak iki platformu aynı hale getiriyor                                                                                                                  |
| **Expo Go dönemi bitti**               | Faz 3'ten itibaren native derleme (`npm run ios`)                    | Google Maps SDK'sı Expo Go'nun binary'sinde yok. Expo Go'da harita **sessizce boş** görünür, hata bile vermez — saat kaybettirecek bir tuzak                                                                                                            |
| Anahtar nasıl bağlanıyor               | `app.config.ts` → `react-native-maps` plugin → `iosGoogleMapsApiKey` | Plugin `useGoogleMaps` bayrağını anahtarın VARLIĞINA göre kuruyor. Anahtar boşken derleme Apple Maps'e düşer ve `PROVIDER_GOOGLE` çalışma anında çöker. Yani anahtar derleme zamanında dolu olmak zorunda                                               |
| İzin ne zaman isteniyor                | Açılışta **değil**, kullanıcı butona basınca                         | Açılır açılmaz izin penceresi çıkarmak, kullanıcının neden sorulduğunu anlamadan reddetmesine yol açıyor — ve iOS aynı pencereyi bir daha göstermiyor                                                                                                   |
| `checking` durumunda harita çizilmiyor | İzin durumu okunana kadar yükleniyor göstergesi                      | `MapView`'in `showsUserLocation` özelliği, çizildiği anda iOS izin penceresini kendiliğinden açıyor. Haritayı bir an bile çizersek yukarıdaki karar boşa gidiyor — test sırasında tam olarak bu yaşandı                                                 |
| Ayarlar'dan dönüş                      | `AppState` dinleniyor, uygulama öne gelince izin yeniden okunuyor    | Yoksa "Ayarları aç" butonu çıkmaz sokak: kullanıcı izni Ayarlar'dan verip dönse bile ekran "izin gerekli"de takılı kalıyordu                                                                                                                            |
| Kamera davranışı                       | İlk konumda bir kez otomatik odaklanır, sonrası "beni bul" butonunda | Kullanıcı haritayı elle kaydırmışken altından çekmek sinir bozucu                                                                                                                                                                                       |
| Konum izni metni                       | `app.config.ts` → `locationWhenInUsePermission`                      | iOS ön plan izni penceresinde **`NSLocationWhenInUseUsageDescription`** gösteriliyor. Yalnızca `locationAlwaysAndWhenInUsePermission` verilirse pencerede Expo'nun İngilizce varsayılanı çıkıyor — bu da test sırasında yakalandı                       |
| `expo-location` nerede çağrılıyor      | Yalnızca `src/services/location.ts`                                  | Firebase'deki kuralın aynısı: ekranlar ve hook'lar kütüphaneyi görmüyor. Sınırda `LocationObject` → kendi `Coords` tipimize çevriliyor, böylece hız/irtifa/yön gibi hiç kullanmadığımız alanlar uygulamaya sızmıyor                                     |
| `canAskAgain` dışa veriliyor           | Hook, iznin tekrar istenip istenemeyeceğini söylüyor                 | Ekran önce iki buton birden gösteriyordu ("İzin ver" + "Ayarları aç") çünkü ayrımı bilemiyordu. iOS bir kez reddedildikten sonra pencereyi bir daha açmıyor; o durumda "İzin ver" hiçbir şey yapmayan bir butondu                                       |
| Konum servisi ayrı kontrol ediliyor    | `hasServicesEnabledAsync()`                                          | İzin ayrı, cihazın konum servisi ayrı. Servis kapalıyken izin verilmiş olsa bile hiçbir sabit gelmiyor ve ekran sonsuza kadar "bekleniyor"da kalıyordu. Artık nedenini söyleyen bir mesaj çıkıyor                                                       |
| Doğruluk                               | `Accuracy.High` + 10 m mesafe eşiği                                  | `Balanced` (~100 m) mavi noktayı şehir içinde bir sokak öteye koyabiliyor; "en yakın istasyon" iddiasında bulunan bir uygulamada yanlış görünüyor. 10 m eşiği olmadan GPS gürültüsü yüzünden kullanıcı dururken bile saniyede birkaç güncelleme geliyor |
| İlk konum                              | `getLastKnownPositionAsync()` ile anında, sonra gerçek sabit         | Gerçek sabit birkaç saniye sürüyor; o sürede harita Türkiye genelinde duruyordu. Önbellekteki son konum taze olmayabilir ama haritayı doğru şehre alıyor                                                                                                |
| Konum akışının hatası                  | `watchPositionAsync`'e hata geri çağrısı veriliyor                   | Verilmezse akış sessizce ölüyor ve ekran boşuna bekliyor. Kütüphane buraya `Error` değil düz metin veriyor; diğer servislerle aynı biçimde taşınsın diye sarmalanıyor                                                                                   |

### Bu fazda öğrenilen ortam tuzağı

macOS'ta `pod install` şu hatayı verebiliyor:

```
Unicode Normalization not appropriate for ASCII-8BIT (Encoding::CompatibilityError)
```

Sebep: kabukta `LANG` tanımlı değil, CocoaPods UTF-8 istiyor. Çözüm:

```bash
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
```

Kalıcı olması için `~/.zshrc`'ye eklenebilir. Bizim kodumuzla ilgisi yok, makine
ayarı — ama ilk native derlemeyi tamamen durdurdu.

### `ios/` klasörü

`expo prebuild` çıktısı, kaynak kod değil, `.gitignore`'da. Elle düzenlenmez.
Native yapılandırma `app.config.ts` üzerinden değişir, sonra
`npx expo prebuild -p ios` ile yeniden üretilir.

---

## Alınan Kararlar — Maliyet ve misafir girişi (eski S3 & S5, 2026-09-05 Mirza cevapladı)

| Konu                         | Karar                                                                            | Gerekçe                                                                                                                                                                                                                                                                   |
| ---------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Harita gösteriminin maliyeti | **Ücretsiz ve kotasız.** Endişe edilecek yer burası değil                        | Google'ın kendi belgesi: _"All mobile usage of the Maps SDK for iOS is unlimited"_. Native mobil harita (Maps SDK for iOS/Android) istek başına ücretlendirilmiyor. Faz 3 boyunca kota yakma riski yok                                                                    |
| Asıl maliyet nerede          | **Faz 7 — Directions API.** Rota isteği başına ücretli                           | Kota tartışması Faz 7'ye ertelendi. O faza gelindiğinde önce fiyatlandırma tekrar okunacak, sonra istek sayısını azaltacak önlemler (önbellek, kullanıcı başına sınır) tasarlanacak                                                                                       |
| Anahtar güvenliği            | Google Cloud Console'da **paket adına kısıtlama** + **bütçe uyarısı** zorunlu    | Kısıtlanmamış bir anahtar repoya sızarsa ya da paketten çıkarılırsa başkası senin faturana istek atabilir. Harita ücretsiz olsa da Directions açıldığında bu gerçek para demek. Adımlar README'de                                                                         |
| Girişsiz kullanım            | **Yok.** Yerine **misafir girişi** (Firebase anonim kimlik doğrulama)            | Veri katmanının tamamı "her isteğin bir uid'si var" varsayımına dayanıyor; güvenlik kuralları `request.auth.uid` ile çalışıyor. Girişsiz bir mod o varsayımı her yerde delmek olurdu. Anonim oturum gerçek bir uid veriyor, kullanıcıdan hiçbir bilgi istemeden           |
| Misafir ne görüyor           | **Yalnızca harita.** Diğer sekmeler ağaçtan çıkarılıyor, sekme çubuğu gizleniyor | Gizli ama var olan bir sekmeye `navigate` ile yine gidilebilirdi. Tek elemanlı sekme çubuğu da yer kaplamaktan başka iş görmüyor; misafir tam ekran harita görüyor                                                                                                        |
| Misafirin Firestore erişimi  | **Yazamıyor.** `firestore.rules` içinde `isGuest()` ile açıkça engelleniyor      | İsimsiz, e-postasız profil belgeleri birikmesin. E-posta zorunluluğu bunu zaten dolaylı engelliyordu; niyeti açık yazmak, ileride e-posta kuralı gevşetilirse kapının açılmasını önlüyor. Misafirde profil ve araç dinleyicileri hiç kurulmuyor — boşuna okuma yapılmıyor |
| Misafirin çıkış yolu         | Harita üstünde "Giriş yap" hapı + izin ekranında aynı buton                      | Sekme çubuğu gizli olduğu için hesaba geçmenin başka yolu kalmıyordu. `signOut()` anonim oturumu bırakıp giriş ekranına döndürüyor                                                                                                                                        |

**Bakılacak:** anonim hesaplar Firebase'de birikiyor. Kullanıcı misafirken
çıkış yapınca o uid ortada kalıyor. Firebase Console → Authentication →
Settings bölümünde "anonim hesapları 30 gün sonra otomatik sil" seçeneği var;
sayı artarsa açılmalı.

---

## Alınan Kararlar — Faz 4 (istasyon verisi, Mirza)

| Konu                 | Karar                                                                      | Gerekçe                                                                                                                                                                                                                                                            |
| -------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Birincil kaynak**  | **TomTom Search API** — roadmap "Open Charge Map" diyordu, bilinçli sapma  | Ölçüldü. Aynı yarıçapta Sakarya 5 km: OCM **6**, TomTom **90**. İstanbul 3 km: **7**'ye **36**. EPDK Temmuz 2026'da Türkiye'de 46.665 soket bildiriyor; OCM'de 3.139 var (**%7**). Uygulamanın vaadi "en yakın istasyon" olduğu için kapsama pazarlık konusu değil |
| Yedek kaynak         | Open Charge Map korunuyor                                                  | Sınırsız ve saklanabilir. TomTom'un günlük kotası dolarsa ya da servis hata verirse uygulama boş harita göstermek yerine az sayıda istasyon gösteriyor                                                                                                             |
| Neden Google değil   | Places API (EV verisi) **$40 / 1000 istek**, aylık yalnızca 1.000 ücretsiz | TomTom'un ücretsiz kotası **2.500/gün** — kabaca 75 katı. Üstelik canlı doluluk TomTom'da da var ve ücretsiz katmanda çalıştığı doğrulandı. Bildirim özelliği (rota üzerinde yakınlık) kota-yoğun olduğu için Google orada daha da kötü kalıyor                    |
| 100 sonuç sınırı     | Alan dört çeyreğe bölünüyor, bir kez                                       | TomTom istek başına en fazla 100 sonuç veriyor ve **sayfalama yok** — `ofs=100` boş dönüyor (denendi). Tek çare aynı alanı daha küçük parçalar hâlinde sormak. Bir kez bölünüyor: dört istek, sekiz değil                                                          |
| Çok geniş alan       | 25 km'den geniş çerçevede arama yapılmıyor                                 | Hem kota hem okunabilirlik. Yüzlerce pin haritayı okunmaz yapıyor ve 100 sınırı yüzünden liste zaten eksik olacaktı. Kullanıcıya "yakınlaş" demek daha dürüst                                                                                                      |
| Günlük bütçe         | Bellekte sayaç, 2000 istek; aşılınca TomTom kapanıp OCM'e düşülüyor        | Amaç faturayı garanti etmek değil (sayaç uygulama yeniden başlayınca sıfırlanıyor), hatalı bir döngünün kotayı bir günde yakmasını engellemek                                                                                                                      |
| Önbellek             | Merkez ~1 km ızgaraya yuvarlanıyor, 10 dakika                              | Yuvarlamadan her piksel kaymasında yeni anahtar çıkar ve önbellek hiç tutmazdı. İstasyon listesi hızlı değişen bir veri değil                                                                                                                                      |
| **İstasyon kimliği** | Kendi kimliğimiz: `"tomtom:abc"` / `"ocm:xyz"`                             | Faz 6'daki puanlamalar bu kimliğe bağlanacak. Sağlayıcının ham kimliğini kullansaydık, kaynak değiştiğinde ya da ikinci kaynak eklendiğinde kimlikler çakışır ve eski puanlar hangi istasyona ait olduğunu kaybederdi                                              |
| Soket eşlemesi       | Tablolar gerçek veriden çıkarıldı, tahminle değil                          | TomTom: beş şehirde 1403 soket örneklendi (`IEC62196Type2Outlet` 791, `IEC62196Type2CCS` 563, `CableAttached` 45, `Chademo` 4). OCM: Türkiye'nin tamamı sayıldı (`CCS (Type 2)` 1598, `Type 2 (Socket Only)` 1242, ...)                                            |
| `availability` alanı | Şimdiden tipte var, arama sonucunda daima `unknown`                        | Roadmap bunu Faz 6'ya bırakıyordu ama TomTom ücretsiz katmanda veriyor (3 dakikada bir tazeleniyor, anahtarımızla doğrulandı). Alanı sonradan eklemek tüm normalize katmanını ellemek olurdu                                                                       |
| Fiyat                | `string \| null`, çoğunlukla `null`                                        | İki sağlayıcı da güvenilir fiyat vermiyor. Roadmap "varsa göster, yoksa bilinmiyor de" diyor; ekranda "Fiyat bilgisi yok" yazıyor                                                                                                                                  |

### Açık kalan: saklama şartları

Bildirim özelliği (Faz 8/9) rota istasyonlarını cihazda tutmayı gerektirecek.
TomTom'un kullanım şartlarındaki önbelleğe alma/saklama sınırı **okunmadı**.
Faz 8'e geçmeden önce cevaplanması gereken soru: bu veriyi kaç gün
saklayabiliriz? Puanlamayı kendi kimliğimize bağlamak bu riski kısmen
azaltıyor ama tamamen kaldırmıyor.

---

## Alınan Kararlar — Faz 6 (puanlama servisi, Mirza)

| Konu                         | Karar                                                                 | Gerekçe                                                                                                                                                                                                                                               |
| ---------------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Veri modeli                  | `stations/{stationId}/ratings/{userId}`                               | Belge kimliği puanı verenin uid'si. "Kişi başı istasyon başına tek puan" kuralı **sorguyla değil yolun kendisiyle** garanti ediliyor: ikinci puan yeni belge açmıyor, üstüne yazıyor. "Önce ara, sonra yaz" gibi yarışa açık bir akışa gerek kalmıyor |
| Üst belge                    | `stations/{stationId}` **yok** ve olmayacak                           | İstasyon verisi bizde değil, TomTom/OCM'de. Firestore var olmayan bir belgenin altında alt koleksiyona izin veriyor. Burada tuttuğumuz tek şey kullanıcının ürettiği puanlar                                                                          |
| Ekleme/güncelleme            | Tek çağrı: `setDoc` (`addDoc` değil)                                  | Kimlik zaten uid olduğu için aynı çağrı hem ilk puanı yazıyor hem sonrakileri güncelliyor. "Var mı yok mu" diye önce okumaya gerek yok                                                                                                                |
| Ortalama nerede hesaplanıyor | İstemcide, gelen listeden                                             | Firestore'un `average()` toplama sorgusu var ama tek seferlik; yorumları zaten okuduğumuz için ikinci çağrıya değmiyor. **Bir istasyon binlerce puana ulaşırsa gözden geçirilmeli** — o zaman istasyon başına özet belgesi (toplam + sayı) gerekir    |
| Listede ne görünüyor         | Ortalama TÜM puanlardan, liste yalnızca **yorumu olanlardan**         | Yıldız verip yorum yazmayan kullanıcı sayıya katılmalı ama boş bir kart üretmemeli                                                                                                                                                                    |
| `authorName` kopyalanıyor    | Puan belgesine yazılıyor, profilden okunmuyor                         | Firestore'da JOIN yok. Alternatifi her yorum için ayrı profil okumasıydı. Bedeli: kullanıcı adını değiştirirse eski yorumlarda eski ad kalıyor — kabul edilebilir                                                                                     |
| Dinleyici nerede             | Hook'un içinde, mağazada değil                                        | Araç listesinin aksine detay ekranı aynı anda tek istasyon gösteriyor ve ekran kapanınca abonelik de kapanmalı. Uygulama ömrü boyunca açık kalması gereken bir veri değil                                                                             |
| Güvenlik kuralları           | `score` **tam sayı** ve 1–5; yazma yalnızca sahibine; misafir yazamaz | `is int` şart: kesirli bir puan ortalamayı bozardı. Kod tarafında da aynı kontroller var ama kod kullanıcının telefonunda çalışıyor, değiştirilebilir; kurallar sunucuda                                                                              |

### Faz 6 eki: adres ve canlı doluluk

Selim'in tarafından gelen iki eksik kapatıldı.

**`Station.address`** — roadmap detay ekranında adres istiyordu ama tipte alan
yoktu. İki sağlayıcı da veriyor: TomTom `address.freeformAddress`
("Kemalpaşa, Üniversite Caddesi 31AC, 54050, Serdivan, Sakarya"), OCM
`AddressInfo.AddressLine1` + `AddressLine2`. `town`/`province` ayrı duruyor:
Faz 5'teki il/ilçe filtresi onlara göre çalışıyor, adres serbest metin ve
filtrelemeye uygun değil.

**Canlı doluluk** — `useStationAvailability` hook'u yazıldı, detay ekranındaki
"Durum" satırı artık `2 müsait · 2 dolu (4 soket)` gösteriyor.

| Konu              | Karar                                               | Gerekçe                                                                                                                                               |
| ----------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tazeleme aralığı  | 3 dakika, yalnızca ekran açıkken                    | TomTom veriyi zaten 3 dakikada bir güncelliyor; daha sık sormak yalnızca kota harcar                                                                  |
| Nerede çekiliyor  | Sadece **detay ekranında**, liste ve haritada değil | Liste 200+ istasyon gösteriyor; her biri için ayrı çağrı günlük kotayı tek ekranda bitirirdi. Listedeki "Durum" satırı bu yüzden "Bilinmiyor" kalıyor |
| Veri yoksa        | Eski "Bilinmiyor" metni kalıyor                     | Her istasyonda yok — Serdivan'da 79 istasyonun **28'inde** var (Trugo, ZES gibi büyük operatörler). Boş bir gösterge çizmek yanıltıcı olurdu          |
| `loading` bayrağı | Yok                                                 | İlk cevap gelene kadar `summary` zaten `null` ve ekran "Bilinmiyor" gösteriyor. Bayrak eklemek effect gövdesinde senkron `setState` demekti           |

Doğrulandı: Trugo/Serdivan istasyonunda `2 müsait · 2 dolu (4 soket)`,
Oncharge'da (kimliği olmayan) "Bilinmiyor" kalıyor.

Faz 7 servis doğrulaması (2026-09-06, gerçek Routes API anahtarıyla):
Serdivan → Kadıköy isteği **HTTP 200** ve **2 alternatif rota** döndürdü
(139,1 km / 1 sa 45 dk ve 147,8 km / 1 sa 52 dk) — roadmap'in "en az 2
alternatif" kriteri karşılandı. Polyline çözücü gerçek veride de doğru:
1012 nokta, ilk nokta Serdivan'la son nokta Kadıköy'le birebir eşleşiyor,
Türkiye dışına taşan koordinat yok, en büyük ardışık atlama 1952 m (otoyol
düz kesimi — bozulma yok). **Arayüz tarafı Selim'de, uygulama içinde henüz
denenmedi.**

### Faz 6'da bulunan hata: form boş açılıyordu

Selim'in detay ekranı puan formunu `useState(myRating?.score ?? 0)` ile
kuruyordu. Bu **yalnızca ilk render'da** çalışıyor; puanlar Firestore'dan
asenkron geldiği için o an `myRating` henüz `null` oluyor ve daha önce puan
vermiş kullanıcı formu **boş** görüyordu.

Selim'in sahte katmanında liste bellekte ve senkron olduğu için sorun
görünmüyordu — gerçek servise geçince ortaya çıktı. **Faz 2'deki araç
düzenleme formuyla aynı hata sınıfı.**

Çözüm: form ayrı bir bileşene (`KendiPuanin`) çıkarıldı ve
`key={myRating?.id ?? 'yeni'}` verildi. Puan geldiğinde bileşen yeniden
kuruluyor, alanlar dolu başlıyor. Anahtar kullanıcının uid'si olduğu için
sonraki güncellemelerde yeniden kurulum olmuyor — yani kullanıcı yazarken
form sıfırlanmıyor. Ayrıca puanlar yüklenirken form hiç çizilmiyor.

---

## Alınan Kararlar — Faz 7 (rota servisi, Mirza)

| Konu                    | Karar                                                                | Gerekçe                                                                                                                                                                                                               |
| ----------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hangi Google API'si     | **Routes API** (`v2:computeRoutes`), eski Directions API değil       | Google eski Directions API'yi eski sürüm ilan etti ve yeni projelere açmıyor. İkisi aynı işi yapıyor, fiyatlandırma da aynı katmanda                                                                                  |
| Maliyet                 | Aylık **10.000 istek ücretsiz**, sonrası 1000 istek başına **5 USD** | Korktuğumuz kadar riskli değilmiş. Rota isteği yalnızca kullanıcı rota planlarken atılıyor — oturum başına birkaç tane. Bu ölçekte ücretsiz sınırın yanına yaklaşmıyoruz                                              |
| Alan maskesi            | Yalnızca `duration`, `distanceMeters`, `polyline.encodedPolyline`    | Routes API alan maskesini zorunlu tutuyor ve **fiyat istenen alanlara göre değişiyor**. Bu üçü en ucuz katmanda (Essentials) tutuyor; adım adım tarif ya da trafik detayı istemek üst katmana çıkarırdı               |
| İstek ne zaman atılıyor | Kullanıcı eylemiyle, ekran açılışında değil                          | Ücretli çağrı. Otomatik tetiklenirse ekranı her açan para harcar                                                                                                                                                      |
| Polyline çözücü         | Kendimiz yazdık (`src/services/polyline.ts`), kütüphane eklemedik    | Algoritma otuz satır ve tek iş yapıyor; buna karşılık her bağımlılık Expo sürüm matrisinde takip edilecek bir kalem daha. Google'ın belgelenmiş test vektörüyle doğrulandı                                            |
| Varış noktası araması   | **TomTom** arama API'si, Google Geocoding değil                      | Google'ın Geocoding'i ayrı bir ücretli kalem olurdu; TomTom araması elimizdeki ücretsiz kotanın içinde. `countrySet=TR` ile sonuçlar Türkiye'ye sınırlı — yoksa "Sakarya, Ukrayna" gibi sonuçlar geliyor              |
| Alternatif sayısı       | `computeAlternativeRoutes: true` ama garanti yok                     | Google birden fazla seçenek "istenebilir" diyor, garanti etmiyor; kısa mesafelerde çoğu zaman tek rota dönüyor. Roadmap "en az 2 alternatif" diyor ama bu yolun geometrisinin meselesi. Ekran tek sonuca hazır olmalı |

---

## Alınan Kararlar — Faz 8 (rota koridoru, Mirza)

| Konu                        | Karar                                                                 | Gerekçe                                                                                                                                                                                                        |
| --------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mesafe hesabı               | Nokta–**doğru parçası**, sadece köşe noktalara değil                  | Google'ın rota geometrisinde ardışık noktalar arası otoyolda **1952 m**'ye kadar çıkıyor (ölçüldü). Yalnızca köşelere baksaydık düz kesimin ortasındaki istasyonu olduğundan uzak sanardık — testte fark 191 m |
| Hesap yöntemi               | Düzlem yaklaşımı (equirectangular), küresel formül değil              | Birkaç km'lik mesafelerde ve Türkiye enlemlerinde hata santimetre mertebesinde. Sağlama: 0,001° enlem → 111,2 m (beklenen ~111 m)                                                                              |
| İstasyonlar nasıl çekiliyor | Rota boyunca örnek noktalarda arama, sonra gerçek mesafeye göre eleme | Arama servisi "şu noktanın N km çevresi" diye çalışıyor; "şu çizginin çevresi" diye bir sorgu yok. İki aşama şart                                                                                              |
| Örnekleme                   | 15 km aralık, 10 km yarıçap, en fazla 20 nokta                        | Yarıçap aralıktan büyük ki daireler örtüşsün, taranmamış boşluk kalmasın. 139 km rota = **11 istek**. Sınır olmadan İstanbul–Ankara 30+ arama demekti                                                          |
| **Koridor genişliği**       | Varsayılan **1 km** (5 km değil)                                      | Sapma **gidiş-dönüş** ödeniyor: 5 km sapma menzil kaygısıyla şarj arayan sürücüye 10 km'ye mal oluyor. Üstelik ölçümde 5 km → 227 istasyon çıktı, liste taranamaz hâle geliyor                                 |
| Sıralama                    | Rota başlangıcından itibaren ilerlemeye göre                          | Kullanıcı istasyonları yol boyunca karşılaşacağı sırayla görmeli, kuş uçuşu yakınlığa göre değil                                                                                                               |

### Koridor genişliği ölçümü (Serdivan–Kadıköy, 139 km, 328 aday istasyon)

| Sapma eşiği | Kalan istasyon | 10 km başına |
| ----------- | -------------- | ------------ |
| 0,5 km      | 63             | ~4,5         |
| **1 km**    | **98**         | **~7,0**     |
| 2 km        | 156            | ~11,2        |
| 3 km        | 202            | ~14,5        |
| 5 km        | 227            | ~16,3        |

Bu Türkiye'nin en yoğun koridoru (D100 / O-7). Anadolu'da istasyon seyrek
olduğu için orada geniş koridor mantıklı olabilir — `corridorMeters`
parametresi tam bu yüzden dışarıda bırakıldı, sabit bir sayı her yere uymuyor.

### Faz 8 servis doğrulaması (2026-09-06, gerçek API'lerle)

Serdivan–Kadıköy rotası (139,1 km, 1012 nokta) üzerinde:
11 örnek nokta → 11 istek → 328 tekil istasyon → 1 km koridorda 98 kaldı.
Sonuçlar yol boyunca 0 km'den 139 km'ye sıralı geldi.

### Faz 7 + 8 birlikte doğrulaması (2026-09-06, Selim'in arayüzü geldikten sonra)

Servis tarafı yazıldığında arayüz yoktu; ikisi ilk kez bugün birlikte
denendi. Serdivan → Bolu Merkez, iPhone 17 Pro simülatörü, gerçek API'ler:

1. "Bolu" yazınca TomTom yakınlığa göre sıralı sonuç döndürdü (Bolu Merkez ve
   Bölücekova'nın yanında yakındaki Sakarya eşleşmeleri) — `near` parametresi
   çalışıyor.
2. Bolu Merkez seçilince **iki alternatif** geldi: 1 sa 29 dk / 127 km ("En
   hızlı") ve 1 sa 32 dk / 133 km.
3. Koridorda **56 istasyon**; liste yol boyunca sıralı (Arifiye → Hendek →
   … → Bolu), sapmalar `+95 m`, `+102 m`, `+119 m` biçiminde.
4. **İkinci alternatife geçilince liste yeniden hesaplandı: 56 → 91.** Rota
   seçimi ile koridor araması arasındaki bağ çalışıyor; bu, iki fazın
   birleştiği tek nokta olduğu için asıl doğrulanan şey buydu.

Gözlem: bazı kartlarda il boş kalıp yalnızca ilçe yazıyor ("Hendek"). TomTom
o kayıtlar için `municipality` döndürmüyor; alan zaten `null` olabilir
tanımlı, arayüz de boşluğu doğru yönetiyor — hata değil.

---

## Alınan Kararlar — Faz 9 (canlı konum, Mirza)

| Konu                           | Karar                                                                                                             | Gerekçe                                                                                                                                                                                                                           |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Yeniden arama eşiği            | 300 m hareket **veya** 2 dakika geçince yeniden ara                                                               | `useLocation` zaten 10 m'de bir `coords` güncelliyor; her tikte sormak kotayı dakikalar içinde tüketirdi. Mesafe eşiği şehir içi hareketi, süre eşiği "yerinde duruyor ama istasyon durumu değişmiş olabilir" durumunu karşılıyor |
| Arama yarıçapı                 | 5 km, Faz 8'in koridor yarıçapından (10 km) ayrı bir sabit                                                        | Rota koridoru ile şehir içi "yakınımdaki istasyonlar" farklı senaryolar; aynı sabiti paylaştırmak biri değişince diğerini sessizce bozardı                                                                                        |
| Kaç istasyon döner             | Hook, yarıçaptaki **tüm** istasyonları uzaklığa göre sıralı döndürür                                              | "En yakın 5" göstermek arayüzün kararı (Selim, Harita sekmesi). Hook'u sayıya göre sınırlarsak arayüz farklı bir sayı istediğinde servis tarafı değişmesi gerekirdi                                                               |
| Mesafeler ne zaman güncellenir | İstasyon listesi eşiğe göre seyrek yenilenirken, listedeki uzaklıklar HER `coords` değişiminde yeniden hesaplanır | Arama pahalı (API), mesafe hesabı bedava (yerel). Kullanıcı yürürken sayılar canlı kalsın, liste gereksiz yere sık değişmesin                                                                                                     |
| Yükleniyor durumu              | Ayrı `loading` state'i yok; `snapshot === null` yeterli                                                           | `useStationAvailability`'deki dersle aynı: effect gövdesinde senkron `setState` React'i gereksiz bir tur render'a zorluyor ve ESLint'in uyardığı desen. `snapshot` zaten "ilk cevap geldi mi" sorusunu cevaplıyor                 |

### Doğrulama durumu

Servis tarafı yazıldı, `typecheck`/`lint`/`format:check` temiz. Arayüz
(Harita sekmesinde "yakındaki istasyonlar" hızlı erişim bileşeni) henüz yok
— Selim'in işi. Uygulama içinde uçtan uca deneme, Faz 7+8'de olduğu gibi
arayüz gelince yapılacak.

Geçici bir `console.log` ile `MapScreen`'e bağlayıp simülatörde denendi
(Serdivan'a konumlanmış, istasyon pinleri haritada göründü); RN'in
`console.log`'u Metro'nun WebSocket bağlantısından geçtiği için cihazın
sistem loguna düşmüyor — o yüzden çıktı burada kayda geçirilmedi, yalnızca
hook'un çökmeden çalıştığı ve harita ekranının bozulmadığı doğrulandı. Test
kodu committe girmeden geri alındı.

---

## Alınan Kararlar — Faz 10 (hata yönetimi, Mirza)

| Konu                            | Karar                                                        | Gerekçe                                                                                                                                                  |
| ------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hata çevirisi                   | Tek yer: `services/errors.ts` → `toUserMessage()`            | Her hook kendi çevirmenini seçiyordu ve seçimler yanlıştı (aşağıya bak). Tek kapı olunca yeni bir hata türü bir yerde eklenip her ekranda geçerli oluyor |
| Zaten Türkçe olan hatalar       | `UserError` sınıfıyla fırlatılıyor                           | Metnin dilini tahmin etmek yerine tip söylüyor. `routing.ts`'in "Routes API açık değil" gibi açıklamaları böyle korunuyor                                |
| Başarısızlık ≠ boş sonuç        | `searchStations` artık iki kaynak da patlarsa **fırlatıyor** | Eskiden sessizce `[]` dönüyordu: internet yokken kullanıcıya "burada istasyon yok" denmiş oluyordu — yanlış bilgi                                        |
| Başarısızlık önbelleğe girmiyor | Hata durumunda `cache.set` çağrılmıyor                       | Boş sonuç 10 dk önbellekte kalıyordu; bağlantı geri gelse bile harita o süre boyunca boş kalırdı                                                         |
| Rota koridoru                   | Tek tük arama patlarsa devam, **hepsi** patlarsa fırlat      | Eksik liste boş listeden iyi; ama hiç sonuç yokken "rota üzerinde istasyon yok" demek yanlış                                                             |
| Kota bitince                    | Ayrı mesaj: "Günlük istasyon sorgu sınırına ulaşıldı"        | Sessiz boş liste, geliştiricinin de kullanıcının da yanlış yere bakmasına yol açıyordu                                                                   |

### Bu fazda bulunan tuzak: Expo SDK 57'nin `fetch`'i farklı hata veriyor

Ağ hatası tespiti önce klasik React Native metnine (`TypeError: Network
request failed`) göre yazılmıştı. Simülatörde ölçünce **o metnin hiç
gelmediği** görüldü; Expo SDK 57 kendi native `fetch`'ini kullanıyor ve her
ağ arızasını şöyle sarıyor:

```
fetch failed: UnexpectedException: A server with the specified hostname
could not be found. (at ExpoModulesCore/Promise.swift:56)
```

Yani yalnızca klasik metni arayan kontrol bu projede **hiçbir** ağ hatasını
yakalayamazdı. `fetch failed` öneki tüm ağ arızaları için ortak olduğundan
asıl dayanak o; klasik metinler de listede duruyor çünkü Firebase SDK'sı
kendi XHR katmanını kullanıyor.

### Faz 10 servis doğrulaması (2026-09-07, simülatörde)

İki sağlayıcının adresi geçici olarak ulaşılamaz bir alan adına çevrilip
offline durumu taklit edildi:

1. İstasyonlar ekranı **"İnternete ulaşılamıyor. Bağlantını kontrol edip
   tekrar dene."** gösterdi (eskiden: sessizce "0 istasyon", ondan da önce
   yanlış bir konum mesajı)
2. Adresler geri alınınca liste **anında** doldu (194 istasyon) — yani
   başarısızlık önbelleğe yazılmıyor

### Faz 2-10 toplu gözden geçirme (2026-09-07)

Servis katmanının tamamı (3453 satır) baştan okundu ve uygulamada denendi.
Bulunan ve düzeltilen hatalar:

| Hata                                                                                                      | Nerede                                                     |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| İlk deneme başarısızsa `loading` sonsuza kadar `true` kalıyordu — ekran hem hatayı gösterip hem dönüyordu | `useRouteStations`, `useStationRatings`, `useLiveLocation` |
| Başarısız arama "arandı" sayılıyor, 300 m / 2 dk boyunca yeniden denenmiyordu                             | `useLiveLocation`                                          |
| Üst üste iki rota aramasında eski cevap yeninin üstüne yazabiliyordu                                      | `useRoutes` (kuşak sayacı eklendi)                         |
| Yorum var olmayan bir korumayı anlatıyordu (uid karşılaştırması yok, `unsubscribe` var)                   | `vehicleStore`                                             |

Uygulamada denenen ve geçen akışlar: araç ekleme + **düzenleme formunun dolu
açılması** (iki kez yaşanan hata), puan verme → ortalama (4.0) → silme, istasyon
listesi ve detayı (adres/il/ilçe/soket), rota araması (Serdivan → İzmit
**üç alternatif**), koridorda 79 istasyon, konum ve "beni bul".

Not: Google'ın alternatif rota vermesi gerçekten güzergâha bağlı — aynı kod
Ataşehir'e tek rota, İzmit'e üç rota veriyor.

### Selim'e: `MapScreen` istasyon hatasını göstermiyor

`MapScreen.tsx:108` `useStations`'tan yalnızca `stations`, `loading` ve
`tooWide` alıyor; `error` alanını hiç okumuyor. Servis tarafı artık doğru
Türkçe mesajı üretiyor ama harita ekranında görünecek yeri yok — internet
yokken harita sessizce boş kalıyor. `StationsScreen` ve `RouteScreen` bunu
zaten gösteriyor. Faz 10'un "tüm ekranlarda tutarlı hata durumu" maddesi
kapsamında eklenmeli.

**Düzeltildi (2026-09-07, Selim).** `error` artık okunuyor ve "beni bul"/
"yükleniyor" haplarıyla aynı yerde, kırmızı bir hap olarak gösteriliyor
(`colors.danger` / `colors.dangerSoft` — tasarım dilinde hata rengi zaten
bu). Yükleniyor durumuyla çakışmasın diye öncelik sırası var: önce `tooWide`,
sonra yükleniyor, sonra hata; kart açıkken (`secili`) hiçbiri görünmüyor.

---

## Alınan Kararlar — Çalışma akışı (2026-09-05, Mirza)

| Konu     | Karar                                                               | Gerekçe                                                                                                                                                                                           |
| -------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PR akışı | Mirza'nın dalları **PR açılmadan doğrudan `main`'e** merge ediliyor | Görev bölüşümü belgesi PR + karşılıklı gözden geçirme diyordu; Faz 4 tamamen Mirza'nın (Selim'in bu fazda işi yok) ve ara adım hızı kesiyordu. **Bedeli:** Selim'in gözden geçirme adımı kalkıyor |
| Dal adı  | Faz başına `mirza/faz-N` — değişmedi                                | Kısa süre `mirza/misafir-girisi` gibi işe göre adlandırma denendi ve kafa karıştırdı; faz numarası tek düzen                                                                                      |

> Selim: senin tarafın için akış değişmedi. Ortak dosyalara (`kararlar.md`,
> `app.config.ts`, `firestore.rules`, `src/config/env.ts`) dokunan bir
> değişiklik gelirse haber verilecek.

### Selim — simülatör kabul testlerini Claude koşar (2026-09-09)

Selim tarafında bir UI değişikliğinin **simülatör kabul turunu Claude'un
kendisi** koşuyor: booted simülatörde uygulamayı açar (zaten ayakta olan
Metro'ya dev-client deep link ile bağlanır — **Metro'ya dokunulmaz**, Selim
aynı anda fiziksel telefonda debug modda çalışıyor), adımları uygular,
`xcrun simctl io booted screenshot` ile doğrular, sohbette raporlar. Dört kapı

- subagent review'lar da geçerli. Aynı değişiklik için tekrar tekrar koşturma
  yok — bir kez, küçük delta için hiç. Yordam:
  [`docs/sim-kabul-testleri.md`](docs/sim-kabul-testleri.md).

**Mirza tarafı değişmedi** — kendi doğrulama akışına devam.

_Karar tarihçesi (hepsi 2026-09-09): sabah "Claude koşsun" → öğlen "Codex
koşsun, Claude test paketi üretsin" → öğleden sonra Selim geri aldı, tekrar
Claude: "test için codex kullanmaktan vazgeçtim sen yap"._

---

## Alınan Kararlar — Faz 5 (istasyon listesi, Selim)

| Konu                    | Karar                                                        | Gerekçe                                                                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Veri kaynağı            | `useStations(coords, MAX_SEARCH_RADIUS_M)`                   | Liste haritadan bağımsız ama sağlayıcı yine merkez+yarıçap istiyor; merkez kullanıcının konumu, yarıçap izin verilen en geniş değer                                                                 |
| Mesafe hesabı           | `src/utils/geo.ts` — Haversine                               | Servis katmanı mesafe döndürmüyor, Mirza da "kendin hesapla" dedi. Kuş uçuşu mesafe; sürüş mesafesi değil, liste sıralaması için yeterli                                                            |
| Filtre ve sıralama      | Ayrı panellerde (alışveriş uygulaması düzeni), ekranda değil | Çipleri ekrana yaymak 6 satır yer kaplayıp listeyi aşağı itiyordu. Panelde hepsi bir arada, liste tam ekran kalıyor                                                                                 |
| Sıralama yönü           | Ölçüt + yön tek satırda, 6 seçenek                           | Ölçüt ve yön ayrı kontrol olsaydı "fiyata göre artan mı azalan mı" iki dokunuş ederdi. `SortPreference` tipi Mirza'nın, yön (`asc`/`desc`) arayüz tarafında tutuluyor                               |
| Filtrelerin uygulanması | Anında; panel açıkken liste arkada güncelleniyor             | "Uygula"ya basana kadar hiçbir şey olmayan panellerde kullanıcı seçimin işe yarayıp yaramadığını göremiyor. Alttaki buton kaç sonuç kaldığını söylüyor                                              |
| İstasyona dokunma       | Kart YERİNDE genişliyor, ayrı ekrana gitmiyor                | Kullanıcı listedeki yerini kaybetmiyor, iki istasyonu arka arkaya açıp karşılaştırabiliyor. Aynı anda tek kart açık; genişlemiş kartta "Detay ve puanlar" butonu Faz 6'nın detay ekranına götürüyor |
| Filtre seçenekleri      | İl/ilçe listesi **veriden türetiliyor**, sabit liste yok     | Listede olmayan bir il gösterilmiyor; "seçtim ama sonuç yok" durumu baştan imkânsız. Tek il varsa filtre hiç çizilmiyor                                                                             |
| Fiyata göre sıralama    | Serbest metinden sayı çıkarmayı dener, çıkaramazsa sona atar | `Station.price` yapılandırılmış değil. Hiçbir istasyonda fiyat yoksa ekran bunu açıkça söylüyor, sessizce hiçbir şey yapmıyor                                                                       |
| Bilinmeyen değerler     | Hangi yönde sıralanırsa sıralansın **sona** gider            | "Bilinmiyor"u en ucuz ya da en yakın gibi göstermek yanıltıcı olurdu                                                                                                                                |

### Faz 5'te kurulan bileşenler

| Bileşen           | Not                                                                                                                                 |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `SearchField`     | Arama kutusu. `Input` etiketi hep gösterdiği için ayrı; karşılığı `accessibilityLabel`                                              |
| `Sheet`           | Alttan açılan panel. React Native'in kendi `Modal`'ı — sürüklenebilir panel için gereken üç native paket filtre paneline değmiyordu |
| `OptionRow`       | Tek seçimli satır (sıralama panelinde). Çipe sığmayan uzun etiketler için                                                           |
| `StationListItem` | Genişleyebilir istasyon kartı. **Faz 8 bunu yeniden kullanacak**                                                                    |
| `ChipSelect`      | `labels` desteği eklendi: değer `'distance'`, ekranda "Mesafeye göre"                                                               |

### Mirza'ya: TomTom il/ilçe eşlemesi düzeltildi

`src/services/providers/tomtom.ts` senin dosyan ama Faz 5'i tamamen kilitlediği
için düzelttim; ayrı ve tek amaçlı bir commit.

TomTom'un Türkiye verisinde alan adları sezgisel değil. Canlı API ile
doğrulandı (Bodrum, Çeşme, Gebze):

| Alan                 | Gerçekte ne                             | Eski eşleme                  |
| -------------------- | --------------------------------------- | ---------------------------- |
| `municipality`       | **İl** ("Istanbul", "Mugla", "Kocaeli") | `town` olarak alınıyordu     |
| `localName`          | **İlçe** ("Fatih", "Bodrum", "Gebze")   | hiç okunmuyordu              |
| `countrySubdivision` | Türkiye'de **her zaman boş**            | `province` olarak alınıyordu |

Sonuç: her istasyonun ili boş, ilçesi "Istanbul" oluyordu — il/ilçe filtresi
çizilmiyordu bile. OCM sağlayıcısının eşlemesi doğruydu, ona dokunmadım.

**Kalan veri sorunu (senin tarafın):** TomTom il adlarını Türkçe karaktersiz
veriyor ("Istanbul", "Mugla", "Izmir") ama ilçelerde veriyor ("Çeşme",
"Beyoğlu"). Tutarsız. Düzeltmek istersen sağlayıcı sınırında bir eşleme
gerekir; ekranda şimdilik geldiği gibi gösteriliyor.

---

## Alınan Kararlar — Faz 8 arayüzü (rota üzerindeki istasyonlar, Selim)

| Konu                | Karar                                                                | Gerekçe                                                                                                                                                                     |
| ------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Harita ve liste     | Aynı ekranda **sekme** ile geçiş                                     | Roadmap ikisini de istiyor. Aynı anda göstermek ikisini de dar bırakırdı; sekme her ikisine de tam yükseklik veriyor                                                        |
| Varsayılan sıralama | **Yol boyunca** (`progressMeters`)                                   | Sürücü istasyonları karşılaşacağı sırayla görmeli. Kuş uçuşu yakınlığa göre sıralamak 100 km ilerideki istasyonu hemen yanındakinin üstüne çıkarırdı                        |
| Mesafe anlamı       | Rota ekranında **sapma**, liste ekranında kuş uçuşu uzaklık          | İkisi farklı şeyler. `StationListItem` artık `distanceKind` alıyor: `detour` ise `+300 m` yazıyor ve ayrıntıda "Rotadan sapma" diyor                                        |
| Filtreler           | Arama + sıralama + şarj tipi + en düşük güç, tek panelde             | Faz 5'te sıralama ve filtre ayrı panellerdeydi; burada tek panel yetti, çünkü seçenek sayısı az. İl/ilçe filtresi yok: rota zaten illeri kesiyor, koridorda anlamı kalmıyor |
| Yeniden kullanım    | `StationListItem`, `SearchField`, `Sheet`, `ChipSelect`, `OptionRow` | Roadmap "Faz 5'teki liste bileşenini yeniden kullanarak" diyor; yeni yazılan tek şey `RouteStationList` kabuğu                                                              |
| Harita pinleri      | Turuncu DC, teal AC — uygulamanın geri kalanıyla aynı                | Pine dokununca açılan baloncuktan detay ekranına gidiliyor                                                                                                                  |

### Faz 8 doğrulaması (2026-09-06, simülatör, gerçek API'ler)

Sultanahmet → Sakarya Üniversitesi Serdivan Kapısı (149 km): koridorda **214
istasyon** bulundu, haritada pin olarak çizildi, listede yol boyunca sıralandı
(Fatih → Üsküdar → ... → Sakarya). Sapma mesafeleri `+164 m`, `+156 m`,
`+57 m` biçiminde göründü. DC + 150 kW+ filtresi 214'ü **61**'e düşürdü.

---

## Alınan Kararlar — Faz 7 arayüzü (rota seçimi, Selim)

| Konu              | Karar                                                  | Gerekçe                                                                                                                                                                   |
| ----------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ekran sayısı      | Arama, harita ve alternatifler **tek ekranda**         | Ayrı bir seçim ekranı "varışı değiştir" işlemini geri tuşuna bağlardı. Kullanıcı yazıp sonucu aynı yerde görüyor. Gereksizleşen `RouteSelect` ekranı ve rotası kaldırıldı |
| Arama sonuçları   | Haritanın **yerine** geçiyor, altına değil             | İkisi aynı anda görünseydi ekran ikiye bölünür, ikisi de dar kalırdı                                                                                                      |
| Arama sıklığı     | 350 ms geciktirme + kuşak sayacı                       | Her harfte istek TomTom kotasını yakardı; kuşak sayacı geç dönen eski cevabın yeninin üstüne yazmasını engelliyor                                                         |
| Rota renkleri     | Seçili koyu mürekkep + kalın, diğerleri soluk + ince   | Roadmap "farklı renklerle" diyor ama çok renk turuncunun anlamını (DC / yüksek gerilim, Faz 1) sulandırırdı. Ayrımı kalınlık ve ton taşıyor                               |
| Seçim yolu        | Hem kart hem haritadaki çizgi tıklanabilir             | Kullanıcı haritaya bakarken karta inmek zorunda kalmasın                                                                                                                  |
| Seçim sonrası     | Harita seçili rotaya sığdırılıyor (`fitToCoordinates`) | Alternatife dokununca hangi yolu seçtiği görünmeli                                                                                                                        |
| Tek alternatif    | Ekran bunu açıkça söylüyor                             | Google alternatif garanti etmiyor; sessizce tek kart göstermek "diğerleri nerede" sorusunu doğururdu                                                                      |
| Başlangıç noktası | Sabit: kullanıcının konumu                             | Roadmap varsayılan olarak bunu istiyor. Farklı başlangıç seçimi ileriki bir iş                                                                                            |

### Faz 7 doğrulaması (2026-09-06, gerçek API'lerle)

Mirza'nın servisi yazılmış ama anahtarsız denenememişti. Anahtar girilince
önce `curl` ile doğrulandı: Routes API 200 dönüyor, Sultanahmet–Sakarya için
iki alternatif veriyor. Sonra simülatörde uçtan uca: "sakarya universitesi"
araması gerçek sonuçlar döndürdü (yakınlığa göre sıralı), Serdivan Kapısı
seçilince 149 km / 1 sa 57 dk ve 143 km / 2 sa 1 dk alternatifleri çıktı,
karta dokununca çizgi ve harita çerçevesi değişti.

---

## Alınan Kararlar — Faz 9 arayüzü: çekmece + arama (Selim)

**Neden:** İlk denemede yakındaki istasyonlar haritanın altında yatay
kaydırmalı bir şeritte gösteriliyordu. Kullanıcı bunun yerine yüklediği bir
Google Maps ekran görüntüsüne benzer bir tasarım istedi: sürüklenerek
açılıp kapanan bir alt çekmece + üstte bir arama çubuğu, aranan istasyona
rota oluşturulabilsin.

| Konu                    | Karar                                                                                                                            | Gerekçe                                                                                                                                                                                                                                                                                                 |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Çekmece uygulaması      | RN'in kendi `Animated` + `PanResponder`'ı, yeni bir kütüphane değil                                                              | `@gorhom/bottom-sheet` + `react-native-reanimated` + `react-native-gesture-handler` üçü de native paket — her biri `pod install` + tam Xcode derlemesi istiyor (bu projede 5-10 dk). İki durak (açık/kapalı) arasında sürüklenen tek panel için `PanResponder`+`Animated` yeterli, JS tarafında kalıyor |
| Çekmece içeriği         | `StationListItem` (StationsScreen'deki aynı bileşen), tam liste                                                                  | Ayrı bir "yakın istasyon kartı" bileşeni yazmak yerine zaten var olanı kullandık; kullanıcı listede aynı davranışı (kartı genişletme, "Detay ve puanlar") görüyor. Artık 5 ile sınırlı değil, `useLiveLocation`'ın döndürdüğü tüm istasyonlar listeleniyor                                              |
| Çekmece açma/kapama     | Hem sürükleme hem tutamaca dokunma                                                                                               | Sürüklemeyi hassas bulan/beceremeyen kullanıcı için dokunma ikinci bir yol. Sürükleme yalnızca tutamaç şeridine bağlı, gövdeye değil — yoksa listeyi kaydırmakla çekmeceyi sürüklemek karışırdı                                                                                                         |
| Arama kapsamı           | Yalnızca **zaten elde olan** istasyonlar (harita çerçevesi + yakındakiler) arasında isim eşleşmesi                               | Türkiye çapında tüm istasyonlar arasında arama TomTom'da isim bazlı bir uç nokta ister — bu henüz yok. Kapsam dürüstçe sınırlı tutuldu, olmayan bir yetenek taklit edilmedi                                                                                                                             |
| Arama sonucu → seçim    | Dokununca harita o istasyona gidip pin kartını açıyor (`istasyonSec`)                                                            | Pin'e dokunma, çekmeceden seçme ve arama sonucundan seçme AYNI davranışa çıkıyor — tek bir seçim yolu, üç giriş noktası                                                                                                                                                                                 |
| Rota oluşturma          | Pin kartına "Rota oluştur" butonu eklendi; istasyonu `PlaceResult`'a çevirip Rota sekmesine `destination` parametresiyle gidiyor | `RouteScreen` zaten bir `PlaceResult` alıp arama+rota hesaplama akışını (`varisSec`) çalıştırıyordu; aynı akış tekrar kullanıldı, ikinci bir arama akışı yazılmadı. `TabParamList.Route`'a `destination?: PlaceResult` eklendi (bkz. `navigation/types.ts`)                                             |
| Alt hap'ler ile çakışma | "İstasyonları görmek için yakınlaş" / "yükleniyor" / hata hapları artık yalnızca `nearestStations` boşken gösteriliyor           | Hem onlar hem çekmece ekranın altında duruyor; ikisi aynı anda görünseydi üst üste binerlerdi                                                                                                                                                                                                           |

### React Compiler ve `PanResponder`

Expo 57 ile gelen ESLint yapılandırması artık React Compiler'ın
`react-hooks/refs` kuralını da içeriyor: bir ref'in `.current`'ının render
sırasında (hatta yalnızca bir kez, `useRef(...).current` ile) okunmasını
hataya düşürüyor. `translateY` (Animated.Value) için bu kolay çözüldü:
`useRef(...).current` yerine `useState(() => ...)` (tembel başlatıcı,
`setState` hiç çağrılmıyor). `PanResponder.create`e verilen kapanışların
içindeki `baslangicRef`/`sonBildirilenRef` içinse kural aşırı temkinli
davranıyor — bu tam olarak RN dokümantasyonundaki standart `PanResponder`
kullanım deseni, kapanışlar yalnızca gerçek dokunma olaylarında (render'dan
çok sonra) çalışıyor. Orada kural [`BottomDrawer.tsx`](src/components/BottomDrawer.tsx)
içinde açıklamalı bir `eslint-disable-next-line` ile kapatıldı.

### Doğrulama

`typecheck`, `lint`, `format:check` temiz geçti. Simülatörde arama çubuğu
ve çekmece doğru veriyle (çekmecede "N istasyon yakında" canlı sayı)
göründüğü ekran görüntüsüyle doğrulandı. Sürükleme/dokunma ve arama seçimi
gibi etkileşimli kısımlar bu oturumda simülatörün dokunma girişi
ileten aracı bir sorun nedeniyle uçtan uca denenemedi (HOME tuşu gibi donanım
tuşları çalışıyor, ama ekran dokunuşları uygulamaya ulaşmıyordu) — bu bir
kod sorunu değil, o oturuma özgü bir araç sorunuydu. Bir sonraki oturumda
elle doğrulanmalı: çekmeceyi sürükleyip açma/kapama, arama sonucuna
dokununca haritanın oraya gidip kartın açılması, "Rota oluştur"un Rota
sekmesine doğru varışla geçmesi.

---

## Alınan Kararlar — Faz 5 yeniden yapılanma: Türkiye çapında il/ilçe (Selim)

**Neden:** Faz 5'in ilk hâlinde il/ilçe filtresi **veriden türetiliyordu** —
yalnızca yakındaki ~500 istasyonda hangi il/ilçe varsa çip olarak o
çıkıyordu. Kullanıcı isteği farklıydı: Türkiye'nin **herhangi bir** ilini/
ilçesini seçip oranın istasyonlarını görebilmek, kendi konumundan bağımsız.

| Konu                          | Karar                                                                                                                       | Gerekçe                                                                                                                                                                                                                                                                                      |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| İl/ilçe verisi                | `src/data/turkeyProvinces.ts` — statik, 81 il + 973 ilçe + il merkezi koordinatı                                            | turkiyeapi.dev'den çekildi (2026-09-07), doğru Türkçe alfabetik sırayla (I/İ ayrımı: Iğdır/Isparta → İstanbul/İzmir). Ağ çağrısı yok, uygulamayla gömülü                                                                                                                                     |
| Seçici tasarımı               | İki aşamalı tek panel: il listesi (harf gruplu `SectionList`) → ile basınca aynı panelde ilçe listesi açılıyor, çoklu seçim | Ayrı ekranlara bölünseydi "ili değiştir" işlemi geri tuşuna bağlı kalırdı. Boş ilçe seçimi = ilin tamamı — "önce hepsi sonra daralt" daha az dokunuş                                                                                                                                         |
| Bölge seçiliyken veri kaynağı | `useStations`'a `null` veriliyor, `useProvinceStations` (geçici) devreye giriyor                                            | İki kaynağı aynı anda çalıştırmak boşuna TomTom isteği demekti; kullanıcı zaten başka bir bölgeyi görüntülüyor                                                                                                                                                                               |
| İl karşılaştırması            | Normalize edilmiş (`normalize()`, aynı ekranın arama fonksiyonu)                                                            | TomTom bazı il adlarını Türkçe karaktersiz veriyor ("Istanbul"); ham karşılaştırma neredeyse hiçbir eşleşme bulamazdı                                                                                                                                                                        |
| Mesafe anlamı                 | `StationListItem`'a `distanceKind` eklendi (`straight` / `detour`, Faz 8'de zaten vardı)                                    | Bölge taramasında gösterilen "uzaklık" kullanıcının GERÇEK konumuna kuş uçuşu — rotadaki "sapma"dan farklı, karıştırılmamalı                                                                                                                                                                 |
| `Sheet` bileşeni              | `scrollable` prop eklendi (varsayılan `true`)                                                                               | `SectionList` kendi `VirtualizedList`'ini taşıyor; React Native bunu düz bir `ScrollView` içine sarmaya izin vermiyor (konsolda gerçek uyarı çıktı — "VirtualizedLists should never be nested"). `false` verilince Sheet kendi `ScrollView`'ını atlıyor, içerik kendi kaydırmasını yönetiyor |
| Bar buton etiketi             | Sayı ayrı bir rozete değil, etiketin içine gömülüyor: `"Adana (2)"`                                                         | Üç butonlu dar sütunda rozet + ikon + il adı birlikte "Adana"yı tek harfe kırpıyordu (`"A… 2"`). Metne gömmek aynı bilgiyi daha az yer harcayarak veriyor — hâlâ kırpılabiliyor (`"Adana…"`) ama artık okunaklı                                                                              |

### Geçici katman: `src/gecici/regionSearch.ts` — SİLİNECEK

Mevcut `searchStations`'ın `MAX_SEARCH_RADIUS_M` (25 km) sınırı bir ili
kapsamıyor (bazıları 200+ km). Bu yüzden **il merkezinden 25 km'lik bir
arama** yapılıyor — kapsama tam değil, küçük iller için makul, büyük iller
için eksik. Mirza için üç çözüm seçeneği dosyanın başında yazılı:

A) `searchStations`'a bölge modu: il merkezini Faz 8'in `searchQuadrants`ı
gibi ızgaraya böl (il boyutuna göre uyarlamalı).
B) TomTom'un idari bölge sınırı sorgusu (varsa) — nokta+yarıçap yerine
il/ilçe adını doğrudan vermek.
C) İl bazlı önbellek/toplu indirme — büyük illeri arka planda bir kez tara.

Üçünün de kota etkisi farklı; kararı ve bütçe hesabını Mirza yapmalı.

`useProvinceStations` hook'u Faz 6/8'deki "loading sonsuza kadar açık kalma"
hatasına düşmesin diye ayrı bir `sonuclananIl` (settled) izleyicisi kullanıyor
— yalnızca `snapshot`a bakılsaydı, istek başarısız olduğunda `snapshot` hiç
yazılmayacağı için `loading` sonsuza kadar `true` kalırdı. Mirza'nın Faz 10
gözden geçirmesinde aynı sınıf hatayı üç hook'ta bağımsız olarak bulup
düzeltmesi bu deseni doğruladı.

### Doğrulama (2026-09-07, simülatör, gerçek TomTom verisi)

Adana seçildi, Çukurova + Karaisalı ilçeleri işaretlendi: 154 il-geneli
sonuçtan **39**'u süzüldü, hepsi doğru "Adana · Çukurova" etiketiyle geldi,
uzaklıklar gerçek konumdan (İstanbul → Adana, ~686 km) hesaplandı. "Temizle"
yakın-konum görünümüne (500 istasyon) doğru döndü. Panel yeniden açılınca
önceki seçim (il + ilçeler) doğru hatırlandı.

---

## Alınan Kararlar — Faz 6 arayüzü (detay + puanlama, Selim)

| Konu                | Karar                                                | Gerekçe                                                                                                                                                                                                                                     |
| ------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Detaya ne taşınıyor | Kimlik değil, **`Station` nesnesinin kendisi**       | Detaya gidilen her yerde (harita pini, liste kartı) nesne zaten elde. Kimlik geçirip ekranda yeniden çekmek hem gereksiz bir TomTom isteği hem de bir yükleme durumu demekti. `Station` düz veri, navigasyon parametresi olarak taşınabilir |
| Harita önizlemesi   | Küçük, **dokunma kapalı** `MapView`                  | Burada harita gezilmiyor, "neresi" sorusu cevaplanıyor. Kaydırma açık kalsaydı sayfa kaydırmasıyla çakışırdı. Anahtar yoksa hiç çizilmiyor (Faz 3'teki çökme koruması)                                                                      |
| Yol tarifi          | Cihazın kendi harita uygulamasına yönlendiriyor      | Uygulama içi rota Faz 7'de gelecek; o zamana kadar kullanıcıyı çıkmaza sokmamak için dışarı çıkıyoruz                                                                                                                                       |
| Yıldız rengi        | Mürekkep (`colors.ink`), **turuncu değil**           | Turuncu bu uygulamada "DC / yüksek gerilim" demek (Faz 1 kararı). Yıldızda kullanmak o anlamı sulandırırdı                                                                                                                                  |
| Ortalama gösterimi  | Yarım yıldız çiziliyor (4,3 → dört dolu, biri yarım) | Girişte yarım yıldız yok; kullanıcı tam sayı veriyor                                                                                                                                                                                        |
| Misafir kullanıcı   | Puan veremiyor, açıklama görüyor                     | Misafirin profili yok; anonim puanlar hem kimliksiz hem istismara açık. `useAuth().isGuest` ile ayrılıyor                                                                                                                                   |
| Yorum listesi       | Yalnızca **yorumu olan** puanlar listeleniyor        | Yorumsuz puan ortalamaya giriyor ama listede boş satır olarak görünmesinin anlamı yok                                                                                                                                                       |
| Kendi puanın        | Listeden ayrı, üstte, düzenle/sil butonlarıyla       | Kullanıcı kendi yorumunu başkalarınınkiler arasında aramamalı                                                                                                                                                                               |

### Faz 6 puanlama sözleşmesi (Mirza'ya)

Ekranlar `src/gecici/ratingsSozlesme.ts` içindeki imzaya göre yazıldı; Faz
2'de aynı yöntem işe yaramıştı. İmza **senin hook düzenine** göre kuruldu:
hata fırlatmıyor, `error` alanına yazıyor, eylemler `Promise<boolean>`
dönüyor (`useVehicles` gibi).

```ts
useStationRatings(stationId: string): {
  summary: { average: number | null; count: number };
  ratings: StationRating[];      // yorumu olanlar, yeniden eskiye
  myRating: StationRating | null;
  loading: boolean;
  error: string | null;
  busy: boolean;
  submitRating(score: number, comment: string | null): Promise<boolean>;
  removeRating(): Promise<boolean>;
  clearError(): void;
}
```

**Üç adım:** tipleri `src/types/`'a taşı → hook'u `src/hooks/` altına yaz →
ekrandaki `@/gecici/...` import'unu `@/hooks` yap ve `src/gecici/`'yi sil.

**Karar vermen gereken iki nokta:**

1. **`authorName` puan belgesine kopyalanmalı.** Firestore'da JOIN yok;
   yorumun yanında ad göstermek için adın belgeye yazılması gerekiyor.
   Kullanıcı adını sonradan değiştirirse eski yorumlarda eski ad kalır —
   alternatifi her yorum için ayrı bir profil okuması.
2. **Kullanıcı başına istasyon başına tek puan.** Ekran bunu varsayıyor
   (`myRating` tekil, "Güncelle" var). Belge kimliğini `"{stationId}:{uid}"`
   yaparsan kural katmanı da bunu zorlar.

### Eksik alan: adres

Roadmap detay ekranında **adres** istiyor ama `Station` tipinde adres alanı
yok. TomTom `address.freeformAddress`, OCM `AddressInfo.AddressLine1`
veriyor; ikisi de şu an okunmuyor. `Station`'a `address: string | null`
eklersen ekran gösterir — tek satırlık iş, ama `src/types/` senin.

Şimdilik il · ilçe gösteriliyor.

---

## Sahiplik — kim neye dokunuyor

Görev bölüşümündeki katman kuralı geçerli. Roadmap'in klasör listesinde
olmayan, sonradan doğan dosyalar:

| Dosya                                                                                                                                                       | Kim kurdu          | Kim sahiplenecek | Not                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/config/env.ts`                                                                                                                                         | Selim (Faz 0)      | **Mirza**        | Görev bölüşümünde "API key yönetimi" Mirza'da, ama roadmap'te Faz 0 adımı olduğu için kurulumla birlikte yazıldı. **Mirza: Faz 2'de Firebase'i bağlarken bunu ikinci kez yazma, var olanı kullan/genişlet.**                                                                                                                                                                                                                                                                                         |
| `app.config.ts`                                                                                                                                             | Selim (Faz 0)      | Ortak            | Yeni bir native anahtar gerektiğinde (ör. Faz 3 harita) buraya eklenir                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `.env.example`                                                                                                                                              | Selim (Faz 0)      | Ortak            | Yeni anahtar ekleyen, örneği de günceller                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/theme/`                                                                                                                                                | Selim (Faz 1)      | **Selim**        | Renk/tipografi/boşluk belirteçleri. Bileşen değil, o yüzden `src/components/` altına konmadı. UI katmanı olduğu için Selim'de. **Ekran dosyalarına doğrudan hex renk yazılmaz**, renk buradan gelir.                                                                                                                                                                                                                                                                                                 |
| `src/utils/`                                                                                                                                                | Selim (Faz 5)      | **Selim**        | Saf hesaplama yardımcıları (şimdilik sadece `geo.ts`: iki nokta arası mesafe ve Türkçe biçimleme). I/O yok, bu yüzden `src/services/` değil. Faz 8'de rota mesafesi gerekirse Mirza bunu temel alabilir.                                                                                                                                                                                                                                                                                             |
| `src/gecici/`                                                                                                                                               | Selim (Faz 6)      | **Silindi**      | Puanlama sözleşmesi + bellekte çalışan sahte katman. Mirza'nın `useStationRatings` hook'u gelince (2026-09-07) silindi.                                                                                                                                                                                                                                                                                                                                                                              |
| `src/gecici/regionSearch.ts`                                                                                                                                | Selim (Faz 5)      | **SİLİNECEK**    | İl/ilçe bölge araması sözleşmesi. `src/gecici/` klasörü aynı isimle yeniden doğdu — geçici katmanın kalıcı bir yeri değil, "şu an gerçek servis yok" durumunun adı. Mirza'nın gerçek bölge araması gelince silinecek. Üç çözüm seçeneği dosyanın başında yazılı.                                                                                                                                                                                                                                     |
| `src/data/`                                                                                                                                                 | Selim (Faz 5)      | **Selim**        | Statik referans veri + saf coğrafi yardımcılar. `turkeyProvinces.ts` (81 il + ilçe + boundingBox), `vehicleCatalog.ts` (Mirza ekledi). `provinceForPoint`/`provincesForBounds`/`provincesForPolyline` de burada — I/O yok, hem uygulama hem `scripts/` kullanıyor. `src/services/` (çalışma zamanı istekleri) ile karıştırılmasın.                                                                                                                                                                   |
| `src/gecici/useLocation.ts`                                                                                                                                 | Selim (Faz 3)      | **Silindi**      | Mirza'nın hook'u gelene kadar harita ekranını ayakta tutan geçici katmandı. 2026-09-05'te `src/services/location.ts` + `src/hooks/useLocation.ts` ile değiştirilip kaldırıldı.                                                                                                                                                                                                                                                                                                                       |
| `firestore.rules`                                                                                                                                           | Mirza (Faz 2)      | **Mirza**        | Firestore güvenlik kuralları. Kod değil ama davranışı belirliyor: istemci doğrudan veritabanına yazdığı için "kim neyi yazabilir" sorusunun tek cevabı burası. Yeni koleksiyon ekleyen, kuralını da ekler ve Firebase Console → Firestore → Rules'a yapıştırır.                                                                                                                                                                                                                                      |
| `src/gecici/`                                                                                                                                               | Selim (Faz 2)      | **Silindi**      | Mirza'nın hook'ları gelene kadar ekranları ayakta tutan geçici sahte katmandı. 2026-09-04'te gerçek hook'lara bağlanıp kaldırıldı; hikâyesi yukarıda "Faz 2 nasıl bağlandı" bölümünde.                                                                                                                                                                                                                                                                                                               |
| `src/components/StationPin.tsx`                                                                                                                             | Mirza (2026-09-07) | **Selim**        | Haritadaki istasyon pin'i (damla + şimşek). Katman kuralına göre `src/components/` Selim'in, ama pin Mirza'nın harita işi sırasında doğdu: Harita ve Rota ekranları aynı pin'i çiziyordu, ikisinde de kopyalamamak için ortak bileşene çıkarıldı. Aynı iş sırasında Mirza `MapScreen.tsx` + `RouteScreen.tsx` dosyalarına da girdi (arama filtreleri, pin, çekmece yüksekliği) — Mirza'ya sözlü olarak verildi, UI sahipliği Selim'de kalıyor.                                                       |
| `src/components/Button.tsx`                                                                                                                                 | Selim              | **Selim**        | Mirza tek satırlık bir düzeltme yaptı (2026-09-15): `label` stiline `textAlign: 'center'` eklendi — iki satıra sarılan etiketler ("Kullanıcıyı engelle") ortalanmıyor, ikinci satır sola yaslı kayık görünüyordu. Gerçek cihazda görüldü (şikâyet/engelleme akışı fiziksel cihazda test edilirken). Sahiplik Selim'de kalıyor, bu tek satırlık stil düzeltmesi istisna.                                                                                                                              |
| `src/screens/StationDetailScreen.tsx` (satır içi)                                                                                                           | Selim              | **Selim**        | Mirza, kullanıcının sözlü isteğiyle (2026-09-15) "Kullanıcıyı engelle" butonuna "Hesabı sil" (SettingsScreen) ile aynı yıkıcı-eylem deseni uygulandı: `variant="secondary"` + kırmızı çerçeve (`colors.danger`). Tek buton/tek stil değişikliği, sahiplik Selim'de kalıyor.                                                                                                                                                                                                                          |
| `src/screens/home/HomeScreen.tsx` (satır içi), `src/screens/home/MapChrome.tsx`, `src/screens/home/panels/HomePanel.tsx`                                    | Selim              | **Selim**        | Uygulama denetimi 2026-09-28 Paket 1 (N16 kök nedeni + çevrimdışı durumlar): Mirza durum çipine dokunulabilir "tekrar dene" (`MapChrome`'a `MapStatus.onPress`, `PressableScale`) ve alt sayfaya "Bağlantı bekleniyor…" satırı (`HomePanel`, `konumBekleniyorMu`yla aynı desen) ekledi — asıl düzeltme `stationStore`/`useLiveLocation`'da (Mirza'nın katmanı), bu üçü onun tek satırlık arayüz yansıması. Sahiplik Selim'de kalıyor. Ayrıntı: `docs/uygulama-denetimi-2026-09-28.md` §4.            |
| `src/components/BackButton.tsx`, `src/components/MapControlStack.tsx`                                                                                       | Selim              | **Selim**        | Uygulama denetimi 2026-09-28 Paket 2 (gece sürüşü, D3): ikisine de `koyu?: boolean` eklendi — `GlassSurface`'e geçiyor (zaten iki platformda da destekliyor, yalnız bu iki bileşen bağlamıyordu) ve ikon rengini `koyu`ysa `colors.onInk` yapıyor. `NavScreen` (Mirza'nın katmanı, Spec 2B Track B) `koyu={gece}` ile çağırıyor; diğer çağıranlar (`HomeScreen`/`MapChrome`) prop'u hiç vermiyor, davranış değişmedi. Sahiplik Selim'de kalıyor. Ayrıntı: `docs/uygulama-denetimi-2026-09-28.md` §4. |
| `KlavyeBitti`, `Input`, `ListInputRow`, `VehicleFormScreen`, `SettingsScreen`, `RateStationScreen`                                                          | Selim              | **Selim**        | 2026-09-30 klavye düzeltmesi: iOS sayı klavyesinde "bitti" tuşu yok, formSheet'te `KeyboardAvoidingView` yanlış ölçüyordu. Mirza (kullanıcının telefonda gördüğü hata üzerine) ortak `KlavyeBitti` çubuğunu ve üç form ekranında `automaticallyAdjustKeyboardInsets`/`keyboardDismissMode` eklerini yaptı. Sahiplik Selim'de kalıyor. Ayrıntı: "2026-09-30 — Klavye kapatılamıyordu".                                                                                                                |
| `DirectionsPanel`, `useRoutePlanner`, `SortableRows`+`index`, `Icon`, `utils/{reorder,routeOrder}` (yeni)                                                   | Selim / Mirza      | **Selim**        | 2026-09-30 durak sıralama + cila: Mirza (kullanıcı isteğiyle) yol tarifine sürükle-bırak sıralamayı (`SortableRows`), `moveWaypoint(from, to)`'yu ve saf `reorderRouteChain`/`moveItem`'i ekledi; `swap` durakları ters çeviriyor; çipler rota kartlarının altına alındı. Sahiplik Selim'de kalıyor. Ayrıntı: "2026-09-30 — Yol tarifinde durakları sıralama".                                                                                                                                       |
| `SheetHeader`, `MapSheet`, `SheetContext`, `theme`, 4 panel (`Category/StationList/RouteStations/Directions`)                                               | Selim / Mirza      | **Selim**        | 2026-09-30 kapalı çekmece başlığı: Mirza (kullanıcı ekran görüntüsüyle bildirdi) `SheetHeader`'ı basamağa göre kompakt yaptı (+ `compactSubtitle` özeti, 4 panel besliyor), `MapSheet` bağlam sağlıyor, `SheetContext` yeni `sheet.collapsedBodyHeight` tokenını kullanıyor. Sahiplik Selim'de kalıyor, Selim'e haber verilmeli. Ayrıntı: "2026-09-30 — Kapalı çekmecede başlık".                                                                                                                    |
| `SheetHeader`, `SectionHeader`, `Sheet`, `theme` (tipografi tokenları)                                                                                      | Selim / Mirza      | **Selim**        | 2026-10-01 başlık tipografisi: Mirza (kullanıcı "34 pt kalın başlıklar kaba duruyor" dedi) sayfa başlığını `sheetTitle`'a (28/34, 600), bölüm ve kapalı çekmece başlığını `sectionTitle`'a (20/25, 600) aldı; `title2` 700→600; Sheet.tsx modal başlığı da `sheetTitle`. Sahiplik Selim'de kalıyor, Selim'e haber verilmeli. Ayrıntı: "2026-10-01 — Başlık tipografisi".                                                                                                                             |
| `HaritaPini`, `ilkCizimIzleme`, `RouteLayer`, `NavScreen`                                                                                                   | Selim / Mirza      | **Selim**        | 2026-10-01 iOS performans: Mirza (kullanıcı "donmalar, kasmalar" dedi) `useIlkCizimIzleme`'yi iOS'ta da açık başlayıp kapanır yaptı, süre balonu ve NavScreen küme pin anahtarlarına eksik girdileri ekledi. Selim'e haber verilmeli. Ayrıntı: "2026-10-01 — iOS performans".                                                                                                                                                                                                                        |
| `RouteStopPin` (yeni), `RouteLayer`, `components/index`                                                                                                     | Selim / Mirza      | **Selim**        | 2026-10-05 durak pini: Mirza (kullanıcı "eklediğimiz durak belli olsun" dedi) yol tarifi haritasına sıra numaralı durak pini ekledi. Selim'e haber verilmeli. Ayrıntı: "2026-10-05 — Yol tarifinde durak pini".                                                                                                                                                                                                                                                                                      |
| `utils/geo`, `utils/navGuide` (sürüş kamerası yönü)                                                                                                         | Selim / Mirza      | **Selim**        | 2026-10-05 sürüş kamerası: Mirza (kullanıcı "kamerayı gidilecek yöne ayarla" dedi) `bearingDegrees`, `routeHeadingAhead` ve `approachHeading`'i ekledi; asıl iş `useNavGuide`/`NavScreen` (Mirza'nın katmanı). Selim'e haber verilmeli. Ayrıntı: "2026-10-05 — Sürüş kamerası".                                                                                                                                                                                                                      |
| `HomeScreen`, `RouteLayer`, `koridorPinleri` (yeni)                                                                                                         | Selim / Mirza      | **Selim**        | 2026-10-05 Android turu: Mirza, sürüşten dönünce kaybolan rota katmanı için `HomeScreen`'de geçiş bitince (`transitionEnd`) yeniden kurma ve durak altındaki istasyon pinini gizleyen süzgeci (`RouteLayer`, saf `koridorPinleri`) ekledi. Selim'e haber verilmeli. Ayrıntı: "2026-10-05 — Android turu".                                                                                                                                                                                            |
| `AcilisAnimasyonu`, `acilisPlani` (yeni, `src/components/`)                                                                                                 | Selim / Mirza      | **Selim**        | 2026-10-05 açılış animasyonu: Mirza (kullanıcı "açılışta pin dolsun, animasyonlu açılsın" dedi) arayüz katmanına iki yeni dosya ekledi; `App.tsx` kökü onları kullanıyor. Selim'e haber verilmeli. Ayrıntı: "2026-10-05 — Açılış animasyonu".                                                                                                                                                                                                                                                        |
| `NavScreen`, `CategoryPanel`, `ProvincePicker`, `MapModesScreen`, `src/services/{http,routing}`, `plugins/withAndroidTurkishLocale` (yeni), `app.config.ts` | Selim / Mirza      | **Mirza**        | 2026-10-07 Android son kontrol: Selim (kullanıcı "yayından önce son kontrol" dedi) bulduğu hataları düzeltti — sürüş kamerası, varış kartı, kategori sırası, ilçe satırı, dipnot, rota yeniden denemesi, Android dili. Limiti dolunca kalanı Mirza'ya devretti. Ayrıntı: "2026-10-07 — Android son kontrol" ve `docs/mirza-devir-notu-2026-10-07.md`.                                                                                                                                                |
| `RouteLayer`, `sureBalonuKonumu` (yeni, `src/screens/home/map/`)                                                                                            | Selim / Mirza      | **Selim**        | 2026-10-07 H1: Mirza (Android son kontrol devri) süre balonunun durak pininin üstüne binmesini düzeltti; konum seçimi saf fonksiyona çıkarıldı. Selim'e haber verilmeli. Ayrıntı: "2026-10-07 — Süre balonu durak pininin üstüne biniyordu".                                                                                                                                                                                                                                                         |
| `StationListPanel`, `MapChrome`, `Chip` (`src/screens/`, `src/components/`)                                                                                 | Selim / Mirza      | **Selim**        | 2026-10-07 H2: Mirza (Android son kontrol devri) İstasyonlar panelindeki "Filtrele" çipine açık filtre sayısını ve boş listede "Filtreleri temizle"yi ekledi; `Chip`'e isteğe bağlı `style`, `MapChrome`'da kural paylaşımı. Store tarafı (`aktifFiltreSayisi`, `clearFilters`) kendi katmanında. Selim'e haber verilmeli. Ayrıntı: "2026-10-07 — Filtrele çipi".                                                                                                                                    |
| `SearchResultRow`, `StationListPanel`, `stationListSort` (`src/screens/home/panels/`, `src/utils/`)                                                         | Selim / Mirza      | **Selim**        | 2026-10-07 H3: Mirza (Android son kontrol devri) fiyata göre sıralamayı operatör tarifesine bağladı; satıra isteğe bağlı fiyat metni, listeye alt not, sıralamada eşitlik kırıcı. Selim'e haber verilmeli. Ayrıntı: "2026-10-07 — Fiyata göre sıralama".                                                                                                                                                                                                                                             |
| `mapStyle` (`src/theme/`), `HomeMap`, `NavScreen`, `plugins/withAndroidLightTheme` (yeni), `app.config.ts`                                                  | Selim / Mirza      | **Selim**        | 2026-10-08 H4: Mirza (Android son kontrol devri) sistem koyuyken harita ve uyarı kutusunun koyuya dönmesini düzeltti; `MapView`'lara `userInterfaceStyle`. Plugin ve `app.config.ts` kaydı Mirza'da kalır. Selim'e haber verilmeli. Ayrıntı: "2026-10-08 — Android sistem koyuyken".                                                                                                                                                                                                                 |
| `uyariGoster` (yeni, `src/utils/uyari.ts`) ve 12 çağrı noktası (`src/screens/`, `src/components/`, `src/utils/`)                                            | Selim / Mirza      | **Selim**        | 2026-10-08 H5: Mirza (Android son kontrol devri) tüm `Alert.alert` çağrılarını geri tuşuyla kapanan tek yardımcıya taşıdı. Selim'e haber verilmeli. Ayrıntı: "2026-10-08 — Android uyarı kutuları".                                                                                                                                                                                                                                                                                                  |
| `YerPini`, `PlaceLayer` (yeni), `HomeScreen`, `components/index`                                                                                            | Selim / Mirza      | **Selim**        | 2026-10-08 H6: Mirza (Android son kontrol devri) aramadan seçilen yerin haritada işaretlenmesini ekledi (`aktifYer` saf türetme `utils/sheetPanels`). Selim'e haber verilmeli. Ayrıntı: "2026-10-08 — Seçilen yer haritada işaretsizdi".                                                                                                                                                                                                                                                             |
| `SupportEmailButton` (`src/components/`), `destekEposta` (yeni, `src/utils/`)                                                                               | Selim / Mirza      | **Selim**        | 2026-10-08 H7: Mirza (Android son kontrol devri) Android'de destek e-postasını `Linking.openURL(mailto:)` ile kendi görevinde açtı. Selim'e haber verilmeli. Ayrıntı: "2026-10-08 — Android destek e-postası".                                                                                                                                                                                                                                                                                       |
| `HomeScreen`, `useRoutePlanner`, `RouteLayer` (`src/screens/home/`), `rotaOnizlemeTakibi` + `useRotaOnizlemeTakibi` (yeni, `src/screens/home/`)             | Selim / Mirza      | **Selim**        | 2026-10-08 rota önizlemesi takibi: Mirza (kullanıcı "rota oluşturduğumuzda canlı konumu kamera takip etmiyor" dedi) önizlemede ilerleyince konum takibini otomatik açan kuralı ekledi. Selim'e haber verilmeli. Ayrıntı: "2026-10-08 — Rota önizlemesinde kamera canlı konumu takip etmiyordu".                                                                                                                                                                                                      |
| `RouteLayer`, `DirectionsPanel`, `RouteLabelMarker`, `sureBalonuKonumu`, `rotaEtiketi` (yeni), `routeVia` (yeni, `src/services/`)                           | Selim / Mirza      | **Selim**        | 2026-10-08 alternatif rota adları: Mirza (kullanıcı "İzmit–İstanbul 4 rota çıktı, hangisi hangi yol anlayamadım" dedi) rota kartına/balonlara yol adını, balon yerleşimini ve tüm alternatifleri birlikte sığdıran kamerayı ekledi; servis tarafı `routeVia` (yeni) + `Route.via`/`RouteStep.ref` (`src/types`). Selim'e haber verilmeli. Ayrıntı: "2026-10-08 — Alternatif rotalar hangi yol belli değildi".                                                                                        |
| `DirectionsPanel` (`konumdan` param), `navigation/types` (`Navigation.konumdan`)                                                                            | Selim / Mirza      | **Selim**        | 2026-10-08 konumdan başlamayan rota: Mirza (kullanıcı "konumdan başlatmadığım rota için bile rotadan çıkıp yeni rota oluşturuyor" dedi) Yol Tarifi'nden sürüşe `konumdan: origin === null` geçirdi; asıl iş `useNavGuide`/`NavScreen` (Mirza'nın katmanı). Selim'e haber verilmeli. Ayrıntı: "2026-10-08 — Konumdan başlamayan rota sürüşte ezilmesin".                                                                                                                                              |
| `RouteLayer`, `NavScreen` (çizim), `utils/polylineYumusat` (yeni)                                                                                           | Selim / Mirza      | **Selim**        | 2026-10-08 rota çizgisi yumuşatma: Mirza (kullanıcı "dönüşleri keskin gösterme, ovalleştir" dedi) iki çizim yüzeyinde köşeleri yuvarlayan saf yardımcıyı kullandı. Selim'e haber verilmeli. Ayrıntı: "2026-10-08 — Rota çizgisinin köşeleri yuvarlak".                                                                                                                                                                                                                                               |
| `Sheet`, `ProvincePicker`, `MapSheet` (klavye)                                                                                                              | Selim              | **Selim**        | 2026-10-10 il/ilçe çekmecesinde klavye: Mirza (kullanıcı ekran görüntüsüyle bildirdi) `Sheet`'i klavyeye duyarlı yaptı (panel klavyenin üstüne oturuyor, tutamaç aşağı çekilince klavye iner), `ProvincePicker` listelerine `keyboardDismissMode` + il seçince klavye kapatma ekledi, `MapSheet.onAnimate`'e "alçak basamağa inerken klavyeyi kapat" ekledi. Sahiplik Selim'de kalıyor, Selim'e haber verilmeli. Ayrıntı: "2026-10-10 — Klavye çekmeceyi örtüyordu".                                 |
| `LoginScreen`, `RegisterScreen`, `AuthLayout`, `LegalLinks` (sadeleştirme)                                                                                  | Selim              | **Selim**        | 2026-10-10 giriş/kayıt ekranı sadeleştirme: Mirza (kullanıcı istedi) `LoginScreen` ve `RegisterScreen` düzenini yeniden kurdu, `AuthLayout`'ta `intro` isteğe bağlı oldu, `LegalLinks.tsx`'e ortak `YasalBaglanti` eklendi. Sahiplik Selim'de kalıyor, Selim'e haber verilmeli. Ayrıntı: "2026-10-10 — Giriş ekranı sadeleştirildi".                                                                                                                                                                 |
| `ListRow`, `ListInputRow` (e-posta genişliği)                                                                                                               | Selim              | **Selim**        | 2026-10-10 giriş/kayıt/ayarlarda e-posta alanı: Mirza (kullanıcı bildirdi) `ListRow`'a isteğe bağlı `titleFit` ekledi, `ListInputRow` kullanıyor. Sahiplik Selim'de kalıyor, Selim'e haber verilmeli. Ayrıntı: "2026-10-10 — E-posta alanı tam görünsün".                                                                                                                                                                                                                                            |
| `NavScreen`, `ListSection`, `ListRow`, `theme` (gece listesi), `utils/surusKamerasi` (yeni)                                                                 | Selim / Mirza      | **Mirza**        | 2026-10-13 sürüş ekranı: Selim (kullanıcı "konum tuşu ilk basışta çalışmıyor, gece listesi beyaz" dedi) konum tuşunu ana ekrandaki üç kipli döngüye çevirdi, iOS'ta kamera takibini tek `animateCamera`'ya indirdi, `ListSection`/`ListRow`'a `koyu` ekledi. `NavScreen` Mirza'nın katmanı, sahiplik onda kalıyor, Mirza'ya haber verilmeli. Ayrıntı: "2026-10-13 — Sürüş ekranı konum tuşu".                                                                                                        |
| `src/services/*`, `src/hooks/*`, `src/config/env.ts`, `package.json` (ölü kod temizliği)                                                                    | Selim / Mirza      | **Mirza**        | 2026-10-13 ölü kod ve güvenlik taraması: Selim (kullanıcı "gereksiz/ölü kod, güvenlik açığı olmasın" dedi) kullanılmayan servis/hook fonksiyonlarını sildi, `env.ts`'den ölü alanı kaldırdı, iki paketi çıkarıp güvenlik yamalarını işledi. Davranış değişmedi. Mirza'ya haber verilmeli. Ayrıntı: "2026-10-13 — Ölü kod ve güvenlik taraması".                                                                                                                                                      |
| `package.json` (`overrides`, `expo.install.exclude`), Expo SDK 57.0.28 hizalaması                                                                           | Selim / Mirza      | **Mirza**        | 2026-10-13 güvenlik yamaları: Selim ("güvenlik açıkları yapılabilecek her şeyi yap") `@grpc/grpc-js` ve `uuid` için `overrides` ekledi, `expo`/`expo-constants`/`-glass-effect`/`-location`/`-navigation-bar`/`-splash-screen` SDK 57.0.28 setine çekti. Native modül sürümleri değişti: yeni `pod install` + derleme gerekir. Ayrıntı: "2026-10-13 — Dal temizliği ve güvenlik yamaları".                                                                                                           |
| `src/theme/*`, `src/store/themeMode.ts` (yeni), 38 bileşen + 28 ekran + `RootNavigator` + `App.tsx` (koyu tema)                                             | Selim / Mirza      | **Selim**        | 2026-10-14 koyu tema: Selim (kullanıcı "hem iOS'ta hem Android'de koyu tema") yaptı; `src/store/themeMode.ts` Mirza'nın klasöründe, tek dosya. Ayrıntı: "2026-10-14 — Koyu tema".                                                                                                                                                                                                                                                                                                                    |
| `utils/navGuide`, `utils/maneuver`, `ManeuverBanner`, `AccountScreen` (Google Gizlilik satırı)                                                              | Selim / Mirza      | **Mirza**        | 2026-10-16 "Selim'in yarım bıraktıkları": Mirza ara durağa yaklaşırken boş kalan manevra bandını düzeltti (`navGuide`/`maneuver`/`ManeuverBanner`) ve Hesap ekranına Google Gizlilik Politikası satırını ekledi (Selim'in 2026-10-11 notu: "benim dosyam ama dokunabilirsin"). Selim'e haber verilmeli. Ayrıntı: "2026-10-16 — Selim'in yarım bıraktıkları".                                                                                                                                         |
| `screens/home/map/rotaEtiketi`, `sureBalonuAnahtari` ("Ana yol" etiketi)                                                                                    | Selim / Mirza      | **Mirza**        | 2026-10-16 "Ana yol önceliği": kart ve balon etiketine `anaYolOnerisi` eklendi (yalnız etiket metni + balon anahtarı). Selim'e haber verilmeli. Ayrıntı: "2026-10-16 — Ana yol önceliği".                                                                                                                                                                                                                                                                                                            |
| `NavScreen`, `StationLayer`, `RouteLayer` (yorum)                                                                                                           | Selim / Mirza      | **Selim**        | 2026-10-18 koridor pin gruplama: Mirza (kullanıcı istedi) `NavScreen`e gerçek kamera zoom'u okumayı ve sayı rozetine dokununca yakınlaşmayı ekledi, iki katmanın yorumlarını güncelledi. Selim'e haber verilmeli. Ayrıntı: "2026-10-18 — Rota koridorunda sayı rozeti".                                                                                                                                                                                                                              |
| `StationDetailContent`, `StationDetailScreen`, `StationPanel`, `HomeScreen`, `NavScreen` (Durağa ekle karosu)                                               | Selim / Mirza      | **Selim**        | 2026-10-18 istasyon kartında "Durağa ekle": Mirza (kullanıcı istedi) karta isteğe bağlı `durak` karosu ekledi, `HomeScreen`/`NavScreen` bağladı. Selim'e haber verilmeli. Ayrıntı: "2026-10-18 — İstasyon kartında Durağa ekle".                                                                                                                                                                                                                                                                     |
| `MapChrome`, `HomeMap`, `takipKamerasi`, `utils/takipGorunumu` (yeni), `NavScreen` (konum tuşu, kontrol kapsülü)                                            | Selim / Mirza      | **Selim**        | 2026-10-18 konum tuşu iki dokunuş + sürüşte kapsül: Mirza (kullanıcı istedi) pusula takibini tek kamera çağrısına indirdi, konum tuşuna kayma denetimi ekledi, sürüşe harita modları/filtre tuşlarını koydu. Selim'e haber verilmeli. Ayrıntı: "2026-10-18 — Konum tuşu tek dokunuşta konuma döner".                                                                                                                                                                                                 |
| `StationFiltersScreen`, `StationLayer`, `HomePanel`, `StationListPanel`, `CategoryPanel` (mesafe filtresi)                                                  | Selim / Mirza      | **Selim**        | 2026-10-18 "Yakındaki istasyon filtreleme (km)": Mirza (kullanıcı istedi) filtre sayfasına km çiplerini ekledi, dört yüzeye konumu geçirdi. Selim'e haber verilmeli. Ayrıntı: "2026-10-18 — Yakındaki istasyon filtreleme (km)".                                                                                                                                                                                                                                                                     |
| `useRoutePlanner`, `DirectionsPanel`, `RouteStationsPanel`, `StationFiltersScreen`, `NavScreen` (filtreler rotada + Filtreleri temizle)                     | Selim / Mirza      | **Selim**        | 2026-10-18 filtreler rotada/sürüşte: Mirza (kullanıcı istedi) rota istasyonlarını kullanıcının filtreleriyle süzdü, boş listelere ve filtre sayfasına "Filtreleri temizle" koydu, "Sıfırla"yı kaldırdı. Selim'e haber verilmeli. Ayrıntı: "2026-10-18 — Filtreler rotada ve sürüşte de geçerli".                                                                                                                                                                                                     |
| `StationFiltersScreen` (mesafe listesi), `StationListPanel`/`DirectionsPanel`/`RouteStationsPanel`/`NavScreen` (kırmızı Filtreleri temizle)                 | Selim / Mirza      | **Selim**        | 2026-10-18 km listesi + kırmızı düğme: Mirza (kullanıcı istedi) filtre sayfasına seçili km'deki istasyonların listesini, beş "Filtreleri temizle" düğmesine kırmızı (`destructive`) rengi ekledi. Selim'e haber verilmeli. Ayrıntı: "2026-10-18 — Seçili km'deki istasyon listesi".                                                                                                                                                                                                                  |
| `QuickFindBar`, `MapChrome`, `NavScreen` (koyu cam), `utils/haritaCami` (yeni)                                                                              | Selim / Mirza      | **Selim**        | 2026-10-18 uyduda okunmayan çipler: Mirza (kullanıcı istedi) uydu/hibrit haritada yüzen cam kontrolleri koyu cam + açık yazı yaptı. Selim'e haber verilmeli. Ayrıntı: "2026-10-18 — Uydu haritada DC/HPC/AC çipleri okunmuyordu".                                                                                                                                                                                                                                                                    |
| `DirectionsPanel`, `RouteStationsPanel`, `ActionTile`, `StationDetailContent` (ekran testi düzeltmeleri)                                                    | Selim / Mirza      | **Selim**        | 2026-10-18 ekran testi: Mirza (kullanıcı istedi) rota üzerindeki istasyon satırlarını dokunulur yaptı (`DirectionsPanel`, `RouteStationsPanel`) ve 4 karolu istasyon kartında etiket kırılmasın diye `ActionTile`'a `kompakt` kipi ekledi (`StationDetailContent` yalnız "Durağa ekle" varken açıyor). Selim'e haber verilmeli. Ayrıntı: "2026-10-18 — Tüm ekranlar gezildi: kayma/görünmeme/eksik taraması".                                                                                        |
| `HomeMap`, `HomeScreen`, `utils/haritaCami`, `package.json` (`postinstall`), `scripts/yamaReactNativeMaps.js` (Android eşitleme)                            | Selim / Mirza      | **Selim**        | 2026-10-18 Android = iOS: Mirza (kullanıcı istedi) koyu uydu camını Android'e de açtı (`haritaCamiKoyu` artık platform almıyor) ve sürüşten dönüşte Android ana haritasını baştan kuruyor (`HomeMap surum`, `HomeScreen` `haritaSurumu`). Ortak dosya `package.json`: yeni `postinstall` (react-native-maps Android yaması), Selim'in bir `npm install` çalıştırması yeter. Selim'e haber verilmeli. Ayrıntı: "2026-10-18 — Android, iOS ile eşitlendi".                                             |

Hatırlatma: `src/types/` tiplerini **Mirza tanımlar**, Selim sadece kullanır.

**İstisna — Spec 1 Phase 0 (2026-09-08):** `src/types/route.ts`
(`RouteStation` yeni şekli + `formatDetourLabel`/`compareRouteStations`) ve
`src/utils/geo.ts` (`projectOntoPolyline`) **Phase 0'da tek seferde**
değişti; iki track (Mirza = servis, Selim = UI) buradan dallanıyor. Bu
dosyalara Phase 0 merge'ünden sonra hiçbir track dokunmuyor. Ayrıntı:
"Rota-üzeri istasyon + canlı yol tarifi" kaydı + `docs/superpowers/plans/`.

**İstisna — Spec 2B Track B (2026-09-08):** ekip kararıyla Track B
(`src/screens/NavScreen.tsx`, `src/navigation/types.ts`,
`src/navigation/RootNavigator.tsx`, `src/components/RoutePlanSheet.tsx`,
`src/screens/RouteScreen.tsx`, `src/theme/index.ts` → `colors.scrim`) da
Mirza'ya geçti — normalde Selim'in katmanı. Selim'in kendi `selim/navscreen`
dalındaki B1 (`ManeuverBanner`) commit'i cherry-pick'lendi, üstüne B2/B3
Mirza tarafından yazıldı. Plan: `docs/superpowers/plans/2026-09-08-spec-2b-navscreen.md`.

**Not — Selim'e:** `selim/navscreen` dalı silindi (2026-09-08). İçindeki tek
gerçek kod commit'in (`8aaa9ff`, `ManeuverBanner`) `main`'e zaten cherry-pick
ile girmiş olduğu için kaybolan bir şey yok; docs commit'in (`6c1c170`) de bu
bölümdeki ve plan dosyasındaki güncel notlarla süperset olarak karşılanıyor.
Track B tamamen bitip B4 simülatör doğrulamasından da geçtiği için o dal
üzerinde devam etmeye gerek kalmadı.

**İstisna — `reverseGeocode` (2026-09-08, `834e7fe`):** Selim, haritaya uzun
basıp hedef seçme özelliği için `src/services/location.ts` +
`src/services/index.ts`'e dokundu — normalde Mirza'nın katmanı. Geriye dönük
kayıt: içerik zararsız (saf bir `Location.reverseGeocodeAsync` sarmalayıcısı,
mevcut fonksiyonlara dokunmuyor), ama aynı commit'te bir yarış durumu vardı —
geç dönen ters-geocode sonucu kullanıcının o sırada seçtiği başka bir hedefi
sessizce eziyordu; `8277bb2`'de düzeltildi (`RouteScreen.tsx`'te `varisIdRef`
ile — geç dönen sonuç yalnız hâlâ aynı noktayı hedefliyorsak uygulanıyor).

**İstisna — `src/utils/geo.ts` (2026-09-09, `mirza/perf-rota-olusturma`):**
Mirza, "Rota oluştururken kasma" perf düzeltmesi için (`docs/perf-rota-olusturma-2026-09-09.md`,
çözüm A+B) `geo.ts`'e üç saf fonksiyon ekledi: `decimatePolyline`,
`boundingBox`, `withinBoundingBox`. Bu dosya normalde Selim'in katmanı VE
üstüne Spec 1 Phase 0 istisnası zaten "Phase 0 merge'ünden sonra hiçbir track
dokunmuyor" diyordu (yukarı bak) — Spec 1 tamamen bitip merge edildiği için o
donma artık geçerli değil, ama yine de yeni bir istisna olarak kayda geçiyor.
İçerik zararsız: üç fonksiyon da girdi almadan iş yapmıyor (yan etkisiz), var
olan `projectOntoPolyline`/`cumulativeAlong`'a dokunmuyor, kendi testleri var
(`tests/services.test.ts`). Ayrıca `METRE_BASINA_DERECE` (111_320) export
edildi — `MapScreen.tsx`/`chargingStations.ts`/`regionSearch.ts`'te üç ayrı
kopyası var, birleştirme ayrı bir temizlik işi (kapsam dışı bırakıldı).

**İstisna — gerçek cihaz arayüz düzeltmeleri (2026-09-09, `mirza/arayuz-duzeltmeleri`):**
Kullanıcı uygulamayı ilk kez gerçek telefonda çalıştırıp sekiz madde bildirdi;
düzeltmeler Selim'in katmanındaki şu dosyalara dokundu: `src/screens/MapScreen.tsx`,
`src/components/StationListItem.tsx`, `src/components/SearchField.tsx`,
`src/components/Input.tsx`, `src/components/MapAppButtons.tsx`,
`src/components/index.ts`. (`RouteScreen.tsx` + `RoutePlanSheet.tsx` yukarıdaki
Spec 2B Track B istisnası kapsamında.) İçerik: harita `mapPadding`/`edgePadding`
çakışması, koridor pinlerine üst sınır, çekmece peek yüksekliği, açık istasyon
kartının yoğunluğu, `TextInput`'lerde `lineHeight` kaynaklı dikey hiza. Kural
gereği kayda geçiyor — UI sahipliği Selim'de kalıyor.

**İkinci tur (aynı istisna kapsamında):** kullanıcı üç şey daha istedi.
(1) Harita çekmecesi kapalıyken **iki istasyon kartı** görünsün — `CEKMECE_PEEK`
294'e çekildi. Peek'i kısaltmak yerine `mapPadding` ayrıldı: ortalama hesabı
çekmecenin gerçek yüksekliğini kullanıyor, `mapPadding.bottom` ise sadece
peek'i — Google logosu böylece altta kalıyor (yukarıdaki `mapPadding` kuralı).
(2) Açık istasyon kartı **en fazla iki kapalı kart** kadar uzasın: iki ana
eylem (`Rota oluştur` / `Haritada göster`) alt alta değil YAN YANA, "Detay ve
puanlar" altta `quiet`; `detaylar`/`ayirac` boşlukları daraltıldı. Ölçüm:
açık kart ~259 pt, iki kapalı kart + aradaki boşluk ~269 pt.
(3) Rota ekranı açılışta rastgele bir yer yerine **güncel konumu** göstersin —
`RouteScreen` de `MapScreen`'in iki kilitli ("önizleme + canlı") ilk
odaklanma desenini kullanıyor artık; tek kilit, bayat önbellek konumuna
kilitlenme hatasını (aşağıdaki 2026-09-07 notu) geri getirirdi.

**İstisna — NavScreen harita pin'leri (2026-09-09, `mirza/nav-istasyon-pinleri`):**
Kullanıcı "navigasyon ekranında yol üstündeki istasyonları göstermiyor" dedi.
Düzeltme `src/hooks/useNavGuide.ts` + `src/types/nav.ts` (Mirza'nın katmanı) ile
birlikte `src/screens/NavScreen.tsx`'e de dokundu — Selim'in katmanı. Spec 2B
Track B istisnası "cila" turunda kapanmıştı (bkz. yukarısı), bu yüzden yeni bir
istisna olarak kayda geçiyor; UI sahipliği Selim'de kalıyor. Değişiklik
`NavScreen`'de dar: `Marker` + `StationPin` çizimi ve `MAX_NAV_PIN` (24) sınırı.
Aynı kapsamda ikinci tur (`RouteScreen`'e başlangıç işareti, `NavScreen` pin
sınırının çerçeveye taşınması) ve üçüncü tur (`src/components/RouteStartDot.tsx`
— yeni dosya, `NavScreen`'e başlangıç/varış işaretleri) da bu istisnaya dâhil.

**Karar — harita "baktığın yöne" döner: pusula + GPS gidiş yönü (2026-09-09).**
Kamera zaten `heading` alıyordu ama bu yön yalnız `watchPositionAsync`ın
verdiği **course over ground**'du: sadece HAREKET HÂLİNDEYKEN geçerli, dururken
`-1`/`null`. Yani telefonu elinde tutup bakan bir kullanıcıya harita hep
kuzeye bakıyordu (kullanıcı: "Google Maps'teki gibi baktığın yöne doğru
göster"). Artık:

- `watchHeading` (`Location.watchHeadingAsync`, magnetometre) →
  `useCompassHeading`. Ayrı bir hook, çünkü magnetometre ayrı bir abonelik ve
  pil harcıyor — yalnız `useNavGuide` çağırıyor, harita/rota ekranları kuzeye
  sabit kalıyor.
- Seçim `useNavGuide`'da: hız ≥ 1,5 m/s ise **GPS gidiş yönü** (araç içinde
  manyetik alan saptığı için pusuladan kararlı), altındaysa **pusula**
  (Google/Apple deseni). İkisi de yoksa kuzey.
- **2°'lik eşik zorunlu:** `watchHeadingAsync` elde tutulan telefonda saniyede
  onlarca güncelleme veriyor; eşiksiz her okuma `guide.heading`'i değiştirip
  `NavScreen`'in kamera effect'ini tetikler, 700 ms'lik `animateCamera`
  animasyonları üst üste biner (harita titrer, pil gider).

iOS Simulator'da magnetometre YOK — bu davranış yalnız gerçek cihazda
görülebilir; simülatörde yön GPS'ten gelir ve sabit konumda kuzeydir.

**Karar — sürüş ekranında kamera rotadan çıkınca GERÇEK konumu takip eder
(2026-09-09).** Kamera `guide.snapped`'e (rotaya oturtulmuş nokta) bakıyordu;
çizgi ekranda titremeden sabit kaldığı için rota üstündeyken doğru. Rotadan
çıkınca yanlış: `snapped` sürücünün bulunmadığı bir yeri gösteriyor ve
`showsUserLocation` imleci ekran dışında kalıyordu — kullanıcı ekranda ne
kendini ne başlangıcı görebiliyordu ("başlangıç noktası yok"). `NavGuide` artık
ham `coords`'u da veriyor; `phase === 'offRoute'` iken kamera ona bakıyor.

**Kural — harita pin sınırı BAŞTAN N değil, ÇERÇEVEDEKİ N olmalı.** `NavScreen`
ilk sürümde `stationsAhead.slice(0, 24)` alıyordu; 44 istasyonlu bir rotada
kullanıcı haritayı ileri kaydırınca oradaki istasyonlar hiç çizilmiyordu
("rota üzerinde istasyon varken yok gösteriyor"). Artık `filterToViewport`
(`useAreaStations`'daki ortak yardımcı) + `onRegionChangeComplete`. Sınırın
amacı marker SAYISINI tutmak, listenin BAŞINI göstermek değil — yeni bir
harita yüzeyi eklerken aynı ayrımı yap (`RouteScreen.MAX_KORIDOR_PIN` de
böyle çalışıyor).

**Not — "rota yoldan kaymış" (2026-09-09, incelendi, kod hatası DEĞİL).**
Gerçek cihazda rota çizgisi yer yer yolun birkaç on metre yanından geçiyor
gibi görünüyor. Ölçüldü: aynı isteği hem `geometries=geojson` hem
`geometries=polyline` ile çekip `decodePolyline`'ın çıktısıyla karşılaştırdık —
789 noktada en büyük fark **0,56 m** (yalnız precision-5 yuvarlaması). Yani
sunucudan ekrana kadar hiçbir kod geometriyi kaydırmıyor; çizilen şey birebir
OSRM'in döndürdüğü şey. Görülen fark iki şeyden geliyor:

1. **Taban harita Google, geometri OpenStreetMap.** İki veri setinin yol
   eksenleri aynı yerde durmuyor; yakın zoom'da bu fark göze çarpıyor. Kampüs
   içi servis yolları gibi Google'ın çizmediği yollarda çizgi "boşlukta"
   görünüyor.
2. **OSRM başlangıcı en yakın sürülebilir yola oturtuyor** (`waypoints[].distance`,
   ölçümde 26 m). Seçilen nokta ile çizginin başladığı yer arasındaki fark bu.

Düzeltmek OSM taban haritaya geçmeyi (S2/S7 — Google lisansı yüzünden
seçilmedi) ya da Google Roads API ile snap etmeyi (ek maliyet) gerektirir.
Bunun yerine `RouteScreen`'e **başlangıç işareti** eklendi: çizginin nerede
başladığı artık belirsiz değil.

**İstisna — yer araması sonuç listesi (2026-09-09, `selim/rota-arama`):**
Kullanıcı "rota aramadaki liste hem sonuç kalitesi hem görünüş olarak kötü,
Apple Maps gibi olsun, harita gözükmesin" dedi ve servis düzeltmesini de bu
turda Selim'e verdi. Selim `src/services/providers/tomtom.ts` +
yeni `src/services/providers/placeSearch.ts` (Mirza'nın katmanı) ile birlikte
`src/screens/RouteScreen.tsx` + yeni `src/components/PlaceResultList.tsx`
(Selim'in katmanı) değiştirdi. Servis tarafı: `searchPlaces` artık
`maxFuzzyLevel=2` (fuzzy "samsun→Samsung" biter), ham→`PlaceResult` eşlemesi
saf `placeSearch.ts`'e taşındı (`islePlaceSonuclari`: `kind` türetme + ad+koordinat
yineleme ayıklama + coğrafya-önce sıralama), `PlaceResult`'a opsiyonel `kind`
alanı. `tests/placeSearch.test.ts` (7 vaka, TDD). UI: arama sonucu varken
harita render edilmiyor, tam ekran temiz liste (`PlaceResultList` — tür ikonu +
ince ayraç). `usePlaceSearch` (Mirza) imzası değişmedi.

**Karar — sürüş rehberinde istasyonlar çekmeceye bağlı değil (2026-09-09).**
Spec 2B'de `useNavGuide` rota-üstü istasyonları YALNIZ çekmece açıkken
yüklüyordu. Artık istasyonlar sürüş başlar başlamaz bir kez yükleniyor;
çekmece durumu sadece **30 sn'lik tazelemeyi** açıp kapatıyor. Gerekçe:
haritadaki pin'ler ve tutamaçtaki "N istasyon önünde" ipucu çekmece hiç
açılmadan da doğru olmalı — kullanıcı istasyonları çekmeceyi açmadan
göremiyordu. Bedeli: her "Rotayı Başlat" bir OSRM `/table` çağrısı (Serdivan→
Ankara ölçümü: 316 km / 165 istasyon, kabul edildi).

Uygulamada iki nokta önemli:

- **İstek ve tazeleme AYRI effect.** Tek effect'te toplansaydı `stationsVisible`
  bir bağımlılık olurdu ve çekmeceyi her açıp kapatmak yeni bir `/table`
  çağırırdı (react-compiler-purity-reviewer bulgusu).
- **"Yükleniyor" state değil, türetme** (`useRouteStations` deseni): anlık
  görüntü (`snapshot`) rota+soket anahtarıyla eşleşmiyorsa yükleniyor. Böylece
  30 sn'lik tazeleme sırasında eski liste ekranda kalıyor, liste boşalıp
  "İstasyonlar aranıyor…" diye titremiyor. `setStationsLoading(true)`'yu effect
  gövdesinde çağırmak zaten `react-hooks/set-state-in-effect`'e takılıyordu.

**Kural — `mapPadding.bottom` = çekmecenin KAPALI yüksekliği.** Bu tuzağa üç
ekranda ayrı ayrı düşüldü (RouteScreen, MapScreen, NavScreen). `mapPadding`
Google Maps SDK'sına "altımın şu kadarı kapalı" diyor; SDK da logoyu ve
ortalamayı o alanın ÜSTÜNE itiyor. Çekmecenin AÇIK yüksekliği (ekranın
%55-62'si) verilince Google logosu ekranın tam ortasında asılı kalıyor.
Yeni bir harita ekranı eklerken: `mapPadding` = peek yüksekliği; çekmece
açıkken logonun panel arkasında kalması kabul (gerçek harita uygulamaları da
böyle). Ayrıca `mapPadding` ile `fitToCoordinates`'in `edgePadding`'i AYNI
değeri almamalı — ikisi üst üste biniyor (bkz. `RouteScreen.HARITA_KENARI`
yorumu).

**Not — `TextInput` + `lineHeight` (iOS):** `typeScale.body` 24'lük bir
`lineHeight` taşıyor; bu doğrudan bir `TextInput`'e verilince iOS'ta yazı satır
kutusunun içinde kayıyor ve placeholder/ikonla hizasız duruyor. `SearchField`
ve `Input` artık `fontFamily`/`fontSize`/`color`'ı tek tek alıyor. Yeni bir
metin girdisi eklerken `...typeScale.X` yayılımını olduğu gibi kullanma.

**İstisna — Ayarlar ekranı (2026-09-10, `mirza/ayarlar`):** Kullanıcı "ayarlar
kısmı yap (hesap ayarları, şifre değiştir, koyu tema vb.)" dedi; koyu tema
açıkça kapsam dışı bırakıldı (kullanıcı seçimi — bkz. yukarıdaki Liquid Glass
kararı). Servis/hook tarafı Mirza'nın katmanında kaldı (`src/services/auth.ts`
→ `changePassword`, reauthenticate-then-updatePassword; `src/hooks/useAuth.ts`
→ aynı işlevi `run()` sarmalayıcısıyla dışa açtı). Ama yeni ekran + rota kaydı
Selim'in katmanına girdi: `src/screens/SettingsScreen.tsx` (yeni),
`src/screens/ProfileScreen.tsx` (giriş butonu), `src/navigation/types.ts` +
`src/navigation/RootNavigator.tsx` (`Settings` rotası, oturumlu `Stack.Group`
içinde). UI sahipliği Selim'de kalıyor.

`SettingsScreen` iki asenkron/eşzamanlılık deseni izliyor:

- **Asenkron veriyle form kurma tuzağı** (bkz. CLAUDE.md): `AyarlarFormu`
  `profile` (Firestore) gelmeden hiç DOĞMUYOR — `SettingsScreen` bunu
  `profile !== null || error !== null` ile bekleyip `ActivityIndicator`
  gösteriyor, sonra `key={user?.uid ?? 'yeni'}` ile bir kere kuruyor
  (`VehicleFormScreen.tsx`'teki gate-sonra-key deseniyle aynı). `repo-conventions-reviewer`
  bunu ilk turda "profil `user`'dan birkaç yüz ms sonra geldiği için form
  eski/yanlış adla kalıcı seed'lenebilir" diye işaretledi, bu gate onu kapattı.
- **Tek ekranda iki bağımsız işlem, tek `useAuth()`:** ad kaydetme ve şifre
  değiştirme aynı paylaşılan `busy`/`error`'ı kullanıyor (`useAuth` tek işlemlik
  varsayımıyla tasarlandı). Yerel `sonIslem: 'ad' | 'sifre' | null` ile hangi
  butonun döneceği/hangi hata metninin nereye çıkacağı ayrıldı; ayrıca her iki
  handler'ın başına `if (busy) return;` eklendi — yoksa klavyenin "Git" tuşu
  (`onSubmitEditing`, `Button.disabled`'a bakmıyor) bir işlem sürerken diğerini
  tetikleyip aynı yarışı geri getiriyordu (reviewer'ın ikinci tur bulgusu).

**İkinci tur (aynı istisna kapsamında, 2026-09-10):** Kullanıcı üç şey daha
istedi: (1) `ProfileScreen` başlığının en sağına, ada hizalı bir dişli ikonu
(`cog-outline`, `Pressable` + `HIT_SLOP_MIN` dokunma alanı) — eski tam-genişlik
"Ayarlar" butonunun yerine geçti. (2) "Çıkış yap" `ProfileScreen`'den kaldırılıp
`SettingsScreen`'e taşındı. (3) "Hesabı sil" eklendi. Selim'in katmanına giren
dosyalar aynı kaldı (`ProfileScreen.tsx`, `SettingsScreen.tsx`), yenisi yok.

Hesap silme akışı `verifyPassword` → `deleteUserData` → `deleteCurrentUser`
sırasıyla çalışıyor (`src/services/auth.ts`, `src/services/users.ts`,
`src/hooks/useAuth.ts`):

- **Sıra zorunlu, atomik DEĞİL.** Firestore verisi Auth kaydından ÖNCE
  silinmeli — Auth kaydı gidince `request.auth` client'ta anında düşüyor,
  ondan sonraki hiçbir Firestore isteği `isOwner()` kontrolünden geçmiyor.
  Ama iki sistem arası (Firestore batch + Auth SDK çağrısı) gerçek bir
  atomiklik yok: `deleteUserData` başarılı olup `deleteCurrentUser` şebeke
  kopması gibi bir sebeple başarısız olursa hesap "yarım silinmiş" kalır —
  Auth kaydı (ve şifre) duruyor, profil/araç verisi gitti. Bir sonraki
  girişte `watchProfile` (`authStore.ts`) bunu fark etmeden `ensureUserProfile`
  ile profili varsayılanlarla (`preferredSort`, `defaultVehicleId`) yeniden
  oluşturuyor — ad/e-posta hâlâ yaşayan Auth kaydından geldiği için boş değil,
  ama tercihler sıfırlanmış oluyor. Cloud Functions olmadan (bu projede yok) client'tan
  tam atomiklik sağlanamaz; kabul edilen risk. İki adım da tekrar
  çağrıldığında güvenli (ikisi de kendi no-op'unu tanıyor), bu yüzden
  `deleteCurrentUser` özel olarak başarısız olursa kullanıcıya jenerik değil,
  "verilerin silindi, tekrar dene" diyen ayrı bir hata mesajı gösteriliyor.
- **Puanlar artık dahil (2026-09-11).** App Store hesap silme şartı nedeniyle
  `deleteUserData`, `ratings` collection-group sorgusuyla kullanıcının bütün
  puan/yorumlarını bulup siliyor. Gerekli güvenlik izni `firestore.rules`,
  `userId` collection-group indeksi `firestore.indexes.json` içinde. Aynı
  akış kullanıcının engel listesini ve gönderdiği moderasyon raporlarını da
  temizliyor.
- **`firestore.rules`:** `users/{uid}` → `allow delete: if false;` idi,
  `allow delete: if isOwner(uid) && !isGuest();` oldu (`create`/`update` ile
  aynı desen). **Firebase Console → Firestore Database → Rules'a elle
  yapıştırılmalı** — otomatik dağıtılmıyor.
- **"Çıkış yap" da diğer üçüyle aynı `busy` korumasını almalı.** İlk turda bu
  buton `if (busy) return;` olmadan eklenmişti; reviewer "hesap silme
  `deleteUserData`/`deleteCurrentUser` arasındayken çıkış tetiklenirse oturum
  kapanır, silme `auth/no-current-user`'a düşer — yukarıdaki yarım-silinme
  senaryosunu kendi kendine tetikler" dedi. Düzeltildi.

**İstisna — TomTom atfı, S7 düzeltmesi (2026-09-10, Mirza):** Açık
Sorular → "S7" (TomTom kullanım şartları) altında anlatılan Madde 17.3 atıf
zorunluluğunu kapatmak için Mirza `src/screens/MapScreen.tsx`,
`src/screens/StationsScreen.tsx`, `src/screens/StationDetailScreen.tsx`,
`src/screens/NavScreen.tsx` ve `src/components/RouteStationList.tsx`'e
(hepsi Selim'in katmanı) tek satırlık bir atıf `<Text>`'i + yeni
`useTomTomAttribution` hook çağrısı ekledi. Servis/hook tarafı kendi
katmanında kaldı (`src/services/providers/tomtom.ts` →
`fetchCopyrightCaption`, `src/hooks/useTomTomAttribution.ts`). İçerik dar
ve tekrarlanan bir desen (var olan OSM/OSRM atıf satırlarının yanına
eklendi ya da aynı stil kopyalandı), yeni bir ekran/bileşen yok — UI
sahipliği Selim'de kalıyor.

**İstisna — Android Faz 2a alt iş D (2026-09-27, Selim yönlendirdi,
`selim/android-konum-izinler`):** Mirza'nın katmanındaki D işi (yaklaşık konum,
N11, izin engelleme, S8) kullanıcının kararıyla Selim'e geçti. Dokunulan
Mirza dosyaları: `src/types/location.ts` (`LocationPermission.precise`),
`src/services/location.ts` (`toPermission` hassasiyet eşlemesi,
`servicesOffMessage`), `src/hooks/useLocation.ts` (`precise`,
`requestPrecise`). Ortak dosyalar tek amaçlı commit'lerle: `app.config.ts`
(`allowBackup`, `blockedPermissions`) ve `tests/setup.ts` (genel
`react-native` taklidi). Sahiplik değişmiyor; ayrıntı aşağıda "2026-09-27 —
Android yaklaşık konum ve izinler" kaydında.

**Mirza'ya devir notu (2026-09-27):** Android sürecinde Selim'in Mirza'nın
katmanında ya da Mirza'ya ayrılmış yol haritası maddelerinde yaptığı işlerin
tamamı ve Mirza'ya kalan dış adımlar (Firestore kural dağıtımı, Play Console,
keystore, Maps anahtar kısıtı, formlar) tek yerde:
[`docs/mirza-devir-notu-2026-09-27.md`](docs/mirza-devir-notu-2026-09-27.md).
Selim yeni bir Mirza maddesi yaptıkça oraya eklenir.

---

## Açık Sorular

Sırayla numaralı; cevaplanan soru "Alınan Kararlar"a taşınır. Numaralar
sabit kalıyor: S1 ve S2 "Proje yönü" tablosuna, S6 "Faz 2 nasıl bağlandı"
bölümüne, S3 ve S5 ise "Maliyet ve misafir girişi" tablosuna taşındı. Bilgi
notu olan S4 dışında **iki soru açık: S7** (TomTom verisinin Firestore'da 30 gün
saklanıp tüm kullanıcılara sunulması, Madde 11.4 — TomTom ile lisans görüşmesi
gerekiyor) **ve S8** (2026-10-16, ÖNEMLİ — karar Selim'in).

### S7 — TomTom verisi Google haritasında gösterilebilir mi? (Mirza'ya)

Google'ın şartları, Directions/Routes çıktısının Google olmayan bir haritada
gösterilmesini kısıtlıyor — projenin başında (S2) tam bu gerekçeyle Google
yığını seçilmişti ve rota tarafında sorun yok.

Ama **ters yön okunmadı**: TomTom'un şartlarında, kendi verisinin başka bir
sağlayıcının haritasında gösterilmesine dair bir kısıt var mı bilmiyoruz.
Faz 4'ten beri TomTom istasyon pinlerini Google haritası üstünde çiziyoruz.

Aynı belgede cevaplanması gereken ikinci soru da duruyor: **veriyi cihazda ne
kadar saklayabiliriz** (Faz 8'deki bildirim özelliği için gerekli).

**Kısmi cevap (2026-09-06).** Şartların tam metnine dışarıdan ulaşılamadı —
sayfa JavaScript ile render ediliyor. Bulunabilen tek somut madde:

> "Nothing under Clause 11.4 entitles any form of caching for the purpose of
> scaling results to serve multiple clients or users."

Bu, **birden fazla kullanıcıya hizmet etmek için ölçekleme** amaçlı önbelleği
yasaklıyor. Bizim yaptığımız tek cihazda, tek kullanıcı için, 10 dakikalık
**bellek** önbelleği — kalıcı depolama değil ve paylaşılmıyor. Farklı bir şey
ama 11.4'ün tam metnini göremediğimiz için **kesin diyemiyoruz**.

Gösterim tarafında bulunan kısıt yalnızca **SDK** için: "the SDKs and related
materials ... may not be used with third-party content and services". Biz SDK
değil REST API kullanıyoruz, yani bu madde bizi kapsamıyor gibi görünüyor —
ama REST için eşdeğer bir madde var mı görülemedi.

**Alınan savunmacı karar:** kesin cevap gelene kadar TomTom verisi
**kalıcı olarak saklanmayacak**. Rota istasyonları yalnızca oturum boyunca
bellekte tutulacak; uygulama kapanınca silinecek. Bu, Faz 8/9'daki bildirim
özelliğinin tasarımını da belirliyor.

**Yapılacak (2026-09-06'da yazılan, artık kısmen eskimiş):** ~~TomTom
geliştirici desteğine ya da devforum.tomtom.com üzerinden doğrudan
sorulacak.~~ Aşağıya bak — asıl metne ulaşıldı, soru tamamen kapanmadı ama
yönü değişti.

---

**Güncelleme (2026-09-10, Mirza) — tam metne ulaşıldı, iki soru cevaplandı,
ÜÇÜNCÜ ve daha büyük bir soru açıldı.**

`devforum.tomtom.com` artık yok (docs.tomtom.com'a yönleniyor); şartların
tam metni JS render sorunu olmadan doğrudan okunabildi:
`docs.tomtom.com/legal/terms-and-conditions`. Madde 11.4'ün tam metni:

> "11.4. The caching or storing of any Results shall be prohibited except
> that you may cache Results delivered by the Licensed Products provided
> that: 11.4.1. such Results may only be cached in clients where the
> control headers are present in the Result; 11.4.2. such Results must not
> be cached in clients for longer than the maximum age period indicated in
> such cache control headers; 11.4.3. where supported in the Permitted
> Solution, client caches should be invalidated when a content update has
> occurred. Nothing under Clause 11.4 entitles any form of caching for the
> purpose of scaling results to serve multiple clients or users."

**Soru 1 — Google haritasında gösterim: KAPANDI, sorun yok.** Harita/SDK'yla
ilgili tek kısıt Madde 4.2: SDK'yı "benzer üçüncü taraf online API'lerle"
birlikte kullanamazsın. Bizi kapsamıyor — TomTom SDK'sı hiç kullanılmıyor,
yalnızca REST API (Search) çağrılıp sonuç Google haritasının üstüne
çiziliyor. Sonuçların yalnızca TomTom'un kendi haritasında gösterilebileceğini
söyleyen hiçbir madde yok.

**Soru 2 — cihazda ne kadar saklanabilir: KISMEN KAPANDI (dar kapsamda).**
TomTom'un Search API cevabını `.env`'deki gerçek anahtarla canlı test ettim
(`curl -D -`) — **hiç `Cache-Control` başlığı yok**. Madde 11.4.1'in
harfine göre bu, önbelleklemenin TAMAMEN YASAK olduğu durum. Kodda
`chargingStations.ts`'in `CACHE_TTL_MS = 10 dk` sabiti hiçbir başlığı
okumuyordu (`http.ts` zaten `response.headers`'ı atıyor). **Düzeltildi:**
`loadStations` artık sonucu `cacheable` bayrağıyla işaretliyor —
yalnızca OCM'e düşülen sonuçlar (TomTom boş/hatalı döndüğünde ya da günlük
kota dolduğunda) önbelleğe yazılıyor, TomTom'un kendi döndürdüğü hiçbir
sonuç asla önbelleklenmiyor.

**Yeni bulgu — Madde 17.3, atıf zorunluluğu.** "For all other Maps API
services, you agree to implement to the TomTom Copyright API in order to
generate the applicable copyright and logo attribution." Uygulamada TomTom
atfı **hiç yoktu** (yalnızca rota için OSM/OSRM atfı vardı). TomTom'un
Copyright API'sini (`/map/1/copyrights/caption.json`) canlı test ettim —
bu uç nokta `Cache-Control: max-age=86400` DÖNDÜRÜYOR, yani 11.4 burada
önbelleklemeye açıkça izin veriyor. **Eklendi:** `fetchCopyrightCaption`
(`providers/tomtom.ts`, 1 saatlik önbellek — 24 saatlik üst sınırın güvenle
altında) + `useTomTomAttribution` hook'u; `MapScreen`, `StationsScreen`,
`StationDetailScreen`, `NavScreen`, `RouteStationList`'e atıf metni eklendi
— her yerde yalnızca listede GERÇEKTEN TomTom kaynaklı istasyon varsa
gösteriliyor (`station.source === 'tomtom'`; liste TomTom+OCM+Google karışık
olabildiği için, `repo-conventions-reviewer` bulgusu).

**⚠️ AÇILAN ÜÇÜNCÜ SORU — S7 bu yüzden HÂLÂ AÇIK, bu en büyüğü:**
Yukarıdaki düzeltme yalnızca `chargingStations.ts`'in 10 dk'lık CANLI
önbelleğini (yalnız `regionSearch.liveGridSearch`'ün taranmamış-il yedeği,
nadiren tetiklenir) kapsıyor. Uygulamanın asıl istasyon verisi buradan
GELMİYOR — `provinceStations/{il}` Firestore koleksiyonundan geliyor
(`scripts/scanProvinceStations.ts` ile ~30 günde bir taranıp yazılıyor,
`stationRepository.loadProvince` → `stationStore` → hemen hemen her ekran).
Bu, TomTom'un sonuçlarını **kalıcı olarak (30 gün) saklayıp TÜM
kullanıcılara servis etmek** demek — Madde 11.4'ün son cümlesinin ("Nothing
under Clause 11.4 entitles any form of caching for the purpose of scaling
results to serve multiple clients or users") tam olarak yasakladığı senaryo
bu gibi görünüyor.

Bu, 2026-09-06'daki savunmacı kararla ("TomTom verisi kalıcı olarak
saklanmayacak") doğrudan çelişiyor — ama "DB öncelikli istasyon verisi"
mimarisi ertesi gün (2026-09-07, "Alınan Kararlar — DB öncelikli istasyon
verisi, okuma tarafı") kabul edilirken bu çelişki fark edilmemiş/geri
dönülmemiş görünüyor. **Bu, kod tarafında sessizce "düzeltilecek" bir şey
DEĞİL** — mimarinin kendisi (81 il tek seferde taranıp önbelleğe yazılması)
projenin temel taşı; canlı-per-kullanıcı sorguya dönmek TomTom'un günlük
2500 istek ücretsiz kotasını çok kullanıcılı bir uygulamada anında
tüketirdi. **Yapılacak:** TomTom ile bu kullanım şeklini (çok kullanıcılı,
periyodik yeniden taranan bir önbellek) açıkça kapsayan bir ticari/lisans
görüşmesi gerekiyor — bu bir geliştirici forumu sorusu değil, satış/lisans
ekibiyle konuşulacak bir konu. **Ticari (App Store) yayına çıkmadan önce
netleşmeli.**

### S8 — ⚠️ ÖNEMLİ: Rota ana yol yerine ara sokaklardan geçiyor — ne yapılacak? (Selim'e — karar Selim'in)

**Durum:** Mirza telefonda iki kez gösterdi (Loca → Oncharge, Serdivan): ortada düz bir ana cadde varken rota
`182. Sokak`, `233. Sokak`… gibi ara sokaklardan gidiyor. "Önceliğimiz ana yollar; sadece Sakarya değil her yer için."

**Kök neden (ölçüldü):** OSM verisi. Üniversite Caddesi `vehicle=destination` etiketli (2013'ten beri); OSRM kısıtlı
yoldan geçişe izin vermiyor. Caddenin ana parçaları kampüs DIŞINDA → büyük olasılıkla etiket hatası. Kısıt kalksa rota
2,6 km / 6,0 dk yerine **2,0 km / 3,8 dk, Üniversite Caddesi üzerinden** olurdu. Türkiye genelinde aynı türden 39 ana
yol parçasında geçiş engelleniyor (Ankara 12, Sakarya 6, İzmir 5, İstanbul 4…), ayrıca `access=no` ve "yapım hâlinde"
etiketli yüzlerce parça var. Ayrıntı: "2026-10-16 — Ara sokaklara sapmanın asıl nedeni" kaydı ve
[`docs/osrm-ana-yol/osm-kisitli-ana-yollar.md`](docs/osrm-ana-yol/osm-kisitli-ana-yollar.md) (+ CSV liste).

**Uygulama kodu bunu düzeltemez:** rotayı OSRM üretir; istemci yalnız OSRM'in verdiği rotalar arasından seçebilir.
İstemci tarafında ana yolu bulmanın üç yolu ölçüldü, hiçbiri işe yaramadı.

**Selim'in karar vermesi gerekenler:**

1. **OSM düzeltmesi:** Üniversite Caddesi'ndeki (way 215584327, 215586082, 1485707783/84) `vehicle=destination`
   kaldırılsın mı? Önce yerinde levha kontrolü ("yalnız … gidenler" / "yetkili araç" var mı). Kim bakacak, kimin OSM
   hesabıyla düzenlenecek? (Herkese açık düzenleme; Claude yapmaz.)
2. **Cihat:** OSRM sunucusunun OSM verisini güncellemesi ve düzenli (ör. haftalık) güncellemeye bağlaması istensin mi,
   kim konuşacak? Güncellenmezse OSM düzeltmesi rotaya hiç yansımaz; sunucu verisinin tarihi bilinmiyor.
3. **Türkiye listesi:** CSV'deki kısıtlı/yapım hâlinde ana yollar gözden geçirilsin mi, hangi illerden başlanmalı?
   (Hepsi hata değil: Cumhurbaşkanlığı Bulvarı, kampüs/askerî alanlar gerçek kısıt.)
4. **İstemci "ana yol önceliği"** (`mirza/ana-yol-onceligi` dalı): en hızlı rota arayol ağırlıklıysa
   makul bir ana yol alternatifini varsayılan seçiyor, "Ana yol" etiketiyle. Bu rotayı düzeltmez; örneklemde
   alternatifli rotaların ~%14'ünde varsayılanı değiştiriyor (medyan +%7 süre, en fazla +1,8 km). **→ `main`'e alındı
   (2026-10-18; birleştirmeler `a841e96`, `deb844d`, `af1c85b`; kod `cd2db5c` + `6c2b571`, `routing.ts` + `rotaEtiketi.ts`).**
   Birleştirmeleri Mirza yaptı; "alınsın mı?" sorusu fiilen kapandı, Selim'in kayıtlı bir onayı yok — geri almak isterse karar onda.
5. **Sunucu ağırlık yaması** (konut/servis yollarına ağırlık cezası, süre aynı kalır —
   [`docs/osrm-ana-yol/README.md`](docs/osrm-ana-yol/README.md)): Cihat'a önerilsin mi? Kısıtlı yolları AÇMAZ; yalnız açık
   ana yolların seçilmediği durumlar için. Denenmedi; yerelde doğrulamak OSRM kurulumu + Türkiye verisi indirmeyi gerektirir.
6. **Rotayı sürükleyerek şekillendirme** (Google Maps gibi, kullanıcı ana yola çeker): harita katmanı (Selim'in
   klasörleri), büyük iş. Yapılsın mı, ertelensin mi?

**Önerilen sıra (bağlayıcı değil, Mirza oturumu):** 1 + 2 önce (asıl çözüm bunlar); 4 zaten `main`'de (2026-10-18);
5 Cihat'a "isteğe bağlı" diye iletilir; 6 ertelenir.

### S4 — Faz 0 sürecinde oluşan yan etki (bilgi)

Prettier, ilk çalıştırmada `docs/*.md` dosyalarını bir kez yeniden biçimlendirdi
(tablo hizalaması ve liste öncesi boş satır — **içerik birebir aynı**). Fark
edilip `docs/` `.prettierignore`'a eklendi, bir daha olmayacak. Mirza kendi
kopyasında farklı biçimlendirme görürse nedeni budur.

---

## Doğrulama

Her fazın sonunda bu üçü temiz geçmeli:

```bash
npm run typecheck   # TypeScript tip kontrolü
npm run lint        # ESLint
npm run format:check
```

Faz 0 kabul kriteri (doğrulandı, iPhone 17 Pro simülatörü):

```bash
npm run ios         # ⚡ E-Route / "Hoş geldin!" ekranı açılıyor
```

Faz 2 kabul kriteri (doğrulandı, 2026-09-04, iPhone 17 Pro simülatörü, gerçek
Firebase projesi). Sırayla denenen ve geçen adımlar:

1. Kayıt → oturum açıldı, sekmeler geldi
2. Profil ekranı adı **Firestore'daki** `users/{uid}` belgesinden okudu
3. Araç ekleme → kart listede belirdi, rozetler doğru renkte (Type 2 teal/AC,
   CCS2 turuncu/DC)
4. Uygulama tamamen kapatılıp açıldı → **oturum ve araç yerinde kaldı**
   (AsyncStorage kalıcılığı + Firestore)
5. Çıkış → giriş ekranı
6. Kasıtlı yanlış şifre → "E-posta veya şifre hatalı." (Firebase'in
   `auth/invalid-credential` kodu Türkçeye çevrildi)
7. Doğru şifreyle giriş → araç yine yerinde
8. Araç düzenleme (190 kW) ve silme → ikisi de Firestore'a yansıdı

Test hesabı: `sim.test@e-route.dev`. Firebase Console → Authentication'dan
silinebilir.

Faz 6 kabul kriteri (doğrulandı, 2026-09-06, iPhone 17 native derleme, gerçek
Firestore, Serdivan/Oncharge istasyonu):

1. Puanı olmayan istasyon "Bu istasyona henüz puan verilmemiş" gösterdi —
   yani dinleyici bağlandı, izin hatası almadı
2. 4 yıldız + yorum gönderildi → ortalama **4.0**, "1 değerlendirme",
   "Senin puanın" kartı anında belirdi (canlı dinleyici)
3. Uygulama tamamen kapatılıp açıldı → puan yerinde. Firestore'da, yerel
   durumda değil
4. Düzenleme formu **dolu** açıldı (yukarıdaki hata düzeltildikten sonra)
5. Puan silindi → boş duruma döndü

Denenmeyen: mevcut puanı güncelleyip **yazma** (giriş noktası doğrulandı,
yazma yolu ekleme ile birebir aynı `setDoc`) ve misafir engeli (hem hook'ta
hem kurallarda var, misafir bu ekrana zaten ulaşamıyor).

Faz 3 kabul kriteri (doğrulandı, 2026-09-05, iPhone 17 simülatörü, **native
derleme** — `npx expo run:ios`). Sırayla denenen ve geçen adımlar:

1. Açılışta izin penceresi **çıkmadı** — önce nedeni anlatan ekran geldi
2. "Konum iznini ver" → iOS penceresi **bizim Türkçe metnimizle** açıldı
   (`app.config.ts` → `locationWhenInUsePermission` doğru bağlanmış)
3. İzin verildi → **Google Maps** çizildi (sol altta Google logosu; Apple
   Maps'e düşmedi) ve simüle edilen İstanbul konumu merkeze alındı
4. `simctl location` ile konum Kadıköy'e taşındı → mavi nokta takip etti
   (`watchCoords` aboneliği çalışıyor)
5. "Beni bul" butonu haritayı yeni konuma getirdi
6. İzin `simctl privacy revoke` ile **dışarıdan** geri alındı → uygulama öne
   gelince fark etti (`AppState`) ve `canAskAgain: false` olduğu için ölü
   "İzin ver" butonu yerine "Ayarları aç" gösterdi

Bu son madde, geçici katmana göre asıl kazanım: önce iki buton birden
gösteriliyordu ve reddedilmiş durumda "İzin ver" hiçbir şey yapmıyordu.

Faz 4 kabul kriteri (doğrulandı, 2026-09-05, iPhone 17 native derleme,
simüle konum Kadıköy):

1. Haritada **gerçek istasyon pinleri** göründü — TomTom canlı verisi
2. Renk kodu doğru: **turuncu DC**, **teal AC**
3. Bir pine dokununca kart açıldı: `WAT Mobilite`, `120 kW`,
   `CCS2 120 kW ×2` (turuncu) + `Type 2 11 kW ×5` (teal), `Fiyat bilgisi yok`
4. Soket gruplama çalışıyor (TomTom her soketi ayrı satır veriyor, biz
   tip + güce göre birleştirip `×2`, `×5` gösteriyoruz)
5. Serdivan/Sakarya (Mirza'nın bölgesi) denendi: **5 km'de TomTom 62, OCM 4**
   istasyon. Haritada Serdivan–Adapazarı hattı pin dolu; Trugo, ZES, Eşarj,
   Sharz, Voltrun, U-ŞARJ, Aksa Şarj, Q Charge gibi gerçek operatörler
   görünüyor. Kaynak değiştirme kararının somut karşılığı bu
6. Çok uzaklaşınca (>25 km) "İstasyonları görmek için yakınlaş" uyarısı çıkıyor
   ve **pinler temizleniyor** — ilk denemede eski pinler ekranda kalıyordu,
   yani kullanıcıya "yakınlaş ki göresin" derken istasyonlar görünüyordu

Misafir girişi (doğrulandı, 2026-09-05, aynı native derlemede — Firebase
konsolunda Anonymous açıldıktan ve kurallar yayınlandıktan sonra):

1. Giriş ekranında "Misafir olarak devam et" → doğrudan haritaya geçildi
2. **Sekme çubuğu görünmüyor**, misafir tam ekran harita görüyor
3. Konum ve "beni bul" misafirde de çalışıyor
4. Sağ üstteki "Giriş yap" hapı anonim oturumu bırakıp giriş ekranına döndürdü
5. Oturum boyunca **hiçbir Firestore izin hatası oluşmadı** — yani misafirde
   profil ve araç dinleyicileri gerçekten hiç kurulmuyor, kurallara takılan
   bir istek de gönderilmiyor

### Bulunan hata: açılışta harita bayat konumda kalabiliyordu (2026-09-07)

`useLocation` hızlı bir ilk görüntü için cihazın **önbelleğindeki** son
konumu kullanıyor (gerçek GPS sabiti gelene kadar harita "Türkiye geneli"nde
durmasın diye — bkz. yukarısı). Sorun: `MapScreen`'in "ilk konumda bir kez
odaklan" kilidi, ilk gelen değerin önbellekten mi gerçek GPS'ten mi geldiğini
ayırt etmiyordu. Önbellek bayatsa (kullanıcı son açılıştan beri yer
değiştirmişse) kamera oraya kilitleniyor, birkaç saniye sonra gelen doğru
konumu bir daha hiç görmüyordu.

**Çözüm:** `useLocation` artık `live: boolean` da döndürüyor (`false` =
önbellek, `true` = gerçek GPS okuması — hem `watchCoords`'tan hem
`refresh()`'ten gelen her değer `live: true`). `MapScreen`'de tek kilit yerine
iki kilit var: önizleme için bir kez, gerçek konum gelince bir kez daha.
Sonrasında yine kullanıcı elle kaydırırsa harita altından çekilmiyor —
"beni bul" butonunun işi değişmedi.

Simülatörde `getLastKnownCoords`/`watchCoords` arasında gerçek bir gecikme
üretilemediği için (`simctl location set` ikisini de aynı anda günceller)
bu tam senaryo simülatörde yeniden üretilemedi; düzeltme kod okumasıyla
bulundu ve normal açılış akışında regresyon olmadığı doğrulandı. Gerçek
cihazda (kullanıcı önceki açılıştan beri fiilen yer değiştirmişse) asıl
karşılığını bulacak.

---

## Alınan Kararlar — İl/ilçe bölge araması (2026-09-07, Mirza)

Selim Faz 10 sonrası Türkiye çapında il/ilçe filtresi ekledi
(`ProvincePicker`, `turkeyProvinces.ts`) ama `src/gecici/regionSearch.ts`
adıyla GEÇİCİ bıraktı: `searchStations` 25 km'nin üstünde boş liste dönüyor
(`MAX_SEARCH_RADIUS_M`, TomTom'un 100 sonuç tavanı + kota için bilinçli
sınır), bir il ise genelde çok daha geniş (Konya ~280 km). Tek merkez
noktasından arama ilin yalnızca merkez civarını gösteriyordu. Üç seçenek
bırakıp kararı bana devretti: (A) ızgara, (B) TomTom'un idari bölge sorgusu,
(C) önbellek/toplu-indirme.

| Konu            | Karar                                                                                                                                                                                                               | Gerekçe                                                                                                                                                                                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sınır verisi    | (B)'nin **verisi**, (A)'nın **yöntemiyle**: TomTom'un idari bölge sorgusu (`search/{il}.json?idxSet=Geo`) gerçek bir `boundingBox` veriyor — bunu bir kerelik çekip statik veriye gömdüm, ızgarayı buna göre kurdum | Saf (B) yok: TomTom'un `nearbySearch`'ü nokta+yarıçap dışında bölge/poligon sorgusu almıyor. Saf (A) (sabit boyutlu ızgara) hem küçük illerde gereksiz istek atar hem büyük illerde eksik kalırdı — gerçek sınır olmadan tahmin gerekirdi                                                                                             |
| Izgara boyutu   | En fazla 3×3 = 9 hücre, ilin gerçek `boundingBox`'ına göre ölçekli                                                                                                                                                  | Konya'yı boşluksuz taramak ~100 istek gerektirir (tek il görüntülemesi için günlük kotanın %5'i). 9 hücre sınırı büyük illerde kısmi ama önemli bir iyileşme, küçük/orta illerde (Türkiye'nin çoğu) neredeyse tam kapsama                                                                                                             |
| (C) neden değil | Önbellek/toplu-indirme reddedildi                                                                                                                                                                                   | Bu boyutta bir öğrenci projesinde arka planda çalışan bir sunucu yok; "bir kerelik tara, sakla" script'i ben çalıştırıp statik dosyaya gömmek gerekirdi — bu zaten `boundingBox` için yaptığım şey, istasyon listesi için aynısını yapmak veriyi güncel tutma sorunu ekler (istasyonlar TomTom'da değişiyor, il sınırları değişmiyor) |
| Kota etkisi     | Ek maliyet YOK — her hücre `chargingStations.ts`'in kendi bütçe sayacından ve ~1 km ızgaralı 10 dk önbelleğinden geçiyor                                                                                            | Aynı il 10 dakika içinde tekrar açılırsa hücreler önbellekten gelir, Faz 8'in rota koridoru aramasıyla aynı mekanizma                                                                                                                                                                                                                 |
| Dosya konumu    | `src/gecici/regionSearch.ts` → `src/services/regionSearch.ts` + `src/hooks/useProvinceStations.ts`                                                                                                                  | Artık geçici değil, kalıcı çözüm; proje mimarisine uyacak şekilde servis/hook ayrımı yapıldı                                                                                                                                                                                                                                          |

### Doğrulama (2026-09-07, simülatörde, gerçek TomTom API'siyle)

Konya seçilip Altınekin + Çumra ilçeleri işaretlendi: bar butonu
"Konya (2)" gösterdi, **"1 istasyon · 16 içinden"** — 16, Konya'nın tüm
ızgara aramasının bulduğu il-geneli toplam; 1, seçili iki ilçeye uyan
sonuç (`Eşarj`, Çumra, 431 km — Serdivan'dan gerçek kuş uçuşu mesafe
doğru hesaplandı). Eski tek-nokta yaklaşımıyla Çumra (Konya merkezden
~40 km güney) ve Altınekin (~70 km kuzeydoğu) gibi merkeze uzak ilçeler
25 km'lik tek aramaya hiç girmezdi.

### Ek — Firestore önbelleği (2026-09-07, Mirza'ya "olmadı, veritabanına ekleyelim" dendi)

9 hücrelik canlı ızgara Konya'da yalnızca 16 istasyon buluyordu — büyük
iller için hâlâ yetersiz görüldü. Çözüm: TomTom'dan **bir kerelik, çok
daha sık bir ızgarayla** (32 km aralık — `r√2`'nin altında, pratikte
boşluksuz) tam kapsamlı bir tarama yapıp sonucu Firestore'a yazmak.

| Konu                  | Karar                                                                                                          | Gerekçe                                                                                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nerede saklanıyor     | `provinceStations/{il}` — belge başına o ilin tüm istasyon dizisi                                              | Bir il için tek okuma yetiyor; alt koleksiyona gerek yok (belge boyutu 1 MB sınırının çok altında, en kalabalık iller bile birkaç yüz KB)               |
| Kim yazıyor           | Elle çalıştırılan bir bakım script'i (`scripts/scanProvinceStations.ts`), Firebase **Admin SDK** ile           | Admin SDK güvenlik kurallarını atlıyor; istemciden hiçbir yazma izni yok (`firestore.rules`'ta `allow write: if false`) — yalnızca bu script yazabilir  |
| Kimlik bilgisi        | Firebase Admin servis hesabı anahtarı, `scripts/.credentials/firebase-adminsdk.json` — git'e **asla** girmiyor | `.gitignore`'a `scripts/.credentials/` ve `*firebase-adminsdk*.json` eklendi. Mirza Firebase Console → Proje Ayarları → Servis Hesapları'ndan indirdi   |
| Uygulama okuma sırası | Önce Firestore önbelleği (`getCachedProvinceStations`), yoksa canlı 9-hücre ızgaraya düş                       | 81 il tek script çalıştırmasında taranamıyor (TomTom günlük kotası yetmiyor) — henüz taranmamış bir il için eski yol hâlâ çalışıyor, "veri yok" demiyor |
| Tazelik               | Script idempotent: Firestore'da zaten olan il atlanıyor, `--force` ile yeniden taranabilir                     | İstasyon verisi haftalar içinde değişiyor; periyodik olarak (örn. ayda bir) elle yeniden çalıştırılacak — arkada otomatik çalışan bir sunucu yok        |

**Doğrulama:** Bartın script ile tarandı (9 istek, 70 istasyon,
Firestore'a yazıldığı doğrudan sorguyla teyit edildi — ilk 3 sonuç
"NEVA Şarj/Charge Mahal/Trugo - Amasra"). Bilecik (henüz taranmamamış)
İstasyonlar ekranında seçildiğinde doğru şekilde canlı ızgaraya düştü
(163 istasyon, 9 hücrelik sonuç) — iki yol da doğru çalışıyor.

**Güncel durum:** bu bölümün sayıları (Bartın denemesi) tarihsel. Taramanın
ilerleyişi ve iller-arası kopya düzeltmesi için → "İl-atama ve dedup" ve
"DB öncelikli istasyon verisi" bölümleri.

### `npm run sim:tr` — simülatör konumu kalıcı değil (2026-09-07)

"Canlı konum sürekli San Francisco'da açılıyor" diye tekrar bildirildi.
Kod tarafında sorun yok — `MapScreen`'de `initialRegion={TURKIYE}` zaten
tanımlı, konumu Serdivan'a ayarlayınca harita anında doğru açılıyor. Kök
neden ortamsal: `xcrun simctl location` ayarı simülatör **tamamen kapanıp
yeniden açıldığında** (Mac yeniden başlaması, Simulator.app'in kapanıp
açılması) sıfırlanıyor ve Apple'ın varsayılanına (San Francisco civarı)
dönüyor — uygulamayı yeniden başlatmak (`npm run ios`, Fast Refresh)
BUNU sıfırlamıyor, yalnızca simülatörün kendisi yeniden başlarsa oluyor.

Kalıcı bir düzeltme yok (simülatörün kendi davranışı); bunun yerine tek
komutluk bir kısayol eklendi: `npm run sim:tr` → `xcrun simctl location
booted set 40.7594,30.3444`. `README.md` ve `CLAUDE.md`'ye "simülatör
her açıldığında bunu çalıştır" notu eklendi.

---

## Alınan Kararlar — Logoya göre marka rengi (2026-09-07, Mirza'ya "logoya göre yeniden tasarla" dendi)

Bu normalde `src/theme/` + `src/components/` olduğu için Selim'in alanı;
Mirza'ya doğrudan yönlendirme geldiği için yapıldı, Selim'e haber
verilecek.

| Konu                  | Karar                                                                                                  | Gerekçe                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ne değişti            | Yeni `colors.brand` (nane yeşili, `#2E9E73`) — "seçili/aktif" durumlar için                            | Logoda pin/şimşek ve "e-" bu tonda; uygulamada daha önce ayrı bir "aktif" rengi yoktu, `ink` (lacivert) hem metin hem vurgu için kullanılıyordu, ikisi ayrıştırıldı         |
| Ne değişmedi          | `ink` (lacivert) — metin ve başlıklarda aynen kaldı                                                    | Logodaki "route" kelimesi ve harita şekli zaten bu lacivertle örtüşüyor; Faz 1'de seçilen renk tesadüfen doğru çıktı                                                        |
| `dc`/`ac` dokunulmadı | Turuncu (DC) ve teal (AC) hiç değişmedi                                                                | Bunlar marka rengi değil, gerçek şarj standardı anlamı taşıyor (ISO/SAE yüksek gerilim turuncusu) — logo yenilenince de bu kural geçerli kalıyor                            |
| Kapsam                | `theme/index.ts` + 9 bileşen dosyası + `TabNavigator.tsx` + `RouteScreen.tsx`'teki seçili rota çizgisi | Her "seçili/aktif" göstergesi (birincil buton, sekme aktif rengi, seçili çip/kart/rota, odaklı form alanı, doldurulmuş yıldız) `ink`'ten `brand`'e taşındı, tutarlılık için |
| Renk kaynağı          | Logo görselinden gözle tahmin edildi, piksel örneklenmedi                                              | TomTom/OCM kararlarındaki gibi "ölçüldü" diyemiyoruz; ton tutmazsa `theme/index.ts`'teki tek satır (`colors.brand`) düzeltilir, her yere otomatik yayılır                   |

**Doğrulama:** Simülatörde İstasyonlar/Rota/Profil sekme aktif rengi ve
"İlk aracını ekle" birincil butonu yeşile döndüğü görüldü, geri kalan
metin/başlıklar lacivert kaldı. `typecheck`/`lint`/`format:check`/34 test
temiz.

### Ek — gerçek logo görseli uygulama ikonu/açılış ekranına (2026-09-07)

Faz 10'daki ikon/açılış eklentisi bir yer tutucuydu (lacivert zemin +
turuncu şimşek, gerçek logo değil). Mirza'nın masaüstündeki `logo.png`
kaynak alındı (492×486, pin+şimşek nane yeşili, harita+"route" lacivert,
zemin neredeyse `colors.paper`).

| Dosya                                                 | İçerik                                                         | Gerekçe                                                                                                                                                       |
| ----------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `assets/icon.png`                                     | Yalnızca pin+şimşek (sözcük işareti YOK), lacivert zemin, OPAK | iOS ikonu saydamlığı yok sayıyor/reddediyor; küçük boyutta metin okunmaz, sembol tek başına daha net                                                          |
| `assets/splash-icon.png`                              | Aynı pin+şimşek, SAYDAM zemin                                  | `app.config.ts`'teki `backgroundColor: '#0D2233'` zaten lacivert; "route" yazısı o zeminde görünmez olurdu, o yüzden yalnız sembol kullanıldı, ikonla tutarlı |
| `android-icon-foreground/-background/-monochrome.png` | Sırasıyla saydam pin, düz lacivert, beyaz siluet               | Android adaptive icon üç katmanı — güvenli alan payı bırakıldı (%55-72 kaplama)                                                                               |
| `favicon.png`                                         | Aynı tasarım, 196×196                                          | Web hedefi için                                                                                                                                               |

Üretim: `PIL` ile pin bölgesi kırpılıp zemine yakın pikseller saydamlaştırıldı
(renk-anahtarlama, kenar yumuşatmalı). Script `kararlar.md`'ye değil,
scratchpad'de kaldı — tek seferlik bir dönüşüm, tekrar çalıştırılacak bir
bakım aracı değil.

**Doğrulama:** `npx expo prebuild --clean` + native derleme sonrası
simülatörün ana ekranında gerçek ikon (lacivert kare + yeşil pin)
görüldü.

---

## 2026-09-07 — değişiklik kayıtları + sıradaki iş

Faz 0–10'un hem servis hem UI tarafı bitti (Faz 5 Türkiye çapı il/ilçe için
yeniden yapılandırıldı; DB öncelikli istasyon verisi eklendi). Aşağısı o
oturumların kayıtları; en üstte **şu an ne kaldığı**.

### Sıradaki iş

- **TomTom kredisi — ÇÖZÜLDÜ (2026-09-08).** Eski hesabın ücretsiz katman
  kredisi tükenmişti (403 `InsufficientFunds`, aynı hesapta yeni anahtar da
  çözmedi — kredi anahtar başına değil hesap başına). Yeni bir TomTom
  hesabıyla taze anahtar alındı, `.env` güncellendi. Not: anahtar hesap
  başına; bu hesabın da aylık payı bitince aynı hata döner.
- **5 il taraması — BİTTİ (2026-09-08).** Uşak/Van/Yalova/Yozgat/Zonguldak
  yeni anahtarla `--force --il=<ad>` ile tek tek tarandı (98 istek). Artık
  81/81 il `filteredAt`'li temiz belgeyle duruyor; "İl-atama ve dedup"taki
  253 iller-arası kopya sıfırlandı.
- **Rota başlangıç/varış akışı uçtan uca denenmedi** — kutular ve sonuç
  listesi doğrulandı ama "yer seç → rota hesaplansın" gerçek veriyle hiç
  çalışmadı. Artık TomTom anahtarı çalıştığına göre simülatörde denenebilir.
- **Kalan operatörlerin tarifeleri** — şu an yalnızca ZES, Trugo, Oncharge
  girili (~2.575 istasyon). WAT, Voltrun, Otopriz, Sharz, En Yakıt vb. elle
  bakılıp Firebase Console → `operatorPrices` koleksiyonuna eklenmeli; kod
  değişikliği gerekmiyor. Girili tarifelerin `checkedAt` tarihi de periyodik
  tazelenmeli.
- **Google enrichment — BİTTİ (2026-09-08).** Kalan 8 il (Ardahan,
  Kırklareli, Samsun, Sinop, Sivas, Şırnak, Tokat, Yozgat) tarandı; 41 yeni
  Google-only istasyon eklendi, 196 istek (~$6.27). Artık 81/81 il hem TomTom
  hem Google'dan geçti. (kararlar'daki "~40 il" tahmini yanlıştı — 73'ü
  önceki oturumda zenginleştirilmişti.) 30 günde bir `--force` ile tazelenir.
- **Cihaz doğrulaması / EAS build** — şu ana kadar her şey simülatör +
  Hermes export; gerçek Xcode/Gradle build ve EAS build yok. Kabul turu
  için `docs/audit-2026-09-07.md` "Cihazda son kabul turu".
- **Faz 9 çekmece etkileşimi** simülatörde elle test (sürükleme/arama-seçim).
- **S3** — Google Cloud Console'da anahtara paket-adı kısıtı + bütçe uyarısı
  (Directions/Routes canlı, gerçek para). **S7** — TomTom saklama şartları,
  kısmi cevaplı; bildirim özelliğinden önce netleşmeli. Bkz. "Açık Sorular".

### Faz 9 arayüzü (Selim)

Harita ekranına sürüklenen alt çekmece (yakındaki istasyonlar) + üstte
arama çubuğu ("Rota oluştur"). Ayrıntı ve gerekçeler → "Faz 9 arayüzü:
çekmece + arama". Kod + görsel doğrulama tamam; etkileşim testi
"Sıradaki iş"te.

### Faz 10 arayüzü (Selim)

İkon/splash gerçek e-route logosuyla üretildi (bkz. "Logoya göre marka
rengi" + eki). Loading/empty/error zaten tutarlıydı, ayrı normalizasyon
gerekmedi. Native derleme tuzağı: `ios/`/`android/` CNG (`.gitignore`),
yeni ikon için `npx expo prebuild -p ios --clean` şart; `pod install`
boş `LANG`'de çöküyor → `export LANG=en_US.UTF-8`.

### İleride — trafik/kaza/yol kapanması (2026-09-07, Mirza'ya hatırlatma)

Roadmap'te hiç yok — ne Faz 0-10'da ne de "Sonraki Fazlar" notunda. Şu an
rota hesabı (`routing.ts`) kaza, yol kapanması ya da anlık trafiği hesaba
katmıyor: alan maskesi bilinçli minimal tutuldu (maliyet katmanı yüzünden),
`routingPreference` hiç gönderilmiyor.

Eklenecekse iki ayrı seviye var:

1. **Trafiğe duyarlı süre** — `routingPreference: TRAFFIC_AWARE`. Küçük
   değişiklik ama Google'da üst fiyat katmanına çıkarabilir, önce kontrol
   edilmeli.
2. **Gerçek olay verisi** ("bu yolda kaza var" gibi ayrı uyarı/pin) — TomTom
   Traffic Incidents API (istasyon verisi için zaten TomTom kullanılıyor)
   ya da Google'ın trafik katmanı. Yeni servis dosyası + yeni harita katmanı
   gerektiren gerçek bir faz işi.

Faz 10'un "bilinen sınırlamalar" notuna girecek ya da ayrı bir faz olarak
ele alınacak — henüz karar verilmedi.

### Logo/tema düzeltmesi — açık zemin + istasyon pin'leri (2026-09-07, Mirza)

İlk denemede uygulama ikonu/açılış ekranı koyu lacivert zemin + yalnızca
pin simgesiyle yapılmıştı; bu **yanlıştı**. Kullanıcı gönderdiği logo açık
temalı ve "e-route" yazısı + slogan içeriyor, ikisi de eksikti. Düzeltme:

- `assets/icon.png`, `assets/splash-icon.png`, `assets/android-icon-*.png`,
  `assets/favicon.png` — gönderilen logonun tam hâliyle (pin + şimşek +
  "e-route" yazısı + "ENERJİNİ BUL, YOLUNA DEVAM ET" sloganı), `colors.paper`
  açık zemin üzerinde yeniden üretildi.
- `app.config.ts` — `expo-splash-screen` `backgroundColor` `#0D2233` →
  `#F1F4F6` (`colors.paper`), `imageWidth` `160` → `220` (tam logo daha
  geniş, yazı kırpılmasın diye).
- Android `monochrome` katmanı siyaha çevrildi — bu katmanı Android 13+
  zaten kendi rengiyle yeniden boyuyor, tonun önemi yok, yalnızca şekil/alfa
  önemli.

**İstasyon pin'leri — logo değil, ayrı ve modern.** İlk denemede harita
pin'leri de logodan kırpılıp yeniden renklendirilmiş PNG'lerdi
(`assets/markers/marker-dc.png`/`marker-ac.png`). Kullanıcı açıkça
düzeltti: _"konum pinlerine logoyu koy demedim, onları modern hale getir
ve küçült."_ PNG'ler silindi. Yeni yaklaşım `src/screens/MapScreen.tsx`
içinde saf React Native: `MaterialCommunityIcons` `lightning-bolt` ikonu,
24pt dolu daire (`colors.dc`/`colors.ac` zemin, `colors.paper` ince
kenarlık, beyaz ikon). Görsel dosya yok — vektör ikon her ölçekte keskin,
tema rengiyle otomatik uyumlu, önceki 34pt'lik görsel pin'den daha küçük.

Doğrulama: `typecheck`/`lint`/`format:check`/`test` (34/34) temiz. Native
rebuild (`expo prebuild --clean` + `pod install` UTF-8 fix + `expo run:ios`)
sonrası simülatörde görsel doğrulandı — ev ekranı ikonu ve harita pin'leri
ekran görüntüsüyle teyit edildi.

### Harita filtreleri + pin/splash iterasyonu (2026-09-07, Mirza — `main`'e merge)

DB öncelikli okuma katmanı `main`'e girdikten sonra Mirza üç UI commit'i
daha merge etti (`f0e2d5b`, `6bbc4f7`, `451ce82`). `MapScreen`/`App.tsx`
Selim'in alanı; sonradan Selim gözden geçirdi, bu kayıt o incelemeden.

| Konu                           | Karar                                                                                                                                                                                                                                | Not                                                                                                                                                                                                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Açılış logosu                  | `App.tsx`'e `MIN_SPLASH_DURATION_MS = 1500` — fontlar önbellekten anında yüklenince logo göz açıp kapayana kadar kaybolmuyor; splash `imageWidth` 220 → 300                                                                          | Font gerçekten geç yüklenirse zaten o an kapanır, 1,5 sn beklemez                                                                                                                                                                                                   |
| Uygulama ikonu                 | Wordmark ("e-route" yazısı) kaldırıldı — ikon yalnızca marka sembolü (pin+şimşek+harita), dolgu Expo Go seviyesine büyütüldü                                                                                                         | Küçük boyutta yazı okunmuyordu                                                                                                                                                                                                                                      |
| **Harita pin şekli**           | 24 pt düz daire → **36 pt damla** (`map-marker` + iç beyaz daire + şimşek), çapa `{x:0.5, y:1}` (uç koordinatı gösteriyor)                                                                                                           | `0d92921`'deki "modern küçük daire"nin yerine — **kasıtlı** (Selim onayladı). Not: `react-native-maps` özel marker'ı native bitmap olarak önbellekliyor, pin görünümü değişikliği Fast Refresh'te görünmüyor, tam yeniden başlatma gerekiyor                        |
| **HPC/DC/AC soket filtreleri** | Arama çubuğunun altında çipler; seçilince haritadaki pin'ler yalnızca eşleşen soketi olanları gösteriyor. HPC = DC soket `≥ 150 kW` (ayrı alan yok, `powerKw`'dan türetiliyor). Çekmecedeki "en yakın" listesi bilinçli etkilenmiyor | Arama sonuçları açıkken çipler gizleniyor (yer çakışması)                                                                                                                                                                                                           |
| **Filtre × 150 pin sınırı**    | Filtre `useAreaStations`e **predicate** olarak veriliyor; `MAX_PINS` (150) sınırı **süzme sonrası** uygulanıyor (`1ce616a`)                                                                                                          | Eskiden filtre, hook'un döndürdüğü "en yakın 150" listesini süzüyordu → DC-yoğun bölgede "AC" seçince gerçekte olandan az AC pin. Artık "en yakın 150 **eşleşen** istasyon". Seçenekler (sınırı yükselt / bilinen sınırlama bırak) reddedildi; predicate en doğrusu |

### Google — il önbelleği zenginleştirme (2026-09-07, Mirza)

Kullanıcı "Google'dan sadece Türkiye'deki istasyon konumlarını istiyorum"
dedi; sorulan iki soruya cevabı: (1) canlı arama değil, sadece
`provinceStations` il önbelleğine tek seferlik ekleme, (2) Google Places
API anahtarını kendisi Cloud Console'dan oluşturacak.

**Kapsam bilinçli dar tutuldu — yalnızca konum, TomTom'da olmayanlar.**
Google Places API (New) Nearby Search Pro katmanı $32/1000 istek; soket/güç/
adres gibi ayrıntılar daha pahalı alan gruplarına giriyor. Kullanıcı zaten
yalnızca konum istediği için `scripts/scanGoogleStations.ts` field mask'ı
`id,displayName,location` ile sınırlı — en ucuz katmanda kalıyor.

**Neden ayrı bir canlı sağlayıcı değil (`src/services/providers/` içine
girmedi):** kullanıcı açıkça "canlı arama değil" dedi. Ayrıca her kullanıcı
isteğinde ücretli bir üçüncü servise gitmek, TomTom birincil + OCM yedek
mimarisini gereksiz karmaşıklaştırır ve aylık maliyeti öngörülemez hale
getirirdi.

**Dedup:** aynı fiziksel istasyonun iki sağlayıcıda farklı koordinatla
(bina/otopark girişi farkı) çıkabileceği varsayılıp 120m eşik kondu —
altındakiler "TomTom'da zaten var" sayılıp atlanıyor. Bu eşik ölçülmedi,
mühendislik tahmini; ilk çalıştırmadan sonra yanlış pozitif/negatif
görülürse ayarlanabilir.

**Ön koşul:** il önce `scanProvinceStations.ts` (TomTom) ile taranmış
olmalı — dedup o veriye bakıyor. TomTom'suz il sessizce atlanıyor.

**Yeni istasyonlar `source: 'google'` ile aynı `stations` dizisine
ekleniyor** (ayrı koleksiyon değil) — uygulama zaten sağlayıcıdan bağımsız
`Station` tipini kullanıyor, ekranlar hangi kaynaktan geldiğini bilmek
zorunda değil. Tek fark: bu kaynaktaki istasyonlarda soket/güç/adres hep
boş/`null` — kullanıcı arayüzde bunu ayrıca ele almadı, `StationListItem`
zaten eksik alanları "—" ya da satırı hiç göstermeyerek karşılıyor.

**Maliyet freni:** günlük kota yoksa da (TomTom'daki gibi) her istek
ücretli olduğu için script kendi isteğini sayıp `MAX_REQUESTS_PER_RUN`
(500, ~$16) sınırına yaklaşınca duruyor ve tahmini maliyeti yazdırıyor.

Anahtar `GOOGLE_PLACES_API_KEY` — `EXPO_PUBLIC_` öneki YOK, çünkü yalnızca
Node script'i okuyor, uygulamanın JS paketine hiç girmiyor. Anahtar
`.env`'e eklendi; ilk turlar 2026-09-07'de çalıştırıldı. TomTom hız-sınırı
(429) düzeltmesi de bu sırada geldi: hücreler arası 150 ms + 429'da üstel
geri çekilme (`tomtomSearch`, git log `fix(scripts): TomTom taramasında hız
sınırı`).

**İlk turlardaki sayılar (63/81 vb.) tarihsel** — taramanın güncel durumu ve
iller-arası kopya düzeltmesi için → "İl-atama ve dedup" bölümü.

### Ayrı olay — main'e commit'lenmiş çözülmemiş git conflict (2026-09-07)

Bir `git stash pop` çakışması `054c97f` ("." commit'i) ile ÇÖZÜLMEDEN main'e
girmişti (conflict marker'ları `VehicleFormScreen.tsx`/`VehiclePicker.tsx`
içinde, `tsc` kırıktı). `7c1334b` ile revert edildi. **Ders:** bir
commit'ten hemen sonra `typecheck` çalıştır — özellikle stash/merge
kazasından sonra.

### İl-atama ve dedup — tarama şişmesi düzeltmesi (2026-09-07, Selim yönlendirdi)

**Sorun:** her il, kendi `boundingBox`'ından türetilen 25 km'lik bir
ızgarayla bağımsız taranıyordu. Kutular dikdörtgen, düzensiz il şekilleri
üstünde fena bindiriyor; sınır bölgesindeki bir ızgara hücresi 3-4 ilin
istasyonlarını birden döndürüyor ve her il taraması TÜM sonucu kendi
belgesine yazdığı için aynı fiziksel istasyon 3-4 `provinceStations/{il}`
belgesine kopyalanıyordu. Ölçüldü: **13.048 benzersiz istasyon → 20.949
kayıt (%60 şişme)**, 6.014 istasyon 2+ ilde tekrar, 11.347 kayıtta
`province` alanı belge ilinden farklı.

| Konu                           | Karar                                                                                                                | Gerekçe                                                                                                                                                                                                                                            |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| İl-atama                       | Yeni saf yardımcı `provinceForPoint(coords)` — `src/data/turkeyProvinces.ts`                                         | Noktayı içeren `boundingBox`'lar arasından **il merkezi en yakın** olan. Hiçbirine düşmezse `null` (Rodos gibi yurt dışı noktalar yazılmıyor). Poligon sınır dosyası gerektirmiyor; kesinlik iddiası yok ama iller-arası kopyayı kökten kaldırıyor |
| Nerede uygulanıyor             | `scanProvinceStations.ts` + `scanGoogleStations.ts` — yazmadan önce `filter(s => provinceForPoint(s.coords) === il)` | İki script de aynı per-il ızgarayı kullanıyor; ikisine de gerekli                                                                                                                                                                                  |
| Ödenmiş Google verisi          | `--force` re-scan'de belgedeki `source:'google'` istasyonları (bu ile ait + TomTom'la <120 m çakışmayan) korunuyor   | `scanGoogleStations` istek başına ücretli; `--force` belgeyi baştan yazınca kaybolmasınlar                                                                                                                                                         |
| Resume                         | `--force` artık `filteredAt` alanı yazıyor; bugün zaten filtreli taranmış ili atlıyor                                | Tek `--force` çalıştırması 1800 istek sınırına takılıyor (81 il ~2300 istek); ertesi çalıştırma baştan başlamak yerine kaldığı yerden devam ediyor. 30 gün sonraki tazelemede `filteredAt` eski olacağı için atlama devreye girmez                 |
| Yakın-kopya (<60 m, farklı id) | **Dokunulmadı**                                                                                                      | ~1.100 çift var; "aynı sahada birden çok cihaz" mı "aynı istasyonun tekrarı" mı belirsiz, birleştirmek riskli — ayrı iş                                                                                                                            |

**Sonuç (2026-09-07):** 76/81 il temizlendi → benzersiz **12.571** istasyon
(11.874 TomTom + 697 Google), iller-arası kopya 7.901 → **253**. Kalan 253
kopya yalnızca henüz taranamayan 5 ilden (Uşak, Van, Yalova, Yozgat,
Zonguldak — TomTom kredisi bitmişti, HTTP 403).

**Kapanış (2026-09-08):** yeni TomTom anahtarıyla o 5 il de `--force
--il=<ad>` ile tarandı — Uşak 46, Van 43, Yalova 99, Yozgat 43, Zonguldak
56 TomTom (+ korunan 12 Google), 253 komşu-il kaydı elendi. Artık **81/81
il** `filteredAt`'li; iller-arası kopya **253 → 0**. Ardından Google
enrichment de tamamlandı (aynı gün, kalan 8 il, +41 istasyon) — 81/81 il
her iki kaynaktan geçmiş durumda.

**Firestore kuralları:** `firestore.rules` bu tarihte Firebase Console'a
publish edildi — uygulama artık `provinceStations` önbelleğini gerçekten
okuyor (öncesinde izin hatası sessizce yutulup canlı ızgaraya düşülüyordu).

**Sahiplik:** `scripts/` + `src/data/` değişti; `src/data/` sahiplik satırı
(Selim) geçerli. DB-öncelikli okuma tarafı ayrı iş — bkz.
`docs/superpowers/specs/2026-09-07-db-oncelikli-istasyon-verisi-tasarim.md`.

**Ek (2026-09-17, V2 A2, Mirza):** `scripts/writeProvinceStationCounts.ts` —
her ili okuyup (`source !== 'google'`, `access !== 'restricted'`) sayarak
`meta/provinceStationCounts`'a yazar. `npm run province-counts` ile elle,
ayrıca `scan-provinces`/`dedupe-provinces`'ın sonunda (bir şey değiştiyse)
otomatik çağrılıyor. Amaç: Türkiye görünümünde (çerçeve > 12 il) her ilin
istasyonunu tek tek yüklemeden il balonunda sayı göstermek —
`src/services/provinceStationCounts.ts` istemci tarafı okur,
`stationStore.ensureProvinceCounts` önbellekler, `useMapStations` kullanır.
Kural: `firestore.rules` → `meta/provinceStationCounts`, `allow write: if false`.

### EPDK karşılaştırması → özyinelemeli ızgara + yakın-kopya + parçalı belge (2026-09-08)

EPDK'nın Eylül 2026 halka açık istasyon listesiyle (16.759 kayıt = 13.055
halka açık + 3.704 özel; **koordinat yok**, sadece adres+ilçe+il)
karşılaştırıldı. İki sorun çıktı, ikisi de düzeltildi.

| Konu                      | Karar                                                                                                                                                                                                                                                                                      | Gerekçe                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Yoğun ilçelerde eksik     | **Özyinelemeli ızgara** — `scanProvinceStations.collectCircle`: daire 100'e çarptıkça 0.75 yarıçaplı 4 alt daireye özyinelemeli iniyor (`MAX_SPLIT_DEPTH=4`, `MIN_CELL_RADIUS_M=4000`)                                                                                                     | TomTom istek başına 100 sonuç veriyor, sayfalama yok. Tek çeyrek bölme Çankaya (439)/Kadıköy/Üsküdar gibi ilçelerde yetmiyordu: İstanbul %50, Ankara %73 kapsanmıştı. Sonra: İstanbul 1.335 → **3.349**, Ankara 953 → **1.781**; Kadıköy/Üsküdar/Ümraniye önceden **0**'dı, şimdi 179/164/346                                                                                                                                                                                                           |
| DB fazlası (~40 il >%100) | **Yakın-kopya birleştirme** — `scripts/stationDedup.ts` → `mergeNearDuplicates`: 50 m içindeki iki kayıt, **normalize işletmeci adı** VEYA **normalize istasyon adı** (jenerik "Şarj istasyonu" hariç) eşitse tek kayda iniyor; `id` sabit (puanlar ona bağlı), zengin ayrıntılar emiliyor | Bindiren daireler aynı istasyonu farklı `id` + birkaç metre kaymış koordinatla döndürüyor; TomTom bazen markasız (`operator=null`) döndürdüğü için yalnız işletmeci eşleşmesi kaçırıyordu (Malatya'da tek "MKS-ŞARJ" hub'ı 24 kayıt). **Farklı işletmeci + farklı ad** olan yakın çiftler DOKUNULMUYOR (forecourt'ta ZES+Trugo ayrı ayrı kullanılabilen gerçek istasyonlar). `dedupeProvinceStations.ts` yeniden taranmayan illeri temizledi (**50 ilde 319** operatör turu + **27 ilde 87** isim turu) |
| Halka açık / özel         | **Ayrım yapılmıyor** (Selim kararı)                                                                                                                                                                                                                                                        | TomTom/Google verisinde halka açık/özel alanı yok; ayırmanın tek yolu EPDK listesini geocode edip konuma göre eşleştirmek — istenmedi. TomTom pratikte sürücünün şarj ettiği yerleri listeliyor, EPDK-"Özel"lerin çoğu fiilen halka açık. Ankara'nın EPDK-halka açığa göre %135'i: incelendi, fazlanın çoğu forecourt'ta yan yana **farklı** operatörler + gerçek özel istasyonlar — silinemez. Kapsama > kesinlik, kabul                                                                               |
| 1 MiB belge sınırı        | **Parçalı belge** — `scripts/provinceStore.ts`: >800 istasyonlu il `provinceStations/{il}` ana belgesinde `partCount` + `provinceStations/{il}/parts/{n}` alt koleksiyonu. Okuma: `provinceStationsCache` (Web SDK) ve `provinceStore.readProvince` (Admin) parçaları birleştiriyor        | İstanbul 3.334 istasyon = ~1,7 MB, Firestore'un belge başına 1 MiB sınırını aşıyor. Şema değişmedi, veri kaybı yok. **Parçalı iller: İstanbul (5), Ankara (3), Antalya (2).** `--redo` bayrağı: `--force` + "bugün tarandı" atlamasını da yok sayar (kotadan yarım kalan günü baştan almak için)                                                                                                                                                                                                        |

**Sonuç (2026-09-08):** DB **15.098 istasyon** (14.377 TomTom + 721 Google),
81/81 il. İstanbul yeni TomTom anahtarıyla tekrar tarandı → birebir aynı
(3.331 TomTom, 906 istek): önceki tarama kotadan yarım kalmamış. DB /
EPDK-halka açık = **%116** (fazla = kabul edilen özel istasyonlar + yan yana
farklı operatörler). Kalan tek gerçek eksik **Kayseri %73** (230 → Google
`--force` ile +22 → 252) — geri kalan ~90 istasyon ne TomTom'da ne Google'da.

**Firestore kuralları:** `parts/{n}` bloğu Console'a publish edildi
(2026-09-08). Doğrulandı — anonim giriş + Web SDK ile İstanbul (5 parça,
3.334), Ankara (3, 1.769), Antalya (2, 851) okunuyor; uygulamada İstasyonlar
→ İl: İstanbul "3.334 içinden" gösteriyor (canlı ızgaraya düşmüyor).

### EPDK geocode-eşleştirme — halka açık/özel etiketi (2026-09-08, UYGULANDI)

TomTom/Google verisinde "halka açık / özel" alanı yok. EPDK'nın listesinde
var ama koordinat yok. Çözüm: EPDK'nın 16.759 adresini Google Geocoding ile
koordinata çevir, il il en yakın DB istasyonuyla eşle, EPDK'nın
`Hizmet Şekli`'ni istasyona `access` alanı olarak taşı; uygulama varsayılan
görünümde `restricted` olanları gizlesin.

| Konu       | Karar                                                                                                                                                                                       | Not                                                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Geocode    | Google Geocoding API, `scripts/geocodeEpdk.ts` — önbellekli (`scripts/.cache/`), retry'lı                                                                                                   | 16.759 adres, 0 hata. Kesinlik: %56 bina (ROOFTOP/interp), %19 sokak, %25 mahalle merkezi (APPROXIMATE). Maliyet: ilk 10k/ay ücretsiz → 6.759 ücretli ≈ **$34** |
| Eşleştirme | `scripts/epdkMatch.ts` (saf, test'li) + `matchEpdk.ts` — marka aynıysa 1200 m yarıçap, değilse geocode kesinliğine göre 300-1000 m; açgözlü atama, skor = yakınlık + marka + ad + güç       | EPDK "Marka" sütunu bizim `operator` ile eşleşiyor ("zes"→"ZES")                                                                                                |
| Şema       | `Station.access?: 'public' \| 'restricted' \| 'unknown'` (`src/types/station.ts`). `scripts/applyEpdkAccess.ts` `epdk-match.json`'u `provinceStations` belgelerine işliyor                  | `--force` yeniden tarama var olan istasyonların `access`'ini KORUYOR; yeni gelen etiketsiz → sonraki eşleştirmede alır. `firestore.rules` değişmedi (alan)      |
| Süzme      | `src/store/stationFilters.ts` — `showRestricted` (varsayılan `false`). 4 okuma yolu da (`useAreaStations`/`useProvinceStations`/`useLiveLocation`/`useRouteStations`) `restricted`'i eliyor | `unknown` ve alansız HER ZAMAN görünür — yalnızca kesin `restricted` gizli. StationsScreen → Filtrele → "Özel istasyonlar: Gizli/Göster"                        |

**Sonuç (DB 15.098):** halka açık **7.678 (%51)**, özel **2.190 (%15)**,
bilinmiyor **5.230 (%35)**. Varsayılan görünümde **12.908** istasyon (özel
gizli) → EPDK-halka açık 13.055 ile **%99**. **Ankara 1.769 → 1.295**
(EPDK-halka 1.312, %99 — çeneye çarpan sorun çözüldü). İstanbul 3.334 →
2.406, Antalya %95, İzmir %88. Simülatörde doğrulandı (İstanbul listesi
"3.334 içinden" → "2.406 içinden", Filtrele anahtarı geri getiriyor).

**Sınırlar:** %35 "bilinmiyor" gizlenmez (bir kısmı aslında özel — Muğla
gizleme sonrası hâlâ %133, Diyarbakır %128; kıyı/kırsal illerde geocode
zayıf). Güven büyük şehirlerde yüksek (İstanbul/Ankara %75-84 eşleşme),
turistik illerde düşük (Muğla/Antalya %45-64). `restricted` sayısı **alt
sınır**. EPDK listesi ~aylık yenileniyor: `geocode-epdk` (önbellekli, ~$0) →
`match-epdk` → `applyEpdkAccess` tekrar çalıştırılır.

---

## Alınan Kararlar — DB öncelikli istasyon verisi, okuma tarafı (2026-09-07, Selim yönlendirdi)

Spec: `docs/superpowers/specs/2026-09-07-db-oncelikli-istasyon-verisi-tasarim.md`
Plan: `docs/superpowers/plans/2026-09-07-db-oncelikli-istasyon-verisi.md`

Harita, İstasyonlar listesi, en yakın çekmecesi ve rota koridoru artık canlı
TomTom aramasından değil, `provinceStations/{il}` Firestore önbelleğinden bir
bellek deposuyla okuyor. Amaç: harita bir il içinde kaydırılırken sıfır ağ
isteği (kaydırma gecikmesi çözüldü) + il/ilçe listesinin Türkiye'nin tamamını
kapsaması.

| Konu                          | Karar                                                                                                                                       | Gerekçe                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Katman                        | `stationRepository.loadProvince` (Firestore → yoksa canlı ızgara) → `stationStore` (Zustand, il başına önbellek, oturum boyunca) → hook'lar | Tek "il istasyonlarını getir" kapısı; il bir kez yükleniyor, oturum boyunca duruyor      |
| Hangi il(ler)                 | `provinceForPoint` (mevcut) + yeni `provincesForBounds` / `provincesForPolyline` — saf, `src/data/turkeyProvinces.ts`                       | Harita çerçevesi / GPS / rota kutusu → hangi il belgeleri yüklenecek. Ağ yok             |
| Harita pin sınırı             | Çerçeveye düşen + merkeze en yakın **150** pin (`useAreaStations`)                                                                          | İstanbul 1.386 istasyon; hepsini çizmek haritayı kilitler. Kümeleme ayrı iş              |
| Canlı kalan                   | `chargingStations.searchStations` yalnızca taranmamış il yedeği (`liveGridSearch`) ve canlı doluluk için; ekranlar doğrudan çağırmıyor      | 5 il henüz taranmadı; onlar için canlı ızgara devrede                                    |
| İl seçili değilse ("yakınım") | GPS'ten `provinceForPoint` ile il türetilip aynı `useProvinceStations` yoluna                                                               | İki ayrı veri kaynağı yerine tek yol; `StationsScreen`'deki `useStations` çağrısı kalktı |
| `StationDetailScreen`         | Değişmedi (Station'ı navigasyon parametresiyle alıyor); doluluk canlı kalıyor                                                               |                                                                                          |

**Yeni dosyalar:** `src/services/stationRepository.ts`, `src/store/stationStore.ts`,
`src/hooks/useAreaStations.ts`. **Değişen:** `useProvinceStations`,
`useLiveLocation`, `routeStations.findStationsAlongRoute`, `regionSearch`
(`liveGridSearch` ayrıldı), `MapScreen`, `StationsScreen`.

**Sahiplik:** `MapScreen`/`StationsScreen` Selim'in alanı; kullanıcı
yönlendirdi. `src/data/` içindeki saf coğrafi yardımcılar (`provinceForPoint`,
`provincesForBounds`, `provincesForPolyline`) de burada.

**Doğrulama:** `typecheck`/`lint`/`format:check` temiz, `npm test` (57 → +
yeni testlerle) geçiyor. Gerçek cihaz + tam tarama sonrası simülatör kabul
turu ayrı (kaydırma gecikmesi, il seçimi, rota koridoru, taranmamış il canlı
yedeği).

## Alınan Kararlar — Firestore referans koleksiyonları + arayüz cilası (2026-09-07 akşamı, Mirza)

Selim'in "Harita filtreleri + pin/splash iterasyonu" kaydından SONRAKİ iş.
Commit'ler: `0fdb1a1`, `e29b765`, `e174a8e`, `f8669a4`, `919b348`, `38e51de`,
`f31ce41`, `9948162`, `7ddb584`, `5df881d`, `591b1ba`, `56d561b`, `85bb276`,
`f2384df`. Çoğu `src/screens/` + `src/components/` yani Selim'in alanı;
kullanıcı sözlü olarak yönlendirdi (bkz. "Sahiplik" tablosundaki
`StationPin` satırı).

### Referans koleksiyonu deseni — `vehicleCatalog`, `operatorPrices`

İki yeni Firestore koleksiyonu, ikisi de aynı desende: **insan tarafından
girilen, herkese aynı görünen, istemcinin yazamadığı** veri. Amaç tek:
içerik değiştiğinde uygulama sürümü çıkmak zorunda kalmamak.

| Konu            | Karar                                                                                                                                     | Gerekçe                                                                                                                                  |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Neden Firestore | Araç kataloğu `src/data/vehicleCatalog.ts` içinde statikti; BYD Atto 2 gibi yeni bir model listeye girsin diye kod + sürüm gerekiyordu    | Console'dan belge eklemek yetiyor                                                                                                        |
| Belge şekli     | **Model/operatör başına ayrı belge**, tek belge içinde dizi değil                                                                         | Console'da "Add document" ile beş alan doldurmak, iç içe bir dizinin içine map eklemekten kolay. Katalog küçük (~40), oturumda tek okuma |
| Okuma           | `fetchVehicleCatalog` / `fetchOperatorPrices` → hook'ta **modül seviyesinde önbellek** (oturumda bir kez)                                 | `stationStore` ile aynı fikir ama tek küçük liste olduğu için Zustand'a gerek yok                                                        |
| Bozuk kayıt     | Belge belge doğrulanıp geçersizler **atlanıyor**, hata fırlatılmıyor                                                                      | Console'dan elle girilen tek hatalı kayıt tüm seçiciyi boşaltmamalı                                                                      |
| Yedek           | Katalog: ağ yoksa VEYA koleksiyon boşsa `VEHICLE_CATALOG` statik listesi. Fiyat: yedeği yok, tarife yoksa eskisi gibi "Bilinmiyor"        | Katalog bir kolaylık; kullanıcıyı hata ekranıyla durdurmaktansa biraz eski listeyle devam. "Listede yok, elle gir" çıkışı zaten duruyor  |
| Kurallar        | İkisi de `allow read: if request.auth != null; allow write: if false;`                                                                    | `provinceStations` ile aynı: Admin SDK dolduruyor, `if false` istemci kodu hatasına karşı savunma                                        |
| Tohumlama       | `npm run seed-vehicle-catalog`, `npm run seed-operator-prices` — belge kimliği içerikten türetiliyor, `--force` olmadan var olanı ezmiyor | Idempotent; Console'dan elle düzeltilmiş bir değer script tekrar çalışınca kaybolmasın                                                   |

Statik `vehicleCatalog.ts` **silinmedi**: hem çevrimdışı yedek hem tohumlama
kaynağı. BYD Atto 2 ikisine de eklendi — değerleri (45.1 kWh / ~65 kW DC)
üreticinin genel verisinden, 2025 modeli olduğu için kodda "DOĞRULANMALI"
notu var.

### İstasyon fiyatı — neden "operatör + tip" ve neden yaklaşık

Kullanıcı "operatörlerin sitesinden güncel fiyatları entegre et" dedi.
Araştırma sonucu tasarımı değiştirdi:

| Bulgu                                                                                                                     | Sonuç                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Ne TomTom ne OCM istasyon başına fiyat veriyor (`Station.price` TomTom'da **her zaman** null)                             | Fiyatın tek kaynağı operatörün ilan ettiği tarife                                                                         |
| Operatörler fiyatı istasyona göre değil **güç tipine** göre yayımlıyor (AC / DC / HPC)                                    | Model "operatör + tip"; `priceForStation` istasyonun `currentType` + `maxPowerKw`'ından tipi seçiyor (HPC eşiği 150 kW)   |
| ZES kendi sayfasında: _"Fiyatlar lokasyon bazlı değişebilir, güncel fiyatı uygulamamızdan görün"_ (Oncharge'da da aynısı) | İlan edilen tarife **kesin tutar değil**. Arayüz `≈` ile ve `checkedAt` tarihiyle gösteriyor, detayda tam uyarı metni var |
| Firestore'da 81 ilde **12.824 istasyon, 115 farklı operatör**; **~%30'unun operatörü bilinmiyor**                         | O istasyonlar için fiyat hiçbir zaman gösterilemez. Uydurmaktansa "Bilinmiyor" demek doğru                                |
| Otomatik kazıma denendi: WAT'ın fiyat menüsü JS ile açılıyor, Voltrun bot doğrulama arkasında, birkaç sitenin yolu 404    | Kazıma hem kırılgan hem sitelerin şartlarına takılabilir. Fiyat **insan** tarafından okunup Console'a giriliyor           |

Girilen tarifeler (7 Eylül 2026'da sitelerinden okundu): **ZES** (AC 9,99 /
DC 12,99 / HPC 16,49), **Trugo** (AC 9,95 / DC 14,98), **Oncharge**
(AC 9,99 / DC 13,50). Üçü toplam ~2.575 istasyonu kapsıyor. Fiyat üç yerde
görünüyor: istasyon detayı (tam uyarı), liste kartı ve harita kartı (kısa).

**Tarifeler eskir.** `checkedAt` kullanıcıya gösteriliyor, yani eski bir
tarife sessizce yanlış görünmüyor. Güncelleyen kişi tarihi de güncellemeli.

### Harita ölçeği, çekmece yüksekliği, `mapPadding`

| Konu                      | Karar                                                                                                                                                 | Gerekçe                                                                                                                                                                                             |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Çekmece kapalı yüksekliği | 56 pt → **294 pt** (tutamaç + iki kart + araları)                                                                                                     | Kullanıcı her açılışta çekmeceyi sürüklemeden en yakın iki istasyonu görüyor. **Ekran oranı değil sabit yükseklik**: kart yüksekliği içeriğe bağlı, oran verilince üçüncü kartın yarısı görünüyordu |
| Yakınlaştırma             | Sabit `0.02°` delta → çerçeve, çekmecenin kapatmadığı **görünür alanın ölçeğinden** ve en-boy oranından üretiliyor (`YAKIN_METRE_BASINA_NOKTA = 4.2`) | Derece, ekranda ne kadar yer kaplayacağını bilmiyor; çekmece açılınca veya cihaz değişince aynı delta farklı ölçeğe denk geliyordu                                                                  |
| Sabitlenen değişmez       | "Ne kadar mesafe görünsün" **değil**, "ne kadar yakın görünsün" (nokta başına metre)                                                                  | Tersi denendi: görünür mesafe sabitlenince çekmece açıkken harita 2,4 km'yi dar şeride sıkıştırıp ölçeği belirgin kaydırdı                                                                          |
| `mapPadding` üst          | Alttaki çekmeceye ek olarak **üstteki arama çubuğu + filtre çipleri** de düşülüyor (`useSafeAreaInsets` + katman yükseklikleri)                       | Çekmece açıkken "beni bul" mavi noktayı arama çubuğunun **arkasına** ortalıyordu. Aynı değer görünür alan hesabına da giriyor, yoksa ortalama ile yakınlaştırma farklı dikdörtgene bakardı          |

Yakınlaştırma değeri eski davranıştan kalibre edildi (~2,4 km / ~580 pt),
yani seviye değişmedi, yalnızca tutarlı hâle geldi.

### Rota — başlangıç noktası artık seçilebiliyor

| Konu             | Karar                                                                                                           | Gerekçe                                                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| İki arama kutusu | "Nereden?" (boş = bulunduğun konum) + "Nereye gidiyorsun?"                                                      | Başlangıç sabit olarak kullanıcının konumuydu                                                                                   |
| Ortak mantık     | Geciktirme + kuşak sayacı + seçim sonrası susma `usePlaceSearch` hook'una taşındı                               | Aynı 40 satır iki kutu için iki kez yazılmasın                                                                                  |
| Tetikleme        | Rota hesaplama **effect değil olay işleyicisi**; başlangıç değişince varış zaten seçiliyse yeniden hesaplanıyor | `coords` canlı konumla değiştiği için effect'e bağlanırsa kullanıcı yürüdükçe ücretli Directions çağrısı tekrarlanırdı          |
| Konum izni       | Ekran artık izin **yokken de kullanılabiliyor**; sonuç listesi "başlangıç yok" dalının ÜSTÜNE alındı            | Başlangıç elle seçilebildiğine göre izinsizlik artık çıkmaz değil. Liste alt dalda kalsaydı izin vermeden başlangıç yazılamazdı |

### İl/ilçe seçicisinde arama + "Tümü"

81 il ve büyük illerin ilçe listesi kaydırmakla uzun sürüyordu. Tek arama
kutusu iki listeye birden hizmet ediyor (il görünümündeyken iller, ilçe
görünümündeyken ilçeler), görünüm değişince sorgu sıfırlanıyor. Eşleştirme
Türkçe'ye duyarlı (`toLocaleLowerCase('tr')`) — "İzmir" araması "izmir" ile
eşleşiyor. "İlin tamamı" → **"Tümü"**; arama sırasında bu satır gizleniyor
(ilçe değil, sorguyla eşleşmesi beklenmiyor). Liste yüksekliği 420 → 364:
arama kutusu eklenince panel `Sheet`'in %85 sınırını aşıp "Uygula"yı
kırpıyordu.

### Ekranlar arası bağlantı denetimi

Kullanıcı "tüm ekranlar birbirine entegre mi kontrol et" dedi. Üç boşluk
çıktı, üçü de kapatıldı:

| Nereden               | Detay | Haritada göster  | Rota oluştur   |
| --------------------- | ----- | ---------------- | -------------- |
| Harita pini (kart)    | ✅    | — (zaten harita) | ✅             |
| Harita çekmecesi      | ✅    | ✅ _(yeni)_      | ✅ _(yeni)_    |
| İstasyonlar listesi   | ✅    | ✅ _(yeni)_      | ✅ _(yeni)_    |
| **İstasyon detayı**   | —     | —                | ✅ _(yeni)_    |
| Rota koridoru listesi | ✅    | — _(bilinçli)_   | — _(bilinçli)_ |

En önemlisi sorulanın dışındaydı: **istasyon detayında rota oluşturma hiç
yoktu**, yalnızca harici harita uygulamasını açan buton vardı. Her yerden
detaya giriliyor ama oradan rotaya dönüş olmadığı için kullanıcı geri çıkıp
istasyonu listede yeniden aramak zorundaydı.

- `StationListItem`: `onShowOnMap` / `onCreateRoute` **opsiyonel** prop —
  verilmezse buton çıkmıyor. Rota koridoru listesi ikisini de almıyor:
  kullanıcı zaten rotanın haritasında ve oradaki bir istasyona rota kurmak
  mevcut rotayı bozardı.
- `TabParamList.Map`'e `focusStation`: listeden "Haritada göster" bunu
  gönderiyor, `MapScreen` haritayı oraya götürüp kartını açıyor. Aynı
  istasyonu ikinci kez işlememek için ref'li koruma (`RouteScreen`'deki
  `destination` işleyicisiyle aynı desen).
- Harita çekmecesindeki "Haritada göster" navigasyon yapmıyor, zaten
  haritadayız: çekmeceyi kapatıp istasyona odaklanıyor.
- `stationToPlace` (`services/routing.ts`) — üç ekran da aynı
  `Station → PlaceResult` eşlemesini yapıyordu.

### `react-native-maps` marker bitmap tuzağı — ikinci kez ve çözümü

Selim'in kaydında geçen tuzak (özel marker native tarafta bitmap olarak
önbellekleniyor, görünüm değişikliği Fast Refresh'te yansımıyor) seçili
pin'i büyütürken **tekrar** çıktı: `secili` prop'unu değiştirmek haritayı
güncellemiyor.

**Çözüm:** `Marker`'ın `key`ine seçili durumu katmak
(`key={bu ? id + '-secili' : id}`). Anahtar değişince marker yeniden
kurulup yeni bitmap üretiliyor. Seçim başına yalnızca **iki** marker
etkilendiği için `tracksViewChanges` açmaktan ucuz. Seçili pin %35 büyük ve
`zIndex` ile komşularının üstünde — kalabalık bölgede kartın hangi pine ait
olduğu belli olsun diye.

Ayrıca liste kartındaki **"(kuş uçuşu)"** kaldırıldı: metin iki dosyada
yazılıyordu, `c257a45` yalnızca istasyon detayını düzeltmişti. Metin gidince
`sapma` koşulunun iki dalı aynı değeri üretti, koşul da kalktı — mesafenin
ne olduğunu zaten etiket söylüyor ("Uzaklık" / "Rotadan sapma").

### TomTom: günlük kota değil, **kredi bitti**

"Sıradaki iş"teki "günlük kota dolduğu için 403" teşhisi artık geçerli değil.
Uç noktaya doğrudan istek atınca dönen cevap:

```
HTTP 403 — {"code":"InsufficientFunds","message":"You do not have enough credits to perform this action"}
```

Yani gün dönünce kendiliğinden sıfırlanmıyor; ücretsiz katman kredisi
tükenmiş. **Etkilenen:** yer araması (rota varış noktası), taranmamış il
canlı yedeği, istasyon detayındaki canlı doluluk. **Etkilenmeyen:** harita,
listeler, rota koridoru — hepsi `provinceStations` önbelleğinden okuyor.
DB öncelikli mimarinin karşılığını verdiği yer tam olarak burası.

Bunun doğrudan sonucu: **rota başlangıç/varış seçimi uçtan uca
denenemedi.** Kutuların aramayı tetiklediği ve sonuç alanının doğru kutuya
bağlandığı doğrulandı, ama "yer seç → rota hesaplansın" akışı gerçek veriyle
hiç çalışmadı. Kredi yenilenince ilk iş bu.

**Güncelleme (2026-09-08):** yeni bir TomTom hesabından taze anahtar alınıp
`.env`'e konuldu; API yeniden çalışıyor. Aynı hesapta ikinci bir anahtar
üretmenin faydası olmadı — `InsufficientFunds` hesap bazlı, anahtar bazlı
değil. 5 il taraması bu anahtarla tamamlandı. Rota akışının simülatör
denemesi hâlâ açık.

---

### Rota-üzeri istasyon + canlı yol tarifi — routing sağlayıcı (2026-09-08)

Kullanıcı "rota üzerinde ara"yı Google/Apple Maps'ten üstün yapmak +
uygulama içinde sessiz canlı rehber istiyor. İki spec'e bölündü:
**Spec 1** — statik rota planlamada akıllı istasyon araması
(`docs/superpowers/specs/2026-09-08-akilli-rota-uzeri-istasyon-tasarim.md`).
**Spec 2** (sonra) — sessiz canlı rehber (takip kamerası + sıradaki dönüş +
yeniden hesaplama).

| Konu                           | Karar                                                                                                                                                     | Gerekçe                                                                                                                                                                                                                                  |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sapma metriği                  | **Hibrit** — istemcide dik geçit (≤600 m) → `<150 m` "2×dik" formülü, `150–600 m` gerçek sürüş süresi ölçülür; gidiş-dönüş sapma > 10 dk → listeden düşer | Bugünkü dik-mesafe sıralaması Google'ın "uzak istasyon" hatasını tekrarlıyor (800 m dik = 15 dk sapma olabilir)                                                                                                                          |
| Routing motoru                 | **Self-host OSRM** (`osrm.cihatsengun.com`, patron kurdu; OpenStreetMap yol verisi, Türkiye extract). Google Route Matrix **değil**                       | Google Matrix istek başına ücretli (10k/ay sonrası $5/1.000 element) + ToS sonucu önbelleğe almayı/paylaşmayı yasaklıyor. OSRM $0, önbelleğe alınabilir, ToS-temiz (OSM ODbL — atıf yeter). `routeMatrix.ts` sağlayıcı arayüzü arkasında |
| DB önbelleği                   | **Yok**                                                                                                                                                   | OSRM ücretsiz olunca "bir kez hesapla, DB'ye at" gereksiz karmaşa (Firestore okuması `/table`'dan yavaş, precompute job bayatlıyor). Oturum-içi bellek önbelleği + "2×dik" yedeği yeter                                                  |
| Harita gösterimi               | **Google Maps SDK'da kalıyor**                                                                                                                            | Mobilde ücretsiz + sınırsız; MapLibre göçü haftalar götürür, ~0 TL kazandırır. Routing OSRM'ye geçince Google'a bağlılık zaten çözülüyor (rota bilgisi yanında "© OSM · OSRM" atıfı)                                                     |
| Maliyet                        | OSRM sunucusu: ~€5-10/ay sabit (patron karşılıyor). İstek başı $0                                                                                         | Google'ın "şimdi $0 ama 500 kullanıcıda ~$450/ay"ına karşı                                                                                                                                                                               |
| `computeRoutes` (sürülen rota) | Şimdilik Google Directions; OSRM `/route`'a taşınması **ayrı iş**                                                                                         | Spec 1 kapsamı dışı; OSRM zaten kurulu olduğu için sonradan kolay                                                                                                                                                                        |

**Ön koşul:** OSRM URL'si `.env` → `EXPO_PUBLIC_OSRM_URL`. Halka açık
lansmandan önce patron API anahtarı / rate-limit koymalı (şu an açık).

**Uygulama görev bölüşümü (eşzamanlı, plana göre —
`docs/superpowers/plans/2026-09-08-akilli-rota-uzeri-istasyon.md`):**

- **Phase 0 (ortak, önce `main`'e):** `src/utils/geo.ts` →
  `projectOntoPolyline` + `cumulativeAlong`; `src/types/route.ts` →
  `RouteStation` yeni şekli + `formatDetourLabel` + `compareRouteStations`.
  Sözleşme; ikisi de buradan dallanır.
- **Track A → Mirza** (`src/services/`, `src/config/`): `routeMatrix.ts`
  (yeni, OSRM `/table` sarmalayıcı), `routeStations.ts` (yeniden yaz — iki
  aşamalı boru hattı), `env.osrmUrl`. `src/screens/`+`src/components/`'e
  DOKUNMAZ.
- **Track B → Selim** (`src/screens/`, `src/components/`, +
  `src/hooks/useRouteStations.ts`): `useRouteStations` yeni imza, `RouteScreen`
  araç soketi + atıf, `RouteStationList`+`StationListItem` sapma etiketi +
  soket rozeti. `src/services/`'e DOKUNMAZ (mock ile çalışır).
- Çakışma yüzeyi yalnız Phase 0'daki `route.ts` + `geo.ts`; sonrası paralel.
- **Test:** pure-logic birim testleri Vitest'te (TDD + `npm test` kapısı,
  minimum). TestSprite bu RN uygulamasına oturmadı (web URL / sahip olunan
  HTTP API yok); plan Vitest testleriyle ilerliyor. E2E = elle simülatör
  (B3 son adım, insan işi).

**Durum (2026-09-08):**

- **Phase 0 → `main`'de bitti** (`e22b78a`): P0.1 geo, P0.2 `RouteStation`
  şekli, **P0.3** — `findStationsAlongRoute(route, opts)` imzası +
  `FindRouteStationsOptions` (B1 ve A2 aynı imzayı beklediği için sözleşmeye
  eklendi; gövde hâlâ stub).
- **Track B → `origin/selim/rota-uzeri-istasyon` dalında bitti** (B1+B2+B3,
  dört kapı temiz). `main`'e **tek başına merge edilmez** — `routeStations.ts`
  hâlâ stub (`detour` sıfır, access filtresi yok); Track A/A2 onu dolduruyor.
- **Track A → `mirza/rota-uzeri-istasyon` dalında bitti** (A1 `routeMatrix.ts`
  — OSRM `/table` sarmalayıcı + oturum önbelleği; A2 `routeStations.ts`
  yeniden yazıldı — iki aşamalı boru hattı: dik geçit → `<150 m` heuristic /
  `150–600 m` OSRM ölçümü → `>10 dk` eleme → `connectorMatch`). Dört kapı
  temiz, 107 test. **Sıradaki iş:** `main`'e merge, sonra Track B dalını
  güncel `main` üzerine rebase → merge → simülatör doğrulaması (insan
  adımı). Ayrıntı: plan → "DURUM — nerede kaldık".

---

Açık maddeler: **S7** (TomTom saklama şartları, kısmi cevaplı) → "## Açık
Sorular". S3'ün kararı alındı ("Maliyet ve misafir girişi" tablosu) ama
Cloud Console'da anahtar kısıtı + bütçe uyarısını uygulamak → "Sıradaki iş".

---

### Ek — Spec 2A/2B (Mirza), 2026-09-08

Selim iki yeni spec açtı (rota ekranı yeniden düzeni + OSRM `/route`; sessiz
canlı rehber/NavScreen). İkisinde de Phase 0 `main`'de, Track A bana
devredildi; Spec 2B'de sonradan Track B de bana geçti (aşağıya bak). Ayrıntı
ve tam TDD kodu plan dosyalarında; burada yalnız özet.

| Spec                                 | Durum                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Plan                                                            |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| **2A** — rota ekranı + OSRM `/route` | ✅ **Tamamen bitti, main'de.** Track A (`23b569d`): `computeRoutes` Google Directions yerine OSRM `/route`; `steps` (Spec 2B için dönüş talimatları) dolduruluyor; `googleDirectionsApiKey` env'den silindi. Plandaki id atama sırası hatalıydı (sort'tan önce veriyordu, "sıralama sonrası yeniden ver" testiyle çelişiyordu) — düzeltildi. Track B (Selim, `a981785`): `MapControls`/`RoutePlanSheet`/`DestinationBar` + `RouteScreen` yeniden düzen; kendi B5'ini Google routing ile geçmişti. A1 merge sonrası kalan tek madde ("rota gerçekten OSRM'den geliyor mu") Spec 2B'nin B4 testinde dolaylı olarak teyit edildi (bkz. plan notu). Dört kapı temiz, 124 test.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `docs/superpowers/plans/2026-09-08-spec-2a-rota-ekrani-osrm.md` |
| **2B** — NavScreen (sessiz rehber)   | ✅ **Track A bitti, main'de** (`ba1312e`). Task A1: `location.ts`/`useLocation`'a `heading`+`speed` (`LiveFix`/`toFix`). Task A2: `useNavGuide` hook'u (sıradaki dönüş, "rotadan saptın" tespiti, 30 sn istasyon tazeleme). Plandaki `useRef`/`Date.now()` render-içi deseni bu projenin `eslint-config-expo` React Compiler kurallarını (`react-hooks/refs`/`purity`/`set-state-in-effect`) ihlal ediyordu — off-route sönümleme `useEffect`+`setTimeout`'a, "vardı" durumu render-saf bir koşula çevrildi. **Track B de sonradan bana geçti** (`mirza/navscreen`, `main`'e merge edildi): B1 (`ManeuverBanner`) Selim'in `selim/navscreen` dalından cherry-pick, B2 (`NavScreen`) + B3 (navigasyon teli) yeni. Dört kapı temiz, 129 test. **B4 (simülatör doğrulaması) de geçti** (2026-09-08): `npm run ios` CocoaPods'un bilinen `LANG`/UTF-8 hatasına takıldı, `LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 npm run ios` ile düzeldi. Gerçek OSRM rotası (Serdivan → Bölücekova/Bolu) üzerinde `xcrun simctl location` ile gerçek polyline koordinatlarına gidilerek guiding (mint banner, "267 m sonra hafif sağa"), off-route (kırmızı "Rotadan çıktın"), arrived ("Vardınız"+Bitir), kamera takip/ortala/zoom, çıkış onayı (Vazgeç/Bitir) hepsi doğrulandı; rota-üstü istasyon listesi (boş olmayan) ve off-route'tan geri dönüş görsel olarak izlenmedi (ayrıntı: plan → Task B4 notu). | `docs/superpowers/plans/2026-09-08-spec-2b-navscreen.md`        |

**Not:** ikisinde de "GERÇEK OSRM/harici API çağrısı YAPILMAZ, tüm testler
mock" kısıtı var — uçtan uca simülatör doğrulaması (2A → B5, 2B → B4) insan
adımı, ajan yapmıyor.

### Spec 2B — NavScreen: yarın karar verilecek cila maddeleri (2026-09-08)

Selim "Rotayı Başlat" ekranını simülatörde gezdi, "tam istediğim gibi
olmamış" dedi. Plan işaretli olsa da spec ↔ uygulama arasında şu boşluklar
var. **Karar yarın** — hangileri bu turda yapılacak, hangileri sonraya:

1. **Konum yok / izin reddi ekranı — spec §3.5, YAPILMADI** (→ sonradan yapıldı:
   `073fc4f`, 2026-09-09, `selim/navscreen-cila`; `NavScreen.tsx` `konumYok` /
   `konumBekleme` durum kartı — aşağıdaki "Karar (2026-09-09)"). `useNavGuide`
   `coords == null` iken `snapped`'i `route.points[0]`'a düşürüyor; ekran
   kamerası rota başında donmuş + ilk manevra banner'ı ile hiçbir açıklama
   olmadan kalıyor (simülatörde konum ayarlı değilken "bitmemiş" hissinin en
   olası sebebi bu). Spec: "Konum gerekli" kartı + [Bitir]. NavScreen
   doğrudan `useLocation()` kullanabilir (`status: 'denied'` / uzun süre
   `coords == null`) — Mirza'nın hook'una dokunmadan Track B'de yapılır.
2. **`route.points.length < 2` savunması — spec §3.5, YAPILMADI** (→ sonradan
   yapıldı: `073fc4f`, 2026-09-09; `NavScreen.tsx` `params.route.points.length < 2`
   → "Rota geçersiz" kartı). Bozuk rota
   param'ıyla açılırsa hemen [Bitir]'e düşmeli (minör).
3. **`MapControls` konumu.** `NavScreen.tsx` içindeki `styles.kontroller`
   `top: '38%'` ile ekranın ortasında yüzüyor. Spec 2A'da "yakınlaştırma/
   uzaklaştırma ve konum düğmesi öyle ortada durmasın" denmişti — aynı tercih
   burada da; çekmecenin (peek 132) hemen üstüne sabitlenmeli.
4. **Manevra ikonları.** `ManeuverBanner.tsx` genel çapraz oklar kullanıyor
   (`arrow-right-top` vb.); spec §3.3 `turn-right`/`turn-left` ailesini +
   `flag-checkered` (arrive), rampa/kavşak eşlemesini istiyor. Rampa/kavşak/
   döner-ada şu an düz oka düşüyor.
5. **İstasyon listesi "yükleniyor" göstergesi — spec §3.4.** Çekmecede şu an
   yalnız boş + dolu hâli var.

**Bugün yapılan (bağlam):** `useNavGuide` `arrived` fazı artık kilitleniyor
(`0101fe3`, `main`'de) — spec §4.3 gereği; GPS titremesi "Vardınız" ekranını
manevra banner'ına geri sektiriyordu.

**Kapsam dışı (hatırlatma, bunlar karar maddesi değil):** rotadan sapınca
yeniden hesaplama = Spec 2C (başlanmadı); sesli yönlendirme, şerit rehberi,
canlı trafik, geçilen rotayı soluklaştırma, uygulama geneli görsel inceltme.

**Karar (2026-09-09).** Beş maddenin hepsi bu turda yapılıyor — Selim,
`selim/navscreen-cila` dalında (Track B: `NavScreen.tsx` + `ManeuverBanner.tsx`;
Mirza'nın `useNavGuide`/`useLocation`/`nav.ts` dosyalarına dokunulmuyor). Sıra:
**1 → 4 → 3 → 5 → 2**.

- **Madde 1** (konum yok kartı): `NavScreen` `useNavGuide`'a ek olarak
  `useLocation()`'ı **doğrudan** çağırıp yalnız `status` + `coords` okuyor.
  `status === 'denied'` ya da 8 sn `coords == null` → tam ekran "Konum gerekli"
  kartı + [Bitir] (+ `canAskAgain` ise [İzin ver]). Ödün: `useLocation` ikinci
  kez abone oluyor (biri `useNavGuide` içinde) — GPS zaten açık, işlevsel sorun
  yok; temiz hâli Mirza'ya devredildi (aşağıda).
- **Madde 4** (manevra ikonları): spec §3.3'ün istediği `turn-right` /
  `turn-left` / `turn-slight-*` / `turn-sharp-*` ailesi **bu
  MaterialCommunityIcons sürümünde YOK** (doğrulandı — glyphmap taraması).
  Eşleme, yeni **saf `src/utils/maneuver.ts`** modülüne taşındı
  (`maneuverIcon(type, modifier)` + `yonMetni` + `ManeuverIconName`) — Vitest
  `react-native`/`@expo/vector-icons` çözemediği için `ManeuverBanner.tsx`
  içinde test edilemezdi (`navGuide.ts` deseni). `type` bazlı dallar eklendi:
  `roundabout` / `rotary` / `roundabout turn` → `sign-direction`,
  `on ramp` / `merge` → `merge`, `off ramp` / `fork` → yön çaprazı,
  `uturn` (type ya da modifier) → `arrow-u-left-top`, `arrive` →
  `flag-checkered`; kalan modifier ailesi (bugünkü çapraz oklar) + bilinmeyen →
  `arrow-up`. `tests/maneuver.test.ts` (10 vaka, TDD).
- **Madde 3** (`MapControls` konumu): `styles.kontroller` `top: '38%'` →
  `bottom: PEEK_HEIGHT + spacing.md` (`PEEK_HEIGHT = 132` modül sabiti,
  `BottomDrawer peekHeight` de onu kullanır). Çekmece açıkken (`cekmeceAcik`)
  kontroller gizli.
- **Madde 5** (istasyon "yükleniyor" göstergesi): `useNavGuide` loading bayrağı
  vermediği için Track B içinde en iyi çaba — çekmece ilk açılışında yerel
  bayrak + `ActivityIndicator` + "İstasyonlar aranıyor…"; `stationsAhead`
  dolunca **ya da 6 sn** sonra kapanır, sonra liste ya da "istasyon yok".
  Kesin değil; temiz hâli Mirza'ya (aşağıda).
- **Madde 2** (`route.points.length < 2`): `NavScreen` en başta — hook'lardan
  ÖNCE, bileşen sınırında — "Rota geçersiz" + [Bitir] kartına düşüyor; rehber
  alt bileşeni (`NavRehber`, tüm hook'lar burada) hiç mount edilmiyor.
  `navGuide.ts` saf yardımcıları zaten degenere rotada NaN üretmiyor
  (`projectOntoPolyline` 0/1 nokta dalları + `remaining`'de `|| 1` bölen
  guard'ı Phase 0'da var — doğrulandı); ek guard/test eklenmedi.

**Mirza'ya — Spec 2B cila, temiz hâli (opsiyonel; Selim'in "en iyi çaba"
parçalarını değiştirir):**

1. **`useNavGuide` → konum durumunu yüzeye çıkar.** `NavGuide`'a (ya da ikinci
   dönüş değeri olarak) `hasFix: boolean` + `locationStatus` (`useLocation`'ın
   `status`'u) ekle. Böylece `NavScreen` madde 1 için `useLocation`'a İKİNCİ
   kez abone olmak zorunda kalmaz. Eklenince Selim `NavScreen`'deki doğrudan
   `useLocation()` çağrısını kaldırıp bu alanları kullanır. Dosya: yalnız
   `src/hooks/useNavGuide.ts` + `src/types/nav.ts` + `tests/useNavGuide.test.ts`.
2. **`useNavGuide` → `stationsLoading: boolean`.** `findStationsAlongRoute`
   çağrısı sürerken `true`, çözülünce `false` (yarış koruması: `active`
   bayrağıyla). Madde 5'teki zamanlayıcılı sahte gösterge bununla değişir.
   Dosya kapsamı aynı.

**✅ İkisi de yapıldı (2026-09-09, Mirza, `mirza/navguide-cila`).** `NavGuide`
tipine `locationStatus`, `hasFix`, `stationsLoading` eklendi; `stationsLoading`
`stationsActive && stationsLoading` olarak dışa veriliyor (çekmece kapanınca
eski bir isteğin "true" kalıntısı sızmasın diye — `stationsAhead`'in zaten
kullandığı desenle aynı). `react-compiler-purity-reviewer` ile kontrol edildi:
`setStationsLoading(true)` `tazele()` içinde, effect'in bir üst seviye ifadesi
değil — lint temiz. Dört kapı temiz, 137 test. Selim `selim/navscreen-cila`
dalında bunları tüketip kendi `NavScreen`'deki ikinci `useLocation()` çağrısını
ve madde 5'in zamanlayıcılı sahte göstergesini kaldırabilir.

### Mirza'ya — `useLocation` watch-hatası `status`'u düşürmüyor (2026-09-09, kök neden bulundu)

**Belirti (Codex, `selim/navscreen-cila`):** NavScreen'de rehber sürerken konum
izni Ayarlar'dan/Denetim Merkezi'nden geri alınıp uygulama **ön planda
kalırken** (arka plan↔ön plan turu OLMADAN) "Konum gerekli" kartı gelmiyor,
rehber donmuş puck'la devam ediyor.

**Kök neden — canlı simülatör + `[DBG]` logu ile doğrulandı (Selim):**
`useLocation` `watchCoords` hata geri-çağrısı (`src/hooks/useLocation.ts` ~150.
satır) yalnız `.error` alanını yazıyor; `status`'u `'granted'`, `coords`'u
bayat bırakıyor. İzin ön planda iptal edilince `watchCoords`
`"Cannot obtain current location"` fırlatıyor → `.error` set ediliyor ama
`useNavGuide` hâlâ `locationStatus: 'granted'`, `hasFix: true` döndürüyor →
NavScreen'in `konumYok`/`konumBekleme` kapıları hiç açılmıyor.

**Bu bir `50ec427` regresyonu DEĞİL.** Aynı boşluk `26a1250`'de (NavScreen'in
kendi doğrudan `useLocation()`'ı), MapScreen'de, RouteScreen'de de var — hepsi
aynı hata geri-çağrısını kullanıyor. **Arka plan↔ön plan turu OLAN** senaryoda
(izni Ayarlar'da açıp uygulamaya dönmek — gerçek kullanıcı akışı) `AppState
'active'` → `degerlendir(false)` → `status: 'denied'` → kart **doğru çıkıyor**
(Selim canlı doğruladı, ekran görüntüsü + log). Codex'in "gelmiyor" sonucu bu
boşluk durumuna denk geldi (HOME/reopen'ı `AppState 'active'` üretmemiş
olabilir).

**Önerilen düzeltme (Mirza, `src/hooks/useLocation.ts`):** `watchCoords` hata
geri-çağrısında, hata konumun artık akmayacağını gösteriyorsa (izin/servis
hatası) `void degerlendir(false)` çağır — mevcut mantık izni yeniden okuyup
`status: 'denied'` + `coords: null` set eder. Böylece NavScreen + MapScreen +
RouteScreen üçü de arka plan turu beklemeden düzelir. `tests/location.test.ts`'e
"watch hatası → status denied" vakası.

### Rota oluştururken kasma — inceleme (2026-09-09)

Belirti: varış seçip rota oluşturunca (veya alternatif rotaya dokununca)
uygulama saniyelerce donuyor/kare atlıyor. **Ağ değil**, OSRM cevabı geldikten
sonra JS thread'i bloke eden CPU işi.

Kök neden: `findStationsAlongRoute` Aşama-1 dik-mesafe döngüsü —
`havuz.length × route.points.length` maliyet, ön-eleme yok. OSRM
`overview=full` binlerce nokta veriyor, il havuzu binlerce istasyon; ölçümde
İstanbul→Ankara senaryosu telefonda ~8–20 sn bloke. Yan etkenler: rota bbox'ı
(koridor değil) havuzu şişiriyor; koridor marker'larında `MAX_PINS` yok;
`RouteScreen`'de Polyline/Marker `useMemo`'suz; `fitToCoordinates` tüm noktaları
bridge'den geçiriyor.

Çözümler (öncelik): (A) Aşama-1'e bbox ön-filtresi, (B) hesap için polyline'ı
seyrekleştir — ikisi birlikte ~50× — (C) koridor bazlı il seçimi, (D) döngüyü
parçala/ertele, (E) marker üst sınırı, (F) render memo'lama, (G/H/I) ayrıntı.

**Yalnız araştırıldı ve belgelendi, kod değişikliği yok.** Tam analiz + ölçüm +
satır referansları: [`docs/perf-rota-olusturma-2026-09-09.md`](docs/perf-rota-olusturma-2026-09-09.md).

**Sıradaki iş — Mirza (öncelik 1).** Uygulama servis/hook katmanında (perf doc
§5 sahiplik: A/B/C/D/H/I → Mirza; `routing.ts` `overview` parametresi → Mirza).
Önerilen sıra: önce **A (Aşama-1'e bbox ön-filtresi) + B (hesap için polyline'ı
seyrekleştir)** — ikisi birlikte ~50×, kök nedeni kapatıyor; simülatörde
Serdivan→Kadıköy ve İstanbul→Ankara için `findStationsAlongRoute` başına/sonuna
`performance.now()` logu ile önce/sonra ölç (doc §4). Kök çözülmezse sırayla
**C (koridor bazlı il seçimi)**, **D (döngüyü parçala/`InteractionManager`)**,
**H (alternatif rotaya geçişte tam yeniden hesabı önle)**, **I (il verisini
kullanıcı hedefi seçer seçmez arka planda ısıt)**. Selim tarafı (E/F/G —
`RouteScreen`/`StationPin` memo'lama, koridor marker üst sınırı,
`fitToCoordinates` hafifletme) A+B kökü çözerse büyük ölçüde gereksiz; sonrası
ayrıca değerlendirilecek, Selim'in cila turundan sonraya bırakıldı.

**✅ A+B uygulandı (2026-09-09, Mirza, `mirza/perf-rota-olusturma`).** Aşama-1
artık hem bbox ön-filtresinden (kutu dışındaki istasyon pahalı taramaya hiç
girmiyor) hem seyreltilmiş (≤400 nokta) bir rota kopyasından geçiyor; Aşama 2
(gerçek OSRM `/table` ölçümü) tam çözünürlükte kalıyor. Yeni saf yardımcılar
`src/utils/geo.ts`'te (`decimatePolyline`, `boundingBox`, `withinBoundingBox`)
— dosya sahiplik istisnası yukarıda. C, D, E-I henüz yapılmadı (D+ istersek
gerekmeyebilir, öncelik A+B'nin gerçek etkisini görmekteydi).

**✅ Simülatör ölçümü de yapıldı (2026-09-09, gerçek cihaz/Hermes, geçici
`performance.now()` logu ile — kod'a kalıcı kalmadı):**

| Rota                                          | route.points | tarama.points | havuz | adaylar | havuz-hazır | Aşama 1    |
| --------------------------------------------- | ------------ | ------------- | ----- | ------- | ----------- | ---------- |
| Serdivan → Kadıköy (Şile)                     | 1.278        | 400           | 2.963 | 52      | 759 ms      | **58 ms**  |
| Serdivan → Ankara (316 km, "İstasyonlar 161") | 4.332        | 400           | 2.369 | 228     | 865 ms      | **416 ms** |

Doc'un telefon tahminiydi 8-20 sn (İstanbul→Ankara ölçeği) — gerçek Ankara
rotasında Aşama 1 **416 ms**, toplam `findStationsAlongRoute` (havuz-hazır +
Aşama 1, OSRM `/table` ağ süresi hariç) **~1,3 sn**. Kök neden kapandı; C/D/H/I
şimdilik gereksiz görünüyor, Selim tarafı (E/F/G) da düşük öncelikli.

---

## Alınan Kararlar — App Store'a ilk yükleme: imzalama (2026-09-09, Mirza)

İlk `xcarchive` yüklemesi App Store Connect tarafından **10 kez `90035 Invalid
Signature`** ile reddedildi (her framework + ana ikili `ERoute.app/ERoute`).
Dört tur sürdü. **✅ Çözüldü:** 15:37 arşivi 15:39'da "Uploaded to Apple →
success" ile geçti (`com.eroutes.app`, 1.0.0, build 1).

### Kök neden — dağıtım sertifikasının ÖZEL ANAHTARI bu Mac'te yok

Framework arızası değil, **arşivin tamamı yanlış sertifikayla imzalanmıştı.**
İkinci deneme (15:13 arşivi) da aynı şekilde reddedilince teşhis inceltildi.

Bir imzalama kimliği = **sertifika + özel anahtar**. Buradaki durum, ikisinin
ayrı düşmüş olması:

| Kanıt                                                            | Bulgu                                                                              |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `iOS Team Store Provisioning Profile: com.eroutes.app` (yerelde) | `get-task-allow = false` → App Store profili **var**                               |
| Profilin `DeveloperCertificates` alanı                           | `Apple Distribution: Melik Mirza ÇELİK (2U56CW5JDG)`, SHA-1 `79E875…`, bugün 14:29 |
| `xcarchive/Info.plist` → `Distributions.certificateSHA1`         | Aynı `79E875…` — Xcode bu sertifikayı **biliyor**                                  |
| `security find-certificate -a -Z` (tüm anahtarlıklar, hash ile)  | O sertifika **hiçbir anahtarlıkta yok**                                            |
| `login.keychain-db` içindeki özel anahtarlar                     | Tek geliştirici anahtarı: `Apple Development`. Dağıtım anahtarı **yok**            |
| `xcarchive/Info.plist` → `SigningIdentity` (her iki arşivde)     | `Apple Development: …` — geliştirme sertifikası                                    |

Yani sertifika **Apple portalında oluşturulmuş** ama sertifikanın kendisi ve
özel anahtarı bu makinenin anahtarlığında değil. Xcode kullanabileceği bir
dağıtım kimliği bulamayınca geliştirmeye düşüyor ve **sessizce** arşivliyor;
hata ancak yüklemede çıkıyor.

**Bunun pratik sonucu:** eksik olan özel anahtar olduğu için portaldan `.cer`
indirip çift tıklamak İŞE YARAMAZ — anahtar geri gelmez. Sertifikanın bu
Mac'te yeniden üretilmesi gerekir.

**Çözüm — Xcode'un akışı DEĞİL, elle CSR (2026-09-09'da bunu gerektirdi).**
Xcode → Settings → Accounts → Manage Certificates → + → Apple Distribution
yolu üç turda da özel anahtarı anahtarlığa yazamadı (arşiv her seferinde
`Apple Development` ile imzalandı, yükleme 90035 ile reddedildi). İşe yarayan,
anahtar çiftini yerelde üretip Apple'a yalnızca CSR imzalatmak:

```bash
# 1) anahtar + CSR (anahtar bu Mac'te üretiliyor, hiçbir yere gitmiyor)
openssl req -new -newkey rsa:2048 -nodes \
  -keyout dagitim.key -out dagitim.certSigningRequest \
  -subj "/emailAddress=<apple-id>/CN=<ad soyad>/C=US"

# 2) developer.apple.com/account/resources/certificates/add
#    -> Apple Distribution -> CSR'ı yükle -> .cer indir
#    "Maximum number of certificates" derse eski sertifikayı Revoke et

# 3) sertifikanın ürettiğin anahtarla eşleştiğini DOĞRULA (iki hash aynı olmalı)
openssl x509 -inform DER -in distribution.cer -noout -pubkey | openssl md5
openssl rsa -in dagitim.key -pubout | openssl md5

# 4) tek kimlik olarak içe aktar (ayrı ayrı `security import` yetmiyor:
#    ham PEM anahtara "Unknown format in import" diyor)
openssl x509 -inform DER -in distribution.cer -out dist.pem
openssl pkcs12 -export -legacy -inkey dagitim.key -in dist.pem \
  -out dagitim.p12 -passout pass:<gecici>
security import dagitim.p12 -k ~/Library/Keychains/login.keychain-db \
  -P <gecici> -f pkcs12 -T /usr/bin/codesign -T /usr/bin/security \
  -T /Applications/Xcode.app
```

Sonra **arşiv almadan önce** iki kapı:

```bash
security find-identity -v -p codesigning        # 2 kimlik göstermeli
codesign --force --sign "<SHA-1>" <bir.framework kopyası>   # Authority=Apple Distribution
```

Ardından eski sertifikaya bağlı bayat store profilini sil
(`~/Library/Developer/Xcode/UserData/Provisioning Profiles/`) — Xcode yenisini
üretir. Eski arşivler kurtarılamaz, yeniden Archive gerekir.

**Yanıltıcı ayrıntı — arşivin `SigningIdentity`'sine bakma.** Başarılı
yüklemeyi yapan 15:37 arşivinde bile `SigningIdentity = Apple Development`
yazıyor. Bu normal: Xcode arşivi geliştirme kimliğiyle üretir, dağıtım
sertifikasıyla **export/Distribute anında yeniden imzalar**. Önceki turlarda
bu yeniden-imzalama kullanacak bir dağıtım kimliği bulamadığı için
geliştirme imzası olduğu gibi yüklendi. Yani teşhis ölçütü arşivin imzası
değil, **`security find-identity`'nin export anında ne gösterdiği**.

**Ders:** imza kimliği = sertifika + özel anahtar. Doğrulanmadan arşiv alma;
üç tur boyunca kaybedilen şey buydu. Yeni sertifikayı Keychain Access'ten
`.p12` olarak yedekle — anahtar kaybolursa sertifika çöp olur.

Sertifika başka bir Mac'te üretildiyse alternatif: orada Keychain Access →
sertifikaya sağ tık → Export (`.p12`) → burada içe aktar.

`project.pbxproj` içindeki proje düzeyli `CODE_SIGN_IDENTITY[sdk=iphoneos*] =
"iPhone Developer"` **suçlu değil** — Expo şablonunun varsayılanı, otomatik
imzalamada Xcode onu geçersiz kılıyor. Peşine düşme.

### Bundle kimliği — `com.eroutes.app`, iOS'ta değiştirilemez

Aynı denetimde çıktı: `app.config.ts` `com.eroute.app` diyordu ama Xcode
projesi, yüklenen arşiv ve **açılmış App Store Connect kaydı** `com.eroutes.app`
idi (biri Xcode'da elle değiştirmiş). Bir kaydın bundle kimliği sonradan
değiştirilemediği için `app.config.ts` kayda uyduruldu.

Bu neden Xcode'dan değil de config'den çözülmek zorunda: `/ios` `.gitignore`'da
ve `npm run ios`, npm'in `pre` kancası yüzünden önce `preios` → `expo prebuild`
çalıştırıyor. Expo'nun `withBundleIdentifier` eklentisi
`PRODUCT_BUNDLE_IDENTIFIER`'ı koşulsuz eziyor — **Xcode'da elle yapılan düzeltme bir sonraki
`npm run ios`'ta kayboluyor.** Aynı sebeple `DEVELOPMENT_TEAM` gibi Xcode'da
elle girilen her ayar geçicidir.

~~Android paketi `com.eroute.app` olarak bilerek farklı bırakıldı.~~
**Güncellendi (2026-09-24):** kod zaten `com.eroutes.app` kullanıyordu
(`793da6e`, 2026-09-09) ve Play kaydı hâlâ yok; Android paketi de
**`com.eroutes.app`** olarak kesinleşti — bkz. dosya sonundaki "Android" bölümü.

**Yan etki (2026-09-10):** kimlik `com.eroute.app` → `com.eroutes.app` olunca
iOS Google Maps API anahtarı uygulamayı yetkilendirmeyi bıraktı (anahtarın
"iOS uygulaması" kısıtı eski kimliğe kilitli) → harita zemini boş, marker'lar
çiziliyor. Çözüm: Google Cloud Console'da anahtarın kısıt listesine
`com.eroutes.app` eklemek. Ayrıntı: Liquid Glass bölümü → "harita zemini boş".

### Sıradaki tuzak — build numarası da prebuild'den geliyor

Build 1 App Store Connect'e yüklendi; **aynı build numarası ikinci kez kabul
edilmez.** `ios.buildNumber` app config'de tanımlı DEĞİL, bu yüzden Expo
`'1'` varsayılanına düşüyor (`@expo/config-plugins` → `ios/Version.js`) ve her
prebuild `CURRENT_PROJECT_VERSION = 1` yazıyor. Bundle kimliğiyle **aynı
sınıf tuzak**: Xcode'da elle artırmak `npm run ios`'ta kaybolur. Bir sonraki
yüklemeden önce `app.json`/`app.config.ts` içine `ios.buildNumber` eklenip
oradan artırılmalı.

**Düzeltildi (2026-09-10, Mirza).** `app.config.ts` → `ios.buildNumber:
'2'` eklendi. Bir sonraki App Store yüklemesinden önce bu değer elle bir
artırılmalı (`'3'`, `'4'`...) — otomatik artmıyor, unutulursa aynı 90035
sınıfı bir yükleme reddiyle karşılaşılır (bu sefer "duplicate build"
gerekçesiyle).

### dSYM uyarıları — zararsız, düzeltilmedi

`React` / `ReactNativeDependencies` / `hermesvm` için "Upload Symbols Failed":
RN 0.86 bunları **önceden derlenmiş** ikili olarak gönderiyor (`Podfile.lock` →
`hermes-engine/Pre-built`), dSYM'leri yok. Hata değil uyarı; sadece RN'in kendi
içindeki çökmeler sembolize edilmiyor, yükleme geçiyor. Kapatmak isteyen
`ios/Podfile.properties.json` → `"ios.buildReactNativeFromSource": "true"`
ekleyebilir (Podfile bunu `RCT_USE_PREBUILT_RNCORE=0`'a çeviriyor) ama derleme
süresi ciddi artar. **Bilinçli olarak dokunulmadı.**

---

## 2026-09-09 — Rota ekranı: canlı takip, geçilen yol, durak ekleme, çekmece küçültme

Kullanıcının istediği dört madde, Selim'in sıradaki işinden ÖNCE yapıldı.

**İstisna — Sahiplik (2026-09-09, `mirza/rota-canli-takip-ve-durak`):** Mirza
bu turda Selim'in katmanındaki şu dosyalara girdi: `src/screens/RouteScreen.tsx`,
`src/screens/MapScreen.tsx`, `src/components/BottomDrawer.tsx`,
`src/components/index.ts`, `src/components/StationListItem.tsx`,
`src/components/RouteStationList.tsx`, `src/theme/index.ts` (yeni
`colors.routeTraveled`), `src/utils/navGuide.ts` (yeni `splitRouteAtProgress`).
Kendi katmanında kalan değişiklikler: `src/hooks/useRoutes.ts`,
`src/services/routing.ts`. Gerekçe: dört madde de harita/rota ekranlarının
görünümünü ve bir paylaşılan bileşeni (çekmece) değiştiriyor, servis katmanı
tek başına yeterli değildi. UI sahipliği Selim'de kalıyor.

**Karar — canlı konum takibi + geçilen/kalan renk ayrımı (RouteScreen).**
Rota seçiliyken kamera artık her yeni konum okumasında rotaya oturtulmuş
noktaya kayıyor (`useNavGuide`'ın kullandığı SAF hesaplar —
`routeMetrics`/`progressOnRoute`/`splitRouteAtProgress`, ağ/GPS yok —
`RouteScreen`'de de kullanılıyor; NavScreen'deki tam sürüş rehberiyle
KARIŞTIRILMASIN, burada offRoute/manevra/varış yok, yalnız "nerede
olduğunu göster"). Kullanıcı haritayı elle kaydırırsa takip duruyor
(`onPanDrag` → `setTakipEt(false)`), "beni bul" yeniden açıyor —
`NavScreen`'deki `takip` deseninin aynısı.

Rota çizgisi artık ikiye bölünüyor: GEÇİLEN kısım saydam gri
(`colors.routeTraveled`), KALAN kısım dolu marka yeşili (`colors.brand`).
Bölme noktası `ilerleme.snapped` — ikisi de tam orada buluşuyor, aradan
boşluk görünmüyor. Konum yoksa (izin reddi vb.) düz tek renk rotaya
düşülüyor.

**Karar — rotaya ara durak ekleme ("Durağa ekle").** Rota koridoru
listesindeki (`RouteStationList`) her karta `onAddStop` verilirse "Durağa
ekle" butonu çıkıyor. `computeRoutes` artık üçüncü bir `waypoints: Coords[]`
parametresi alıyor (OSRM `/route/v1/driving/{bas};{durak1};...;{varis}`).
**Ara durak varken `alternatives` İSTENMİYOR** (`alternatives=false`) — OSRM'in
alternatif araması yalnız iki uçlu istekte çalışıyor, üç+ noktalı istekte
parametreyi ya yok sayıyor ya hata veriyor. Bu turun kapsamı yalnız EKLEME:
durak kaldırma/yeniden sıralama yok — `RouteScreen`'de eklenen duraklar tek
bir hapta toplu gösteriliyor ("N durak eklendi"), dokununca HEPSİ kaldırılıp
rota yeniden hesaplanıyor. Tek tek kaldırma/sıralama sonraki bir tur.

**Ek — "Durağa ekle" `NavScreen`'de de var (2026-09-10, Mirza).** Sürüş
ekranındaki çekmece istasyon listesi aynı `StationListItem`/`onAddStop`
desenini kullanıyor; sürüş için tek fark rotanın BAŞLANGIÇ noktası — durak
eklendiğinde `RouteScreen` gibi rotanın orijinal başlangıcından değil,
**dokunma anındaki güncel konumdan** (`guide.snapped`/`guide.coords`, sapmışsa)
yeniden hesaplanıyor; varış (`route`'un son noktası) sabit kalıyor. `NavScreen`
artık `useRoutes()`'u da tüketiyor; `canliRota = hesaplananRota ?? route` ile
`useNavGuide`'a giden rota, durak eklenene kadar orijinal `route`, sonra en
son başarılı yeniden hesaplamanın sonucu. Güncel konum bir `ref`'te tutulup
yalnız dokunma ANINDA okunuyor (`konumRef`) — `durakEkle`'nin kendi referansı
her GPS tikinde değişip `StationListItem`'ların (memo'lu) boşuna yeniden
kurulmasına yol açmasın diye. Başarısız hesaplamada eklenen durak listeden
geri alınıyor (kart yanlışlıkla "eklendi" görünüp rota değişmeden kalmasın).
Kaldırma/yeniden sıralama burada da kapsam dışı (yukarıdaki kararla aynı
sınır).

**Karar — `BottomDrawer`'a opsiyonel üçüncü basamak: "küçültülmüş".**
Kullanıcı geri bildirimi: "harita ekranındaki çekmece kartını aşağıya da
kaydırabilelim" (yalnız peek↔açık arasında sürüklenebiliyordu, peek'in
ALTINA inemiyordu). `BottomDrawer` artık opsiyonel `minimized`/
`onMinimizedChange`/`minimizedHeight` prop'ları alıyor; verilmezse (NavScreen,
RoutePlanSheet) davranış eskisiyle birebir aynı — üçüncü basamak yalnız bu
prop'lar verilince var oluyor. `MapScreen`'in yakındaki-istasyonlar çekmecesi
bunu kullanıyor: küçültülmüşken yalnız tutamaç görünüyor
(`MINIMIZED_HEIGHT_DEFAULT`, `BottomDrawer`'dan dışa açık — `mapPadding`
hesabı aynı sabiti kullanıyor ki ikisi ayrışmasın), harita neredeyse tam
ekran oluyor.

**Ek — küçültülmüşken de peek etiketi görünsün (2026-09-09).** Kullanıcı geri
bildirimi: "'58 istasyon yakında' yazısı görünecek şekilde olsun, maksimum bu
kadar küçülsün". `MINIMIZED_HEIGHT_DEFAULT` yalnız tutamacı değil,
`tutamacAlani`nın TAMAMINI (tutamaç + peek satırı) kapsayacak şekilde
büyütüldü (28 → 52). Yalnız çıplak bir çubuk bırakmak, çekmecenin ne
gösterdiğini anlaşılmaz kılıyordu.

**Bulundu ve düzeltildi — sürüş ekranında istasyon pin'i hiç görünmüyordu
(2026-09-09, kullanıcı: "oluşturulan rotada rota üzerindeki istasyonlar
gözükmüyor").** Kök neden: "NavScreen harita pin'leri" turunda (yukarı bak)
pin sınırı ÇERÇEVEYE taşınmıştı — "harita kaydırılınca oradaki istasyonlar
gelsin" için doğruydu ama NavScreen'in kamerası `NAV_ZOOM=16` (sokak ölçeği)
SABİT kalıyor (`takip` açıkken her konum okumasında kamera oraya geri
kilitleniyor). Sokak ölçeğindeki görünen alan birkaç yüz metre; 58 km'lik bir
rotada istasyonlar kilometrelerce arayla olduğu için `filterToViewport`
NEREDEYSE HER ZAMAN sıfır sonuç dönüyordu — tutamaçtaki "44 istasyon önünde"
doğruydu, harita boştu.

**Düzeltme:** çerçeveye göre süzme yalnız `!takip` iken (kullanıcı haritayı
elle kaydırıp önden baktığında) çalışıyor. `takip` açıkken (varsayılan, sürüş
hâli) rota sırasına göre EN YAKIN N gösteriliyor — `MapScreen`/`RouteScreen`
ile aynı kural DEĞİL, çünkü onların kamerası geniş bir alanı sabit gösteriyor,
NavScreen'inki dar bir alanı SÜREKLİ KAYAN biçimde. Aynı "çerçeveye göre süz"
kuralı her harita yüzeyine körü körüne uygulanmamalı — kameranın nasıl
davrandığına bakılmalı.

**Doğrulama notu:** simülatörde bu hâliyle EL İLE doğrulanamadı — `takip`
açıkken kamera her ~1-2 sn'de bir `NAV_ZOOM`'a geri kilitlendiği için manuel
yakınlaştırma/uzaklaştırma (buton ya da pinch) ekran görüntüsü alınana kadar
geri alınıyor, bu da geniş bir çerçevede pin'lerin gerçekten çizildiğini
kanıtlamayı simülatörde imkânsız kılıyor. Düzeltme kod okumasıyla doğrulandı:
`haritaPinleri` artık `guide.stationsAhead.slice(0, MAX_NAV_PIN)`'i koşulsuz
alıyor (önceki turda olduğu gibi çerçeve boşken YALNIZ ilk karede değil, takip
açıkken HER ZAMAN). Gerçek cihazda sürerken asıl karşılığını bulacak.

---

## 2026-09-10 — Liquid Glass arayüz uyarlaması (Selim) + Mirza'ya iş bölümü

Tüm arayüz Apple'ın Liquid Glass diline uyarlanıyor. Tasarım belgesi
[`docs/superpowers/specs/2026-09-09-liquid-glass-arayuz-tasarim.md`](docs/superpowers/specs/2026-09-09-liquid-glass-arayuz-tasarim.md),
12 görevlik uygulama planı
[`docs/superpowers/plans/2026-09-09-liquid-glass-arayuz.md`](docs/superpowers/plans/2026-09-09-liquid-glass-arayuz.md).

**Dal: `selim/liquid-glass`.** Mirza bu işe girerken **`main`'den değil, bu
daldan** ayrılmalı — tema token'ları ve `GlassSurface` yalnız burada var.

### Temel kural (her şey buna dayanıyor)

> **Canlı içeriğin üstünde YÜZEN kısmi katmanlar cam; içeriği tamamen
> DEVRALAN yüzeyler düz.**

Apple Maps referans görüntülerinden çıkarıldı: arama sayfası kapalıyken sheet
buzlu cam ve haritanın rengi içinden sızıyor; arama/sonuç/detay ekranı
devralınca düz beyaz kartlara + açık gri zemine geçiyor. Kural estetik değil
işlevsel: kaydırılan bir listede her satırın arkasında `BlurView` olması hem
metin kontrastını düşürür hem kare hızını.

**Bilinçli istisna:** sürüş ekranındaki manevra bandı yüzer ama **koyu ve
düz** kalır — direksiyon başında okunabilirlik cam estetiğini yener.

### Tasarım sistemi — nasıl kullanılır

- **Cam yüzey:** `<GlassSurface radius={radius.lg} strong style={...}>`
  (`src/components/Glass.tsx`). Zemin, kenarlık, yuvarlaklık, gölge ve üst
  parlaklık şeridi onun işi; çağıran stilde **yalnız yerleşim** bırakır
  (`flexDirection`, `padding`, `gap`, boyut). `strong`: yoğun harita üstünde
  okunabilirlik gerektiğinde.
- **Cam üstünde basılı durumu:** opak zemin değil, `opacity: 0.55` (bkz.
  `MapScreen` → `basiliSaydam`). Cam yüzeyin içindeki dokunma alanı
  `position:'absolute'; top/right/bottom/left: 0` ile yüzeyi doldurur.
- **Yuvarlaklık:** ölçek bir kademe büyüdü (`sm 10 · md 14 · lg 20 · xl 28`).
  `borderRadius` veren **her** yüzeye `borderCurve: 'continuous'` de yaz —
  Apple'ın köşesi dairesel değil; dairesel köşe uygulamayı yabancı gösteriyor.
- **Gölge:** artık üç kademe — `elevation.resting` (kağıt üstü kart),
  `elevation.floating` (harita üstü), `elevation.lifted` (sheet/modal).
- **Ayraç:** liste içi ince çizgiler `colors.separator`, taşıyıcı çizgiler ve
  girdi kenarlıkları `colors.line` (ikisi de artık alfa, opak gri değil).
- **Sekme çubuğu `position:'absolute'`** — içerik altından geçsin diye. Bunun
  bedeli: sekmelerin İÇİNDEKİ ekranların en alt içeriği çubuğun arkasında
  kalıyor. Kaydırılan listelere ve alttan açılan panellere
  **`TAB_BAR_KAPLAMA`** (83) kadar `paddingBottom` ekle. Sekme dışı ekranlarda
  (NavScreen, StationDetail, VehicleForm, auth) gerekmez.
- **Tipografi Faz 1 kararı geri alındı:** Barlow Semi Condensed çıktı, her şey
  sistem fontu (SF Pro), ağırlık `fontWeight`'te. SF, Barlow'dan geniş — uzun
  Türkçe etiketlerde taşma kontrolü şart (sekme etiketi bu yüzden 11pt).
- **Değişmeyen:** `brand` yeşili, `dc` turuncusu ve tüm semantik renkler.
  HPC/DC/AC çipleri **cam yapılmadı** — renkleri anlam taşıyor, cam onu bozardı.

### Biten (Selim, `selim/liquid-glass`)

| Görev                                                              | Commit    |
| ------------------------------------------------------------------ | --------- |
| 1 — tema token sözlüğü + SF Pro                                    | `66ca106` |
| — expo'yu SDK matrisine hizala                                     | `d12f1cc` |
| 2 — `GlassSurface` + `expo-blur` + SearchField                     | `9866247` |
| 3 — yüzen bileşenler cam (MapControls, BackButton, DestinationBar) | `0670c98` |
| 4 — düz primitifler (Card, Button, Input, OptionRow)               | `8e9db21` |
| 5 — liste/içerik yüzeyleri                                         | `b9d6a7f` |
| 6 — cam sekme çubuğu                                               | `857aeb4` |
| 7 — MapScreen + açık harita stili                                  | `f6d1a5e` |
| 8 — RouteScreen + `TAB_BAR_KAPLAMA`                                | `7ac1b0f` |

### Mirza'ya — Görev 10 ve 11

Planın 10. ve 11. görevleri sende. Ayrıntılı adımlar plan dosyasında; özet:

**Görev 10 — `NavScreen` + `ManeuverBanner`.** Sürüş alanını en iyi sen
biliyorsun (pusula/heading, nav pinleri senin işin).

- `ManeuverBanner`: zemin `colors.ink`, metin `colors.onInk`, `radius.lg`,
  `borderCurve:'continuous'`, `...elevation.lifted`. **Cam değil, koyu düz.**
  Manevra ikonu ve `yonMetni` mantığı (`src/utils/maneuver.ts`) değişmez.
- Alt durum barı (varış / kalan süre / km): `<GlassSurface radius={radius.xl}
strong>`, değerler `type.data`. "Rotadan çıktın" bandı ve `BackButton`
  satırı korunur.
- `MapView`'a `customMapStyle={acikHaritaStili}` (`@/theme/mapStyle`).
- NavScreen sekmelerin dışında → `TAB_BAR_KAPLAMA` **gerekmez**.

**Görev 11 — `ProfileScreen`, `VehicleFormScreen`, `auth/`.** Hepsi düz.

- `ProfileScreen`: kartlar `Card` mirasını alır, başlık `type.display`, kart
  arası `spacing.xl`. Sekme içinde → listeye `TAB_BAR_KAPLAMA` boşluğu ekle.
- `VehicleFormScreen`: `BackButton` + `type.title` başlık satırı korunur.
  **Asenkron veri deseni (`key={vehicle?.id ?? 'yeni'}`) kesinlikle korunur** —
  bu hata projede iki kez yaşandı.
- `auth/`: ortalanmış, bol boşluklu Apple düzeni; form `Card` içinde, birincil
  eylem `Button` (pill). `onBack` prop'u ve `BackButton` yerleşimi korunur.

**Kurallar:** yalnız görünüm — mantık, state, servis çağrısı, navigasyon akışı
ve prop imzaları değişmez. Ekran dosyalarına hardcoded hex yazma. Her görev
sonunda dört kapı + simülatörde göz kontrolü, sonra ayrı commit.

**Simülatör derlemesi kırık gelirse:** RN 0.86'nın varsayılan "prebuilt
RNCore"u `React.framework`'ü `.app`'e embed etmiyor, uygulama açılışta
çöküyor. Tam derlemede şu şart:

```bash
export RCT_USE_PREBUILT_RNCORE=0 RCT_USE_RN_DEP=0 LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
rm -rf ios && npm run ios -- --no-bundler
```

Kalıcı çözüm (`app.config.ts`'e `expo-build-properties` +
`ios.buildReactNativeFromSource: true`) **senin kararın** — native derleme
yapılandırması senin tarafın. Şimdilik env var'la ilerliyoruz.

### Selim'de kalan

Yalnız Görev 12'nin kapanışı: Mirza'nın 10-11'i indi, `main` merge'ü ve on
ekranlık tam tur kaldı. Görev 9 ve Barlow temizliği bitti.

### Cam yüzeyde dokunma alanı: mutlak mı, akışta mı? (2026-09-10, Mirza)

Misafir modundaki "Giriş yap" hapı bozuk çıktı — hap yalnız bir daireye
çöküp yazı dışarı taştı (kullanıcı: "giriş yap yazısı ortada kalmış").

**Kök neden:** `GlassSurface`'in tek çocuğu `hapIci` idi ve o
`position: 'absolute'`. Mutlak konumlu çocuk kabına genişlik VERMİYOR;
`misafirHap` da sabit bir genişlik taşımadığı için yüzey yalnızca kendi
yatay iç boşluğu kadar kaldı.

**Kural:** cam yüzeyin dokunma alanı, yüzeyin genişliğini nereden aldığına
göre seçilir.

- Ölçüsü SABİT yüzeyler (`beniBul` 44x44, `BackButton`, `MapControls`
  tuşları): `hapIci` doğru — mutlak konumlu dokunma alanı yüzeyi doldurur.
- Genişliğini İÇERİĞİNDEN alan yüzeyler (metin hapları): dokunma alanı
  akışta kalmalı ve yatay iç boşluğu kendisi taşımalı (`misafirHapIci`).

Yeni bir metin haplı cam yüzey eklerken bunu kontrol et; hata sessiz,
yalnız gözle görülüyor.

**Ek düzeltme — hap konumu (kullanıcı: "konumu yanlış yerde").** Hap kendi
`SafeAreaView`'ında (`katman`) duruyordu; bu, arama bloğunun üstündeki
`SafeAreaView`'ın (`aramaKatman`) ZATEN harcadığı üst güvenli-alan payını
İKİNCİ KEZ uyguluyordu. Sonuç: hap, HPC/DC/AC çiplerinin ~59pt altında,
haritanın ortasında boşlukta asılı duruyordu. Çözüm: hapı ayrı katmandan
çıkarıp çip satırının (`tipSatiri`) içine, sağa yaslı (`marginLeft: 'auto'`)
olarak taşımak — artık tek bir üst şerit, tek pay hesabı.

**Ayrı bulgu — harita zemini boş (araştırıldı, sebebi bulunamadı).** Tam
yeniden derlemeden (`rm -rf ios`, `expo-blur` için) sonra simülatörde Google
harita tile'ları hiç gelmiyor: puck, çekmece, istasyon verisi (58 kayıt) ve
Firestore çalışıyor, yalnız zemin boş. `customMapStyle` geçici olarak
kapatılıp denendi — zemin yine boş, yani Görev 7'nin açık harita stili
DEĞİL. `Info.plist` → `GMSApiKey` gömülü ve dolu; makineden
`maps.googleapis.com` 200 dönüyor. Kalan şüpheli Google Cloud tarafı (Maps
SDK for iOS etkin mi, faturalandırma, anahtarın bundle-id kısıtı). Liquid
Glass turuyla ilgisi yok, ayrı bakılmalı.

**Kök neden bulundu (2026-09-10, Selim).** Bugün 15:27'de `com.eroute.app`
kimliğiyle alınan ekran görüntüsünde karolar TAM geliyor; Mirza'nın bundle
kimliğini `com.eroutes.app` yapmasından (`793da6e`) sonraki tüm derlemelerde
boş. Tek fark bundle kimliği. iOS Maps API anahtarının "iOS uygulaması"
kısıtı `com.eroute.app`'e kilitli; yeni kimlik yetkilendirilmiyor →
temel karolar reddediliyor, marker/polyline çiziliyor (Google Maps iOS
yetki-reddi imzası). **Düzeltme kodda değil:** Google Cloud Console →
anahtarın iOS-app kısıt listesine `com.eroutes.app` eklenmeli
(`com.eroute.app` da kalsın). `793da6e` notunun yanına da işlendi.

---

## 2026-09-10 — Liquid Glass ilk tur bug listesi + Selim/Mirza paralel bölüşüm

Kullanıcı `selim/liquid-glass` (Görev 1-11 birleşik) üzerinde uçtan uca gezdi,
11 madde çıktı. Katmana göre, **dosya bazlı, çakışmasız** bölündü — ikisi de
aynı anda `selim/liquid-glass`'tan dallanıp çalışacak, sonra sırayla merge.

### Aralarındaki TEK bağımlılık — sözleşme (önce bunu oku)

Bug 2, 3, 6, 10 hep "yüzen kontroller çekmeceyle birlikte, ışınlanmadan
hareket etsin" diyor. Bunu tek yerde çözüyoruz: **`BottomDrawer` bir slot
verecek.**

**API (Mirza tanımlar, `src/components/BottomDrawer.tsx`):**

```ts
type Props = {
  // ...mevcut...
  /**
   * Çekmecenin ÜST kenarının hemen üstünde, çekmeceyle 1:1 hareket eden
   * (Animated, sürükleme sırasında da) yüzen alan. Harita kontrolleri
   * (`MapControls`) buraya konur; artık ekranın kendi `marginBottom`
   * hesabı yok, ışınlanma yok.
   */
  aboveSlot?: ReactNode;
  /**
   * Çekmeceyi geçici olarak verilen piksel yüksekliğe oturt (seçili istasyon
   * detay kartı kadar). `null` → normal basamaklara dön. Bug 10.
   */
  snapHeight?: number | null;
};
```

- `aboveSlot` bir `Animated.View` içinde render edilir; `transform:
translateY` çekmecenin canlı yüksekliğini takip eder (sürükleme anında da,
  spring bitişini beklemeden).
- En küçük basamak (`peekHeight`) artık **kaybolmaz**: aşağı çekince yalnız
  peek satırı (`peekLabel` = "N istasyon yakında") görünür kalır, yukarı geri
  çekilebilir. Bug 2.
- `snapHeight` verilince o yüksekliğe animasyonla gider; kalkınca son
  basamağa döner. Bug 10.

Selim bu API'yi `MapScreen` + `RouteScreen`'de tüketir; Mirza `NavScreen`'de.
İkisi de API'yi stub'layıp paralel başlayabilir (Selim `aboveSlot`'u geçici
olarak eski `marginBottom` deseniyle bekletir).

### Mirza

| Dosya                                                    | İş                                                                                                                                                      |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/BottomDrawer.tsx`                        | Yukarıdaki API: `aboveSlot` (Animated takip), peek'te kaybolmama (bug 2), `snapHeight` (bug 10).                                                        |
| `src/screens/NavScreen.tsx`                              | Harita kontrollerini (`MapControls`: konum + `+` + `-`) `aboveSlot`'a koy — diğer harita ekranlarıyla **birebir aynı** davranış (bug 3, "her ekranda"). |
| `src/screens/auth/LoginScreen.tsx`, `RegisterScreen.tsx` | `quiet` buton metinleri artık Selim'in `Button` düzeltmesiyle otomatik hap gibi görünecek — yalnız gözle doğrula, gerekirse yerleşim rötuşu.            |

### Selim

| Dosya                               | İş                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/theme/mapStyle.ts`             | **Bug 1:** harita fazla soluk/beyaz. Yol/etiket kontrastını artır, Apple'ın okunur soluk zeminine yaklaştır (şu an yollar görünmüyor).                                                                                                                                                                                                                               |
| `src/components/MapControls.tsx`    | Üç buton (konum + `+` + `-`) tek yüzen yığın; her harita ekranında aynı bileşen. `aboveSlot`'a konulmaya hazır. **Bug 3/6.**                                                                                                                                                                                                                                         |
| `src/components/Button.tsx`         | **Bug 5 kökü:** `quiet` varyantı tıklanabilir görünmüyor. Liquid Glass hap yap (`colors.surfaceSunken` dolgu ya da ince cam çerçeve + `borderCurve`), bare renkli metin değil. Tüm tüketiciler (`StationDetail`, `StationListItem` "Detay ve puanlar", `RoutePlanSheet`/`MapAppButtons` "Apple/Google Haritalar", `VehicleForm`, auth) bedavaya alır.                |
| `src/components/VehiclePicker.tsx`  | **Bug 5:** "Modelim listede yok, elle gir" düz `Text` — onu da hap görünümüne al.                                                                                                                                                                                                                                                                                    |
| `src/components/MapAppButtons.tsx`  | **Bug 5:** "Apple/Google Haritalar" — `Button quiet` düzeltmesiyle uyumlu, gerekirse yerleşim.                                                                                                                                                                                                                                                                       |
| `src/components/RoutePlanSheet.tsx` | `aboveSlot` API'sini `MapControls` için geçir (rota kartı da bir `BottomDrawer`). **Bug 6.**                                                                                                                                                                                                                                                                         |
| `src/screens/StationsScreen.tsx`    | **Bug 4:** "Mesafeye göre / İl-İlçe / Filtre" satırı tek bir şeridin içindeymiş gibi duruyor — üç hap ayrı ayrı okunsun (gölge/aralık/hiza).                                                                                                                                                                                                                         |
| `src/screens/MapScreen.tsx`         | **Bug 8:** seçili istasyon kartı kısmen gizli + kapatma tuşu yok → kart tam görünür + ✕. **Bug 9:** "İstasyon ara" → `RouteScreen`'deki tam ekran seçim deseni (`PlaceResultList` tarzı liste), yüzen dropdown değil. **Bug 10:** çekmeceden istasyona dokununca `snapHeight` ile çekmeceyi kart boyutuna oturt, kapatınca geri. `MapControls`'u `aboveSlot`'a taşı. |
| `src/screens/RouteScreen.tsx`       | **Bug 7:** "Durağı Değiştir"de "Şu anki konumum" önerisi yalnız BAŞLANGIÇ alanı düzenlenirken görünsün; varış için saçma, kaldır. `MapControls`'u `aboveSlot`'a taşı (bug 6).                                                                                                                                                                                        |

### Ortak kural (ikisi de)

- Uygulamada tıklanabilir HER metin bir Liquid Glass hap gibi görünmeli —
  bare renkli metin bırakma. Yeni bir tanesini görürsen düzelt.
- Dosya sahipliğine sadık kal; yukarıdaki tabloda olmayan bir dosyaya
  dokunman gerekiyorsa önce haber ver.
- Görev sonunda dört kapı + simülatör göz kontrolü, ayrı commit.

### `BottomDrawer` — `aboveSlot` + `snapHeight` sözleşmesi teslim edildi (2026-09-10, Mirza)

Yukarıdaki sözleşmenin Mirza tarafı bitti: `aboveSlot` ve `snapHeight`
`BottomDrawer.tsx`'e eklendi, `NavScreen` tüketti.

- `aboveSlot`: çekmecenin AYNI `Animated.Value` (`translateY`) değerini
  paylaşan bir kardeş `Animated.View` — `bottom: expandedHeight` ile
  çekmecenin dönüşümsüz üst kenarına sabitlenip aynı transform'u alıyor, bu
  yüzden sürükleme sırasında da (spring bitişini beklemeden) birebir takip
  ediyor. Sağa yaslı, `spacing.lg` sağ + `spacing.md` alt boşluk üç ekranda
  da aynıydı, tek yere toplandı. `pointerEvents="box-none"` şart — yoksa tam
  genişlikteki görünmez kutu haritanın dokunuşlarını yutuyor.
- `snapHeight`: `disaridanDurum` senkron effect'ine binen bir öncelik. Aktif
  olduğu sürece normal `acik`/`peek`/`min` basamak hesabı atlanıp doğrudan
  `expandedHeight - snapHeight`'e gidiliyor. `null` olunca son basamağa
  dönüyor — bunun için `snapliydiRef` gerekti: snap boyunca durum ETİKETİ
  hiç değişmemiş olabilir (`disaridanDurum` hep 'peek' kalmış olabilir),
  salt etiket karşılaştırması görsel geri-dönüşü YAKALAMAZDI.
- Peek'in "kaybolmama" isteği (bug 2) zaten `MINIMIZED_HEIGHT_DEFAULT`
  ile karşılanıyordu (2026-09-09 girdisi) — yeni kod bunu bozmadı, ayrıca
  bir şey eklemedi.
- `NavScreen`: `MapControls` artık `!cekmeceAcik` koşuluyla ışınlanarak
  gizlenip görünmüyor, `aboveSlot`'a taşındı — Map/Route ekranlarıyla
  aynı davranış. Eski `styles.kontroller` kaldırıldı.
- `react-compiler-purity-reviewer` PASS: `snapliydiRef` yalnız effect
  içinde okunuyor/yazılıyor, `useState`'in tembel başlatıcısı saf kalıyor.

Selim `MapScreen`/`RouteScreen`/`RoutePlanSheet`'te tüketecek — API hazır,
stub'lamaya gerek yok artık.

### `BottomDrawer` sekme çubuğunun altında: peek/minimized'e `TAB_BAR_KAPLAMA` şart (2026-09-10, Selim)

Tüketim sırasında çıkan tuzak (`MapScreen`, `f9889db`). `BottomDrawer`'ın
`kap`'ı `bottom: 0` — yani en alt kısmı, Liquid Glass sekme çubuğunun
(absolute cam, `TAB_BAR_KAPLAMA = 83`) ARKASINA denk geliyor. Sonuç:

- **peek**: en alttaki kart(lar)ın ~83pt'si çubuğun altında kalıyor.
- **minimized**: `MINIMIZED_HEIGHT_DEFAULT` (~52pt) < 83pt olduğu için
  tutamaç şeridi TÜMÜYLE çubuğun arkasında — çekmece görünmüyor, yukarı
  çekilemiyor. `aboveSlot`'taki `MapControls` da aynı `translateY`'i
  paylaştığı için "+/–" ekranın altında kayboluyor (kullanıcı raporu).

Çözüm çağıran tarafta: sekme İÇİNDEKİ ekranlarda `peekHeight` ve
`minimizedHeight`'e `TAB_BAR_KAPLAMA` ekle (`MapScreen` → `CEKMECE_PEEK` /
`CEKMECE_KUCUK`). Küçük ekranda peek, açık yüksekliği geçmesin diye alt
sınır `cekmeceYuksekligi - spacing.xl`. Sekme DIŞI ekranlarda (NavScreen)
gerekmez. `RoutePlanSheet` zaten `ROUTE_SHEET_PEEK = 244 + TAB_BAR_KAPLAMA`
ile bunu yapıyordu — `MapScreen` yapmıyordu, tutarsızlık giderildi.

**Bug 10 (`b3887e2`):** `MapScreen` çekmecesinde `snapHeight={acikId !== null
? cekmeceYuksekligi : null}` — listede kart açılınca çekmece tam açık
yüksekliğe oturuyor, kapanınca eski basamağına dönüyor. `cekmeceAcik`'e
DOKUNMUYOR: kullanıcı elle açtıysa kart kapanınca çekmece kapanmasın.
`istasyonSec`'te `setAcikId(null)` — çekmece kapanıp yeniden açılınca
snap'li başlamasın.

**LoadingOverlay her ekranda:** `MapScreen` (`status === 'checking'`) ve
`NavScreen` (ilk GPS sabiti beklenirken) artık ortalı Liquid Glass
`LoadingOverlay` gösteriyor — RouteScreen deseniyle aynı.

---

## 2026-09-11 — App Store 2.1 yayın hazırlığı ve güvenlik kararları

Apple'ın ilk uygulama gönderimi için istediği ek bilgi ve fiziksel cihaz
kanıtları incelendi. Uygulama tarafındaki eksikler tamamlandı; hesap/servis
sahibi erişimi gerektiren işlemler koddan ayrı tutuldu. Ayrıntılı teslim ve
kanıt listesi `docs/app-store-readiness-2026-09-11.md` dosyasındadır.

### Hesap ve erişim

- Misafir kullanıcı Harita, İstasyonlar ve Rota ana özelliklerini giriş
  yapmadan kullanabilir; yalnız Profil sekmesi hesap gerektirir.
- Misafirden giriş ekranına geçerken oluşturulmuş Firebase anonim hesabı,
  engelleri ve raporları kullanıcı onayıyla silinir. Böylece görünmez anonim
  hesap birikmesi azaltılır.
- Normal hesap silme uygulama içinden başlatılır ve yeniden kimlik doğrulama
  sonrasında Auth hesabıyla birlikte profil, araçlar, puanlar/yorumlar,
  engeller ve kullanıcının oluşturduğu raporları siler.
- Şifre sıfırlama e-postası giriş ekranından gönderilir. Destek iletişimi
  `expo-mail-composer` ile iOS'un native e-posta penceresinde
  `eroute.dev@gmail.com` adresine hazırlanır.

### Kullanıcı içeriği ve moderasyon

- Görünen ad ve yorumlarda sakıncalı içerik filtresi uygulanır.
- Kullanıcı yorum şikâyet edebilir, yorum sahibini engelleyebilir ve
  engellediği kişinin içerikleri kendisine gösterilmez.
- Moderasyon raporları 24 saat içinde incelenecek şekilde operasyon
  prosedürü `docs/content-moderation.md` içinde tanımlandı.
- İlgili Firestore kuralları ve bileşik indeksler repoya eklendi. Üretime
  dağıtım ve gerçek üretim testi Firebase sahibi Mirza tarafından yapılacak;
  bu adım tamamlanmadan hesap silme/moderasyon sunucu tarafında yayınlanmış
  sayılmaz.

### İzinler, derleme ve App Store paketi

- Konum yalnız uygulama kullanımdayken istenir. Arka plan konumu ve hareket
  izni release paketinden çıkarıldı.
- Yerel ağ açıklaması yalnız `EROUTE_LOCAL_NETWORK_DEBUG=1` ile oluşturulan
  geliştirme derlemesine eklenir; App Store release paketinde bulunmaz.
- Bundle kimliği `com.eroutes.app`, sürüm `1.0.0`, build `3` olarak
  doğrulandı. Yalnız standart/muaf şifreleme kullanıldığı
  `ITSAppUsesNonExemptEncryption=false` ile bildirildi.
- Release arşivi Xcode ile başarıyla üretildi ve JS bundle içerdiği
  doğrulandı. Yerel anahtarlıkta yalnız Apple Development sertifikası olduğu
  için App Store'a gönderilecek Apple Distribution imzalı son arşiv Mirza'nın
  takım hesabıyla alınacak. Build 3 daha önce yüklendiyse build numarası
  artırılacak.

### İstasyon kaynakları ve üçüncü taraf koşulları

- İstasyon verisinin uygulama kaynakları TomTom (birincil) ve Open Charge Map
  (yedek) olarak sınırlandı; Google Maps yalnız harita zemini olarak
  kullanılır.
- Google Places toplu ön-tarama script'i kalıcı veri saklama/önceden çekme
  koşulları nedeniyle devre dışı bırakıldı. Daha önce kaydedilmiş
  `source: 'google'` kayıtları çalışma zamanında kesin olarak dışlanır.
- Eski Google kayıtlarını önce raporlayan, yalnız `--apply` verilirse silen
  `npm run remove-google-stations` bakım komutu eklendi. Üretim silme işlemi
  Firebase yetkisi olan Mirza tarafından yapılacak. Kaldırılan eski tarama
  uygulaması Git geçmişinden geri alınabilir.
- Google Maps, TomTom ve Open Charge Map atıfları uygulamada görünür tutuldu;
  OCM lisans bağlantısı eklendi.

### Yayından önce dışarıda kalan zorunlu adımlar

- Kullanıcının isteğiyle KVKK aydınlatma metni, gizlilik politikası ve kullanım
  koşulları şimdilik ertelendi. Bunların herkese açık URL'leri ve uygulama içi
  bağlantıları tamamlanmadan yayın gönderimi hazır kabul edilmeyecek.
- App Store Connect'teki App Privacy, yaş derecelendirmesi, destek URL'si,
  inceleme notları, fiziksel cihaz ekran kaydı ve varsa demo hesap bilgileri
  hesap sahibi tarafından doldurulacak.
- Firebase rules/indexes dağıtımı, Google kayıtlarının üretim temizliği ve
  Apple Distribution imzalı son arşiv dış yetki gerektirdiğinden bu repodaki
  otomatik kanıtların kapsamı dışındadır.

### Native iOS simülatör kabul testi ve yayın kararı (2026-09-11)

`main` commit'i `fd464fa` temiz kurulumla iPhone 17 Pro / iOS 26.5
simülatöründe Expo Go olmadan native Debug build olarak uçtan uca denendi.
Login'den misafir girişine; konum izni, Harita, İstasyonlar, filtreler, istasyon
detayı, Rota, rota üzerindeki istasyonlar, güvenlik uyarısı, navigasyon, native
destek e-postası geri dönüşü, kayıt ve parola sıfırlama alan doğrulamalarına
kadar 19 senaryo geçti. Crash, RedBox veya `RCTFatal` görülmedi.

Üretim Firebase erişim kontrolü iki mevcut backend uyumsuzluğunu kanıtladı:

```text
blockedUsers=permission-denied
ownReports=permission-denied
temporaryAnonymousAccount=deleted
```

Bunun kullanıcıya görünen sonuçları, istasyon detayında kırmızı genel hata ve
misafir hesabını silip Login'e dönememektir. Kök neden mobil kod değil; üretim
Firestore Rules sürümünün repodaki `firestore.rules` ile aynı olmamasıdır.

Alınan kararlar:

- Yetki hatasını istemcide görmezden gelerek veya kuralları gereğinden fazla
  açarak gizlemeyeceğiz. Repodaki sahiplik kontrollü kurallar ve indeks üretime
  dağıtılacak.
- Firebase deploy ve ardından misafir/normal hesap silme, şikâyet ve engelleme
  uçtan uca geçmeden yeni App Review gönderimi **NO-GO**.
- Simülatör görüntüleri mühendislik kanıtıdır; Apple'ın talep ettiği en güncel
  iOS'lu fiziksel cihaz kaydının yerine kullanılmayacak.
- Başarısız ekranlar da kanıt paketinde tutulacak; yalnız geçen ekranlardan
  oluşan yanıltıcı rapor hazırlanmayacak.
- Kurallar için Firebase Console'a yapıştırılacak eksiksiz tarihli kopya ayrıca
  tutulacak; indeks Rules editörüne yapıştırılmayacak ve CLI ile dağıtılması
  tercih edilecek.
- Gizlilik Politikası, KVKK ve Kullanım Koşulları ürün sahibinin isteğiyle
  ertelenmiş olsa da yayın blokeri olmaya devam ediyor.

Teslimler:

- `docs/simulator-qa-2026-09-11.md` — senaryolar ve 24 ham kanıt ekranı;
- `docs/mirza-release-runbook-2026-09-11.md` — Firebase'den App Store
  Connect'e kadar Mirza'nın tüm adımları ve GO/NO-GO listesi;
- `docs/firebase-console-rules-2026-09-11.txt` — Console Rules alanının
  tamamını değiştirecek eksiksiz metin;
- `docs/firebase-console-indexes-2026-09-11.json` — deploy edilecek indeks;
- `docs/app-store-readiness-2026-09-11.md` — bu sonuçlarla güncellenmiş ana
  App Store hazırlık raporu.

---

## 2026-09-15 — Firebase üretim dağıtımı, Google Places temizliği ve bağımsız doğrulama

Runbook'un NO-GO maddeleri kapatıldı; ayrıca fd464fa'daki Google Places
kararı (o commit sırasında Claude limiti bitip Codex'e geçilmişti) kaynağından
bağımsız olarak yeniden doğrulandı — körü körüne kabul edilmedi.

### Yapılanlar

- `firestore.indexes.json`'daki `fieldOverrides` düzeltmesi (composite indeks
  olarak tanımlıyken Firebase'in reddettiği `ratings.userId` tek-alan
  collection-group indeksi) commit'lendi.
- `npx firebase-tools deploy --project e-routes --only firestore:rules,firestore:indexes`
  ile kurallar ve indeks üretime dağıtıldı; `firestore:indexes --project e-routes`
  ile `fieldOverrides`'ın canlıda göründüğü doğrulandı. Gerçek proje ID'si
  `.env`'deki `EXPO_PUBLIC_FIREBASE_PROJECT_ID` üzerinden teyit edildi:
  `e-routes` (üç Firebase projesi arasından — `e-route-f4769` ve
  `ev-charge-map-f8084` ile karıştırılmamalı).
- `npm run remove-google-stations -- --apply` çalıştırıldı: 80 ilde 721 eski
  Google kaydı üretimden silindi, tekrar rapor modu çalıştırılıp **0 kayıt
  kaldığı** doğrulandı. Silmeden önce üretim DB bizzat sayıldı (bkz. aşağı).
- `app.config.ts`'deki `buildNumber` `3` → `4` (build 3 zaten yüklenmişti);
  temiz CLI archive+export ile yeni `.ipa` üretildi.

### Google Places kararının bağımsız doğrulaması

fd464fa'nın kararı ("Google Places toplu ön-tarama... koşulları nedeniyle
devre dışı") clause referansı vermeden yazılmıştı. Google'ın **canlı, güncel**
(bu tarihte çekildi, "Son güncelleme: 10 Haziran 2026") şartları kaynağından
okundu:

**Google Maps Platform Terms of Service, §3.2.3:**

- **(a) No Scraping:** "Customer will not export, extract, or otherwise scrape
  Google Maps Content for use outside the Services. For example: (i)
  pre-fetch, index, store, reshare, or rehost Google Maps Content outside the
  services; (ii) bulk download ... places information ...; (iii) copy and
  save business names, addresses, or user reviews."
- **(b) No Caching:** "Customer will not cache Google Maps Content except as
  expressly permitted under the Maps Service Specific Terms."
- **(d) No Re-Creating Google Products:** "...Customer will not: ... use the
  Google Maps Core Services in a listings or directory service..."

**Maps Service Specific Terms §14.3 (Places API — Legacy and New):**
"Customer may temporarily cache latitude and longitude values from the Places
API for up to 30 consecutive calendar days, after which Customer must delete
the cached latitude and longitude values." — izin verilen tek istisna
**yalnızca enlem/boylam**, 30 gün; `place_id` süresiz saklanabilir (ayrı bir
istisna). İsim, adres, soket gibi başka hiçbir alan hiçbir süre
önbelleklenemez.

**Sonuç: karar doğru, hatta ilk baştaki "30 günde bir yeniden tara" tasarımı
(eski `scanGoogleStations.ts` dosya başı yorumu) zaten en başından beri bu
şartları ihlal ediyormuş — bu Codex'in icat ettiği bir kısıtlama değil.**
"30 gün" algısı muhtemelen bu genel Google API kuralının (koordinat için
geçerli) yanlış genellenmesinden geliyor.

**Etki ölçüldü, abartılı değil.** Silmeden önce üretim `provinceStations`
bizzat sayıldı: toplam 15.098 istasyondan 14.377'si (%95,2) TomTom, 721'i
(%4,8) Google. **TomTom'un olmadığı, yalnızca Google'a bağlı tek bir il
yoktu** — script zaten "TomTom'da yoksa ekle" (120 m dedup eşiği) mantığıyla
yazıldığı için Google hiçbir zaman birincil kaynak olmamış, yalnızca TomTom'un
boşluklarını dolduran küçük bir zenginleştirme katmanıymış. "Verilerin çoğu
Google'dan geliyor" izlenimi güncel mimariyi yansıtmıyordu.

Aynı oturumda fd464fa'nın diğer büyük kararı (Apple Guideline 1.2 — UGC
moderasyon: filtre + şikâyet + engelleme + 24 saat yanıt) da
`developer.apple.com`'daki güncel metinle karşılaştırıldı, doğru bulundu.

### Kural dağıtımının gerçek doğrulaması (REST API, gerçek kimlikle)

Yalnızca "deploy başarılı" çıktısına güvenmek yerine, simülatör QA'sının
bulduğu iki hatayı (`blockedUsers=permission-denied`, `ownReports=permission-denied`)
gerçek bir istemci isteğiyle yeniden test ettim: Firebase Auth REST API ile
iki geçici test hesabı açtım (biri anonim/misafir, biri e-posta/şifre),
Firestore REST API'ye bu hesapların ID token'larıyla istek attım, sonra
ikisini de sildim.

Sonuç — kural dağıtımından SONRA:

- `users/{uid}/blockedUsers` listesi: **200** (hem misafir hem normal hesap).
- `contentReports` (`reporterId == uid` filtresiyle): **200** (normal hesap).
- `ratings` collection-group (`userId == uid` filtresiyle): normal hesapta
  **200**; anonim/misafir hesapta **403** — bu bir hata DEĞİL, kural bilinçli
  olarak `!isGuest()` şartı taşıyor çünkü misafir zaten puan veremiyor
  (`firestore.rules`, `/{path=**}/ratings/{ratingId}`).

Simülatör QA'sının bulduğu iki `permission-denied` kök nedeni üretimde
doğrulanmış şekilde kapandı. Uygulama içi tam UI akışı (gerçek cihazda
misafirden silmeye, şikâyet/engel butonlarına kadar) hâlâ ayrı, açık bir
runbook maddesi — bu doğrulama yalnızca izin katmanını kapsıyor.

---

## 2026-09-15 — KVKK / Gizlilik Sözleşmesi uygulama içi bağlantıları (Selim, `selim/kvkk-gizlilik`)

Ertelenen yasal metinler yayında: `https://eroute.tr/kvkk` ve
`https://eroute.tr/gizlilik-sozlesmesi` (ikisi de 200 döndü). App Store
Connect → Privacy Policy URL = `https://eroute.tr/gizlilik-sozlesmesi`.

### Nereye eklendi

| Yer                      | Kime                   | Ne                                                                                                             |
| ------------------------ | ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| Login                    | giriş + misafir girişi | "Devam ederek Gizlilik Sözleşmesi'ni kabul etmiş olursun…" + iki bağlantı                                      |
| Register                 | yeni hesap             | **işaretlenmesi zorunlu kutu** (sözleşme + uygunsuz içeriğe sıfır tolerans) + KVKK bilgilendirme + bağlantılar |
| Profil sekmesi (misafir) | misafir                | Artık misafire de görünüyor: giriş/misafir hesabını silme, destek, Yasal                                       |
| Ayarlar                  | hesaplı kullanıcı      | "Yasal" kartı                                                                                                  |

Ortak bileşen `src/components/LegalLinks.tsx` (URL sabitleri de orada).
Misafirden çıkış onayı `src/utils/guestExit.ts`'e alındı; Harita ve Profil
aynı metni kullanıyor.

### Kararlar ve gerekçeleri

- **Misafire Profil sekmesi açıldı.** Apple 5.1.1(i) gizlilik politikasının
  uygulama _içinden_ kolay erişilebilir olmasını istiyor; misafir girişten
  sonra metinlere ulaşamıyordu. Misafir dalı ayrı bileşen (`MisafirProfili`),
  `useVehicles` misafirde hiç çalışmıyor. Sekme adı misafirde "Misafir".
- **Kayıtta zorunlu kutu, girişte/misafirde pasif bildirim.** Hesaplı kullanıcı
  yorum yazabiliyor (UGC); App Review UGC uygulamalarında kullanıcının sıfır
  tolerans içeren koşulları kabul etmesini bekliyor. Misafir içerik
  yazamadığı için zorunlu adım eklenmedi (5.1.1(v): gereksiz sürtünme yok).
- **KVKK aydınlatması rızaya bağlanmadı.** Aydınlatma bilgilendirmedir, açık
  rıza değildir; hizmet açık rızaya şart koşulamaz. Metin "işlenir" diyor.
- **Google Maps şartları bağlantısı** (Ayarlar + misafir Profil):
  Google Maps Platform ToS §3.2.2(a) uygulamanın kullanıcıya Google Maps Ek
  Hizmet Şartları ve Google Gizlilik Politikası'na tabi olduğunu bildirmesini
  istiyor.
- **`Linking.openURL`, `expo-web-browser` değil.** Yeni native modül yeniden
  derleme ister; mevcut debug build'ler (Selim'in telefonu) çökerdi.

### Web sayfaları — düzeltildi (15 Eylül 2026, `e-route-landing` `53ec99c`, `main`'e push)

Selim'in kararları: veri sorumlusu **Melik Mirza Çelik ve Selim Şen** (adres
yok, e-posta yeterli); yayın **yalnız Türkiye**; DSA **trader**; demo hesabı
Selim/Mirza açacak.

- `/kullanim-kosullari` (yeni): topluluk kuralları + **sıfır tolerans**, 24 saat
  şikâyet, Google Maps Ek Hizmet Şartları + Google Gizlilik Politikası atfı
  (Google ToS §3.2.2(a)), OSM/ODbL, Apple Standart EULA maddesi.
- `/destek` (yeni): App Store Support URL; hesap silme, şikâyet, şifre SSS.
- KVKK + Gizlilik: gerçek veri sorumlusu, yurt dışı aktarım (KVKK m.9),
  "üçüncü taraflar eşdeğer koruma sağlar" (Apple 5.1.1(i)), misafir hesabı ve
  silinmesi, konum rızasının geri alınması; uygulamada olmayan Cloudflare/çökme
  kaydı ifadeleri yalnız web formuna indirildi.
- Varsayılan site URL'si `e-route.app` → `eroute.tr` (canonical/sitemap yanlış
  alan adını gösteriyordu). Footer + sitemap yeni sayfaları içeriyor.
- **Deploy edildi (15 Eylül 2026):** Cihat Şengün sunucuda deploy key ile çekip yeniden kurdu. Canlıda doğrulandı: `/kvkk`, `/gizlilik-sozlesmesi`, `/kullanim-kosullari`, `/destek` ve `sitemap.xml` 200 dönüyor, yeni metinler yayında, canonical `https://eroute.tr`. Site Rudder'da otomatik deploy'a bağlı değil; sonraki değişikliklerde yine elle `git pull` + `docker compose up -d --build` gerekiyor.

Uygulama tarafı: `LegalLinks`'e Kullanım Koşulları eklendi; kayıt kutusu ve
giriş bildirimi koşulları da anıyor. App Store Connect'e girilecek tüm metinler:
`docs/app-store-connect-2026-09-15.md`.

---

## 2026-09-15 — Rota ekranı "konumuma dön" ilk dokunuşta ortalamıyordu (Selim, `selim/rota-konum-bul`)

**Belirti:** Haritayı elle kaydırdıktan sonra "konumuma dön" ilk dokunuşta
ortalamıyor, ikincide ortalıyor. Simülatörde yeniden üretildi.

**Kök neden:** `ortala` önce `setTakipEt(true)` sonra `animateCamera` çağırıyor.
`takipEt` false→true geçince harita yönü effect'i (`9f26077`, 2026-09-10)
`setCamera({ heading })` çağırıyordu. Yeni mimaride (`RCTNewArchEnabled`)
`react-native-maps` bunu `RNMapsGoogleMapView.mm` içinde doğrudan
`[GMSMapView setCamera:]` ile uyguluyor; bu, süren `animateToCameraPosition`
animasyonunu yarıda kesip kamerayı o anki ara konumda bırakıyor. İkinci
dokunuşta `takipEt` zaten `true` olduğu için effect çalışmıyor, animasyon
tamamlanıyordu. (Eski mimaride `setCameraProp` animasyon sürerken çağrıyı yok
sayıyordu — hata yeni mimaride ortaya çıktı.) Harita ekranında `takipEt` yok,
orada sorun yoktu.

**Düzeltme:** `ortala` yönü (`travelHeading`) kendi `animateCamera` çağrısına
katıyor; takibi `ortala` açtıysa yön effect'i o tek geçişte `setCamera`'yı
atlıyor (`ortalaniyorRef`). `rotayiKapat` gibi animasyonsuz takip açılışlarında
yön hâlâ hemen uygulanıyor.

**Kural:** Rota/Nav ekranlarında bir `animateCamera` sürerken aynı render
zincirinde `setCamera` çağıran bir effect tetikleme — ya yönü animasyona kat ya
da o geçişi atla.

---

## 2026-09-17 — iOS 27'de açılışta çökme: UIScene yaşam döngüsü zorunlu (Selim, `selim/ios27-scene-yasam-dongusu`)

**Belirti:** TestFlight build 5 (ve telefonda duran build 3) iOS 27.0 iPhone'da
simgeye basınca ~1 sn açılıp çöküyordu. Simülatörde (iOS 26.5) Debug ve Release
sorunsuzdu.

**Kök neden (cihazdan çekilen `.ips` log'u):** `EXC_BREAKPOINT` →
`_UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption`. iOS 27, UIScene
yaşam döngüsüne geçmemiş uygulamayı açılışta durduruyor. Expo SDK 57
`ExpoAppSceneDelegate`'i taşıyor, ama prebuild şablonu (57.0.23, en güncel)
pencereyi hâlâ AppDelegate'te kuruyor. Mirza'nın build 5 değişiklikleri
(motion metni, sandboxing plugin'i) ilgisiz: build 3 de aynı şekilde çöküyor.

**Düzeltme:** `plugins/withSceneLifecycle.js` (config plugin, `ios/` gitignore'da
olduğu için tek kalıcı yol): Info.plist'e `UIApplicationSceneManifest`
(`EXExpoAppSceneDelegate`) ekler; AppDelegate'i `ExpoReactNativeFactoryProvider`
yapar ve şablonun `UIWindow(frame:)` + `startReactNative` bloğunu siler (pencereyi
ve React Native'i artık sahne delegesi başlatıyor). Şablon değişip blok
bulunamazsa prebuild bilerek hata verir.

**Doğrulama:** Release derlemesi fiziksel iPhone'a (iOS 27.0) kuruldu, açıldı,
ayakta kaldı, yeni crash kaydı yok. Dört kapı temiz.

**Kural:** Yayından önce en az bir kez **en güncel iOS'lu fiziksel cihazda**
Release derlemesi aç. Simülatör runtime'ı cihazın iOS'undan eskiyse bu tür
çöküşleri göstermez. Crash log'u: `xcrun devicectl device info files --device
<UDID> --domain-type systemCrashLogs`. Expo şablonu sahneyi kendisi
benimsediğinde bu plugin kaldırılmalı.

---

## 2026-09-17 — V2: Apple Haritalar arayüzü (Selim yönlendirdi)

v1 App Store'a gönderildi. V2'nin ana hedefi arayüz: **Apple Haritalar'ın (iOS 26)
neredeyse birebir görünümü ve akışı, bizim renklerimiz ve işlevlerimizle.**
Kullanıcı spec + plan + görev bölüşümünü önceden onayladı ("hepsini onaylıyorum").

- Tasarım: [`docs/superpowers/specs/2026-09-17-v2-apple-haritalar-arayuz-tasarim.md`](docs/superpowers/specs/2026-09-17-v2-apple-haritalar-arayuz-tasarim.md)
- Plan: [`docs/superpowers/plans/2026-09-17-v2-apple-haritalar-arayuz.md`](docs/superpowers/plans/2026-09-17-v2-apple-haritalar-arayuz.md)
- Mirza'nın görev belgesi: [`docs/mirza-v2-gorevleri-2026-09-17.md`](docs/mirza-v2-gorevleri-2026-09-17.md)

Referans: Apple Haritalar simülatörde (iPhone 17 Pro, iOS 26.5, açık mod) uçtan uca
gezildi — açılış kapsülü, üç sayfa basamağı, arama odağı, sonuç satırları, yer kartı,
yol tarifi, hesap sayfası, tercihler, harita modları, kategori araması ve gruplama.
Ölçüler spec'in "Referans" tablosunda.

### Kararlar

- **Harita zemini Google kalıyor** (kullanıcı kararı). iOS'ta MapKit'e geçiş
  değerlendirildi (Apple görünümüne en kısa yol) ve reddedildi. Apple'ın soluk
  paleti `customMapStyle` ile yaklaştırılır.
- **Sekmeler kalkıyor.** Tek `Home` ekranı: harita + tek kalıcı alt sayfa
  (`MapSheet`, panel yığını) + yüzen kontroller. Modal akışlar (hesap, tercihler,
  filtreler, harita modları, formlar) native `formSheet`.
- **Ana sayfa `@gorhom/bottom-sheet` 5 + Reanimated 4 + Gesture Handler.** v1'in
  `BottomDrawer`'ı (`Animated` + `PanResponder`) yalnız tutamaçtan sürükleniyor, liste
  kaydırmasını devralamıyordu. Native `formSheet` ana sayfa için olmaz: programatik
  basamak değiştirme API'si yok ve sürekli konum vermiyor (kontroller sayfayla
  akamaz). Native paket bedeli (bir kez tam derleme) Apple sadakati için kabul.
- **Yerel Liquid Glass (`expo-glass-effect`), SF Symbols (`expo-symbols`), haptic
  (`expo-haptics`).** Hepsi SDK 57 matrisinde. `Marker` içlerinde SF Symbol yok —
  Google iOS işaretçiyi bitmap'e çeviriyor, yerel sembolün buna girdiği doğrulanmadı.
- **Birleşik arama:** tek kutu, iki bölüm. İstasyon = turuncu/teal şimşek dairesi,
  gidilecek yer = gri daire + rota oku. TomTom'un `charging` yer sonuçları Yerler'e
  girmez. Yer ikonları turuncu OLMAZ (`colors.dc` = DC anlamı).
- **Kümeleme `supercluster`, eşik ekranda 56 pt.** Kullanıcı "km sınırı" istedi; sabit
  km her yakınlıkta çalışmaz (Türkiye'de hiçbir şey, sokakta her şey birleşirdi). 56 pt
  yakınlığa göre gerçek mesafeye döner: z10 ≈ 6,5 km · z12 ≈ 1,6 km · z14 ≈ 410 m ·
  z15 ≈ 200 m · **z ≥ 16 kümeleme yok**. Çerçeve 12'den fazla ili kesiyorsa il balonları
  (`meta/provinceStationCounts`). Küme balonu marka yeşili — karışık kümeyi turuncuya
  boyamak "hepsi DC" yalanı olur.
- **Dokunulabilen her şey `PressableScale`** (yaylı küçülme + solma + haptic;
  "Hareketi azalt"ta yalnız solma). ESLint `no-restricted-imports` ile zorunlu (B9).
- **Filtreler ortak mağazada** (`useStationFilters`: `tiers`, `minPowerKw`,
  `onlyCompatible`, `showRestricted`) — harita, listeler ve filtre sayfası aynı kaynağı
  okur. v1'de HPC/DC/AC MapScreen'in, en düşük güç StationsScreen'in yerel state'iydi.

### Yeni tuzaklar (kod yazarken)

- **Reanimated shared value'da `.value` yerine `.get()` / `.set()`.** React Compiler
  lint'i `.value` atamasını hook dönüşünü değiştirmek sayıp işaretliyor.
- **`GlassView` (ya da atasının) opaklığı 0 olursa cam hiç çizilmez** (expo-glass-effect
  bilinen sorunu). Solan yüzeyde en az `0.01` + `pointerEvents="none"`.
- **Kök `GestureHandlerRootView` şart** — olmadan gorhom sayfası sessizce sürüklenmez.
- **Phase 0 native paket ekledi:** `main`'i çeken herkes `npm install` + `npm run ios`
  (tam derleme) yapmalı; eski derleme açılışta çöker.
- **`react-native-worklets` 0.10.1 debug derlemede açılışta çöküyor** (2026-09-17, Mirza
  A5 başında bulundu): kırmızı ekran `[runtime not ready]: TypeError: Cannot read property
'code' of undefined` / `installUnpackers` / `NativeWorklets`. Upstream
  software-mansion/react-native-reanimated#9977 — "debug native + Metro dev bundle"
  yolunda `installUnpacker` çöküyor, **0.10.2'de düzeltildi**. `package.json` artık
  `"react-native-worklets": "0.10.2"` (tam sabit, `react-native-reanimated` gibi).
  `npx expo install --fix` bunu YAPAMAZ: Expo'nun SDK 57 matrisi hâlâ 0.10.1 diyor —
  CLAUDE.md'deki "elle sürüm yükseltme" kuralının bilinçli, yama-düzeyi istisnası.
  Sürüm değişince `pod install` + tam derleme + **Metro'yu `--clear` ile yeniden başlat**;
  yoksa "Mismatch between JavaScript code version and Worklets Babel plugin version
  (0.10.2 vs. 0.10.1)" hatası (eski dönüştürme önbelleği).
- **Metro'yu uzun süre açık bırakma:** Phase 0 paketleri gelmeden önce başlamış bir
  Metro süreci yeni native modül haritasını görmüyor; `npm run ios` mevcut sunucuya
  bağlanıp geçiyor. Şüphede `lsof -i :8081`, öldür, `npx expo start --clear`.

### Sahiplik istisnaları

- **Phase 0 (Selim):** `src/types/map.ts`, `src/types/search.ts`,
  `src/store/stationFilters.ts`, `src/store/mapPreferences.ts`,
  `src/hooks/useMapStations.ts`, `src/hooks/useUnifiedSearch.ts` sözleşme olarak Selim
  tarafından yazılır (Spec 1 Phase 0 deseni). **İmzalar donduruldu;** gövdeleri Mirza
  A1–A4'te gerçekler.
- **Track A (Mirza), Selim'in katmanında:** `src/screens/NavScreen.tsx`,
  `src/components/ManeuverBanner.tsx`, `src/screens/auth/*`,
  `src/screens/SettingsScreen.tsx`, `src/screens/VehicleFormScreen.tsx`, yeni
  `src/screens/VehiclesScreen.tsx`, `src/components/VehiclePicker.tsx`, yeni
  `src/components/ListInputRow.tsx` (A6, barrel dışı) — içerik/görünüm.
  Rota kaydı (`RootNavigator`) Selim'de kalır.
- **"Hızlı Bul" yüzen şerit (Mirza, 2026-09-20), Selim'in katmanında:** Mirza'nın
  doğrudan isteğiyle `src/screens/home/QuickFindBar.tsx` (yeni),
  `src/screens/home/HomeContext.tsx` (paylaşılan `provinceFilter` state'i),
  `src/screens/home/MapChrome.tsx` (`topOffset` prop'u), `src/screens/home/
HomeScreen.tsx`, `src/screens/home/panels/HomePanel.tsx` (eski satır-içi "Hızlı
  Bul" kaldırıldı), `src/screens/home/panels/StationListPanel.tsx` (il/ilçe
  seçimi artık `HomeContext`'ten okunuyor). `src/components/QuickFindButton.tsx`
  silindi (yerini `QuickFindBar`'ın kendi çipi aldı, başka kullanan yok).
  Ayrıntı aşağıda. Selim'e haber verilmeli.
- **Varış pin'i / istasyon balonu çakışması (Mirza, 2026-09-23), Selim'in
  katmanında:** `src/screens/home/map/RouteLayer.tsx` — kullanıcının
  isteğiyle (gerçek cihazda görülen, ekran görüntüsüyle doğrulanan hata)
  varışa `VARIS_YAKINLIK_ESIGI_M` (80 m, `@/utils/navGuide`) içindeki koridor
  istasyonları haritadan (listeden DEĞİL) süzüldü. Ayrıntı aşağıda. Selim'e
  haber verilmeli.
- **Harita pin'i gölge lekesi + kW taşması (Mirza, 2026-09-23), Selim'in
  katmanında:** `src/components/{StationMarker,ClusterMarker,RouteEndPin}.tsx`,
  `src/screens/home/panels/SearchResultRow.tsx` — yine gerçek cihazda görülen,
  fotoğrafla doğrulanan hatalar. Ayrıntı aşağıda. Selim'e haber verilmeli.
- **Çekmece içeriği zeminin dışına taşıyordu (Mirza, 2026-09-23), Selim'in
  katmanında:** `src/components/SheetBackground.tsx`,
  `src/screens/home/MapSheet.tsx`, `src/screens/NavScreen.tsx` — gerçek
  cihazda görülen, fotoğrafla doğrulanan hata; kararlar.md'nin kendi
  "Ders"iyle (aşağıda link) örtüşen, daha önce bir kez yaşanmış bir kopyalanmış-
  formül sorunu. Ayrıntı aşağıda. Selim'e haber verilmeli. **Not: bu düzeltme
  asıl sorunu çözmedi** — gerçek kök neden ayrı bir girdide (aşağıda,
  "Ana sayfa haritası çekmece basamağında sıçrıyordu").
- ~~Ana sayfa haritası çekmece basamağında sıçrıyordu (Mirza, 2026-09-23)~~ —
  **GERİ ALINDI, aynı gün.** `src/screens/home/HomeScreen.tsx`'teki
  `mapPadding` sabitleme denemesi asıl "kayma" şikâyetini çözmedi VE Google
  atfının konumunu istenmeyen şekilde değiştirdi; kullanıcı reddetti, kod
  eski hâline döndürüldü. Ayrıntı aşağıda ("Ana sayfa haritası çekmece
  basamağında sıçrıyordu" girdisinin "Geri alındı" notu). "Kayma"nın gerçek
  nedeni HÂLÂ teşhis edilemedi.

### Phase 0 teslim (2026-09-17, Selim)

| Adım                                                                                                                                                         | Commit                 | Not                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------- | ----------------------------------------------------------------------------------------------- |
| P0.1 paketler + `GestureHandlerRootView`                                                                                                                     | `57dcfac`              | Simülatörde tam native derleme; v1 akışı (misafir → konum izni → harita, 58 istasyon) çalışıyor |
| P0.2 sözleşme tipleri + filtre mağazası + basit hook gövdeleri                                                                                               | `fe141ac`              | 192 test                                                                                        |
| P0.3 tema v2 token'ları (`groupedBackground`, `fill`, `tintSoft`, `placeIcon`, `largeTitle`/`title2`/`headline`/`subheadline`/`footnote`, `motion`, `sheet`) | bu bölümle aynı commit | —                                                                                               |

**Mirza:** `main`'i çektikten sonra `npm install` + `npm run ios` (tam derleme) şart.

### Track A teslim (Mirza)

- **A1–A4** (`mirza/v2-kumeleme-arama` → `main`, 2026-09-17): supercluster kümeleme +
  `useMapStations` gövdesi; `meta/provinceStationCounts` (script + kural + il
  balonları, üretimde 81 il / 14.377 istasyon doğrulandı); `mergeSearchResults` +
  `useUnifiedSearch` gövdesi; `mapPreferences` AsyncStorage kalıcılığı. 209 test.
- **A5 NavScreen** (`mirza/v2-surus-formlar`, 2026-09-17): koyu manevra kartı
  (`largeTitle` mesafe + `headline` %80 sokak, 44 pt ok), gorhom iki basamaklı cam sayfa
  (`[64 + alt güvenli alan, '55%']`, `SheetBackground`), küçükte "Varış HH:MM · süre ·
  km" + kırmızı Bitir kapsülü, büyükte `ListSection`/`ListRow` istasyon listesi
  (`IconCircle` DC/AC, sapma etiketi, `plus.circle` durağa ekle → onay işareti), koridor
  pinleri `useMapStations(viewport, { source })` ile. Simülatörde doğrulandı:
  `docs/evidence/v2/nav-sayfa-kapali.png`, `nav-sayfa-acik.png`, `nav-durak-eklendi.png`.
  Kararlar:
  - **B7'nin `StationMarker`/`ClusterMarker`'ı henüz yok** (`selim/v2-arayuz`'da da
    yok). Tek istasyon mevcut `StationPin` ile, küme öğesi NavScreen içinde basit bir
    marka-yeşili sayı balonuyla çiziliyor (`HaritaOgesi`). `NAV_ZOOM=17` sokak ölçeğinde
    (`CLUSTER_MAX_ZOOM=15`'in üstü) küme pratikte hiç çıkmıyor; B7 gelince o iki dalı
    B7 bileşenleriyle değiştir. `MAX_NAV_PIN` kalktı.
  - **Sağdaki kapsülde tek tuş: konum** (`ortala` — merkez + yön birlikte). v1'in
    +/− zoom tuşları kaldırıldı; Apple sürüş görünümünde yok, `MapControlStack` de
    "harita modları + konum" için tasarlandı. Pusula/GPS yön seçimi zaten
    `useNavGuide` içinde otomatik, ayrı tuş gerekmedi.
  - Kapsül konumu `animatedPosition`'a bağlı: `translateY = sayfa üst kenarı −
MAP_CONTROL_ITEM_HEIGHT − 12` (B3 `MapChrome` formülü, yerel `Animated.View`).
  - `SheetBackground` üç basamak için yazılmış (opak katman `animatedIndex` 1→2'de
    dolar); iki basamaklı sürüş sayfasında hep cam kalıyor — bilinçli, sayfa %55 tavanlı.
  - Listedeki "Durağa ekle" 24 pt ikon; `hitSlop` ile 44 pt'ye tamamlandı, yoksa dokunuş
    satıra (istasyon detayı) gidiyordu (simülatörde görüldü).
  - Çıkış onayı ve "Konum gerekli"/"Rota geçersiz" kartları v1 `Card`/`Button` ile
    kaldı — A5 kapsamında değil.
- **A6 Hesap formları** (`mirza/v2-surus-formlar`, 2026-09-17): Login/Register
  (ortalı logo, `largeTitle` "E-Route", alanlar tek `ListSection`, KVKK kutusu +
  `LegalLinks` aynen), `SettingsScreen` ("Hesap Ayarları": Hesap / Şifre değiştir /
  Tehlikeli bölge — **Çıkış yap, Destek, Yasal buradan çıktı**, B8 Account'a taşındı),
  `VehicleFormScreen` (katalog satırı, batarya/güç giriş satırları, soketler onay
  işaretli satırlar, kırmızı "Aracı sil"), `VehiclePicker` (Sheet içinde
  `ListSection`/`ListRow`; "Tüm markalar" panel başlığındaki eylem), yeni
  `VehiclesScreen` (default export, parametre yok — rotayı Selim B8'de bağlar).
  Asenkron form deseni (`AyarlarFormu key={uid}`, `VehicleEditor key={vehicleId ??
'yeni'}`) korundu. Simülatörde Login/Register doğrulandı
  (`docs/evidence/v2/hesap-giris.png`, `hesap-kayit.png`); Settings/VehicleForm/Vehicles
  hesap istediği için gözle kontrol Mirza'nın hesabıyla yapılacak.
  - **Yeni bileşen `src/components/ListInputRow.tsx`** (Mirza): Apple gruplu listede
    giriş satırı (solda etiket, sağda sağa yaslı `TextInput`, altında hata) — dört
    form ekranı bunu kullanıyor. **Barrel'a (`index.ts`) eklenmedi**, yoldan içe
    aktarılıyor: Selim B2–B10'da barrel'ı sık değiştiriyor, çakışma çıkmasın. B10
    temizliğinde barrel'a alınabilir. Sahiplik istisnası: bu dosya Track A.
  - v1 `Input` (etiket üstte) form ekranlarından çıktı; harita üstü arama
    (`SearchField`) ve Selim'in tarafında kalan yerler dokunulmadı.
  - Ayarlar'daki "çıkış `busy` sürerken" yarış notu (İstisna — Ayarlar ekranı) bu
    ekran için geçersiz: çıkış artık Account'ta. B8 aynı korumayı orada uygulamalı
    (`if (busy) return` — `deleteAccount` yarısındayken `signOut` `auth/no-current-user`
    verir).

- **B9–B10** (`selim/v2-arayuz`, 2026-09-17): dokunulabilen HER öğe için
  `PressableScale` zorunluluğu — ESLint `no-restricted-imports`
  (`react-native`'den `Pressable`/`TouchableOpacity`/`TouchableHighlight`/
  `TouchableWithoutFeedback` yasak, `src/screens/**` + `src/components/**`).
  Hayatta kalan yedi paylaşılan bileşen (`BackButton`, `Card`, `LegalLinks`,
  `ProvincePicker`, `SearchField`, `Sheet`, `StarRating`) dönüştürüldü; manuel
  `pressed &&` stil mantığı kalktı.

  **B10 temizliği** — v1'in sekmeli ekranları ve yalnız onların kullandığı
  bileşenler silindi (gerçek tüketici taraması yapılıp doğrulandı):
  `src/navigation/TabNavigator.tsx`, `src/screens/{MapScreen,RouteScreen,
StationsScreen,ProfileScreen}.tsx`, `src/components/{BottomDrawer,
RoutePlanSheet,DestinationBar,MapControls,ScreenPlaceholder,StationPin,
RouteStationList,StationListItem,OptionRow,ChipSelect,PlaceResultList}.tsx`.
  `TabParamList`/`Tabs` (`navigation/types.ts`) ve `TAB_BAR_KAPLAMA`
  (`theme/index.ts`) kaldırıldı — artık hiçbir tüketicisi yok. Bileşen
  barrel'ı (`src/components/index.ts`) sadeleşti; Mirza'nın `ListInputRow`'u
  da bu turda barrel'a alındı (kendi notunda önerdiği gibi).

  **İstisna — `src/screens/NavScreen.tsx` (Mirza'nın Track A dosyası),
  `StationPin` → `StationMarker`/`ClusterMarker`.** NavScreen'in kendi
  yorumu "B7'nin StationMarker/ClusterMarker'ı henüz yok (Selim)" diyerek bu
  yükseltmeyi zaten bekliyordu (Mirza `useMapStations`/`MapItem` sözleşmesine
  göre yazmıştı). B7 bitince `HaritaOgesi`'ndeki `StationPin` + elle yazılmış
  küme yedeği gerçek `StationMarker`/`ClusterMarker`'a çevrildi — görünüm artık
  harita ekranlarıyla birebir. Mantık/state dokunulmadı, yalnız iki `Marker`
  içi bileşen değişti. Bu, `StationPin.tsx`'in güvenle silinebilmesinin tek
  koşuluydu.

  **`MapChrome` durum çipi gerçek veriye bağlandı.** B3'te `status={null}`
  sabitti; B10'da `HomeIcerik` kendi `useMapStations` çağrısıyla (aynı
  `stationStore` önbelleğine ikinci abonelik, ağ isteği DEĞİL)
  yükleniyor/hata/"yakınlaş" durumunu okuyup çipe geçiriyor — rota modunda
  gösterilmiyor (DirectionsPanel kendi durumunu gösteriyor).

  **Simülatörde ek doğrulama (B10 turu):** temizlik sonrası soğuk açılış
  hatasız; yol tarifi akışı (uzun basış → rota → süre balonu → Başlat)
  aynen çalışıyor; **"Durağa Ekle" satırı** doğru yer tutucuyla (`Durak
ekle — istasyon veya yer`) arama panelini açıp geri dönüyor — önceki
  turda "gözle doğrulanmadı" diye işaretlenmişti, artık doğrulandı.
  Tercihler/Harita Modları/Filtreler/StationList/Category/RouteStations
  panelleri hâlâ yalnız kod incelemesiyle teyitli — gerçek cihaz turunda
  tek tek gezilmeli.

- **B2–B8** (`selim/v2-arayuz`, 2026-09-17): sekmeler kalktı (`Home` tek ekran),
  panel yığını (`sheetPanels.ts`, saf reducer + 7 test), `MapSheet` (gorhom, üç
  basamak: kapsül/orta/büyük — kapsül ev çubuğunun üstünde yüzüyor, içerik
  zeminin GÖRÜNEN yüksekliğine kırpılıyor), `MapChrome` (harita modları +
  konum→takip→pusula döngüsü, sayfayla birlikte akan cam kapsül), birleşik
  arama (istasyon turuncu/teal şimşek, yer gri daire + rota oku, "Son
  Arananlar" birleşik — v1'in iki listesi bir kerelik göçtü), istasyon/yer
  kartları (`StationDetailContent` ortak — ana sayfa paneli ve sürüş ekranı
  `StationDetail` aynı içeriği kullanıyor), yol tarifi (`useRoutePlanner` +
  `DirectionsPanel` + `RouteLayer` — uzun basış, süre balonları, rota
  kartları, Başlat), istasyon kümeleme (`StationLayer`/`ClusterMarker`,
  Apple paletine yaklaştırılmış `mapStyle.ts`), Hesap/Tercihler/Harita
  Modları/Filtreler + üç liste paneli (StationList/Category/RouteStations).
  **A6'nın notu uygulandı:** Account'un çıkış/misafir-sil işleyicileri
  `if (busy) return` ile başlıyor.
  - **Kamera kapsam daraltması (bilinçli):** Yol tarifi önizlemesinde sürekli
    "rotaya oturmuş noktayı takip et" kamerası YOK — yalnızca rota
    seçilince/değişince tüm rotaya sığdırma. Apple Haritalar'ın "Yol Tarifi"
    ekranı da canlı takip etmiyor; o `NavScreen`'in (Mirza A5) işi. v1
    `RouteScreen`'in `takipEt`/`ortalaniyorRef`/`rotaDegistiRef` kamera
    devresi bu yüzden port edilmedi.
  - **MapModes görselleri:** Plan elle hazırlanmış önizleme PNG'leri
    öngörüyordu; bu turda (asset üretimi kapsam dışı) ikon + renkli zemin
    karosu kullanıldı. Görsel eşdeğer değil, işlevsel eşdeğer — bir sonraki
    cilalama turunda gerçek önizlemeyle değiştirilebilir.
  - **Simülatörde tam doğrulanan akış:** ilk açılış, üç basamak + sayfayla
    akan kontroller, arama (istasyon/yer ayrımı), istasyon kartı, haritaya
    uzun basış → rota → süre balonu → ters-geocode ad → Başlat → güvenlik
    uyarısı, ✕ ile temizleme, Hesap sayfası (misafir) açılış/kapanış.
  - **Gözle DOĞRULANMADI** (kod incelemesiyle teyit edildi, simülatörde
    dokunmadı — koordinat tahmini bu turda güvenilir değildi): Tercihler,
    Harita Modları, Filtreler ekranları, StationList/Category/RouteStations
    panelleri, DirectionsPanel'in araç çipi + durak ekleme akışı. Hepsi aynı
    kanıtlanmış desenleri (`ListRow.onPress`, `navigation.navigate`,
    `useStationFilters`) kullanıyor; B10 kabul turunda tek tek gezilmeli.

### B10 kabul turu (2026-09-17, Mirza — `selim/v2-arayuz`'u `main`'e almadan önce)

Selim'in "gözle doğrulanmadı" bıraktığı ekranları simülatörde tek tek gezdim
(gerçek hesap: Mirza, gerçek konum Serdivan). Bulgular:

- **Tercihler, Harita Modları (Standart/Uydu/Hibrit), Filtreler (DC anahtarı)** —
  hepsi çalışıyor, harita gerçek zamanlı tepki veriyor; `docs/evidence/v2/
b10-harita-modlari-uydu.png`.
- **Araçlarım (A6) ve Hesap Ayarları (A6)** — Account'tan gerçek Firestore
  verisiyle açılıyor; `docs/evidence/v2/b10-araclarim-gercek-veri.png`.
  Küçük kozmetik not: `VehicleFormScreen`'de "En yüksek güç" satır başlığı
  dar `ListRow` sağ sütununda kesiliyor ("En yüksek g…") — A6'nın kendi
  kapsamında, sonraki cilalama turunda düzeltilecek.
- **StationDetail kartı + DirectionsPanel (araç çipi)** — çalışıyor, "Araç:
  BYD Atto 2" gerçek varsayılan araçla geliyor.
- **CategoryPanel'de GERÇEK bir eksiklik bulundu ve düzeltildi (Mirza):**
  panel yalnızca ZATEN YÜKLENMİŞ illerden (`stationStore.provinces`)
  okuyordu; kullanıcı uygulamayı yeni açtıysa (harita hâlâ Türkiye geneli il
  balonlarında, GPS'e henüz odaklanmadıysa) "Hızlı Bul" dairelerine basınca
  yakınında onlarca istasyon olsa bile "Yakında istasyon bulunamadı"
  gösteriyordu. Düzeltme `src/screens/home/panels/CategoryPanel.tsx`'e
  `useUnifiedSearch`'teki (A3) aynı desenle bir `useEffect` ekledi:
  `merkez`in (verilmişse `center`, yoksa GPS) ilini bir kez `ensureProvince`
  ile yükle. Simülatörde önce-boş/sonra-dolu olarak doğrulandı
  (`docs/evidence/v2/b10-kategori-paneli-konum-duzeltildi.png`) — react-
  compiler-purity-reviewer PASS. **Sahiplik notu:** dosya Selim'in
  katmanında (`src/screens/home/`); küçük, tek desenli, çakışma riski
  taşımayan bir düzeltme olduğu için dal `main`'e alınmadan önce burada
  yapıldı — Selim'e haber verilmeli.
  - Bu arada simülatörde konum izni bu oturumda `getPermission()`'ın ilk
    okuduğu durumda takılı kalmıştı (`xcrun simctl privacy grant location`
    - uygulama yeniden başlatma gerekti); GERÇEK bir kod hatası değil,
      simülatör/test ortamı tuzağı — bkz. hafıza dosyası
      `simulator-tap-koordinatlari.md`.
- **RouteStationsPanel ("Rota üstü istasyonlar" kapsülü)** — bu turda da
  dokunuşum isabet etmedi (kısa test rotasında rota üstü istasyon da yoktu);
  hâlâ yalnız kod incelemesiyle teyitli, bir sonraki turda gezilmeli.

### Birleşme sonrası doğrulama (2026-09-18, Selim)

`7dbe029` sonrası `main` üzerinde: dört kapı temiz (224/224 test), native
bağımlılık değişmediği için yeni tam derleme gerekmedi, uygulama temiz açılışta
hatasız. Mirza'nın CategoryPanel düzeltmesi birleşmiş `main`'de de doğrulandı —
uygulama sıfırdan açıldığında "Hızlı Bul" GPS iliyle doluyor ve "Hızlı şarj
(DC)" gerçek sonuç veriyor: `docs/evidence/v2/durum-2026-09-18/`.

**RouteStationsPanel elle gezildi (nihayet).** Önceki iki turda dokunuş
tutmamasının sebebi bulundu: panel "Rota üstü istasyonlar" ÇİPİNDEN açılmıyor —
o çip yalnızca harita üzerindeki koridor pinlerini açıp kapatıyor
(`onToggleCorridor`). Panel, rota kartlarının ALTINDAKİ "Rota üzerindeki
istasyonlar" bölüm başlığından açılıyor (`DirectionsPanel.tsx:237`). Serdivan →
Bolu Merkez (127 km) rotasıyla uçtan uca doğrulandı:

- Koridor istasyonları geliyor, sapma mesafesi/süresi gerçek, DC/AC ikon ayrımı
  doğru; `docs/evidence/v2/b10-rota-ustu-istasyonlar-paneli.png`.
- Sıralama menüsü (rota sırası / sapma / güç) çalışıyor. **Not:** "Sapmaya göre"
  `detour.addedSeconds`'a göre sıralıyor, metreye göre değil
  (`src/types/route.ts:110`) — etiket dakikayı yuvarladığı için metreler artan
  görünmüyor, bu beklenen davranış, hata değil.
- "Durağa ekle" (+) rotayı yeniden hesaplatıyor: durak listeye giriyor, süre
  1sa 25dk → 1sa 27dk oluyor, sapmalar yeni rotaya göre güncelleniyor, ODbL +
  TomTom atıfları yerinde; `docs/evidence/v2/b10-rota-ustu-durak-eklendi.png`.

**Bu turda bulunan ve düzeltilen kusur:** `SheetHeader`'ın `large` düzeni
başlığı `numberOfLines={1}` ile kesiyordu; "Rota Üzerindeki İstasyonlar"
"Rota Üzerindeki İst…" olarak görünüyordu (aynı sorun "Harita yapılandırılmamış"
başlığında da vardı). İki satıra izin verildi — kısa başlıklar etkilenmiyor.

**"En yüksek güç" kırpılması da düzeltildi.** Sebep `VehicleFormScreen` değil,
`ListInputRow`: giriş alanı `flex: 2`, etiket `flex: 1` olduğu için etikete
satırın yalnızca üçte biri kalıyordu. Ölçü: 402 − 32 (ekran dolgusu) − 16
(satır solu) − 16 (satır sağı) − 8 (boşluk) = 330pt paylaşılıyor; eski payla
etikete ~110pt düşüyordu ve bu tam olarak "En yüksek g…" kadar yer demek.
Giriş alanı da `flex: 1` yapıldı → etikete ~165pt; en uzun iki etiket
("Yeni şifre (tekrar)" 19, "En yüksek güç (kW)" 18 karakter) sığıyor.
Kırpılan etiket okunamaz, dar giriş alanı ise yazarken yatay kaydığı için
bu takas etiket lehine yapıldı.

**Gözle doğrulandı — oturum açmadan.** `ListInputRow` kullanan ekranların hepsi
(araç formu, hesap ayarları, giriş/kayıt) oturum arkasında. Onun yerine bileşen,
misafirken açılabilen Tercihler ekranına en uzun iki etiketle
("En yüksek güç (kW)", "Yeni şifre (tekrar)") GEÇİCİ olarak konup gerçek cihaz
genişliğinde ölçüldü, sonra değişiklik geri alındı: ikisi de tam görünüyor,
değerler sağa yaslı kalıyor (`docs/evidence/v2/b10-listinputrow-etiket-olcum.png`).
Oturum arkasındaki bir düzeni doğrulamak için kullanışlı bir yordam — ekranı
bulmak yerine bileşeni erişilebilir bir ekrana taşı, ölç, geri al.

**2026-09-21 güncellemesi:** araç formunun KENDİSİNDE de doğrulandı. Mirza'nın
canlı test turundan kalan açık oturumla (Selim hesabı, Tesla Model Y RWD)
Araçlarım → araç açıldı: "En yüksek güç (kW)" tek satırda tam, değeri (170)
sağa yaslı — `docs/evidence/v2/listinputrow-arac-formu-dogrulandi.png`. Mirza
bunun üstüne ayrıca `titleLines={2}` güvenlik payı ekledi (`51c3ce2`); iki
düzeltme çakışmıyor, biri diğerinin yedeği.

### Mirza'nın canlı test turu (2026-09-20) — Selim'in incelemesi

`e252a46` ile gelen dört düzeltme de gerçek ve isabetli; hepsi ölçü/kırpma
sınıfından ve benim `SheetHeader`/`ListInputRow` düzeltmelerimle aynı aileden:
NavScreen kamera süresi 700→400ms (takip kilidinde animasyonun yarıda kesilip
"kayması"), ManeuverBanner `adjustsFontSizeToFit` (uzun manevra metni ortadan
kırpılıyordu — sürüşte yön görünmemesi güvenlik sorunu), ListInputRow
`titleLines={2}`, DirectionsPanel çip satırına `flexWrap`.

"Hızlı Bul" yüzen şeridi (`QuickFindBar`) simülatörde uçtan uca gezildi:
şerit sayfa hangi basamakta olursa olsun görünüyor, İl/İlçe çipi
ProvincePicker'ı açıyor, "Uygula" sonrası seçim hem çip etiketine yansıyor
hem de filtrelenmiş liste açılıyor, sonuçlar gerçekten seçilen ilin
ilçelerinden geliyor (Ankara → Nallıhan/Ayaş/Güdül).
`HomeContext.provinceFilter` üzerinden şerit ile `StationListPanel`'in kendi
"Konum" çipi aynı seçimi gösteriyor — paylaşılan state çalışıyor.
Kanıt: `docs/evidence/v2/hizli-bul-yuzen-serit.png`,
`docs/evidence/v2/il-ilce-suzgeci-ankara.png`.

**Sahiplik:** değişiklikler benim katmanımda (`src/screens/home/`,
`src/components/`); Mirza istisnayı kendisi kaydetmiş ve haber vermiş, ben de
inceleyip onayladım — itirazım yok.

### Sürüş sayfasının kapalı basamağı bozuktu (2026-09-21)

Kullanıcı bildirdi: sürüş ekranının altındaki kapsül dağınık görünüyordu —
"Varış …" satırı camın SOL kenarının dışından başlıyor, "Bitir" sağdan
taşıyor, camın altında ise istasyon listesi kırpılmadan sızıyordu.

Sebep: `NavScreen` `SheetBackground`'ı kullanıyor ama içeriğini onun
geometrisine göre yerleştirmiyordu. Zemin kenarlardan `sheet.inset.collapsed`
(28 pt) içeride çiziliyor ve altını `collapsedBottomGap` kadar yukarı
kaldırıyor; içerik ise sabit 16 pt yatay dolguyla ve tutamacı hesaba
katmayan bir kapalı yükseklikle (`collapsedContentHeight + insets.bottom`)
yerleşiyordu. `MapSheet` (Home) bu hizalamayı zaten çözmüştü, NavScreen o
desene hiç geçirilmemiş.

Düzeltme — üçü birlikte, `MapSheet` deseninin aynısı:

- Kapalı yükseklik = `sheet.handleHeight + collapsedContentHeight +
collapsedBottomGap(insets.bottom)`. Zeminle BİREBİR aynı hesap.
- İçeriğin yatay dolgusu animasyonlu (`sheet.contentInset`), zeminle birlikte
  daralıp genişliyor — sabit dolgu iki basamaktan birinde hep yanlış.
- İçerik `overflow: 'hidden'` bir kaba kırpılıyor; yüksekliği görünen cam
  yüksekliği. Sayfanın kabı camın altında devam ettiği için kırpma olmadan
  liste o boşlukta görünüyordu.

`SHEET_HANDLE_HEIGHT` bu arada `SheetContext`'ten `theme.sheet.handleHeight`
token'ına taşındı: bir yerleşim ölçüsü, Home'a özel bir sabit değil — iki
sayfa da aynı kaynaktan okuyor.

Kanıt: `docs/evidence/v2/surus-kapali-sayfa-once.png` ve `…-sonra.png`.

**Ders:** `SheetBackground`'ı kullanan her sayfa onun geometrisini (yan
boşluk + alt kaldırma + tutamaç) kendi yerleşiminde tekrarlamak zorunda.
Bu bilgi şu an iki yerde elle kopyalanıyor (`MapSheet`, `NavScreen`);
üçüncü bir sayfa gelirse ortak bir kancaya çıkarılmalı.

### Sürüş ekranı iyileştirmeleri — "ucuz üçlü" (2026-09-21)

Kullanıcı sürüş ekranı için fikir istedi. Sunulan dört fikirden (sonraki
manevra, gece teması, sıradaki durak kartı, varışta kalan şarj) **ucuz üçlü**
seçildi. İkisi bu turda yapıldı; otomatik yeniden hesaplama Mirza'ya gitti.

**Asıl tespit (yapılmadı, duruyor):** sürüş ekranı şu an JENERİK bir
navigasyon — Google/Apple'ın zaten daha iyi yaptığı şey. `Vehicle` tipinde
`batteryCapacityKwh` ve `maxChargePowerKw` KAYITLI ama kod tabanında hiçbir
menzil/şarj-durumu hesabı yok. Yani uygulamanın var oluş sebebi, sürücünün
ona en çok ihtiyaç duyduğu anda ekranda değil. "Varışta %X" bir sonraki
büyük iş; mevcut şarj yüzdesi girdisi + tüketim modeli gerektiriyor ve
yanlış bir "yetişirsin" hiç göstermemekten kötü olduğu için kendi spec'ini
hak ediyor.

**1. Sonraki manevranın ARDINDAKİ manevra** (`followingManeuver`). Arka arkaya
kavşaklarda tek manevra göstermek dönüş kaçırtıyordu. `navGuide.ts`'teki
`nextManeuver` `manevra(..., adimSonrasi)` olarak genelleştirildi; mesafe
formülü `stepEndMeters[i + n - 1] - progress` ikisinde de çalışıyor.
Banner'da ayraç altında küçük satır, mesafesiz (ikincil bilgi).

**2. Gece teması.** Güneşin gerçek konumundan (`@/utils/gunes`, saf + testli),
sabit saat eşiğinden DEĞİL: Türkiye'de batış yazın ~20:30, kışın ~16:45 —
sabit eşik arada dört saat yanılırdı. Test bunu doğruluyor (aynı yerel
saatte kışın gece / yazın gündüz).

Gece modu üç parçaya dokundu, çünkü yalnız haritayı koyultmak yarım iş
bırakıyordu — simülatörde görüldü: alt sayfa açık gri kalıyor ve durum
çubuğunun koyu yazısı okunmuyordu.

- `karanlikHaritaStili` — "renk verme" kuralının BİLİNÇLİ istisnası.
  Gerekçe: Google'ın koyu karosu yok, yani bozulacak bir palet de yok; renk
  vermek tek yol. Açık denemedeki tuzak (her şeyi aynı parlaklığa çekmek)
  burada TON MERDİVENİ olarak korunuyor: su < arazi < yol < otoyol. Yeni
  renk eklerken bu sıra bozulmamalı.
- `GlassSurface koyu` — `GlassView`'ın `colorScheme`'i sabit `"light"`ti.
- `SheetBackground koyu` + `NavScreen`'de `useCallback`'li sarmalayıcı
  (gorhom `backgroundComponent` bileşen alıyor, prop değil; sarmalayıcı
  memoize edilmezse sayfa her render'da baştan kurulur).

**Sahiplik istisnası (Selim → Mirza'nın katmanı):** `src/types/nav.ts`'e
`followingManeuver` alanı ve `src/hooks/useNavGuide.ts`'e onu hesaplayıp
döndüren iki satır eklendi. Mekanik ve tek amaçlı; asıl hesap benim
katmanımda (`src/utils/navGuide.ts`). Mirza'ya haber verildi.

**3. Otomatik yeniden hesaplama.** Önce Mirza'ya devredilmişti (hooks/services
onun katmanı), kullanıcı "kendin yap" dedi. Sonuçta Mirza'nın katmanına HİÇ
dokunulmadı: `NavScreen` zaten `useRoutes().search`'ü "Durağa ekle" için
kullanıyordu, reroute de aynı çağrı — tek fark tetikleyicisi. Yani iş
tamamen `src/screens/` içinde kaldı.

Sapma sürerse (`REROUTE_MS` = 10 sn, `useNavGuide`'ın 5 sn'lik `offRoute`
sönümlemesinin üstüne) rota GÜNCEL konumdan yeniden hesaplanıyor; varış ve
eklenmiş duraklar korunuyor.

**`REROUTE_MAX` = 3 şart, sebebi simülatörde bulundu.** İlk sürüm sınırsızdı.
Konum yoldan uzaktaysa (orman içi bir nokta) OSRM'in döndürdüğü YENİ rota da
en yakın yoldan başlıyor, yani yine `OFFROUTE_ENTER_M` (50 m) dışında — faz
`offRoute` kalıyor ve 10 sn'de bir KENDİ OSRM sunucumuza istek giden sonsuz
döngü oluşuyordu. Birkaç denemede oturulmuyorsa sorun rota değil konumdur;
pes edip uyarıyı bırakmak doğrusu. Sürücü yola dönünce faz düzelir, sayaç
sıfırlanır.

Banner sapma halinde üç ayrı şey söylüyor: "Rota yeniden hesaplanıyor…"
(istek uçuşta), "Yeni rota aranıyor" (denemeler arası), "Rotaya geri dön"
(pes edildi).

Simülatörde doğrulandı: konum her taşındığında rota o noktadan yeniden
hesaplandı — 127 km → 122 km → 110 km, üçü de o noktadan Bolu'ya doğru
mesafe. Sabit konumda sınır devreye girip istek akışı durdu.

Kanıt: `docs/evidence/v2/surus-gece-temasi.png`, `surus-gunduz.png`,
`surus-reroute.png`.

### Açılış basamağı: `collapsed` → `medium` (2026-09-21, kullanıcı isteği)

Uygulama açıldığında sayfa artık ORTA basamakta geliyor; kullanıcı ilk
karede "Yakındaki İstasyonlar"ı görüyor. Yalnız arama kutusu isteyen aşağı
çekiyor (ya da haritayı kaydırıyor — `mapGesture` home'u `collapsed`'a
indiriyor, o davranış değişmedi).

Tek satır: `INITIAL_SHEET`'in `detent`'i. Açılış basamağı başka hiçbir yerde
sabitlenmiş değil — `MapSheet` gorhom'a `index`'i state'ten türetip veriyor,
bu yüzden tek kaynak burası. Kanıt:
`docs/evidence/v2/acilis-orta-basamak.png`, `…-asagi-cekince.png`.

Not: `SheetAction`'daki `reset` tipi hiçbir yerde dispatch edilmiyor (ölü
tip, varsayılanı hâlâ `collapsed`). Temizlik turunda kaldırılabilir.

### Harita zeminini ELLE RENKLENDİRME (2026-09-21, ikinci kez geri alındı)

Kullanıcı: "harita tekrardan rengini kaybetmiş gibi". Haklı ve sebebi
`311deec` (Selim, B7): Apple'ın krem paletine yaklaşmak için arazi, yol, su,
park ve otoyola tek tek hex verilmişti.

Bu **ikinci** oluşu. Aynı şey 2026-09-09'da da yapılmış ("her yer beyaz,
yollar okunmuyor" geri bildirimiyle geri alınmış) ve o geri alma, dosyanın
başına uyarı olarak yazılmıştı — B7'de o uyarının üstüne aynı hata tekrar
yapıldı. Uyarı silindiği için bir sonraki tur için iz de kalmamıştı; bu
yüzden not artık dosyanın tepesinde ve burada.

Ölçüm (harita bölgesinin ortalama HSV doygunluğu, aynı konum/zoom):

| Durum                          | Doygunluk |
| ------------------------------ | --------- |
| `311deec` öncesi               | 0.0990    |
| `311deec` sonrası (elle palet) | 0.0579    |
| Geri alındıktan sonra (bugün)  | 0.1006    |

Kanıt: `docs/evidence/v2/harita-rengi-geri-once.png` ve
`…-sonra.png`.

**Kural:** `mapStyle.ts` yalnız `visibility` alır, renk vermez. Sebebi:
Apple'ın paleti kendi karolarıyla birlikte tasarlanmış; Google'ın karolarına
dışarıdan hex dayatınca arazi/yol/su arasındaki ton farkı siliniyor ve harita
yıkanmış görünüyor. Apple hissi pinlerden, cam yüzeylerden ve tipografiden
geliyor — zeminden değil. Zemin rengi gerçekten değiştirilecekse önce
kullanıcıya iki varyant gösterilip onay alınmalı.

### Dal sırası

`selim/v2-faz0-sozlesme` → `main` · `selim/v2-tasarim-sistemi` (B1) → `main` erken ·
`mirza/v2-kumeleme-arama` (A1–A4) → `main` · `mirza/v2-surus-formlar` (A5–A6, B1'den
sonra) → `main` · `selim/v2-arayuz` (B2–B10) eşlik sağlanınca tek seferde `main`.

## 2026-09-20 — Canlı test turu: NavScreen kayma, kırpılan metinler, çip taşması (Mirza)

`main`'de simülatörde (gerçek hesap, Serdivan + simüle sürüş, `xcrun simctl
location start`) uçtan uca gezinti. Kullanıcı NavScreen'de "kayma" bildirdi;
kod incelemesi + canlı test dört gerçek hata buldu:

- **NavScreen kamera "kayma"** (`src/screens/NavScreen.tsx`) — takip kilidi
  açıkken merkez `animateCamera`'sı 700ms sürüyordu; `watchCoords`
  (`distanceInterval: 10`) şehir içi sürüş hızında bundan daha sık okuma
  verebiliyor, bir önceki animasyon YARIDA kesilip yenisi ara konumdan
  başlıyordu (pusula yönünde daha önce aynı sebeple yaşanmış ve `setCamera`+
  eşikle çözülmüştü, bkz. `useCompassHeading`; merkez için o çözüm
  uygulanamaz çünkü konumu ATLAMAK olur). Süre 400ms'e çekildi — okuma
  aralığının altında kalıp üst üste binmiyor.
- **ManeuverBanner mesafe/yön metni kırpılıyordu** (`src/components/
ManeuverBanner.tsx`) — `typeScale.largeTitle` uzun manevralarda ("1,2 km
  sonra keskin sola") bandı aşıp ORTADAN "…"yla kesiyordu; sürüşte dönüş
  yönünün görünmemesi güvenlik sorunu. `adjustsFontSizeToFit` +
  `minimumFontScale` ile tek satırda küçülüp tam okunacak şekilde düzeltildi.
- **`ListInputRow` uzun etiketler kırpılıyordu** — bu turda ben de canlı
  testte "En yüksek güç (kW)" kırpmasını (B10'da not edilen, "sonraki
  cilalama turunda düzeltilecek" denen kusur) bulup `titleLines={2}` ekledim;
  `main`'i çekince Selim'in AYNI hatayı iki gün önce (2026-09-18, yukarıdaki
  "Birleşme sonrası doğrulama") `giris` stilini `flex: 1`'e çekerek zaten
  düzelttiğini gördüm. İki çözüm ÇAKIŞMIYOR (farklı satırlara dokunuyorlar) —
  `titleLines={2}` Selim'in eşit-`flex` düzeltmesinin üstüne ek güvenlik payı
  olarak bırakıldı, geri alınmadı.
- **DirectionsPanel araç/istasyon çipleri taşıyordu**
  (`src/screens/home/panels/DirectionsPanel.tsx`) — "Araç: …" + "Rota üstü
  istasyonlar" bir arada satır genişliğini aşınca ikinci çip sağ kenardan
  kırpılıyordu (`flexWrap` yoktu). `cipSatiri`'ye `flexWrap: 'wrap'` eklendi.
  **Sahiplik notu:** dosya Selim'in katmanında (`src/screens/home/panels/`,
  B2–B10) ve isim isim listeli Track A istisnaları arasında değil; B10 kabul
  turundaki CategoryPanel düzeltmesiyle aynı gerekçeyle (küçük, tek satırlık,
  çakışma riski taşımayan stil düzeltmesi) doğrudan burada yapıldı — Selim'e
  haber verilmeli.

Dördü de `react-compiler-purity-reviewer` (PASS) ve `repo-conventions-
reviewer` ile incelendi; dört kapı yeşil (224 test).

## 2026-09-20 — "Hızlı Bul" yüzen şerit + il/ilçe süzgeci (Mirza, Selim'e haber verilmeli)

Mirza'nın isteğiyle: "Hızlı Bul" kategorileri (Hızlı şarj/Ultra hızlı/AC şarj)
`HomePanel`'in içinden — sayfayı kaydırmadan görünmüyordu, "1-2 dokunuş"
hedefine ters — **ekranın en üstünde her zaman görünen yüzen bir şeride**
taşındı (Apple/Google Haritalar'ın üst kategori çipi deseni). Aynı şeride bir
**il/ilçe süzgeci** çipi de eklendi.

- **Yeni:** `src/screens/home/QuickFindBar.tsx` — yatay kaydırılan cam çip
  şeridi (`GlassSurface`, Glass.tsx'in "yalnız harita üstü yüzen katman" kuralına
  uygun — eski `QuickFindButton` sayfanın İÇİNDE olduğu için cam DEĞİLDİ, bu artık
  haritanın üstünde yüzdüğü için cam OLMASI doğru). Kategori çipleri
  `CategoryPanel`'i eskisiyle aynı şekilde açıyor (`dispatch push category`).
  İl/İlçe çipi mevcut `ProvincePicker`'ı açıyor; "Uygula"dan sonra hem seçimi
  kaydediyor hem `stationList` panelini açıyor (süzgeç değişip sonucu görmemek
  kafa karıştırır).
- **`HomeContext`'e `provinceFilter`/`setProvinceFilter` eklendi** —
  `StationListPanel`'in kendi "Konum" çipiyle PAYLAŞILAN tek kaynak: hangisinden
  değiştirilirse değiştirilsin ikisi de günceli gösterir, panel kapanıp
  yeniden açılınca seçim unutulmaz. `StationListPanel` artık bu seçimi kendi
  `useState`'i yerine context'ten okuyor/yazıyor.
- **`MapChrome`'a `topOffset` prop'u** eklendi: sol üstteki durum çipi artık
  yeni şeridin ALTINA kayıyor, üst üste binmiyorlar.
- **`HomePanel`'den eski "Hızlı Bul" bölümü kaldırıldı** (satır-içi
  `QuickFindButton` dörtlüsü) — yüzen şeritle yer değiştirdi, aynı işlevin iki
  kopyası olmasın diye.
- **Araç çipi eklendi, sonra kaldırıldı:** ilk sürümde "Aracıma uygun / Araç
  ekle" de şeride eklenmişti; Mirza "gerek yok" dedi, çıkarıldı — yüzen şerit
  yalnızca 3 kategori + il/ilçe.
- **`src/components/QuickFindButton.tsx` silindi** — kullanan kalmadı (grep ile
  doğrulandı), barrel'dan (`src/components/index.ts`) da çıkarıldı.

Simülatörde uçtan uca doğrulandı (gerçek hesap, Serdivan): şeritteki İl/İlçe
çipine dokunup Ankara→Çankaya/Beypazarı/Ayaş ve ayrı olarak Sakarya→Arifiye
seçildi, her ikisinde de `stationList` paneli doğru süzülmüş listeyle açıldı,
seçim şeritteki çip etiketinde kalıcı kaldı. (Test sırasında birkaç kez panel
"Ana sayfaya dönmüş" gibi göründü — kaynağı simülatördeki kendi hatalı
dokunuşlarımdı: X kapatma düğmesine ya da haritaya yanlışlıkla basıyordum,
`mcp__Claude_Code_iOS_Simulator__control`'ün `inspect` eylemi bu oturumda
sürekli kullanılamaz durumdaydı, koordinatları ekran görüntüsünden göz kararı
okumak güvenilmez kaldı — bkz. hafıza `simulator-tap-koordinatlari.md`. Gerçek
bir kod hatası DEĞİL, temiz tekrarlarda panel doğru açık kaldı.)

`react-compiler-purity-reviewer` PASS, `repo-conventions-reviewer` PASS (tek
not: dosyalar Selim'in katmanında, yukarıdaki "Sahiplik istisnaları"na
işlendi). Dört kapı yeşil (224 test).

## 2026-09-23 — Sürüş ekranı: öndeki istasyonlar, geçilen yol, eklenen durak işareti (Mirza)

Kullanıcının üç isteği, `mirza/nav-rota-gorseli` dalında:

- **Rota üstündeki istasyonlar öndekiler, arkadakiler değil.** Kod incelemesi:
  `NavScreen` zaten yalnız `guide.stationsAhead`'i (hem harita pin'leri hem
  çekmece listesi) kullanıyordu, o da `aheadStations` (`progressMeters >=
ilerleme`) ile filtreleniyor. Değişiklik gerekmedi — davranış zaten doğruydu.
- **Geçilen yol soluklaşsın.** `splitRouteAtProgress` (`src/utils/navGuide.ts`)
  zaten vardı — `RouteLayer`'ın (Home rota önizlemesi) "geçilen/kalan" ayrımı
  için yazılmıştı ama `NavScreen`e (canlı sürüş) hiç bağlanmamıştı. `NavGuide`
  tipine ve `useNavGuide`e `progressMeters` eklendi (`src/types/nav.ts`,
  `src/hooks/useNavGuide.ts`); `NavScreen` kendi `routeMetrics(canliRota)`'sını
  hesaplayıp (RouteLayer'daki gibi, hook'a taşımadan) tek `Polyline`'ı ikiye
  böldü: geçilen `colors.routeTraveled` (soluk gri), kalan `colors.brand`.
- **Eklenen durak haritada işaretlensin.** `StationMarker`'ın zaten var olan
  `selected` görünümü (büyük daire + balon ucu + kalın etiket) ödünç alındı —
  NavScreen'de ayrı bir "seçili istasyon" kavramı yok, çakışma riski taşımıyor.
  `HaritaOgesi`'ne `eklendi: boolean` eklendi (`eklenenDuraklarKimlikleri`'nden
  türetiliyor), `Marker` `key`'i buna göre değişiyor (Google'ın marker bitmap
  tuzağı — `StationMarker`'ın kendi doc-comment'i).

**Doğrulama:** Simülatörde gerçek OSRM rotası üzerinde (`curl .../route/v1/
driving/...` ile alınan gerçek polyline noktaları, `xcrun simctl location
start`) sürüş simüle edildi. Rota ilerledi (9,2→8,6 km), takip/otomatik
yeniden hesaplama çalıştı, "Durağa ekle"den sonra istasyon listede yeşil onay
işaretiyle göründü (Trugo). **Geçilen/kalan renk ayrımını ekran görüntüsünde
net yakalayamadım** — kamera `pitch: 45` olduğu için konum imleci ekranın
alt/orta bir yerinde kalıyor, kısa mesafelerde iki renk aynı karede net
ayrışmıyor; ayrıca simülatörde swipe/touch_path'in gorhom çekmeceyi güvenilir
açıp kapatmaması (bkz. hafıza `simulator-tap-koordinatlari.md` — dördüncü
tuzak) doğru anı yakalamayı zorlaştırdı. `splitRouteAtProgress` zaten testli
(`tests/navGuide.test.ts`) ve `RouteLayer`de aynı haliyle üretimde çalışıyor;
kod incelemesiyle güveniliyor, gözle NavScreen'de teyit edilemedi.

`react-compiler-purity-reviewer` PASS, `repo-conventions-reviewer` PASS (tek
not: dosyalar zaten Mirza'nın katmanında/istisnasında — yeni bir sahiplik
sorunu yok). Dört kapı yeşil (232 test).

## 2026-09-23 — Varış pin'i istasyon balonuyla çakışıyordu (Mirza)

Kullanıcı gerçek cihazda (Wi-Fi/hücresel, simülatör değil) iki ekran
görüntüsü paylaştı: rota önizlemesinde (`RouteLayer`, Home) kırmızı varış
pin'inin üstünde yeşil "1" yazan bir istasyon küme balonu iç içe geçmiş
duruyordu — 301 km'lik uzun bir rotada, varışa çok yakın tek bir istasyon
kümeleniyor ve pin'le aynı noktaya denk geliyordu.

**Önce yanlış iz sürüldü.** Aynı ekran görüntüsünde sürüş sayfasının kapalı
çekmecesinde de bir "kayma" bildirilmişti; simülatörde saatlerce arandı —
`kapaliYukseklik`/`icerikStili`/`kirpmaStili`/`SheetBackground` hesapları,
Home'un `MapSheet`'iyle karşılaştırmalı incelendi, hiçbir kod hatası
bulunamadı, temiz açılışta hep doğru hizalı çıktı. Bu arada gerçek ama
alakasız bir şey bulundu: iOS Simülatörü otomatik dokunuşlardan sonra
ekranda TAKILI KALAN bir dokunuş göstergesi bırakabiliyor (`simctl io
screenshot` ile doğrulandı — uygulamadan bağımsız, simülatör seviyesinde,
uygulamayı yeniden başlatınca kayboluyor). Sürüş sayfasının çekmece sorunu
hâlâ doğrulanmadı; kullanıcının ikinci ekran görüntüsünde (rota önizlemesi)
net bir hata çıkınca oraya odaklanıldı.

**Gerçek hata — varış pin'i çakışması.** Sebep: `RouteLayer` koridor
istasyonlarını (`routeStations.map(r => r.station)`) hiç süzmeden
`StationLayer`'a veriyordu; varışa çok yakın bir istasyon varsa kümeleme
onu ayrı bir balon olarak varış pin'inin ÜSTÜNE çiziyordu — iki bağımsız
harita öğesi arasında çakışma önleme yoktu. `NavScreen`de de aynı desen
(`guide.stationsAhead` hiç süzülmeden koridor pin'lerine veriliyordu) —
oradaki "Varış" işaretiyle aynı riski taşıyordu, canlı cihazda henüz
görülmemiş olsa da.

**Düzeltme:** `VARIS_YAKINLIK_ESIGI_M = 80` (m) — `@/utils/navGuide`'a
eklendi (iki dosya arasında paylaşılan tek kaynak; `routeMetrics`/
`splitRouteAtProgress` de aynı sebeple oradan geliyor). Varışa bu mesafeden
yakın istasyonlar yalnız HARİTA PIN'İNDEN düşüyor:

- `RouteLayer.tsx`: `koridorIstasyonlari`, `planner.destination.coords`'a
  göre süzülüyor.
- `NavScreen.tsx`: koridor pin'leri `route.points[son]`'a göre süzülüyor.
  **Çekmecedeki "Rota üstü istasyonlar" LİSTESİ süzülmedi** — orada çakışma
  yok, bilgiyi gizlemenin faydası olmaz; yalnız harita öğesi değişti.

**Sahiplik notu:** `RouteLayer.tsx` Selim'in katmanında (`src/screens/home/
map/`) ve isim isim listeli istisnalar arasında değildi — kullanıcının
açık onayıyla ("yap") doğrudan burada yapıldı, yukarıdaki "Sahiplik
istisnaları"na işlendi, Selim'e haber verilmeli. `NavScreen.tsx` zaten
kayıtlı istisna.

`react-compiler-purity-reviewer` PASS, `repo-conventions-reviewer` PASS (ilk
turda "sabit iki dosyada tekrarlanmış" notu düştü — `VARIS_YAKINLIK_ESIGI_M`
paylaşılan kaynağa taşınarak giderildi). Dört kapı yeşil (232 test).

**Açık kalan:** Sürüş sayfasının çekmece "kayma"sı hâlâ doğrulanamadı —
kullanıcıdan ekran kaydı ya da daha net tekrar adımları bekleniyor.

## 2026-09-23 — Uygulama denetimi: rota/sürüş, liste ve buton hataları (Selim)

Kod + simülatör turu (Serdivan, gerçek hesap). Düzeltilenler (hepsi Selim'in
katmanında; `NavScreen` bilinen Track A istisnası):

- **Planlanan şarj durağı sürüşte kayboluyordu.** Yol tarifinde eklenen durak
  `NavScreen`'e yalnız rota geometrisi olarak gidiyordu; rotadan çıkınca (ya da
  sürüşte yeni durak eklenince) yeniden hesaplama durağı bilmediği için
  düşürüyordu (8 dk · 4,2 km → 5 dk · 1,9 km). Artık `Navigation` parametresi
  `waypoints` (+ `destinationId`) taşıyor; `NavScreen` "bekleyen duraklar"
  tutuyor, her yeniden hesaplamada `remainingWaypoints` (`utils/navGuide`,
  testli) geçilmişleri atıp kalanları rota sırasına diziyor. Planlı duraklar
  çekmecede ✓ ve büyük pinle "eklendi" sayılıyor.
- **Başarısız yeniden hesaplama rotayı parametreye geri düşürüyordu**
  (`useRoutes` hata anında seçimi `null`'a çekiyor). `canliRota` artık en son
  BAŞARILI rota — render'da koşullu `setState` (React'in "önceki render'dan
  bilgi saklama" deseni; lint kabul ediyor).
- **Varış istasyonu "rota üstü aday" olarak listeleniyordu** ("+27 m sapma ·
  durağa ekle") ve haritada varış iğnesinin altında ikinci pin oluyordu.
  `useRoutePlanner` başlangıç/varış/durak kimliklerini, `NavScreen` varışı
  süzüyor.
- **Manevra bandında "Düz devam" yedeği** isimsiz yolda "174 m sonra sağa"nın
  altında ters yön söylüyordu — satır artık hiç çizilmiyor.
- **Tüm devre dışı butonlar etkin görünüyordu:** `PressableScale`'in
  animasyonlu `opacity: 1`'i `Button`'ın pasif `opacity: 0.45`'ini eziyordu.
  Statik opaklık artık çarpan.
- **`ListRow` değerli satırda başlığı kırpıyordu** ("Varsayılan ar… Tesla
  Model Y RWD"): başlık öncelikli, değer kırpılır. Tuzak: `flex: 1` +
  `flexBasis: 'auto'` üzerine yazmak Yoga'da işe yaramıyor; değerli satırda
  başlık kutusunda `flex` hiç olmamalı.
- **Ana sayfa "Yakındaki İstasyonlar" önizlemesi ortak filtreyi yok
  sayıyordu** (yalnız DC seçiliyken AC çıkıyordu; "›" ile açılan tam liste
  süzüyordu). Aynı `passesStationFilters`.
- **Operatör adı istasyon adıyla aynıysa tekrar ediyordu** ("ZES · 2,4 km ·
  ZES"): `distinctOperator` (`utils/text`, testli).
- Daire içinde daire "ekle/kaldır" ikonları (13 pt'lik dolu nokta) düz
  `plus`/`minus` glifine çevrildi.

### İkinci tur — Mirza'nın katmanı + görsel cila (kullanıcı talimatıyla)

**Sahiplik istisnası:** kullanıcı "Mirza'nın katmanındakileri de yap" dedi;
aşağıdakiler Selim tarafından Mirza'nın klasörlerinde yapıldı, Mirza'ya
haber verilmeli: `services/{routeMatrix,routeStations,stationClusters}.ts`,
`hooks/{useNavGuide,useMapStations}.ts`, `types/{nav,map}.ts`,
`firestore.rules`.

- **Rota-üstü sapma yanlış ölçülüyordu.** OSRM ölçümü 15 km'lik dilimin
  ortasından başlıyordu: kısa rotada o nokta rota SONUNA kırpılıyor (1,9 km
  rotada "+5,3 km"; gerçek fark 2,3 km), uzun rotada dilim kenarındaki
  istasyon 7 km öteden ölçülüp şişiyor ya da 10 dk sınırından düşüyordu.
  Artık kaynak istasyonun rotadaki KENDİ izdüşümü (`pointAtProgress`).
  Kaynaklar böylece çoğunlukla farklı → `routeMatrix` tek `/table`
  isteğinde çoklu kaynak×hedef (≤ 100 koordinat/parça, OSRM
  `--max-table-size` varsayılanı) çalışıyor; istek `fetchJson`'un 15 sn
  sınırıyla (eskiden zaman aşımı yoktu), OSRM URL'si yoksa ağa çıkmıyor.
- **"Rotaya git" fazı (`NavPhase: 'toRoute'`).** Sürücü rotaya hiç
  oturmamışken ≤ 300 m yakınsa sapma sayılmıyor: koyu bantta "Rotaya git ·
  95 m ötede", yeniden hesaplama yok (yeni rota da aynı en yakın yoldan
  başlardı). Oturma bir mandal (varış mandalıyla aynı desen). Daha uzaktan
  başlayan sürüş eskisi gibi `offRoute` → güncel konumdan yeniden hesap.
- **İl balonları birleşiyor** (`mergeProvinceItems`, saf + testli): ekranda
  64 pt'den yakın balonlar büyükten küçüğe büyük olana katılır, sayı
  toplanır, sınırlar birleşir, etiket "İstanbul +8".
- **Firestore kuralları:** `createdAt`/`updatedAt` artık `== request.time`
  (`isNow`). Bütün istemci yazmaları zaten `serverTimestamp()`.
  **Console → Firestore → Rules'a yapıştırılmalı** — yapıştırılmadan
  önceki kurallar da yazmaları kabul ettiği için sıra önemli değil.
- **Görsel:** varış noktasında Google'ın kırmızı damlası yerine
  `RouteEndPin` (koyu balon + bayrak); "Navigasyonu bitir?" onayındaki
  "Bitir" artık kırmızı (`Button` `destructive` varyantı); harita kontrol
  kapsülünde filtre tuşu — daraltan filtre açıkken vurgulu.

Test notu: filtre ekranı açıkken Fast Refresh gelirse ana sayfanın alt
sayfası kayboluyor gibi görünebiliyor — gerçek hata değil, temiz
başlatmada tekrarlanmadı.

## 2026-09-23 — Harita pin'lerinde gölge lekesi, kW değeri taşabiliyordu (Mirza)

Kullanıcı gerçek cihazda (telefona kurulan ilk Release build) iki şey daha
bildirdi:

**Harita pin'lerinin altında saydam köşeli kare.** Sebep:
`StationMarker.tsx`/`ClusterMarker.tsx`/`RouteEndPin.tsx`'teki yuvarlak
`View`e doğrudan `shadowColor`/`shadowOpacity`/`shadowRadius`/`shadowOffset`
verilmişti. `react-native-maps` her `Marker`'ın React ağacını native
haritaya koymadan önce BİTMAP'E çeviriyor (üç dosyanın da kendi doc-comment'i
zaten bunu söylüyor); gölge dairenin sınırlarının dışına taşan yarı saydam
bir alan bırakıyor, bu alan bitmap'e köşeli/donuk bir leke olarak giriyor —
normal uygulama içi kullanımda (gölge harita dışı bir yüzeyde) göze
çarpmayan bir şey, haritada düz zemine karşı belirgin oluyor. Üçünden de
gölge kaldırıldı; beyaz kenarlık (`borderWidth`) zeminden ayrışmaya yetiyor.

**"120 kW" gibi değerler kartın dışına taşabiliyordu.**
`SearchResultRow.tsx`, istasyon gücünü `ListRow`'un `trailing` yuvasına düz
bir `<Text>` olarak veriyordu. React Native'de flex öğeleri CSS'in aksine
`flexShrink: 0` ile başlıyor — `trailing`e hiç büzülme payı verilmemişti;
büyük yazı tipi ayarında ya da uzun istasyon adıyla esnek orta sütun
(`metinEsnek`) yeterince daralamazsa değer kartın dışına taşabilir.
`numberOfLines={1}` + `flexShrink: 1` eklendi. **Not:** simülatörde aynı
senaryo (120/180/240 kW, "Trugo" — kullanıcının fotoğrafındaki istasyonun
aynısı) tekrar tekrar denendi, taşma gözle görülemedi; bu yüzden "doğrulanıp
düzeltildi" değil, kod okumasıyla bulunan gerçek bir yapısal boşluğa karşı
önlem — muhtemelen kullanıcının cihazındaki büyük metin/erişilebilirlik
ayarına bağlı. `ListRow.tsx`'in kendisi (onlarca yerde kullanılan paylaşılan
bileşen) bilinçli olarak DOKUNULMADI — test edilmemiş çağrı yerlerinde geniş
bir davranış değişikliği riski almamak için.

**Sahiplik notu:** dört dosya da Selim'in katmanında
(`src/components/`, `src/screens/home/panels/`) ve isim isim listeli
istisnalar arasında değildi — kullanıcının gösterdiği gerçek hatalar
olduğu için doğrudan burada yapıldı, yukarıdaki "Sahiplik istisnaları"na
işlendi, Selim'e haber verilmeli.

`react-compiler-purity-reviewer` PASS. Dört kapı yeşil (245 test).

## 2026-09-23 — Çekmece içeriği zeminin dışına taşıyordu (Mirza)

Kullanıcı gerçek cihazda, telefondaki güncel Release build'te iki yeni
fotoğraf gönderdi: (1) sürüş ekranının kapalı çekmecesinde hâlâ bir "kayma"
(daha önce iki turda kök nedeni bulunamamıştı), (2) ana sayfada "Yakındaki
İstasyonlar" listesinin hemen altında "Son Arananlar" başlığının, çekmecenin
yuvarlak camının dışına, doğrudan haritanın üstüne kırpılmadan taşıp
göründüğü ("çekmeceyi aşağıya doğru çektiğim zaman carda sığmıyor").

**Kök neden:** `SheetBackground`'ın çizdiği camın GÖRÜNEN yüksekliği ile
`MapSheet`/`NavScreen`'in içerik kırpma kutusunun yüksekliği aynı formülü
(`ekran − animatedPosition − alt[Boşluk] [− tutamaç]`) İKİ AYRI yerde elle
kopyalıyordu — `SheetBackground.tsx`, `MapSheet.tsx`, `NavScreen.tsx`'te üç
kez. Bu tam olarak kararlar.md'nin kendi öngördüğü risk: "Sürüş sayfasının
kapalı basamağı bozuktu" (2026-09-21) girdisindeki "Ders" notu, `NavScreen`
`MapSheet`'in deseni MapSheet'inkiyle birebir tutulmadığı için içeriğin
camın altına kırpılmadan sızdığını belgeliyor ve "üçüncü bir sayfa gelirse
ortak bir kancaya çıkarılmalı" diyordu — üçüncü sayfa gelmeden, aynı iki
sayfada (Home + Sürüş) formül yeniden birbirinden koptu.

**Düzeltme:** `src/components/SheetBackground.tsx`'e iki paylaşılan kanca
eklendi:

- `useSheetZeminYuksekligi({ animatedIndex, animatedPosition })` — camın
  GÖRÜNEN yüksekliği, TEK yerde hesaplanıyor; `SheetBackground`'ın kendisi de
  artık bunu kullanıyor.
- `useSheetIcerikYuksekligi(...)` — zemin değerinin kendisinden TÜREV
  (`zemin − sheet.handleHeight`), ayrı bir hesap değil.

`MapSheet.tsx` ve `NavScreen.tsx`'teki içerik kırpma kutuları artık ikisi de
`useSheetIcerikYuksekligi`'yi çağırıyor — formül artık TEK kaynakta, iki
sayfa arasında elle senkron tutulmaya bağlı değil. NavScreen'in yalnızca 2
basamağı (`[kapalı, '55%']`) var; paylaşılan kanca 3 basamaklı (`[0,1,2]`)
interpolasyon kullanıyor ama `Extrapolation.CLAMP` ile `i∈[0,1]` aralığında
matematiksel olarak birebir eskisiyle aynı sonucu veriyor (üçüncü nokta hiç
erişilmiyor) — davranış değişikliği yok, yalnız kopyalanan kodun kaldırılması.

**Not — canlı doğrulama:** Simülatörde sürükleyerek yeniden üretmeye
çalışıldı ama iOS Simulator MCP aracının kendi ekran görüntüsü, cihazın
gerçek genişliğinin biraz dar bir kırpmasını döndürdüğü fark edildi (`simctl
io booted screenshot` ile alınan ham görüntüde aynı içerik tam görünüyordu);
bu yüzden simülatör sürükleme testi tutarsız kırpma/koordinat sorunlarıyla
tamamlanamadı. Düzeltme kod okumasıyla + kararlar.md'nin kendi geçmiş dersiyle
doğrulandı, dört kapı yeşil; **kullanıcıdan telefonda tekrar test etmesi
istendi** (hem çekmece hem sürüş ekranı kaymasının aynı kök nedenden
geldiği varsayımıyla).

**Sahiplik notu:** üç dosya da Selim'in katmanında
(`src/components/`, `src/screens/`) — gerçek hatalar olduğu için doğrudan
yapıldı, yukarıdaki "Sahiplik istisnaları"na işlendi, Selim'e haber
verilmeli.

`npm run typecheck`, `lint`, `format:check` yeşil; `npm test` 245/245.
`react-compiler-purity-reviewer` PASS: yeni kancalar `.get()`'i yalnız
worklet içinde okuyor, render sırasında değil; hook çağrı grafiğinde koşullu/
döngülü çağrı yok.

## 2026-09-23 — Ana sayfa haritası çekmece basamağında sıçrıyordu (Mirza)

Yukarıdaki düzeltme telefonda test edildi, kullanıcı **"düzelmedi"** dedi;
iki taze fotoğraf istendi. Biri (`çekmeceyi aşağıya kaydırırken` çekilmiş)
haritada dağınık/parçalı bina şekilleri ve bir istasyon pin'inin üstteki
filtre çip şeridinin ARKASINDAN taştığını gösteriyordu — statik bir yerleşim
hatası değil, SÜRÜKLEME SIRASINDA yakalanmış bir render aksaklığı.

**Gerçek kök neden:** `HomeScreen.tsx`'teki `altPay` — `MapView`'e verilen
`mapPadding.bottom` — çekmece basamağına göre İKİ FARKLI değer arasında
anlık geçiş yapıyordu (`top.detent === 'collapsed' ? snapPoints[0] :
snapPoints[1]`). `mapPadding` her değiştiğinde Google Maps SDK'sı görünür
alanı YENİDEN hesaplayıp haritayı o alana göre ortalıyor — ekrandaki
bina/yol/pin içeriği bu yüzden anlık olarak "sıçrıyor". Basamak sınırı
(kapalı ↔ orta/büyük) her geçildiğinde bu oluyor; sürüklerken en sık o sınırı
geçtiğin için "çekmeceyi aşağı çekerken oluyor" izlenimi doğru bir gözlem.

Önceki tur (`SheetBackground`/`MapSheet` kırpma formülü) BOŞ yere kod
değiştirmedi — o kod gerçekten kararlar.md'nin öngördüğü riske uyuyordu ve
tek kaynağa indirmek doğruydu — ama BU ekranda görülen asıl semptomun nedeni
o değildi; iki ayrı sorun aynı anda bildirilmiş, biri (formül kopyası) gerçek
ama görünmez bir risk, öteki (mapPadding sıçraması) fotoğraflarda yakalanan
asıl semptommuş.

**Düzeltme:** `altPay` artık SABİT: her zaman `metrics.snapPoints[0]`
(kapalı basamağın yüksekliği) — kararlar.md'nin zaten kayıtlı olan asıl
kuralına dönüş ("Kural — `mapPadding.bottom` = çekmecenin KAPALI
yüksekliği", RouteScreen/MapScreen/NavScreen'de üç kez düşülmüş bir tuzak).
`NavScreen` zaten bu kuralı SABİT `kapaliYukseklik` ile uyguluyordu, hiç
sıçramıyordu — yalnız `HomeScreen`, üç basamaklı çekmeceye özel bir istisna
olarak (büyük basamakta logo ortada asılı kalmasın diye) bu kuralı ihlal
ediyordu; bu istisna ta ilk V2 ana sayfa commit'inden (`e8a1a0b`) beri
buradaydı. **Bilinen ödün** (kullanıcı onayladı): büyük basamakta Google
logosu artık ekran ortasına eskisinden biraz daha yakın düşebilir — kuralın
kendisinin de kabul ettiği, "gerçek harita uygulamaları da böyle" denen ödün.

**Sürüş ekranındaki "kayma" hâlâ açık.** `NavScreen`'in `mapPadding`'i zaten
sabitti, bu düzeltmeyle ilgisi yok. Aynı fotoğraf turunda sürüş ekranında bir
istasyon pin'inin yakınında soluk, dairesel bir "hayalet" leke fark edildi
(`docs/evidence` yok, yalnız kullanıcının fotoğrafında); yakın incelemede bu
markerımızın kendisinden değil, haritanın kendi çizdiği bir yol/kavşak
ikonuna ait gibi duruyordu (`poi.business` stil dosyasında zaten kapalı) —
kesin teşhis edilemedi. Sürüş ekranı kayması bu turda ÇÖZÜLMEDİ; kullanıcıdan
ayrı bir kanıt/tarif istenecek.

**Sahiplik notu:** `HomeScreen.tsx` Selim'in katmanında
(`src/screens/home/`) — gerçek, fotoğrafla doğrulanan hata olduğu için
doğrudan yapıldı, yukarıdaki "Sahiplik istisnaları"na işlendi, Selim'e haber
verilmeli.

`npm run typecheck`, `lint`, `format:check` yeşil; `npm test` 245/245.

**Geri alındı (aynı gün).** Telefonda test edildi: kullanıcı "ikisi de
düzelmedi ve google yazısını geri" dedi — yani (1) bu düzeltme asıl
"kayma" şikâyetini çözmedi, (2) sabit `mapPadding` büyük basamakta Google
atfını (kullanıcının "google yazısı" dediği) beklenenden daha görünür/farklı
bir yere taşıdı, bu istenmeyen bir yan etkiydi. `altPay` eski hâline
(`top.detent === 'collapsed' ? snapPoints[0] : snapPoints[1]`) geri
döndürüldü. **Sonuç: `mapPadding` sıçraması teorisi YANLIŞ çıktı** (ya da en
azından kullanıcının gördüğü şeyin nedeni değildi) — asıl "kayma" hâlâ
teşhis edilemedi, iki turluk kod-okuma temelli düzeltme denemesi
(zemin/içerik kırpma formülü + mapPadding sabitleme) ikisi de etkisiz oldu.
Bir sonraki turda kod okumasıyla üçüncü bir tahmin yapmak yerine kullanıcıdan
daha somut kanıt (video/işaretli fotoğraf) istenecek.

## 2026-09-23 — İstasyon etiketi haritanın kendi yazısının içinden geçiyordu (Mirza)

`mapPadding` geri alındıktan sonra gönderilen taze fotoğrafta ("bu ekranı
düzelt") "kayma" değil, ayrı ve net bir okunurluk hatası vardı: bir istasyon
pin'inin "Trugo" etiketi, Google'ın kendi bina/POI yazısının ("… Siyasal
Bilgiler Fakültesi") TAM ÜSTÜNE denk gelmiş, ikisi de birbirinin içinden
geçip okunmaz olmuştu. Zemin (harita) kendi etiketini biz kontrol edemeyiz;
üstteki etiketin ALTINDA HER ZAMAN opak bir zemin olması gerekiyordu.

**Düzeltme:** `StationMarker.tsx` ve `ClusterMarker.tsx`'teki `etiket`
stiline beyaz kapsül zemin eklendi (`backgroundColor: colors.surface`,
`paddingHorizontal: spacing.xs`, `borderRadius: radius.pill`) — Apple/Google
haritalarının kendi POI etiketlerinde kullandığı standart "halo" deseni.
`StationLayer.tsx`'in `zoom >= 15`'te tüm pinlere isim etiketi gösterme
kararı (spec K7, kasıtlı) değişmedi; yalnız etiketin okunurluğu garanti
altına alındı.

**Sahiplik notu:** iki dosya da Selim'in katmanında (`src/components/`,
önceki turlarda zaten istisna listesine kayıtlı) — gerçek, fotoğrafla
doğrulanan hata olduğu için doğrudan yapıldı. Selim'e haber verilmeli.

`npm run typecheck`, `lint`, `format:check` yeşil; `npm test` 245/245.

## 2026-09-23 — İstasyon pin'inin içi boştu: ikon fontu hazır olmadan bitmap'e çevriliyordu (Mirza)

Etiket-okunurluk düzeltmesi telefonda test edildi, kullanıcı yine
"düzelmedi, istasyon pinlerinin görünümü hâlâ yanlış" dedi. Yakın çekimle
(kullanıcının kendi ekran görüntüsü, elle kırpıp yakınlaştırdım) baktığımda
gerçek hatayı gördüm: turuncu daire TAMAMEN BOŞ — içindeki beyaz şimşek
ikonu (`MaterialCommunityIcons`, `StationMarker.tsx`) hiç çizilmemiş.

**Kök neden:** `react-native-maps`, `tracksViewChanges={false}` verilen her
`Marker`'ı TEK SEFER bitmap'e çeviriyor (bu tuzağın "durum değişince görünüm
değişmiyor" hâli zaten kararlar.md'de defalarca kayıtlı — ama bu farklı bir
varyant). `MaterialCommunityIcons` async yüklenen bir font; uygulama açılışı
`App.tsx`'te SADECE 1500ms'lik sabit bir zamanlayıcıyla erteleniyordu, font
hazır mı diye HİÇ beklenmiyordu (Liquid Glass'a geçişte yazı fontu için olan
bekleme kapısı kaldırılmıştı — o zaman ikon fontu unutulmuş). Bitmap, font
native olarak kayda girmeden ÖNCE alınırsa ikon boş kalıyor;
`tracksViewChanges={false}` yüzünden bir daha da yenilenmiyor — soğuk
açılışta HER SEFERİNDE olabilecek bir yarış durumu, rastgele değil.
Etkilenen: `StationMarker.tsx` (`lightning-bolt`) ve `RouteEndPin.tsx`
(`flag-checkered`) ikonu taşıyan tüm marker'lar
(`StationLayer.tsx`, `RouteLayer.tsx`, `NavScreen.tsx`).

**Düzeltme:** `App.tsx`'e `expo-font`'un `useFonts(MaterialCommunityIcons.font)`
kancası eklendi; açılış ekranı hem 1500ms'lik asgari süreyi HEM ikon
fontunun yüklenmesini bekliyor artık — ikisinden hangisi geç biterse. Tek
dosyalık, odaklı değişiklik (`App.tsx` kök dosya, Selim/Mirza katman
tablosunun dışında — ortak dosya kuralına göre küçük/tek amaçlı commit).

`npm run typecheck`, `lint`, `format:check` yeşil; `npm test` 245/245.
Canlı doğrulama: kullanıcıdan telefonda yeniden test etmesi istenecek —
soğuk açılışta pin'lerin artık ikonlu geldiğini görmek gerekiyor.

## 2026-09-23 — Performans taraması: kasma bulguları ve ilk düzeltmeler (Mirza)

Kullanıcı "her yeri test et, kasmaları iyileştir" dedi — genel bir performans
denetimi istendi. Statik kod taramasıyla (subagent, `src/` geneli) bulunan,
en olası "kasma" nedenleri, etki sırasına göre:

1. **`HomeContext`'in `location` nesnesi her GPS okumasında yeni referans →
   tüm `useHome()` tüketicileri (harita katmanları, paneller) gereksiz yere
   yeniden render oluyor.** En büyük şüpheli ama düzeltmesi büyük bir
   refactor (context bölünmesi ya da seçici abonelik) gerektiriyor —
   `useLocation.ts` zaten kırılgan, belgeli yarış-durumu düzeltmeleri taşıyan
   bir dosya (kuşak sayaçları vb.); bu turda ELLE SÜRÜLMEDİ, riski karşılığı
   net değil. **Sonraki tur için not.**
2. Aynı sebepten: sürüş sırasında `HomeContext`'in kendi `useLocation()`'ı
   NavScreen'in kendi konum aboneliğiyle birlikte arkada çalışmaya devam
   ediyor (ekran yığında üstte olsa bile) — GPS işi iki katına çıkıyor. **Bu
   turda ELLE SÜRÜLMEDİ** (React Navigation `useIsFocused` ile duraklatma
   gerektirir, `useLocation.ts`'e dokunmadan yapılamaz).
3. `RouteStartDot` marker'ı (`RouteLayer.tsx`) diğer tüm marker'ların aksine
   `tracksViewChanges={false}` almıyordu → **düzeltildi.**
4. `StationMarker`/`ClusterMarker` `React.memo` almıyordu; harita her
   render'ında (GPS/basamak/pan) tüm görünür pin'lerin React ağacı boşuna
   yeniden hesaplanıyordu → **düzeltildi** (`memo()`, props zaten birer
   primitive — `currentType`/`selected`/`label` — bu yüzden gerçek fayda
   sağlıyor). `SearchResultRow`'a BİLEREK memo eklenmedi: `onPress` her
   çağıran yerde satır-içi ok fonksiyonu, memo hiçbir şey kazandırmazdı —
   çağıranları da `useCallback`'e taşımak ayrı, daha büyük bir iş.
5. `useUnifiedSearch.ts` zaten `near`i (GPS'ten, her okumada yeni nesne)
   ~1 km hassasiyete yuvarlayıp arama gecikmesi/il-yükleme efektlerinde
   kullanıyordu (`yakinLat`/`yakinLon`) ama asıl `mergeSearchResults` çağrısı
   (sıralama + birleştirme) HÂLÂ ham `near`e bağımlıydı — dosyanın kendi
   deseniyle tutarsız → **düzeltildi**, `merkezYakin` (yuvarlanmış, memoize)
   sıralama/süzme adımında kullanılıyor. **İlk halinde bir regresyon vardı**
   (`react-compiler-purity-reviewer` yakaladı): `mergeSearchResults`'ın
   döndürdüğü `distanceM` de yuvarlanmış `near`den geliyordu, kullanıcıya
   GÖSTERİLEN mesafe ~1 km'ye kadar yanlış olabiliyordu, üstelik aynı panelin
   "Son Arananlar" bölümü tam hassasiyetli `merkez` kullandığı için ikisi
   tutarsız duruyordu. Düzeltme: `CategoryPanel`'in deseniyle aynı ayrım —
   pahalı sıralama/süzme yuvarlanmış anahtarla önbellekleniyor, ama sonuç zaten
   küçük olduğu için (`limit*2`, varsayılan 16 öğe) ikinci, ucuz bir adımda her
   öğenin `distanceM`'i TAM `near`den yeniden yazılıyor.
6. `CategoryPanel.tsx`'in liste sıralaması aynı şekilde ham `location.coords`e
   bağımlıydı (GPS her okumada tüm ilin istasyonlarını yeniden sıralıyordu)
   → **düzeltildi**, aynı ~1 km yuvarlama deseni uygulandı. Satırlardaki
   GÖSTERİLEN mesafe hâlâ tam hassasiyetli `merkez`den hesaplanıyor — yalnız
   sıralama/filtre önbelleği yuvarlandı.
7. `StationListPanel`/`SearchPanel`/`RouteStationsPanel` `BottomSheetScrollView`
   - `.map()` ile SANAL LİSTE OLMADAN render ediyor — büyük bir ilde (İstanbul
     ~1400 istasyon) yüzlerce satır aynı anda mount oluyor. **Bu turda ELLE
     SÜRÜLMEDİ**: `BottomSheetFlatList`'e geçiş, `ListSection`'ın `first`
     satırına özel prop enjeksiyonunu (`Children.cloneElement`) ve kartın
     yuvarlak-köşe zeminini elle yeniden kurmayı gerektiriyor — pixel-hassas
     doğrulama yapmadan riskli. **En yüksek etkili ama en riskli bulgu, ayrı
     bir turda dikkatle yapılmalı.**

**Sahiplik notu:** `RouteLayer.tsx`, `CategoryPanel.tsx`, `StationMarker.tsx`,
`ClusterMarker.tsx` Selim'in katmanında; `useUnifiedSearch.ts` benim
katmanımda (`src/hooks/`, istisna gerekmiyor). Selim'e haber verilmeli.

`npm run typecheck`, `lint`, `format:check` yeşil; `npm test` 245/245.
Canlı doğrulama: simülatörde Release yapılandırmasıyla (dev modu performansı
yanıltıyor) test edildi.

## 2026-09-24 — Android: kararlar ve çalışma düzeni (Selim)

Yol haritası: [`docs/superpowers/specs/2026-09-24-android-yol-haritasi-tasarim.md`](docs/superpowers/specs/2026-09-24-android-yol-haritasi-tasarim.md) ·
Faz 0–1 planı: [`docs/superpowers/plans/2026-09-24-android-faz-0-1-ilk-calistirma.md`](docs/superpowers/plans/2026-09-24-android-faz-0-1-ilk-calistirma.md)

| Konu           | Karar                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Hedef          | Önce Play kapalı test (12 kişi × 14 gün zorunlu), sonra üretim                                                                                   |
| Paket adı      | `com.eroutes.app` — iOS bundle kimliğiyle aynı; **Play'e ilk yüklemeden sonra değişmez**                                                         |
| Derleme        | Tamamen yerel: Android Studio + **Azul Zulu 17**, `.aab` Gradle ile; EAS yok                                                                     |
| Tasarım        | "Uyarlanmış": düzen iOS'la aynı, bileşenler Android dilinde; dinamik renk yok                                                                    |
| Play hesabı    | Mirza açar (kişisel), Selim'i kullanıcı olarak davet eder                                                                                        |
| Çalışma düzeni | Android işi `.claude/worktrees/android-surumu/` worktree'sinde (2026-10-20'den beri `main`'de, worktree kaldırıldı); dallar `selim/…`, `mirza/…` |

**Tuzaklar (Faz 0'da bulunanlar):**

- `GOOGLE_MAPS_API_KEY_ANDROID` `.env`'de **boştu** — anahtar hiç oluşturulmamıştı.
  Boşken `googleMapsAndroidConfigured` `false` → harita yerine uyarı. Selim
  2026-09-24'te oluşturup `.env`'e yazdı. Paket + SHA-1 kısıtı ve "yalnız Maps SDK
  for Android" API kısıtı Google Cloud Console'da **henüz doğrulanmadı** — durum
  aşağıdaki tabloda. Harita çizilmesi kısıtın varlığını kanıtlamaz (kısıtsız anahtar
  da çizer).
- Worktree adı tam olarak `android`/`ios` olamaz: `guard-paths.sh` yoldaki
  `android/` klasörünü "üretilen native klasör" sanıp her düzenlemeyi blokluyor.
- JDK Zulu 17 olmalı (Expo SDK 57 belgesi); Android Studio'nun gömülü JBR'si daha yeni bir sürüm.
- Emülatör imajı "Google Play" olmalı; AOSP imajında Play Services yok → Google harita çizilmez.
- **Anahtar manifest'e hiç girmiyordu** (`9d2fa28`): `react-native-maps` config
  plugin'i `androidGoogleMapsApiKey` verilmezse `com.google.android.geo.API_KEY`
  meta-data'sını **siliyor** — `android.config.googleMaps.apiKey`'den gelen dahil.
  `app.config.ts` eklentiye yalnız iOS anahtarını veriyordu. Doğrulama:
  prebuild sonrası `grep -c com.google.android.geo.API_KEY android/app/src/main/AndroidManifest.xml` → `1`.
  Regresyon testi: `tests/appConfig.test.ts`.

**SHA-1 listesi** (Maps Android anahtarının kısıtı; SHA-1 gizli değildir):

| Anahtar            | SHA-1                                                         | Çıkarıldığı tarih | Cloud Console'da anahtara eklendi mi? |
| ------------------ | ------------------------------------------------------------- | ----------------- | ------------------------------------- |
| Debug (prebuild)   | `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` | 2026-09-25        | **evet** — 2026-09-29 (Mirza)         |
| Upload             | `9A:6F:33:0F:AD:3B:FD:EC:7A:99:33:58:81:FC:44:7E:33:50:AA:AE` | 2026-09-29        | **evet** — 2026-09-29 (Mirza)         |
| Play imza anahtarı | `1D:27:9B:4E:DE:D3:5D:42:92:DF:9C:89:A5:D4:19:4E:A7:ED:F2:AE` | 2026-10-20        | **evet** — 2026-10-20 (Mirza)         |

**Play'den kurulan sürümde harita boştu (2026-10-20):** dahili test paketi
Play'in kendi imzalama anahtarıyla dağıtılıyor; bu SHA-1 listede yoktu.
Cloud Console'da `maps-android` anahtarına eklenip yaklaşık 10 dakika sonra
harita çizildi (telefonda doğrulandı). Tuzaklar: Play'in "Yükleme anahtarı"
(`9A:6F:…`, bizim keystore) ile "Uygulama imzalama anahtarı" (`1D:27:…`) ayrı
değerlerdir — Maps için ikincisi gerekir; ilkini kopyalamak işe yaramaz.
Play Console'da bu sertifikalar "Uygulama imzalama" sayfasında;
"Uygulama bütünlüğü" sayfası ayarların taşındığını söylüyor ve "Otomatik koruma →
Yönet" bir destek formuna çıkar (oraya değil).

### Selim'e devir — Play mağaza görselleri, formlar, kapalı test (2026-10-20)

Mirza Play tarafını dahili teste kadar getirdi (uygulama oluşturuldu, `.aab` yüklendi,
harita Play'den kurulan sürümde doğrulandı), mağaza görsellerini üretti ve Play
formlarının bir kısmını doldurdu. **Kalan Play formları, kapalı test (12 kişi × 14 gün)
ve üretim başvurusu artık Selim'in görevi** (`mirza-devir-notu-2026-10-07.md`'deki
"Play yayını Mirza'da" maddesi bununla devredildi). Hazır görseller
`docs/play-magaza-gorselleri/`, tüm ayrıntı ve form cevapları
[`docs/selim-devir-notu-2026-10-20.md`](docs/selim-devir-notu-2026-10-20.md). Veri
güvenliği formu `eroute.tr/hesap-silme` yayına girene kadar tamamlanamazdı (20 Ekim'de 404;
**30 Ekim'de yayına girdi**, bkz. "2026-10-30 — Hesap silme sayfası canlıda"):
[`docs/hesap-silme-sayfasi-2026-10-20.md`](docs/hesap-silme-sayfasi-2026-10-20.md).
**Selim'in Play Console'a kullanıcı olarak davet edilmesi (Mirza) bunun ön koşulu.**
**→ Devralındı (Selim, 2026-10-20):** davet kabul edildi; Veri güvenliği taslağı ve `eroute.tr/hesap-silme` yapıldı — bkz. "2026-10-20 — Play Veri güvenliği taslağı ve landing tamamlama" (dosyanın sonu).

## 2026-09-25 — Android: Google "Konum Doğruluğu" penceresi döngüsü (Selim, Mirza'nın katmanı)

**Sahiplik istisnası:** `src/services/location.ts` Mirza'nın katmanında;
kullanıcının açık talimatıyla ("Önce hatayı ben düzelteyim") Selim düzeltti.
**Mirza'ya haber verilmeli.** Değişiklik tek satır + test.

**Belirti:** Android'de konum izni verildikten sonra Google Play Hizmetleri'nin
"Location Accuracy" penceresi açılıyor; "No thanks" denince ~200 ms içinde
yeniden açılıyor. Kullanıcı "Turn on" demeden uygulamaya geçemiyor (emülatör,
logcat: `CHECK_SETTINGS` üç kez, `realCallingUid` = `com.eroutes.app`).

**Kök neden:** `expo-location`'ın Android kodu (`LocationModule.kt`) cihazda ağ
konum sağlayıcısı kapalıysa (Google Konum Doğruluğu kapalı) ve
`mayShowUserSettingsDialog` varsayılanı `true` ise her `watchPositionAsync` /
`getCurrentPositionAsync` çağrısında `startResolutionForResult` ile pencereyi
açıyor; reddedilince isteği `LocationSettingsUnsatisfiedException` ile düşürüyor.
Pencere açılınca uygulama arka plana geçiyor, kapanınca `useLocation`'ın
`AppState 'active'` dinleyicisi `degerlendir(false)` → `dinlemeyeBasla()` →
`watchCoords()` yolunu yeniden çalıştırıyor → pencere yeniden. Döngü.

**Çözüm (iki parça):**

1. Sürekli dinleme (`watchCoords`, `WATCH_OPTIONS`): `mayShowUserSettingsDialog: false`.
   Döngüyü yaratan `AppState` yolu yalnız bunu çağırıyor; pencere buradan hiç açılmaz.
2. "Beni bul" (`getCurrentCoords`, `CURRENT_OPTIONS`): `mayShowUserSettingsDialog: true`.
   `MapChrome` bunu **yalnız konum henüz hiç gelmemişken** çağırıyor — pencere tam
   da GPS'in sabit veremediği durumda, kullanıcının kendi dokunuşuyla sunuluyor.
   Reddedilirse yalnız bu tek okuma hata verir; `AppState` bunu yeniden çağırmaz,
   döngü olmaz. (İlk sürüm her iki çağrıyı da kapatmıştı; gözden geçirme bulgusu
   üzerine ayrıldı.)

**Bedel (bilinçli):** Konum Doğruluğu kapalı cihazda sürekli dinleme yalnız GPS'e
dayanıyor — iç mekânda ilk sabit gecikebilir ya da hiç gelmeyebilir; o durumda
açma yolu "beni bul"daki pencere. Reddedilince gösterilen mesaj bugün genel
"Konum alınamadı…" (Android'e özgü metin → fark listesi). iOS'ta bu seçeneğin
karşılığı yok, davranış değişmedi. Gizlilik açısından da daha iyi: pencere,
Google'ın kablosuz sinyal verisi toplamasına onay istiyor; artık kullanıcı
istemeden açılmıyor. **Gerçek telefonda iç mekânda doğrulanmalı** (fark listesi N13).

**Doğrulama:** `tests/locationService.test.ts` (iki test, RED → GREEN);
emülatörde Konum Doğruluğu kapalıyken açılış + arka plan/ön plan + konum
biliniyorken "beni bul": `CHECK_SETTINGS` sayısı 0, konum Serdivan'da, yakındaki
istasyonlar doğru. "Konum yokken beni bul" yolu emülatörde üretilemedi (`geo fix`
GPS'i anında besliyor) — birim testi + kod okumasıyla doğrulandı.

## 2026-09-25 — Android tasarım dili (Faz 2a, alt iş A) (Selim)

Spec: [`docs/superpowers/specs/2026-09-25-android-tasarim-dili-tasarim.md`](docs/superpowers/specs/2026-09-25-android-tasarim-dili-tasarim.md) ·
Plan: [`docs/superpowers/plans/2026-09-25-android-tasarim-dili.md`](docs/superpowers/plans/2026-09-25-android-tasarim-dili.md)

| Konu         | Karar                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Yüzey        | Opak Material (`Glass.android.tsx`): beyaz + `colors.line` kenarlık + `elevation.floating`; gece `groupedBackgroundDark` |
| Seçim menüsü | Android'de alttan açılan sayfa (`actionSheet.android.ts` → `secimDeposu.ts` → `SecimMenusu`, `Sheet` üzerine)            |
| İkonlar      | MaterialCommunityIcons kalır (Material Symbols'e geçilmedi)                                                              |
| Dokunma      | Android'de ripple (`colors.ripple`), ölçek/solma yok; titreşim aynı; pasif düğmenin statik opaklığı korunur              |
| Tipografi    | Boyutlar aynı; Android'de negatif harf aralığı 0                                                                         |

**Sahiplik notu:** `src/components/secimDeposu.ts` biçim olarak bir depo (modül düzeyinde durum +
`useSyncExternalStore`), ama **bilerek `src/store/`'da (Mirza) değil `src/components/`'ta**: içeriği
yalnız Android seçim menüsünün geçici görünüm durumu (hangi menü açık, hangi seçenekler) — veri
katmanıyla ilgisi yok, onu yalnız `actionSheet.android.ts` ve `SecimMenusu` kullanıyor.

**Tuzaklar:**

- Android `Alert` en fazla 3 düğme gösteriyor, fazlası sessizce kayboluyor — Android'de seçim
  için `secimSor` kullan, `Alert.alert`'e 3'ten fazla düğme verme.
- **Yeni bir platform dosyası (`X.android.tsx` / `.android.ts`) ekleyince Metro'yu `--clear` ile
  yeniden başlat.** Çalışan Metro, daha önce çözümlediği içe aktarmayı eski (iOS) dosyaya
  bağlamayı sürdürüyor; yeni dosya devreye girmiyor (2026-09-26'da yaşandı).
- Aynı klasörde yalnız büyük/küçük harfle ayrılan iki modül adı (`secimMenusu.ts` +
  `SecimMenusu.tsx`) macOS'te çakışıyor (TS1149, eslint `import/no-unresolved`) — depo bu yüzden
  `secimDeposu.ts`.
- Platform dosyası tipini iOS dosyasından `import type` ile alır; tip denetimi iOS dosyasına göre
  yapılıyor (TypeScript platform uzantılarını bilmiyor).
- `Glass.tsx` içindeki eski `Platform.OS === 'android'` dalları artık ölü kod (Android
  `Glass.android.tsx`'i kullanıyor) — iOS dosyasına dokunmama kuralı gereği temizlenmedi.

## 2026-09-26 — Android geri tuşu (Faz 2a, alt iş B) (Selim)

Fark listesi S1 (panel açıkken geri uygulamayı kapatıyordu) ve S2 (sürüşte onaysız çıkış).
Sınırlı kapsamlı iş: tasarım sohbette onaylandı, spec/plan dosyası yok.

| Konu       | Karar                                                                                                                                                              |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mekanizma  | `useGeriTusu(dinleyici)` (`src/navigation/`): `BackHandler`'ı yalnız ekran **odaktayken** dinler; `true` tüketir, `false` → React Navigation → Android varsayılanı |
| Karar yeri | Saf fonksiyonlar `src/utils/geriTusu.ts` (`anaEkranGeriEylemi`, `surusGeriEylemi`), testleri `tests/geriTusu.test.ts`                                              |
| Ana ekran  | En üst panel kapanır (✕ ile aynı) → panel yoksa sayfa kapsüle iner (açılış orta basamakta) → kapsüldeyse varsayılan (çıkış)                                        |
| Sürüş      | Açık "Navigasyonu bitir?" kutusu kapanır → açık çekmece iner → varışta onaysız biter → aksi hâlde kutu açılır; "Konum gerekli" kartında varsayılan                 |
| Yol Tarifi | Kapatma (`planner.clear()` + `pop`) `HomeScreen`'e taşındı, panele `onClose` prop'u — ✕ ve geri tuşu aynı yol                                                      |
| iOS        | Değişmez: `BackHandler` Android'e özgü, hook Android dışında hiç abone olmuyor                                                                                     |

**Ölçülen (emülatör, 2026-09-26):**

- Android varsayılanı kökte Activity'yi **bitiriyor**, arka plana atmıyor: debug'da da, release
  APK'da da (başlatıcıdan açılmış görevde bile). Uygulama yeniden açılınca JS yeniden `Running
"main"`, panel/rota sıfır. S1'in "JS durumu sıfır" kısmı buydu. Kapatılacak bir şey varken geri
  bu yüzden asla varsayılana düşmüyor; kökte çıkışı arka plana almak native kod ister — yapılmadı.
- Klavye: geri **jestinde** klavyeyi sistem kapatıyor, dinleyici hiç çağrılmıyor (doğru). Doğrudan
  `KEYCODE_BACK` (`adb shell input keyevent 4`) klavyeyi atlayıp dinleyiciye geliyor → arama paneli
  klavyeyle birlikte kapanıyor. `Keyboard.isVisible()` ile ayırmak denendi ve **geri alındı**: 3
  turdan birinde sistem klavyesi açıkken `false` döndü (RN `keyboardDidShow` yaymadı). Tersi
  (`keyboardDidHide` kaçarsa takılı `true`) geri tuşunu kilitlerdi — paneli klavyeyle kapatmaktan
  kötü. Üç düğmeli gezinme hangi yolu izliyor, telefonda doğrulanacak (fark listesi N15).

**Tuzaklar:**

- `BackHandler` en son ekleneni önce çağırıyor ve çocuk effect'ler ebeveynden önce çalışıyor —
  paneller ayrı ayrı dinlerse sıra montaj zamanlamasına kalır. Ekran başına **tek** dinleyici.
- React Navigation'ın kendi dinleyicisi (`NavigationContainer`) geri gidecek ekran yoksa `false`
  döndürüp sıradakine bırakıyor; ana ekranın dinleyicisi ondan önce kaydolsa da çalışıyor.
- Dinleyiciyi `useFocusEffect` ile bağla: ana ekranın üstünde form sayfası açıkken ana ekran odakta
  değil, geri o sayfayı kapatmaya devam etsin.
- Emülatörde geri jestini `adb shell input swipe 2 1200 600 1200 250` taklit ediyor;
  `input keyevent 4` klavye açıkken farklı davranıyor (yukarıda). Doğrularken Fast Refresh
  değişikliği her zaman uygulamayabiliyor — şüphede uygulamayı kapatıp yeniden aç.

**iOS kontrolü (simülatör, 2026-09-26):** sürüş ekranında soldan kenar kaydırması ekrandan
çıkarmıyor — jesti harita alıyor; S2'nin iOS karşılığı yok. Yol Tarifi ✕ (artık `onClose`)
rotayı silip ana ekrana dönüyor.

## 2026-09-26 — Android harita pinleri (Faz 2a, alt iş C) (Selim)

Fark listesi S5 (istasyon pinleri ikonsuz, seçili balon kesik, küme/il balonları yarım daire) ve
N5 (rota süre etiketleri ilk çizimde yazısız). Kullanıcı kısıtı: pinler iOS'taki gibi görünsün —
görünüme dokunulmadı, yalnız bitmap'in **ne zaman** alındığı değişti.

**Kök neden:** `react-native-maps` (1.27, yeni mimari) Android'de özel pini, görünümün ilk alt
öğesi yerleştiği anda (`MarkerManager.addView` → `onLayoutChange` → `MapMarker.update(w, h)`)
bitmap'e çeviriyor — yerleşim geçişinin ORTASINDA; daire, şimşek glifi, uç ve etiket metni henüz
yerleşmemiş. `tracksViewChanges={false}` ile başlayan pin bir daha çizilmiyor. Kanıt: yalnız
istasyon pininde geçici `tracksViewChanges={true}` → pin ikonuyla, seçili balon ucu ve etiketiyle
eksiksiz çizildi. iOS'ta bitmap başka yoldan alınıyor, sorun yok. (`4a944b5`'in ikon fontu
beklemesi gerekli ama Android'e yetmiyordu.)

**Çözüm:** `HaritaPini` (`src/components/HaritaPini.tsx`) — `Marker`'ı sarar; `tracksViewChanges`
değerini `useIlkCizimIzleme` (`src/components/ilkCizimIzleme.ts`) veriyor: Android'de izleme
**açık** başlar, bir sonraki render'da (`setTimeout` 0) kapanır. Kütüphane kapanışta son bir kez
çiziyor ("Let it render one more time", `MapMarker.updateTracksViewChanges`); bu ikinci commit
ilkinin yerleşimi bittikten sonra uygulandığı için çizim tam yerleşimle oluyor — zamanlama
tahmini yok. iOS'ta izleme hiç açılmaz. Test: `tests/ilkCizimIzleme.test.ts`.

**Kural:** özel görünümlü her harita pini `HaritaPini` kullanır, `Marker` +
`tracksViewChanges={false}` değil. Görünüm değişince `key` değişmeye devam eder (yukarıdaki
"marker bitmap tuzağı" — yeni örnek, yeni ilk çizim).

**Değerlendirilen:** `Marker.redraw()` komutu — her pine ref gerekiyor ve Fabric'te komutun görünüm
yerleşmeden gidip gitmeyeceği belirsiz. Sürekli `tracksViewChanges={true}` — pahalı (performans
turu, yukarıda).

**Doğrulama (2026-09-26):** emülatörde istasyon, seçili balon, küme, rota süre etiketleri, bitiş
pini, sürüş başlangıç noktası; iOS simülatöründe aynı görünümler yan yana — aynı. Ülke ölçeğindeki
il balonları emülatörde iki parmakla uzaklaştırılamadığı için gözle görülmedi (aynı
`ClusterMarker` + `HaritaPini` yolu); telefonda bakılacak.

## 2026-09-27 — Android yaklaşık konum ve izinler (Faz 2a, alt iş D) (Selim)

Fark listesi S6 (yaklaşık konumda yanlış mesafe, sürüş hassas konum istemeden başlıyor), N11
(`allowBackup`), izin engelleme, S8 (e-posta yedeği), N13'ün metin kısmı. Sınırlı kapsamlı iş:
tasarım sohbette onaylandı, spec/plan dosyası yok. Mirza'nın katmanı → Sahiplik'te istisna.

| Konu               | Karar                                                                                                                                                                                    |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kapsam             | **İki platform** (kullanıcı kararı): iOS'ta da "Tam Konum" kapatılabiliyor, sorun aynı. "Android işi iOS'u değiştirmez" kuralına bilinçli istisna — görünüm farkı değil, doğruluk hatası |
| Hassasiyet bilgisi | `LocationPermission.precise`: Android `accuracy === 'fine'`, iOS `accuracy !== 'reduced'`; platform bilgi vermiyorsa `true`, izin yoksa `false`                                          |
| Yükseltme          | `useLocation.requestPrecise()`: izni yeniden ister, sonunda hassas mı döner. `false` → Ayarlar'a yönlendiren uyarı (`src/screens/home/hassasKonum.ts`)                                   |
| Ana sayfa          | İzin var ama yaklaşıksa "Yakındaki İstasyonlar"ın üstünde "Yaklaşık konum açık" satırı; dokununca yükseltme                                                                              |
| Başlat             | Yaklaşıksa önce "Navigasyon için tam konum gerekli" → yükseltilirse "Sürüş güvenliği"; **tam konum olmadan sürüş başlamaz** (~1–3 km kayma "rotadan çıktın"ı sürekli tetikler)           |
| Metin              | Sistemin Türkçe adı: Android "Tam konumu kullan", iOS "Tam Konum" — uygulama da "tam konum" diyor, "hassas" değil (cihazda okundu)                                                       |
| Manifest           | `allowBackup: false`; SYSTEM_ALERT_WINDOW + READ/WRITE_EXTERNAL_STORAGE engelli; WorkManager'ın normal izinleri bilerek kalıyor                                                          |
| S8                 | Kod değişmedi: e-posta uygulaması yokken `isAvailableAsync` `false` (`<queries>` tanımlı) → adresi gösteren uyarı, çökme yok                                                             |
| "Konum kapalı"     | `servicesOffMessage()` platforma göre — Android'de iOS'un "Gizlilik ve Güvenlik → Konum Servisleri" yolu yazıyordu                                                                       |

**Ölçülen (emülatör + iOS simülatörü, 2026-09-27):**

- Android'de `canAskAgain` **yaklaşık** izne göre hesaplanıyor (`expo-location`
  `getForegroundPermissionsAsync` COARSE'un cevabını döndürüyor): kullanıcı "hassasa yükselt"
  penceresini iki kez reddedince izin `USER_FIXED` oluyor, pencere bir daha açılmıyor, ama
  `canAskAgain` `true` kalıyor. Bu yüzden önceden sorulamıyor — önce istenir, sonuç hâlâ
  yaklaşıksa Ayarlar.
- iOS'ta uygulama içinden yükseltme yok (`expo-location` `requestTemporaryFullAccuracy`
  sunmuyor); `requestPrecise` pencere açmadan `false` döner, doğrudan Ayarlar uyarısı.
- Ayarlar'dan dönünce `useLocation`'ın `AppState` yeniden okuması `precise`'ı güncelliyor, satır
  kendiliğinden kalkıyor (iki platformda görüldü). Liste mesafeleri `useLiveLocation` kısması
  yüzünden birkaç saniye sonra düzeliyor.
- Debug manifest'te SYSTEM_ALERT_WINDOW **görünür**: Expo şablonunun `src/debug/AndroidManifest.xml`'i
  geliştirici menüsü için ekliyor ve debug kaynak kümesi ana manifest'in `tools:node="remove"`'unu
  eziyor. Release manifest'te yok (`processReleaseManifest` ile doğrulandı) — doğrulamayı release'te yap.

**Tuzaklar:**

- `src/services/location.ts` artık `react-native`'den `Platform` alıyor; `@/services` barrel'ı onu
  yüklediği için `tests/setup.ts` `react-native`'i genel olarak `{ Platform: { OS: 'ios' } }` ile
  taklit ediyor. Daha zengin taklit gereken test dosyası kendi `vi.mock('react-native', …)`'ını kurar
  (ezer).
- Emülatörde yaklaşık konuma düşmek: `adb shell pm revoke com.eroutes.app
android.permission.ACCESS_FINE_LOCATION` (uygulamayı kapatır). İki kez reddedilen yükseltmeyi
  sıfırlamak: `adb shell pm clear-permission-flags com.eroutes.app
android.permission.ACCESS_FINE_LOCATION user-fixed`.
- iOS simülatöründe "Tam Konum" anahtarı dokunmayla değişmedi, sürüklemeyle değişti.

**Kapsam dışı:** N13'ün asıl kısmı (iç mekânda Google Konum Doğruluğu kapalıyken konum gelmemesi,
`enableNetworkProviderAsync`) — telefon gerekiyor. NavScreen içinde ikinci bir hassasiyet kontrolü
yok; sürüşe tek giriş "Başlat".

## 2026-09-27 — Android sürüş ekranı kenarları (fark listesi S3, N4) (Selim)

Sınırlı kapsamlı iş: tasarım sohbette onaylandı, spec/plan dosyası yok.

| Konu              | Karar                                                                                                                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alt kapsül (S3)   | `collapsedBottomGap` → `sayfaAltBoslugu(inset, os)`: Android'de `inset + spacing.sm` (kapsül gezinme çubuğunun tamamen üstünde), iOS'ta `inset − 6` aynen. **Tek kural**, eşik yok — hareketli gezinmede de |
| Yerel pusula (N4) | Sürüş ekranında `showsCompass={false}` (ana ekran zaten gizliyordu). Takip modunda işlevsiz; `mapPadding.top` ile indirmek geri düğmesi/manevra şeridiyle çakışıyor ya da kamerayı kaydırıyor               |

**Ölçülen (emülatör, 2026-09-27):** 3 tuşlu gezinmede çubuk 48dp ve opak (Android'in kontrast
perdesi); iOS formülü sürüşün kapalı kartını çubuğun 6dp içine sokuyordu — "Bitir"in altı ve kartın
alt köşeleri kesikti. Hareketli gezinmede jest alanı 24dp. Değişiklikten sonra kapsül iki modda da
çubuğun üstünde ~8dp boşlukla duruyor (hareketli gezinmede eskisinden ~14dp yukarıda); ana ekranın
kapalı basamağı, harita dolgusu ve Google logosu aynı formülden geldiği için birlikte kaydı.

**Tuzaklar:**

- Gezinme modunu uygulama açıkken değiştirince (`adb shell cmd overlay enable-exclusive --category
com.android.internal.systemui.navbar.threebutton` / `…gestural`) açık ekran yeni alt boşluğu
  hemen almayabiliyor ve gezinme tuşları bir süre soluk görünüyor — ekranı yeniden açıp bak.
- Google'ın iOS pusulası yalnız harita dönünce çıkıyor; simülatörde yön olmadığı için sürüş
  ekranında hiç görünmez. iOS'taki yerini gerçek cihazda gör.
- Sürüş ekranının gece hâli 3 tuşlu gezinmede denenmedi (gündüz ölçüldü; fark listesi S10).

## 2026-09-27 — Android yayın imzası (Faz 3 derleme hazırlığı) (Selim, Mirza'nın maddesi)

Yol haritası Faz 3'teki Mirza "yapılandırma" maddelerinin kod kısmı; anahtarın kendisi Mirza'da. Devir:
[`docs/mirza-devir-notu-2026-09-27.md`](docs/mirza-devir-notu-2026-09-27.md).

| Konu          | Karar                                                                                                                                                                                                                      |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `versionCode` | `app.config.ts` → `android.versionCode: 1`; her Play yüklemesinden önce elle artırılır, iOS `buildNumber`'dan bağımsız                                                                                                     |
| İmza          | `plugins/withAndroidReleaseSigning.js` (`plugins` dizisinde yerel yol): `signingConfigs.release`, değerler `~/.gradle/gradle.properties` → `EROUTE_UPLOAD_STORE_FILE`, `…_STORE_PASSWORD`, `…_KEY_ALIAS`, `…_KEY_PASSWORD` |
| Yedek         | `EROUTE_UPLOAD_STORE_FILE` yoksa release **debug** imzalı (bugünkü davranış) — keystore'u olmayan makinede `--variant release` bozulmaz                                                                                    |
| Şablon        | Dönüşüm saf (`imzaEkle`), iki kez uygulanınca değiştirmez; beklenen satırlar yoksa prebuild **hata verir** (sessizce debug imzalı paket üretmek yerine)                                                                    |
| Paket         | `npm run android:aab` → `expo prebuild --clean` + `./gradlew bundleRelease` → `android/app/build/outputs/bundle/release/app-release.aab`                                                                                   |

**Doğrulama (2026-09-27, `android-surumu` worktree'si):**

- Anahtarsız `npm run android:aab`: 6 dk 15 sn, 67 MB `.aab`; `jarsigner` → `CN=Android Debug`.
- Tek kullanımlık test keystore'u (scratchpad, rastgele şifre, `ORG_GRADLE_PROJECT_*` ortam
  değişkenleriyle — `~/.gradle`'a ve repoya girmedi): `jarsigner` → `CN=E-Route Test Upload (gecici)`.
  Anahtar, şifresi ve bu `.aab` sonra silindi.

**Tuzaklar:**

- Yüklemeden önce **her zaman** `jarsigner -verify -verbose -certs …/app-release.aab`: sahibi "Android
  Debug" ise `gradle.properties` okunmamış demektir — Play reddeder.
- `EROUTE_UPLOAD_STORE_FILE` **mutlak yol** olmalı (`file()` göreli yolu `android/app/`'e göre çözer, `~`
  açılmaz).
- Gradle, `ORG_GRADLE_PROJECT_<AD>` ortam değişkenlerini de proje özelliği sayar — CI'da ya da tek
  seferlik denemede `gradle.properties`'e yazmadan kullanılabilir.
- `bundleRelease` sırasında "NODE_ENV environment variable is required" uyarısı çıkıyor; yalnız hangi
  `.env*` dosyalarının okunacağını etkiliyor (`.env` okunuyor), zararsız.
- `npm run android:aab` `--clean` ile `android/`'i siler: ardından geliştirme için `npm run android` tam
  yerel derleme yapar.
- Eklenti `plugins` dizisinde yerel yol olarak bağlı (`'./plugins/withAndroidReleaseSigning'`), diğer iki
  eklenti gibi sarmalanmadı: sarmalamak `app.config.ts`'in tamamını yeniden girintiliyordu (ortak dosyada
  gürültülü fark).

## 2026-09-27 — N16 araştırması: açılışta istasyon gecikmesi yeniden üretilemedi (Selim, Mirza'nın maddesi)

Fark listesi N16: "taze açılışta istasyon pinleri ve Yakındaki İstasyonlar 30–50 sn gelmiyor, haritayı
kaydırınca geliyor" (2026-09-26, emülatör + iOS simülatörü). **Kod değişikliği yok** — yalnız ölçüm.

**Yöntem:** zincirin her halkasına geçici zaman damgalı log (commit'lenmedi): oturum → son bilinen
konum → `useLiveLocation` → `ensureProvince` → `getDoc(provinceStations/{il})` → (varsa) canlı TomTom
yedeği; harita tarafında `useMapStations`'ın il listesi. Loglar Metro terminaline düşüyor (logcat'e
değil).

**Ölçülen (2026-09-27):**

| Senaryo                                         | Açılış |          Liste (açılıştan) | Not                                                 |
| ----------------------------------------------- | -----: | -------------------------: | --------------------------------------------------- |
| Emülatör, ardışık soğuk açılış (dev)            |      6 | 3–4 sn; **bir kez 26 sn**² | Metro paketi önbellekte                             |
| Emülatör, anlık görüntüsüz soğuk açılış         |      1 |                      16 sn | son bilinen konum **yok**; ilk GPS sabiti ~5 sn     |
| Emülatör, 2,5 dk kapalı bekleyip açılış (6 tur) |      6 |                   10–15 sn | ~6–7 sn JS başlangıcı (dev paketi) + ~3 sn uygulama |
| iOS simülatörü, soğuk açılış                    |      4 |                    < 1 sn¹ | konum anında                                        |

¹ JS başladıktan sonra. ² Ölçüm loglarından ÖNCEKİ ilk deneme, emülatör ~10 dk boştayken; o açılışın
zaman çizelgesi yok — açıklanamamış tek yavaş vaka. **Firestore:** 25 okuma, **0 hata**, canlı TomTom yedeğine **hiç** düşülmedi;
Android medyan 0,94 sn (en fazla 3,5 sn), iOS medyan 0,28 sn. Pin tarafı depoya doğru abone —
veri gelince harita hareket etmeden yeniden hesaplanıyor (`useMapStations` → `provinces`).

**Kalan açıklamalar (kanıtı yok, sırayla):**

1. **Geliştirme ortamı:** 2026-09-26'daki tek diğer anormallik ("alt sayfa hiç çizilmedi") dev
   client'ın Metro'ya bağlanamadığı açılışla birlikteydi. Release'te hiç görülmedi.
2. **İlk GPS sabitinin gecikmesi:** son bilinen konum yoksa liste ve ilk odaklanma canlı sabiti
   bekliyor. Android'de N1 düzeltmesinden sonra sürekli dinleme yalnız GPS → gerçek telefonda iç
   mekânda uzayabilir (N13 ile aynı kök). Beklerken ekranda "konum bekleniyor" gibi bir durum yok.
3. **Sessiz yedek yol:** `loadProvince` Firestore hatasını `.catch(() => null)` ile yutup canlı TomTom
   ızgarasına (9 istek) düşüyor — tetiklenirse yavaş VE sessiz. Ölçümlerde hiç tetiklenmedi.

**Yeniden görülürse:** önce Metro terminalinde "Cannot connect"/yeniden bağlanma var mı, konum ayarlı
mı (`npm run emu:tr` / `sim:tr`), son bilinen konum var mı — sonra bu kayıttaki log noktalarını geri
koyup zaman çizelgesini al.

## 2026-09-27 — N16 ardından: sessiz yedek yol uyarısı ve "Konumun bekleniyor…" (Selim)

N16 araştırmasının (yukarıda) kök nedeni bulunamadığı için iki hedefli iş; tasarım sohbette onaylandı.

| Konu                | Karar                                                                                                                                                                                               |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sessiz yedek yol    | `stationRepository.loadProvince`: Firestore okuması hata verip canlı TomTom ızgarasına düşülünce `console.warn` (il adı + Firestore kodu). Belge yoksa (taranmamış il) uyarı yok. Mirza'nın katmanı |
| `console` kullanımı | Kodda ilk `console` çağrısı — bilinçli: yakalanması gereken gerçek bir anormallik. `__DEV__` koşulu yok (Vitest'te tanımsız; release'te cihaz günlüğüne düşmesi zararsız)                           |
| Konum beklenirken   | `HomePanel`: izin var, konum yok (`konumBekleniyorMu`) → "Konumun bekleniyor…" satırı; alt yazıda konum hatası varsa o. Görünürken "Yaklaşık konum açık" satırı gizli. İki platformda               |
| Dokununca           | `location.refresh()` — "beni bul" okuması; Android'de Google Konum Doğruluğu penceresini sunabilir (N13'ün kullanıcıya açık yolu)                                                                   |

**Doğrulama (iOS simülatörü, 2026-09-27):** son bilinen konumu ve sürekli dinlemeyi geçici olarak
boşa çıkaran commit'lenmemiş düzenekle: harita Türkiye genelinde, pin/liste yok ve **"Konumun
bekleniyor…"** — N16'da tarif edilen ekran, artık açıklamalı. Satıra dokununca tek seferlik okuma
konumu getirdi, harita odaklandı, liste yüklendi, satır kalktı.

**Tuzak:** `xcrun simctl location booted clear` son bilinen konumu SİLMİYOR (CoreLocation önbelleği) —
"konum yok" durumu simülatörde bu yolla üretilemiyor.

**Gözlem (N16 için):** iOS Metro günlüğünde iki kez `@firebase/firestore: WebChannelConnection RPC
'Listen' stream … transport errored` (11:59 ve 13:41) — canlı dinleyici akışı (`getDoc` değil), ölçülen
yavaş bir yüklemeyle çakışmadı. N16 yeniden görülürse aynı anda bu uyarı var mı bakılmalı.

## 2026-09-27 — Firestore kuralları prod'a release edildi (Mirza)

`docs/mirza-devir-notu-2026-09-27.md` açık maddesi: son konsol kopyası (2026-09-17) `isNow`
değişikliğinden (`f20b05a`, 2026-09-23) önceydi — kurallar dosyası ile konsol kopyası arasında fark
vardı, prod'da güncel olup olmadığı belirsizdi.

`npx firebase-tools deploy --project e-routes --only firestore:rules` çalıştırıldı: "latest version of
firestore.rules already up to date, skipping upload... released rules firestore.rules to
cloud.firestore" — içerik zaten yüklüydü (muhtemelen önceki bir deploy'da), bu komut onu **release**
etti (aktif hale getirdi). Tarihli kopya: `docs/firebase-console-rules-2026-09-27.txt`.

**Sonuç:** prod artık `isNow` kısıtını uyguluyor. `docs/mirza-devir-notu-2026-09-27.md`'deki ilgili
madde işaretlendi.

## 2026-09-28 — Play Veri güvenliği taslağı; iOS App Privacy'de SDK eksikliği (Selim)

Taslak: [`docs/play-veri-guvenligi-2026-09-28.md`](docs/play-veri-guvenligi-2026-09-28.md) (formu Mirza doldurur).

**Karar niteliğindeki cevaplar:**

- **Konum** (yaklaşık + hassas) toplanıyor — rota başlangıcı OSRM'e, yer aramasında yakınlık TomTom'a gidiyor;
  Firestore'a yazılmıyor. İsteğe bağlı (izinsiz de kullanılabiliyor). "Geçici işleme" OSRM/TomTom istek
  günlükleri bilinmediği için **Hayır** (temkinli).
- **Google Maps SDK** beyana giriyor: cihaz kimlikleri, çökme günlükleri + teşhis, harita etkileşimi —
  **toplanıyor ve paylaşılıyor** (Google'ın kendi Play beyan rehberi). Kendi analitik/çökme SDK'mız yok.
- Firebase, TomTom, `osrm.cihatsengun.com` **hizmet sağlayıcı** → paylaşma değil. Yorum/ad diğer kullanıcılara
  görünüyor ama kullanıcının kendi başlattığı paylaşım → istisna.
- **Hesap silme web bağlantısı** gerekli, o gün yoktu (`eroute.tr/hesap-silme` 404; **30 Ekim'de yayına
  girdi**); gizlilik sözleşmesindeki uygulama içi yol V2'den önceye aitti (o da 30 Ekim'de düzeldi).

**Bulgu — iOS:** Google Maps iOS SDK'sının gizlilik manifestosu (`PrivacyInfo.xcprivacy`) Crash Data,
Performance Data, Product Interaction, Device ID, Other Data Types beyan ediyor; App Store Connect App Privacy
cevabı (2026-09-15) "Diagnostics / Usage Data / Device ID: Hayır" diyor. Apple SDK verisinin de beyanını
istiyor → bir sonraki iOS gönderiminden önce düzeltilmeli (Mirza; devir notunda).

**✅ Düzeltildi (2026-09-29, Mirza).** App Privacy canlıda 5 türden 11 türe çıkarıldı: Google Maps SDK
manifestosundan Device ID, Product Interaction, Crash Data, Performance Data, Other Data Types; ayrıca hiç
girilmemiş Search History ve araç bilgileri. App Store Connect'te build'siz yayınlandı (anında canlı).
Ayrıntı ve canlı tablo: [`docs/app-store-connect-2026-09-15.md`](docs/app-store-connect-2026-09-15.md) →
"Güncelleme 2026-09-29". Commit `3bbfeed`, `main`'de (`a9421e5`).

**Tuzak:** gizlilik/veri beyanı yazarken yalnız kendi kodumuza değil, gömülü SDK'ların beyanına da bak — Play
("SDK'ların topladığı dahil") ve Apple (gizlilik manifestoları) ikisi de sayıyor.

## 2026-09-28 — Android cila 1: form sayfaları, seçim menüsü, Glass temizliği (fark listesi N9, N14, N7) (Selim)

Sınırlı kapsamlı iş; tasarım sohbette onaylandı. Cihaz gerektirmeyen 2b maddeleri.

| Konu                       | Karar                                                                                                                                                                                                                                   |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Form sayfası tutamacı (N9) | `RootNavigator` `screenLayout` → Android'de `presentation: 'formSheet'` olan her ekrana JS tutamaç, iOS'taki gibi içeriğin **üstüne bindirilmiş** (yer kaplamıyor, düzen aynı). iOS'ta hiçbir şey çizmez                                |
| Fazla üst boşluk (N9)      | Aynı yerde sayfa içine bir `SafeAreaProvider`: bütün form sayfaları (7 ekran) `edges={['top', …]}` ile durum çubuğu kadar (~50dp) boşlukla açılıyordu                                                                                   |
| Misafir "Giriş yap" (N9)   | `AccountScreen`: satır ortalanan başlık içinde sıfır genişliğe iniyordu (emülatörde 84 px, yazı yok) → `alignSelf: 'stretch'` sarmalayıcı. Aynı yerleşim iOS'ta da geçerli (misafir iOS'ta gözle görülmedi — simülatör kayıtlı hesapta) |
| Seçim menüsü (N14)         | `Sheet`'e `closeVariant` (`'primary'` varsayılan / `'quiet'`) + `showCloseIcon`; `SecimMenusu` quiet + × yok. Filtre panelleri değişmedi                                                                                                |
| `Glass.tsx`                | Hiç doğru olmayan `Platform.OS === 'android'` yıkama koşulları kaldırıldı (Android `Glass.android.tsx`'i yüklüyor)                                                                                                                      |
| N7                         | Yeniden üretilemedi (Mountain View, soğuk açılış, 12/20/30. sn) — ipucu yalnız açılışta harita Türkiye genelindeyken, doğru                                                                                                             |

**Tuzaklar:**

- **react-native-screens 4.26'nın Android form sayfası `sheetGrabberVisible`'ı alıp hiç çizmiyor** (değer
  `Screen.isSheetGrabberVisible`'a yazılıyor, kullanılmıyor; tutamaç yalnız deneysel "gamma"
  `FormSheetContainer`'da). Android'de form sayfası tutamacı JS'in işi.
- **Android'de `SafeAreaView` boşluğu EN YAKIN `SafeAreaProvider`'ın ekrandaki konumundan hesaplıyor**
  (`SafeAreaUtils.kt` → `max(windowInsets.top - visibleRect.top, 0)`). Ekranın tepesindeki tek sağlayıcı
  yüzünden ekranın ortasında açılan bir sayfa da durum çubuğu kadar üst boşluk alıyordu. Sayfanın kendi
  sağlayıcısı bunu çözüyor; `fitToContents` sayfası (Harita modları) etkilenmedi.
- Ortalanan (`alignItems: 'center'`) bir kapsayıcıya `ListRow` koyma: metni `flex: 1` olduğu için genişliği
  sıfıra iniyor. Tam genişlik isteniyorsa `alignSelf: 'stretch'` sarmalayıcı.

**Doğrulama (2026-09-28):** emülatörde hesap sayfası (tutamaç, üst boşluk ~85dp → ~16dp, "Giriş yap veya
hesap oluştur" görünür), Tercihler, Harita modları, "Sırala" menüsü; iOS simülatöründe hesap sayfası
değişmedi (tek, sistem tutamacı; üst boşluk aynı). Yeni gözlem: fark listesi N17 (Harita modları alt atıf
yazısı jest çubuğuna biniyor, önceden de vardı).

## 2026-09-29 — Uçtan uca denetim (iOS + Android): N16 kök neden, iş bölümü (Selim)

Rapor: [`docs/uygulama-denetimi-2026-09-28.md`](docs/uygulama-denetimi-2026-09-28.md) — 13 bulgu (D1–D13), 4 iş paketi.

| Konu      | Karar                                                                                                                                                                                                                |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| İş bölümü | **Mirza:** Paket 1 (N16 + çevrimdışı) ve 2 (gece sürüşü) · **Selim:** Paket 3 (sayfa/düğme tutarlılığı, dokunma hedefi, büyük yazı) ve 4 (küçük cila). Ölçüt: veri katmanı Mirza'da; sürüş ekranı zaten ona geçmişti |
| Sahiplik  | Mirza'nın paketleri `BackButton`, `MapControlStack`, durum çipi ve `HomePanel`'e dokunuyor → her biri için `kararlar.md` → Sahiplik'e tek satır istisna yazılacak (işi yapan yazar)                                  |
| N16       | Eski sonuç ("yeniden üretilemedi", 2026-09-27) **değişti**: olası kök neden bulundu ve üretildi — il yüklemesi hata verince kendiliğinden yeniden deneme yok (D1). Düzeltme Paket 1'de                               |
| Sıra      | Paket 1 önce (P1); 2, 3, 4 paralel — dosya çakışması yok (raporda tablo)                                                                                                                                             |

**N16 neden ilk denemede yakalanmadı:** o günkü açılışlarda ağ hep sağlıklıydı; sorun ağın açılışta **geçici** bozuk olup
sonra düzelmesine bağlı. Yeniden üretmek için bilerek bozup geri açmak gerekti (uçak modu). Ders: "N kez denedim,
görmedim" ile kapatma; belirtideki koşulu (ağ, konum, saat) **bilerek** üret.

**Tuzaklar / ölçüm ipuçları:**

- Ağ kesme (Android): `adb shell cmd connectivity airplane-mode enable|disable`. Emülatörde Wi-Fi'yi kapatıp açmak DNS'i
  bozabiliyor (`ping` "unknown host"); emülatörü `-dns-server 8.8.8.8,1.1.1.1` ile başlatmak düzeltiyor.
- Dev derlemede LogBox ("Open debugger to view warnings" / Firestore hatası) alt sayfanın altını örtüp ekran
  görüntüsünü ve dokunmayı bozuyor; denetimde release derlemesi (`npx expo run:android --variant release --no-bundler`)
  ve × ile kapatma kullanıldı. Dev derlemede uygulamayı emülatör yeniden başlayınca Metro'ya bağlamayı unutma
  (`adb reverse tcp:8082 tcp:8082`), yoksa "Unable to load script".
- Büyük yazı: iOS `xcrun simctl ui booted content_size extra-extra-large` (geri: `large`) · Android
  `adb shell settings put system font_scale 1.3` (geri: `1.0`) — testten sonra geri almayı unutma.
- Dokunma hedefi ölçümü: `uiautomator dump` → tıklanabilir düğümlerin `bounds`'u ÷ 2.625 (Pixel 9). `hitSlop` düğüm
  sınırına yansımaz; görünür boyutu ölçer, etkin alan biraz büyüktür.
- Android native `Alert` düğmeleri cihaz diliyle büyük harfe çevriliyor (en-US'ta "NAVIGASYONU"); Türkçe dilli cihazda
  denenmedi.

**Denetimde yapılmayanlar** (bir sonraki tur): gerçek cihaz, küçük ekran, TalkBack/VoiceOver, Türkçe dilli Android,
kayıtlı hesapla yazma akışları.

## 2026-09-29 — Paket 1: N16 kök neden düzeltmesi + çevrimdışı durumlar (Mirza)

Yukarıdaki denetimin D1/D2 bulgularının düzeltmesi (`uygulama-denetimi-2026-09-28.md` §4, Paket 1). Kök neden
doğrulandı: `ensureProvince` `error` durumuna düşünce kimse yeniden denemiyordu; `useMapStations`'ın yeniden
denemesi yalnızca `iller` (çerçevenin kestiği iller) değişince tetikleniyordu — haritayı kaydırınca düzelmesinin
nedeni buydu. `useLiveLocation` ise `ensureProvince`'ın `'error'` döndüğünü hiç kontrol etmiyordu: `getStations`
boş dizi döndürünce bunu "başarılı boş sonuç" sayıp `sonAramaRef`'i sıfırlamıyordu — bağlantı saniyeler içinde
geri gelse bile kullanıcı 300 m yürüyene ya da 2 dk geçene kadar liste boş kalıyordu.

| Dosya                                   | Değişiklik                                                                                                                                                                                                                                                                                                                                                          |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/store/stationStore.ts`             | `ensureProvince` artık `error` durumunda **tek yerde** artan aralıkla (3 → 10 → 30 sn, sonra sabit) kendiliğinden yeniden dener; `AppState` `active` olunca hata durumundaki bütün iller için bir deneme daha. Yeni: `retryErroredProvinces()` (elle "tekrar dene"), `provinceErrorMessage()`. `invalidateProvince`/`resetStationStore` zamanlayıcıları temizliyor. |
| `src/hooks/useLiveLocation.ts`          | `ensureProvince`'ın `'error'` dönüşü artık kontrol ediliyor: eşik geri alınıyor (mevcut `catch` yolundaki gibi) VE 5 sn sonra kendiliğinden bir deneme daha (`RETRY_SOON_MS`) planlanıyor. Yeni dönüş alanı: `retry()` (elle yeniden dene).                                                                                                                         |
| `src/hooks/useMapStations.ts`           | **Değiştirilmedi** — kararı: zaten `useStationStore((s) => s.provinces)` ile reaktif abone; depo arka planda başarıyla yeniden deneyince otomatik yeniden hesaplanıyor. Değişiklik gerektiren tek yer `stationStore`'du.                                                                                                                                            |
| `src/screens/home/HomeScreen.tsx`       | Hata çipi metni kısaltıldı ("İnternet yok · Tekrar dene"), `onPress: retryErroredProvinces`. Sahiplik istisnası yukarıda kayıtlı.                                                                                                                                                                                                                                   |
| `src/screens/home/MapChrome.tsx`        | `MapStatus`'a `onPress?`; verilirse çip `PressableScale` ile dokunulabilir olur (`pointerEvents` `box-none`'a döner), yoksa eskisi gibi salt-görüntü.                                                                                                                                                                                                               |
| `src/screens/home/panels/HomePanel.tsx` | "Konumun bekleniyor…" satırıyla aynı desende yeni "Bağlantı bekleniyor…" satırı — yalnız `istasyonHatasi` var VE hâlâ hiç sonuç yokken görünür, dokununca `useLiveLocation().retry()`.                                                                                                                                                                              |

**Neden iki ayrı yeniden-deneme mekanizması (depo 3/10/30 sn + `useLiveLocation` 5 sn sabit):** depo arka planda
TÜM illeri (kullanıcının bakmadığı bir il dahil) tutucu bir aralıkla dener; `useLiveLocation` yalnızca kullanıcının
BULUNDUĞU ili, hook bağlıyken daha sık dener. İkisi de aynı `ensureProvince`'i çağırdığı için `inFlight` sayesinde
çakışırlarsa tek ağ isteği atılır — fazladan istek yok.

**Neden `AppState` aboneliği `stationStore.ts`'te modül seviyesinde, `useLocation.ts`'teki gibi hook içinde/`useEffect`
temizlemeli değil:** bilinçli — amaç TEK dinleyici, bütün tüketiciler (`useMapStations`, `useLiveLocation`, ileride
başka bir hook) tekrar abone olmadan yararlansın. Depo zaten oturum boyunca yaşayan bir modül singleton'ı
(`inFlight` Map'i de aynı desende); `remove()` hiç çağrılmıyor çünkü kaldırılacağı bir an yok (repo-conventions-reviewer,
2026-09-29 — istisna, unutulmuş temizlik değil).

**Kabul ölçütü doğrulandı:** Vitest sahte zamanlayıcıyla (`stationStore.test.ts`, `hooks.test.ts`) — hata → yeniden
deneme → `ready`; `useLiveLocation` hata sonrası yeniden arıyor. Dört kapı yeşil (`/gates`). Emülatör/simülatör
senaryosu (uçak modu) bu oturumda elle koşulmadı — Selim'in denetim yordamı (`uygulama-denetimi-2026-09-28.md` §4)
ile bir sonraki turda doğrulanmalı.

## 2026-09-29 — Paket 2: Gece sürüşü (Mirza)

Yukarıdaki denetimin D3/D4/D5 bulgularının düzeltmesi (`uygulama-denetimi-2026-09-28.md` §4, Paket 2).

| Bulgu | Değişiklik                                                                                                                                                                                                                                                                                                                                                                                    |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D3    | `BackButton`/`MapControlStack`'e `koyu?: boolean` — `GlassSurface`'e geçiyor (iki platformda da zaten `koyu` desteği vardı, yalnız bu iki bileşen bağlamıyordu) + ikon rengi `koyu`ysa `colors.onInk`. `NavScreen` ikisini de `koyu={gece}` ile çağırıyor. Sahiplik istisnası yukarıda kayıtlı.                                                                                               |
| D5    | `NavScreen`'in "Navigasyonu bitir?" kutusu: `gece`yken zemin `colors.groupedBackgroundDark`, başlık `colors.onInk`. "Vazgeç" butonu gündüz `secondary` (değişmedi), gece `quiet` (marka rengi dolgu/metin) — `secondary`'nin gri dolgu + koyu metni koyu kartta neredeyse görünmezdi. "Bitir" (`destructive`, kırmızı dolgu + beyaz metin) zaten iki zeminde de okunur, değişmedi.            |
| D4    | Android gezinme çubuğu: yeni bağımlılık `expo-navigation-bar` (`npx expo install`), `app.config.ts` → eklenti `enforceContrast: false` (Expo SDK 57 belgesi: `NavigationBar.setStyle` yalnız bu kapalıyken etkili — `WebFetch` ile doğrulandı). `NavScreen`: `gece` değişince `NavigationBar.setStyle('dark' \| 'light')`, ekrandan çıkınca `'light'`e döner. Yalnız Android (`Platform.OS`). |

**D4'ün doğrulama sınırı:** Prebuild'de eklenti doğru çalıştı — üretilen `android/app/src/main/res/values/styles.xml`'de
`android:enforceNavigationBarContrast=false` + `android:navigationBarColor=transparent` göründü — ama gerçek
çalışma zamanı davranışı (3 tuşlu gezinmede çubuk gerçekten koyulaşıyor mu) bu oturumda emülatörde/cihazda
**denenmedi**. Expo belgesi Android 15 emülatöründe `setStyle`'ın bir hatadan dolayı etkisiz kalabileceğini
söylüyor — gerçek cihazda ya da başka bir API düzeyinde görsel doğrulama gerekiyor (fark listesi S10 ile birleşik
kabul edilebilir).

**Neden `NavScreen`'e dokunmak sahiplik ihlali değil:** Spec 2B Track B (2026-09-08) `NavScreen.tsx`'i zaten
Mirza'ya vermişti (yukarıda kayıtlı) — yeni istisna gerekmedi.

**Kabul ölçütü:** D3/D5 kod okumasıyla ve dört kapıyla doğrulandı (317 test). D4 yalnız prebuild seviyesinde;
gece + 3 tuşlu gezinme görsel doğrulaması bir sonraki emülatör/cihaz turunda yapılmalı.

## 2026-09-29 — Paket 3: seçici düğmeleri, uyarı büyük harfi, dokunma alanı, büyük yazı (denetim D6–D10) (Selim)

Rapor: [`docs/uygulama-denetimi-2026-09-28.md`](docs/uygulama-denetimi-2026-09-28.md). Sınırlı kapsamlı iş; tasarım sohbette
onaylandı ("× kalksın" dahil).

| Konu                   | Karar                                                                                                                                                                                               |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Seçici düğmeleri (D6)  | `Sheet`'in alttaki düğmesi HER ZAMAN düşük vurgulu metin; **sağ üst × yok**. N14'te eklenen `closeVariant`/`showCloseIcon` üç tüketici de aynı kullandığı için kaldırıldı. İki platformda           |
| Uyarı büyük harfi (D7) | `plugins/withAndroidAlertDialog.js` (`stilEkle`, saf, iki kez uygulanınca aynı, `AppTheme` yoksa hata): `alertDialogTheme` + `textAllCaps=false`. 19 `Alert.alert` tek yerden düzelir               |
| Dokunma alanı (D8)     | `DOKUNMA_MIN` (Android 48 / iOS 44) + `dokunmaPayi(boyut)` `theme`de; `HIT_SLOP_MIN` (44) yerleşim ölçüsü olarak KALDI. Hızlı bul çipleri, genel `Chip` ve `BackButton`: GERÇEK 48dp kutu (Android) |
| Büyük yazı (D10)       | `ActionTile` 2 satır · `SectionHeader` başlığı sarar · `RouteLabelMarker` ölçeklenmez · sabit yükseklikli çip ve profil harfinde `maxFontSizeMultiplier` 1.3 / 1.2                                  |
| D9                     | **Yeniden üretilemedi**: denetimdeki "Başlat kesiliyor" bulgusu ölçüm artefaktı (aşağıda)                                                                                                           |

**Tuzaklar:**

- **`hitSlop` üst öğenin sınırını aşamaz** (React Native belgesi). Emülatörde ölçüldü: hızlı bul çipi (üst öğeleri cam yüzey ve
  yatay `ScrollView`, ikisi de 36) — çipin 12 px üstüne dokunmak HİÇBİR ŞEY yapmadı; sayfa ×'i ve sürüşteki "Bitir"
  (kökte, üst öğesi geniş) — 8–10 px dışı çalıştı, 33–35 px dışı çalışmadı. Bir dokunma alanı düzeltmesi yazınca
  **işlevsel test yap**: `uiautomator` `hitSlop`'u göstermez (sınırlar görünür kutuyu verir), yalnız kutuyu büyütünce
  değişir. Test: görünür kenarın payın içine/dışına düşen noktalarına `adb shell input tap`.
- Genel `Chip`'te (filtre sayfası `ChipRow`, yol tarifi çipleri) de `hitSlop` etkisizdi (yatay `ScrollView` üst öğe); Android'de
  `PressableScale` doğrudan 48dp kutu, satırlar 12dp ferahlar — bilinçli, iOS aynen.
- Gerçek kutu için: dış `PressableScale` 48 (şeffaf, `borderRadius` pill → ripple pill'e kırpılır), içinde 36'lık görsel;
  kapsayıcının `top`'ı kutu payı kadar yukarı alınır ki görünür konum kalsın. Ripple çipten 6dp taşan hafif bir hale.
- `CircleButton` `variant="glass"` hiçbir yerde kullanılmıyor — Android cam yolu (yüzey dışarıda, dokunma alanı içeride;
  `hitSlop` orada işlemez) ölü kod, düzeltilmedi. Kullanılırsa kutuyu doğrudan büyüt.
- **Yazı boyutunu ekranlar AÇIKKEN değiştirme, sonra ekran görüntüsü alma:** `xcrun simctl ui booted content_size …`
  sonrası açık ekranlar eski ölçülerle kalıp yazı büyüyor — "Başlat" → "Başla", başlık ve çip kesilmeleri sahte çıktı
  (denetim D9). Boyutu değiştir, **uygulamayı kapatıp yeniden aç**, sonra bak.
- Android en-US cihazda `Alert` düğmeleri büyük harfliydi; plugin `styles.xml`'e yazıyor, doğrulama için **yerel derleme**
  şart (`npm run android`, ~1 dk artımlı). Metin değişikliği JS yenilemeyle görünmez.
- Erişilebilirlik boyutlarında (iOS AX-XL) ana ekran alt sayfası çok büyür; hedef standart büyük yazı (XXL) ve altı.

**Doğrulama (emülatör en-US + iOS simülatörü, 2026-09-29):** D6 seçici · D7 "Hesap gerekiyor" uyarısı "Vazgeç / Giriş yap" ·
D8 hızlı bul çipi ve filtre sayfasındaki `Chip` kutusu 48dp ve içi/dışı dokunma, geri düğmesi 47dp, sayfa × ve Bitir `hitSlop` · D10 iOS XXL'de "Haritalarda / aç" iki
satır, AX-XL'de "Yakındaki İstasyonlar" sarıyor. **Doğrulanmadı:** çip/harf `maxFontSizeMultiplier` görseli AX boyutlarında
yeniden bakılmadı; durak "+" düğmesinin (`NavScreen`, ListRow içinde kök öğe) `hitSlop`'u ölçülmedi.

## 2026-09-29 — Paket 4: küçük cila (denetim D11–D13) (Selim)

Rapor: [`docs/uygulama-denetimi-2026-09-28.md`](docs/uygulama-denetimi-2026-09-28.md). Sınırlı kapsamlı iş; D12'nin adları Selim'in
kararı ("dc/hpc/ac olsun").

| Konu                   | Karar                                                                                                                                                                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Çip adları (D12)       | Hızlı bul çipleri **DC / HPC / AC** (filtre sayfasıyla aynı kısa adlar). Ekran okuyucu adı açıklayıcı kalır (`erisimEtiketi`: "DC hızlı şarj", "HPC ultra hızlı şarj", "AC şarj"). Kategori paneli başlıkları ("Hızlı şarj (DC)" …) aynen — parantez içinde kısa ad zaten var |
| Rota çerçevesi (D11)   | `HARITA_KENARI.right` = `spacing.lg + MAP_CONTROL_WIDTH + spacing.sm`: kontrol kapsülü de payın içinde. Yalnız görsel pay; `mapPadding` aynı (çift düşme uyarısı geçerli)                                                                                                     |
| Boş sonuç (D13)        | "Sonuç yok" + tek satırlık yönlendirme ("Farklı bir yazım ya da daha kısa bir ad dene.")                                                                                                                                                                                      |
| İl seçici arama (D13)  | `SearchField` (yalnız il seçicide kullanılıyor) gölgeli beyaz cam yerine `SearchBar`'ın düz `colors.fill` dolgusu                                                                                                                                                             |
| Soket açıklaması (D13) | `CONNECTOR_INFO` açıklamaları alt yazıda başlığı tekrar etmez: "Mennekes — Avrupa AC standardı", "J1772 — tek fazlı AC", "Çoğunlukla Japon üreticiler", "Supercharger ağı". `src/types/vehicle.ts` Mirza'nın; yalnız metin, Selim yönlendirdi                                 |
| Elenen                 | "iOS Araçlarım başlığı tutamaca yapışık": Araçlarım / Araç düzenle / Hesap Ayarları'nda tutamaç–başlık aralığı aynı (~1 pt fark) → sistem sayfası düzeni, kusur değil                                                                                                         |

**Tuzaklar:**

- Kısa çip adları şeridi kısalttı: iOS'ta "İl/İlçe" artık ekrana sığıyor (önceden "İl/İ…" kırpılıyordu).
- Ekran okuyucuda "DC" tek başına anlamsız; kısa etiket koyarken `accessibilityLabel`'ı ayrı ver.
- Başka geliştirici yerel bir native modül eklediyse (`expo-navigation-bar`, Paket 2): `npm ci` + Android'de
  `npm run android` şart; eski derleme "Unable to load script" / bilinmeyen modül hatası verir. `npm run android`
  derleme sonrası Metro'yu bırakabiliyor — `npx expo start --port 8082` + `adb reverse tcp:8082 tcp:8082`.

**Doğrulama (2026-09-29):** iOS'ta çipler, il seçici (düz gri arama kutusu), yol tarifi varış bayrağı (kapsülün solunda), boş
sonuç, araç formu soket alt yazıları · Android'de çip adları ve 48dp kutular, il seçici. Android'de boş sonuç ve araç formu
soket alt yazıları ayrıca görülmedi (aynı JS; iOS'ta görüldü).

## 2026-09-29 — Emülatör doğrulaması: canlı yedekle `ready` olan il eksik veriyle kalıyordu (Mirza)

Paket 1'in emülatör doğrulamasında (Pixel 9, API 36, release APK, uçak modu) yeniden deneme ve arayüz beklendiği gibi
çalıştı — ağ dönünce 15 sn içinde, dokunmadan liste doldu — ama dolan liste **başlangıçtakinden farklıydı**:
çevrimiçi açılışta solarşarj 1,1 · TEDY 1,2 · Charge Mahal 1,3 km; uçak modundan dönünce Unigarden 1,7 · Q8 Akademi
2,0 · Eşarj 2,8 km (yakınlar ve DC yok). Sıfırdan yeniden açınca liste yine ilkine döndü, yani doğru veri Firestore'da
duruyor. Liste 35. saniyede de aynıydı: eksik veri oturum boyunca kalıyordu.

**Neden (günlük zaman çizelgesi + kod; doğrudan gözlem değil, çıkarım):** son Firestore uyarısı 15:40:28'de, ağ
15:40:33'te döndü. `loadProvince` Firestore okuması patlayınca canlı TomTom ızgarasına düşüyor (`console.warn`
sonrası); ağ o arama sürerken geldi, 3×3 seyrek arama tamamlandı, depo eksik veriyi `ready` yazdı — ve `ready` iller
oturum boyunca bir daha yüklenmiyor (`ensureProvince` erken dönüyor). `loadProvince`'un kendi yorumu bunu öngörmüştü
("canlı geldi, kısa süre sonra tekrar dene"), yapılmamıştı. Selim'in N16 notundaki "sessiz yedek yol"un ikinci yüzü.

| Dosya                                   | Değişiklik                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/services/stationRepository.ts`     | `loadProvince` yalnız canlı yedeğe **Firestore okuması patladığı için** düşünce `degraded: true` döner (belge yok = taranmamış il = normal durum, işaret yok). Yeni `loadProvinceFromCache`: yalnız Firestore, yedek yok; patlarsa fırlatır, belge yoksa `null`.                                                                                                                                                      |
| `src/store/stationStore.ts`             | `degraded` il `ready` yazılır (kullanıcı hemen veri görsün) ama arka planda aynı 3→10→30 sn geri çekilmeyle YALNIZ Firestore yeniden denenir (canlı arama tekrarlanmaz); başarınca il verisi `source: 'cache'` ile değiştirilir. Belge çıkmazsa (`null`) bırakılır. `retryErroredProvinces` (uygulama öne gelince, çip) canlı yedekli illeri de bekletmeden dener. `invalidateProvince`/`resetStationStore` temizler. |
| `src/hooks/useLiveLocation.ts`          | Liste artık arama anındaki kopyadan (`snapshot.list`) değil, hazırsa ilin **depo kaydından** türetiliyor (kayda abone); aksi halde 2 dk / 300 m'ye kadar bayat kalırdı. İl geneli süzme ayrı `useMemo` (her GPS okumasında tekrarlanmasın) ve kimliğe göre tekilleştiriyor (Firestore parçaları yalnız birleştiriyor).                                                                                                |
| `src/screens/home/panels/HomePanel.tsx` | "Bağlantı bekleniyor…" alt yazısı sabit metin — hata metni "…tekrar dene." ile birleşince iki satıra sığmayıp kesiliyordu (Paket 1 Sahiplik istisnasının kapsamında, tek metin değişikliği).                                                                                                                                                                                                                          |

**Bilinmesi gerekenler:** `ready` bir il, yükseltme başarana kadar `source: 'live'` olabilir; `ProvinceEntry.source`'u
okuyan bir yer yok (yalnız `station.source`). Yükseltme denemeleri kayıt `degraded` kaldıkça 30 sn'de bir sürer
(`scheduleRetry` ile aynı politika). "Eksik veri" durumu modül düzeyinde bir küme; arayüze gösterilmiyor — bir
"eksik veri" ipucu istenirse `ready` kaydına taşınmalı.

**Emülatörde doğrulandı (2026-09-29, Pixel 9 API 36, release APK, aynı uçak modu betiği):** hata, ağın döndüğü
an değiştirilerek yakalandı ve kontrollü karşılaştırıldı.

| Kod                  | Senaryo (uçak modu, ağ dönüşü) | +14 sn                                           | +44 sn                                                      |
| -------------------- | ------------------------------ | ------------------------------------------------ | ----------------------------------------------------------- |
| Düzeltmesiz (`main`) | 11 sn sonra                    | Unigarden 1,7 · Q8 Akademi (eksik)               | **hâlâ eksik** — oturum boyunca kalıyor                     |
| Düzeltmeli           | 11 sn sonra (3 koşu)           | 2 koşuda doğru; **1 koşuda eksik liste görüldü** | 3 koşuda da **doğru** (solarşarj 1,1 · TEDY · Charge Mahal) |
| Düzeltmeli           | 8 sn ve 16 sn sonra            | doğru                                            | doğru                                                       |

Yani düzeltmeli sürümde hata yolu gerçekten tetiklendi (bir koşuda +14 sn'de eksik liste vardı) ve arka plan yükseltmesi
listeyi kendiliğinden doğrusuyla değiştirdi. Zamanlama penceresi dar (ağ, canlı arama sürerken dönmeli): düzeltmesiz
kodda 8 zamanlamadan yalnız 11 sn'lik yakalandı. Paket 1'in "emülatörde elle koşulmadı" notu bu kayıtla giderildi.
Yan bulgu: ağ dönüşünden sonra çip/satır ilk ~12 sn içinde kalkmayabilir (geri çekilme 30 sn aşamasındaysa); dokunmadan
kendiliğinden toparlanıyor.

## 2026-09-29 — Paket 2 emülatör doğrulaması: D3, D4, D5 Android'de görüldü (Mirza)

Pixel 9, API 36 (Google Play imajı), release APK. Gece için saati değiştirmek yerine (Play imajında root yok)
emülatör konumu, şu an gecede olan Tokyo'ya taşındı — `geceMi` güneşin konumuna bakıyor, konum değişince tema
geçiyor. Rota Serdivan'da kuruldu, sürüş başlatıldı, sonra `adb emu geo fix` ile konum değiştirildi.

| Bulgu                                                         | Gündüz (Serdivan)                     | Gece (Tokyo)                                                                                |
| ------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------- |
| D3 geri / "Konumuma dön"                                      | açık cam, koyu ok (eskisi gibi)       | **koyu cam, beyaz geri oku; koyu cam, yeşil konum oku** — okunur                            |
| D5 "Navigasyonu bitir?"                                       | —                                     | **koyu kart, beyaz başlık; "Vazgeç" yeşil tonlu (`quiet`), "Bitir" kırmızı** — okunur       |
| D4 3 tuşlu gezinme (`cmd overlay enable …navbar.threebutton`) | simgeler koyu, açık haritanın üstünde | **çubuk şeffaf, simgeler beyaz**, koyu haritanın üstünde; denetimdeki açık renkli şerit yok |

D4'ün "Android 15 emülatöründe `setStyle` etkisiz kalabilir" (Expo belgesi) çekincesi API 36'da geçerli değil —
etki gözle görüldü. Yan bulgu: Selim'in D7 düzeltmesi de görüldü, "Sürüş güvenliği" uyarısının düğmeleri büyük harfe
çevrilmiyor ("Navigasyonu başlat"). Test artığı: konum Japonya'dayken "Rotadan çıktın" → yeniden hesaplama Türkiye
extract'ındaki en yakın yola yapışıp "1795 km" gösterdi; gerçek kullanımda olmayan bir durum.

**iOS simülatöründe de görüldü (2026-09-29, iPhone 17 Pro, iOS 26.5, `npm run ios` debug; gece = konumu Tokyo'ya
taşıyarak):** D3'ün asıl şikâyeti — geri okunun koyu camda görünmemesi — giderilmiş: koyu cam düğmede **beyaz geri oku**
net okunuyor, konum düğmesi koyu camda yeşil ok, durum çubuğu yazıları beyaz, alt kapsül koyu. D5 onay kutusu iOS'ta da
koyu kart / beyaz başlık / yeşil tonlu "Vazgeç" / kırmızı "Bitir". Gündüz iOS görünümü: açık cam düğmeler, koyu ok.

**Doğrulanmadı:** Paket 2'nin gündüz iOS **piksel** karşılaştırması (değişiklik öncesi derleme alınmadı; kodda gündüz
yolu aynı: `koyu` varsayılanı `false` → `GlassSurface` ve ikon rengi eskisiyle aynı props), iOS'ta gerçek ağ / gerçek
gece (yalnız konum taklidi), TalkBack/VoiceOver.

**Yan bulgu — yol tarifi panelinde "Başlat" iOS'ta ekran dibinde (2026-09-29, araştırıldı, düzeltilmedi):** iPhone 17
Pro'da, kayıtlı kullanıcı + varsayılan araç varken ("Araç: BYD Atto 2" satırı panele bir satır ekliyor) sayfa ilk
basamakta açılınca **"Başlat" düğmesi ekranın en dibinde yarı görünüyor** (ana ekran göstergesi şeridi). Oradaki
dokunuş güvenilir değil: iki denemenin birinde hiç tepki yok (alert 10+ sn beklenince de çıkmadı), diğerinde alert ancak
gecikmeyle göründü (ekran görüntüsü gecikmesi mi gerçek gecikme mi ayrılamadı). Sayfayı yukarı çekince tam görünen
"Başlat" anında çalışıyor (kontrol). **Android emülatörde** (misafir, araç satırı yok; yazı ölçeği 2,0× ile düğme sayfanın
en dibine itilerek benzer durum kuruldu): ilk dokunuşta 1 sn içinde alert açıldı — sorun yok. Kök neden doğrulanmadı;
olası: iOS alt kenar (ana ekran göstergesi) şeridinde sistem hareketi bekletmesi. Birincil eylemin orta basamakta tam
görünmesi gerekir (ör. rota kartını sabitlemek ya da orta basamağı yükseltmek) — `DirectionsPanel` Selim'in katmanı,
karar ona.

## 2026-09-29 — Sürüş çekmecesi: "Varış / Bitir" satırı capsülün ortasına alındı (Mirza, kullanıcı bildirdi)

Rota başlayınca alttaki kapalı çekmecede "Varış …/kalan süre" yazısı ve kırmızı "Bitir" düğmesi capsülün altına doğru
kaymıştı (üstte geniş boşluk). **Ölçüm:** hem Android hem iOS'ta satır capsül merkezinin ~16 dp aşağısındaydı.

**Neden:** `NavScreen` gorhom'un **varsayılan tutamacını** kullanıyor (24 dp: padding 10 + çubuk 4); oysa kapalı basamağın
bütün hesabı (`kapaliYukseklik`, `SheetBackground`, `useSheetIcerikYuksekligi`) `sheet.handleHeight` = 16 dp varsayıyor —
`MapSheet` bunu kendi 16 dp'lik özel tutamacıyla sağlıyor, `NavScreen` sağlamıyordu. 8 dp fark içeriği aşağı itiyor;
ayrıca satır, tutamacın altındaki 64 dp'nin ortasına konuyordu (camın tamamının değil): 8 dp daha.

| Değişiklik (`src/screens/NavScreen.tsx`)                                             | Etki                                                                                                                                     |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `handleStyle={{ padding: 0, height: sheet.handleHeight, justifyContent: 'center' }}` | Tutamaç 16 dp, çubuk dikeyde ortada — token gerçek oluyor; `justifyContent` şart: gorhom kabında yok, dolgusuz çubuk en üste yapışıyordu |
| `kucukIcerik` → `transform: translateY(-handleHeight/2)`                             | Satır tutamacın altındaki alanın değil camın TAMAMININ ortasında (yalnız görsel; yerleşim ve büyük basamak aynı)                         |

**Doğrulama (2026-09-29):** Android emülatör (release) ve iOS simülatör (debug): satır/"Bitir" merkezi = capsül merkezi,
tutamaç üstte düzgün boşlukta. Ölçüm ekran görüntülerinden (öncesi Android `12-surus-gunduz`). Gece görünümü ayrıca
bakılmadı (aynı yerleşim; renkler değişmedi). `NavScreen` Spec 2B Track B ile Mirza'nın — yeni Sahiplik istisnası yok.

## 2026-09-30 — Klavye kapatılamıyordu; odaklanan alan klavyenin altında kalıyordu (Mirza, kullanıcı bildirdi)

Kullanıcı telefondan bildirdi (araç ekleme formu, eski tasarım): batarya alanına dokununca iOS'un sayı klavyesi açılıyor,
**klavyeyi kapatacak hiçbir şey yok**; ayrıca "Maksimum şarj gücü" alanı klavyenin altında kalıyor. Şimdiki formda
(Apple liste dili, `ListInputRow`) aynı iki hata da vardı — simülatörde (iPhone 17 Pro, iOS 26.5) yeniden üretildi.

**Neden 1 — kapatma yolu yok:** iOS'ta `decimal-pad` / `number-pad` / `phone-pad` klavyelerinde "return/bitti" tuşu
bulunmuyor; çok satırlı `TextInput`'te (puan yorumu) return satır ekliyor. Forma dokunarak kapatma da yoktu.
**Çözüm:** ortak `src/components/KlavyeBitti.tsx` — `InputAccessoryView` ile klavyenin üstüne "Bitti" çubuğu.
`useKlavyeBitti(keyboardType, multiline)` gerekip gerekmediğine bakıyor (yalnız iOS; Android'de sayı klavyesinin onay tuşu
ve geri tuşu var) ve `Input` ile `ListInputRow` bunu kendiliğinden bağlıyor: yeni bir sayı alanı eklenince ayrıca bir şey
yapmak gerekmiyor. `RateStationScreen` kendi `TextInput`'ini kullandığı için hook'u elle çağırıyor. Form `ScrollView`'larına
`keyboardDismissMode="on-drag"` da eklendi (sürükleyince kapanır).

**Neden 2 — alan klavyenin altında:** araç formu, hesap ayarları ve puan ekranı **native `formSheet`** (bkz. navigasyon).
`KeyboardAvoidingView` (`behavior="padding"`) sayfanın alt kenarını ekranın altı sanıp klavye yüksekliğini yanlış
ölçüyor; odaklanan alan hiç kaymıyordu. **Çözüm:** iOS'ta `ScrollView` `automaticallyAdjustKeyboardInsets` (native, klavye
çerçevesini ScrollView'ın pencere konumuna göre hesaplar); `KeyboardAvoidingView` yalnız Android'de (`behavior="height"`)
kaldı. Tam ekran `AuthLayout` (giriş/kayıt) formSheet değil, oradaki `padding` doğru — dokunulmadı.

**Küçük ek:** Hesap Ayarları'nda "Hesabı sil" şifre alanı boşken klavyenin "bitti" tuşu kırmızı "Şifreni gir." hatası
gösteriyordu (klavyeyi kapatmak isteyen kullanıcıya hata). Boşken artık yalnız kapatıyor; doluysa yine onay penceresi açılıyor.

**Doğrulama (iOS simülatör, debug + Metro):** araç formu elle giriş — batarya alanında "Bitti" çubuğu görünüyor, dokununca
klavye kapanıyor; "En yüksek güç" alanı önceden klavyenin altındaydı, şimdi çubuğun üstüne kayıyor. Puan ver yorum alanında
"Bitti" çıkıyor ve kapatıyor. Hesap Ayarları en alttaki şifre alanı klavyenin üstüne kayıyor. Gezilen ve sorun bulunmayan
ekranlar: Araçlarım, Tercihler, Filtreler, Harita Modları, arama paneli (yer/istasyon), İl seç, istasyon detayı.
**Gezilmeyenler:** Giriş/Kayıt (oturum kapatılırsa simülatördeki hesaba geri girilemiyor), Android (bu değişiklik iOS-özel;
Android tarafı `Platform.OS` ile aynen eski davranışta). Gerçek cihazda (iPhone 13) Release derlemesi henüz yenilenmedi.

## 2026-09-30 — Yol tarifinde durakları sıralama: sürükle-bırak (Mirza, kullanıcı istedi)

Yol Tarifi panelinde duraklar yalnız eklenip kaldırılabiliyordu; sıralarını kullanıcı değiştiremiyordu (duraklar
eklendikleri sırayla uğranıyordu). **Yapılan:** Google/Apple Haritalar gibi her durak satırının sağında **sürükleme tutamacı**
(≡) + kaldır (−); tutamaçtan sürükleyip başka sıraya bırakınca satır yerine girer, aradakiler birer kayar, rota yeniden
hesaplanır. İlk sürüm yukarı/aşağı **ok düğmeleriydi**; kullanıcı Google Haritalar'daki gibi sürükle-bırak istedi, aynı gün
değiştirildi (ok düğmeleri kaldırıldı).

**Model — duraklar + varış tek zincir:** `[...duraklar, varış]`, zincirin sonu HER ZAMAN varış. En alta bırakılan durak varış
olur, varış yukarı çıkarsa üstündeki durak varış olur. Başlangıç zincirin dışında — onu takas (`swap`) değiştiriyor. Saf mantık
`src/utils/routeOrder.ts` (`reorderRouteChain`) ve `src/utils/reorder.ts` (`moveItem`, `uniqueKeys`), `tests/routeOrder.test.ts`;
planlayıcıda `moveWaypoint(from, to)` durum + `destinationIdRef` günceller ve rotayı yeniden hesaplar (`useRoutes`'un kuşak
sayacı art arda bırakmalardaki geç cevabı zaten eliyor). Sıralanacak bir şey yoksa (varış yok ya da tek nokta) tutamaç çıkmıyor.

**Nasıl yapıldı (`src/components/SortableRows.tsx`):** hazır kütüphane eklenmedi (`FlatList` ister, çekmecenin kaydırmasıyla
çakışır, Reanimated 4 uyumu belirsiz; sürüm matrisini bozma riski — CLAUDE.md). Satırlar `position: absolute` ve yerleri tek bir
paylaşılan değerden (`order` = anahtarların görsel sırası) geliyor; RNGH `Gesture.Pan` yalnız **tutamaçta**. Sürüklerken `order`
UI iş parçacığında anında güncelleniyor, diğer satırlar `withTiming` ile kayıyor; bırakınca satır yerine oturuyor ve JS'e yalnız
`onMove(from, to)` gidiyor. **Neden mutlak konum:** satırlar akışta olsaydı, bırakma anında React sırası değişirken eski dönüşümler
sürdüğü için bir kare çift kayma (sıçrama) olurdu; mutlak konumda JS sırası görüntüyü etkilemiyor. Satır yüksekliği ölçülüyor
(en büyük satır; büyük yazı boyutunda taşmasın). Aynı yer hem durak hem varış seçilirse anahtarlar `#2` ile ayrılıyor.
Çekmece tutamaçtaki sürüklemeyle **oynamıyor** (RNGH, iç içe detector'da içtekini önce çalıştırıyor; simülatörde doğrulandı).
**Tutamaç satırın İÇİNDE değil, üstüne binen kardeş katman** (`handleInset`): varış satırı dokunulabilir (`ListRow.onPress` →
varış araması); tutamağa dokunuş satıra sızıp aramayı açıyordu ve `accessible` üst öğe VoiceOver'ı tutamaktan alıyordu.
Satırın `trailing`'inde tutamaç genişliği kadar BOŞ yer bırakmak çağıranın işi (`TUTAMAC_GENISLIGI`). Erişilebilirlik: tutamaçta
VoiceOver özel eylemleri "Yukarı taşı / Aşağı taşı".
**İnceleme bulguları (düzeltildi):** hareket mantığı `onFinalize` yerine `onEnd`'de (tutamağa basıp bırakmak bırakma animasyonunu ve
`onMove`'u ikinci kez tetikliyordu); ikinci bir satırın aynı anda sürüklenmesi `onStart`/`onUpdate`'te engelleniyor; sürüklenen satır
silinirse `draggingKey` takılı kalmıyor (yoksa sıra bir daha senkronlanmazdı); `maxPointers(1)`.

**Yan düzeltme — `swap` durakları ters çeviriyor:** A→1→2→B takas edilince B→2→1→A olmalı; eskiden sıra korunuyordu
(B→1→2→A), rota zikzak çiziyordu.

**Doğrulama (iOS simülatör, debug + gerçek dokunuş yolu `touch_path`):** Konumunuz → Kocaeli → Trugo → solarşarj (varış):
Kocaeli'yi Trugo'nun altına sürükleyince sıra Trugo, Kocaeli oldu; solarşarj'ı en üste sürükleyince o durak, Kocaeli varış oldu
(− düğmesi varıştan kalktı); rota her seferinde yeniden hesaplandı, çekmece yerinde kaldı; bir durağı kaldırınca satırlar
toparlandı; takas duraklarla birlikte çalıştı. Varış satırının tutamağına dokunmak arama AÇMIYOR, başlığına dokunmak açıyor (simülatörde denendi). **Görülmeyenler:** sürükleme SIRASINDAKİ ara kareler (araç yalnız bırakma sonrası kare
alıyor: kaldırılmış satır görünümü/haptik kontrol edilmedi). **Gerçek iPhone (2026-09-30):** kullanıcı denedi, sürükle-bırak
çalışıyor. **Android emülatör (Pixel_9_API_36, release, 2026-09-30):** Konumunuz → Trugo → Oncharge → solarşarj: Trugo'yu Oncharge'ın
altına sürükleyince sıra Oncharge, Trugo oldu (rota 5,7 → 5,9 km); varışı (solarşarj) en üste sürükleyince o ilk durak, Trugo varış oldu
(− düğmesi kalktı, rota 4,6 km); çekmece yerinde kaldı; varış satırının tutamağına dokunmak arama açmadı, başlığına dokunmak açtı;
logcat'te çökme/`ReactNativeJS` hatası yok. Test aracı `adb input swipe` (tek düz hareket): ara kareler ve sürükleme hissi Android'de de
gözle görülmedi. Bilinen emülatör tuhaflığı: `adb shell input text` bu uygulamanın arama alanına yazı iletmiyor (alan boş kalıyor);
tuşlara `input tap` ile basmak çalışıyor — hata uygulamada değil, Gboard/`input text` etkileşimi.
**Cila (aynı gün, sürükleme SIRASINDAKİ kare ilk kez görüldü):** sürüklenen satır gri-mavi çıkıyor ve kartın kenarına yapışıktı.
`ListSection` kartı `overflow: hidden` olduğu için **gölge ve büyütme kırpılır**; kaldırılmış his kartın İÇİNDE veriliyor:
`surfaceSunken` zemin, `radius.md` köşe, `marginHorizontal` 0→`spacing.xs` (120 ms `withTiming`, bırakınca geri). Tutamağın arkasında
tutulunca `brandSoft` bir daire beliriyor (32 pt, "yakaladım" geri bildirimi), tutamak ikonu `inkMuted`→`inkSoft` (kontrast).
Yol Tarifi çipleri (Araç / Rota üstü istasyonlar) rota kartlarının ALTINA alındı: orta basamakta kart ve "Başlat" artık kesilmeden görünüyor.
Görüldü: iOS simülatör, tutamak basılıyken alınan kare + bırakma sonrası kare (vurgu kalktı, rota yeniden hesaplandı).
**Bilinen sınır:** haritaya uzun basınca varışın adı ters-geocode ile birkaç yüz ms sonra geliyor; o pencerede kullanıcı o noktayı
durağa taşırsa ad "Haritada seçilen nokta" olarak kalır (geç gelen ad yalnız varışı güncelliyor). Nadir ve yalnız görünüşle ilgili.

## 2026-09-30 — Release derlemesi telefonda kasıyordu: uygulama geneli performans (Selim)

**Belirti:** Mirza'nın telefonuna alınan Release derlemesi genel olarak kasıyor;
en belirgini İstasyonlar listesini kaydırmak. Kullanıcı sorunu yalnız listeyle
sınırlamadan uygulama geneli ele almamı istedi.

**Ölçüm yöntemi:** iPhone 17 Pro simülatörü, **Release**, konum İstanbul
(Sultanahmet), filtre yok. Geçici ölçüm kodu (commit'lenmedi): panelin
render→commit süresi + JS (`requestAnimationFrame`) ve UI (`useFrameCallback`)
iş parçacığında 5 sn'lik pencerelerde >34 ms süren kare sayısı. Aynı native
derleme, önce eski JS, sonra yeni JS. Telefonda mutlak sayılar birkaç kat kötü;
oran önemli.

| Senaryo                                  | Eski                                              | Yeni                               |
| ---------------------------------------- | ------------------------------------------------- | ---------------------------------- |
| İstasyonlar paneli açılışı (2.391 satır) | render+commit **892 ms**, JS donması **1.552 ms** | **15 ms**, en uzun JS karesi 39 ms |
| Listeyi kaydırma (8 hızlı kaydırma)      | UI'da 22 + 11 uzun kare, 300 yerine 240 kare      | **0** uzun kare, 301/301           |
| Harita kaydırma (6 sürükleme)            | JS'te 307 ms, UI'da 322 ms takılma                | en uzun JS 56 ms                   |

**Kök nedenler ve düzeltmeler:**

1. **İstasyonlar listesi sanal değildi** (2026-09-23 denetiminin 7. maddesi,
   ertelenmişti). İlin bütün istasyonları `BottomSheetScrollView` + `.map()`
   ile tek seferde monte ediliyordu — İstanbul binlerce satır, her biri
   animasyonlu `Pressable` + SF Symbol. `MapSheet` sayfa hareketinde içerik
   kabının `paddingHorizontal`/`height`'ini her karede değiştirdiği için bu
   binlerce satır sürükleme sırasında her karede yeniden yerleşiyordu.
   → `BottomSheetFlatList`; kart görünümü `ListSectionItem` dilimleriyle
   (ilk/son dilim köşeleri yuvarlar). Satır `memo`. Aynısı
   `RouteStationsPanel`'de (uzun rotada koridor yüzlerce istasyon).
   Sıralama `src/utils/stationListSort.ts`'e alındı: mesafe istasyon başına
   bir kez (eskiden karşılaştırıcıda n·log n × 2 haversine).
2. **React Compiler hiç çalışmıyordu.** SDK 57'de `experiments.reactCompiler`
   varsayılan KAPALI; proje compiler lint kurallarına uyuyor ama bayrak yoktu,
   yani hiçbir bileşen otomatik memoize edilmiyordu. `react-compiler-healthcheck`:
   112/112 bileşen derleniyor, uyumsuz kütüphane yok → `app.json`'da açıldı.
   `tests/appConfig.test.ts` korur. `eslint-disable react-hooks/exhaustive-deps`
   içeren 6 yerde compiler o fonksiyonu atlar (davranış eskisi gibi).
3. **Harita çerçevesi `HomeContext` içindeydi.** Her kaydırma bitişinde bağlam
   değeri değişip bütün `useHome()` tüketicilerini — `HomeIcerik` → harita,
   sayfa, açık panel (eskiden binlerce satırlık liste dahil) — yeniden
   çiziyordu. `SheetContext`'in yorumu tam bunu önlemeyi amaçlıyordu.
   → Ayrı `HomeViewportContext` (`useHomeViewport`); abone yalnız
   `StationLayer` ve yeni `HaritaDurumu` (durum çipi, `HomeScreen` içinde).
4. **Kümeleme indeksi her kaydırmada iki kez baştan kuruluyordu.**
   `useMapStations`'ta `iller` her `region` için yeni dizi → havuz +
   supercluster indeksi aynı iller için yeniden (hook iki yerde çağrılıyor;
   Hermes'te JIT yok). → İl listesi metin anahtarla önbellekli. Test:
   `tests/hooks.test.ts` "aynı iller içinde kaydırınca … yeniden kurmaz".

**Sahiplik istisnası:** `src/hooks/useMapStations.ts` Mirza'nın katmanında;
kullanıcının "uygulama geneli" talimatıyla Selim düzeltti (tek `useMemo`
anahtarı + test). **Mirza'ya haber verilmeli.** `app.json` ortak dosya.

**Ertelenenler (ölçülmedi/riskli):**

- Sürüş (`NavScreen`) ve rota önizlemesinde rota çizgisi OSRM `overview=full`
  (İstanbul→Ankara ~5–6 bin nokta) her konum güncellemesinde geçilen/kalan
  diye bölünüp iki dizi olarak native'e yeniden gönderiliyor. Douglas-Peucker
  3 m ile yalnız ~2,5× azalıyor; asıl çözüm bölmeyi seyreltmek (ör. her
  ~20 m ilerlemede) — sürüşte görsel doğrulama gerektiriyor.
- `MapSheet`'in içerik kabında animasyonlu `paddingHorizontal` her karede
  yerleşim hesaplatıyor (tasarım kararı; sanal listeyle maliyeti küçüldü).
- `location` hâlâ `HomeContext`'te: her 10 m'de tüketiciler yeniden çiziliyor
  (compiler açıkken alt ağaçlar memo'lu, etkisi küçük).
- Android'de ölçülmedi; aynı düzeltmeler platformdan bağımsız.

## 2026-09-30 — Kapalı çekmecede başlık: büyük başlık kapsülü dolduruyordu (Mirza, kullanıcı bildirdi)

Kullanıcı ekran görüntüsüyle bildirdi: çekmece en küçük basamaktayken "Yol Tarifi" yazısı hoş durmuyor; aynı sorun "İstasyonlar" ve
diğer panellerde de var. **Ölçüm:** küçük basamak, tutamacın altında yalnız **56 pt** görünür kutu (arama satırı 44 + 12). Panel
başlığı 34 pt `largeTitle` (41 pt satır) + dikey dolgu ile bu kutuyu doldurup baskın duruyordu; **iki satıra sarılan başlıklar**
("Rota Üzerindeki İstasyonlar", ~98 pt) kapsülün dışına taşıyordu; ortalı düzende (yer/istasyon kartı) ad + alt başlık de sıkışıyordu.

**Çözüm (`src/components/SheetHeader.tsx`):** başlık **basamağa göre** değişiyor. Kapalıyken tek satırlık kompakt başlık (`large`: 22 pt
`title2`, sola yaslı; `centered`: ad, ortada, alt başlık gizli), orta/büyük basamakta eski tam başlık. Geçiş gorhom'un
`animatedIndex`'ine bağlı ve sürekli (sürüklerken de akıyor), `MapSheet`'in içerik boşluğu animasyonuyla aynı desen.

| Parça                                         | Ne yapıyor                                                                                                                                                                                                                                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sheetHeaderContext.ts` (yeni)                | `animatedIndex`'i taşıyan bağlam. `MapSheet` panelleri bununla sarıyor. Neden `SheetContext` değil: o `screens/home`'da, bileşenler ekranlardan içe aktaramaz (katman kuralı)                                                                                                              |
| Bağlam yoksa (`null`)                         | Başlık HER ZAMAN tam boy: native formSheet ekranları (Tercihler, Araçlarım, Hesap…) çekmece değil, onlara dokunulmadı                                                                                                                                                                      |
| İki başlık üst üste                           | Tam ve kompakt başlık birlikte çiziliyor, yalnız saydamlık çapraz soluyor: kompakt 0→0.25'te kayboluyor, tam 0.25→0.5'te beliriyor (bitişik pencereler; aralarda boş kare de hayalet de yok)                                                                                               |
| Satır `maxHeight`                             | Kapalıyken 56 pt'e kırpılıyor, indeks 0.1'e kadar açılıyor. Gerekçe: görünmez iki satırlık tam başlık ✕ düğmesini kapsülün dışına iterdi. 0.1'e kadar çekmece henüz ~95 pt görünür, başlığın altındaki içerik gözükmüyor: büyüme fark edilmez                                              |
| Kompakt katman SATIR düzeyinde                | Satırın üstüne sabit, 56 pt'lik kutuda ortalı. Tam başlığın kabına bağlı olsaydı satır büyürken aşağı kayardı (incelemede yakalandı)                                                                                                                                                       |
| Ekran okuyucu                                 | Kompakt başlık a11y'den gizli, `header` rolü tam başlıkta. Tam başlığın opaklığı **0'a inmiyor (0.01)**: Android alfa 0 görünümü "görünmüyor" sayıp TalkBack başlığı atlıyor. 0.01 ölçüldü: en koyu hayalet piksel 253 (zemin 255), gözle görünmüyor                                       |
| `sheet.collapsedBodyHeight = 44 + spacing.md` | **Tek kaynak.** `SheetContext.snapPoints[0]` artık bunu kullanıyor, eski özel `ARAMA_SATIRI` sabiti silindi. Kopyalanmış formül (NavScreen 2026-09-21, "Son Arananlar" 2026-09-23) tekrarlanmasın. `sheet.collapsedContentHeight` (64) NavScreen'in ayrı sayısı, yorumlarıyla ayrıştırıldı |

**Cila (aynı gün, ikinci tur) — kapalı başlık artık bilgi veriyor:** kompakt başlığın altına opsiyonel tek satır özet
(`compactSubtitle`): Yol Tarifi "14 dk · 6,6 km · Varış 14:42", İstasyonlar "218 istasyon · Sakarya (yakınım)", Rota Üzerindeki
İstasyonlar / kategori "N istasyon". Harita açıkken (çekmece kapalı) süre/mesafe/varış elde. Özetli yerleşim: başlık 20/24 + özet 15/20
= 44 pt, 56 pt kutuya sığar (ham 20/24 boyutu tema tokenı DEĞİL; `ortaBaslik` 20/25 ile aynı emsal). Kararlar:

- **`subtitle`a düşülmüyor:** yer/istasyon kartları kapalıyken yalnız adı gösterir (adres eklemek kapsülü kalabalıklaştırıyordu). Yalnız `compactSubtitle` verilenler özet gösterir.
- **Yüklenirken `''`:** başlık özetli yerleşimde kalır, özet gelince 10 pt zıplamaz (özet satırı `minHeight` 20 yer tutar). "İl seç" bir eylem etiketi, özete girmiyor.
- **`maxFontSizeMultiplier` 1.3** (Chip/QuickFindBar ile aynı): kapsül 56 pt sabit, 1.5×+ yazı içeriği tutamağa/kapsül dışına taşırırdı.
- **Ekran okuyucu:** özet kompakt katmanda a11y'den gizli; tam başlığın `accessibilityLabel`ı "başlık, özet" olarak özeti de okutuyor.
- **`DirectionsPanel` `simdi` bağımlılığı `[selected]`:** rota id'leri `route-${i}` (her hesapta `route-0`), `selected?.id` ile "Varış" saati durak/varış değişince BAYAT kalıyordu (kapalı özet bunu görünür yaptı; ölçüldü: 14:28 + 14 dk → 14:42 doğru).
- **ODbL atfı:** kapalı özet, aynı panelin rota kartlarındaki süre/mesafenin önizlemesi; "© OpenStreetMap katkıcıları · OSRM" satırı panel gövdesinde duruyor. Haritadaki `RouteLabelMarker` süre etiketleri de atıfsız; kapsülde 44 pt'lik özete atıf sığmıyor. **Açık soru (Selim/hukuk):** kapalı özete kısa atıf gerekir mi?

**Doğrulama:** iOS simülatör (iPhone 17 Pro, debug): Yol Tarifi, İstasyonlar, Rota Üzerindeki İstasyonlar (iki satırlık başlık → kapalıyken
tek satır, ✕ hizalı) ve istasyon kartı (ortalı) kapalı hâlde kompakt; orta ve büyük basamakta başlıklar eskisiyle birebir; ev çekmecesi
kapalı hâli değişmedi. Android emülatör (release): Yol Tarifi ve İstasyonlar kapalı ve büyük basamak doğru. **Görülmeyenler:**
sürükleme SIRASINDAKİ ara kareler (araç yalnız bırakma sonrası kare alıyor: 0–0.5 arası çapraz solma), kapalı basamaktan ÇEKMECE
İÇİNDEN yeni panel açma (Yer/İstasyon kartı ilk karelerde kompakt gelip büyüyebilir), TalkBack/VoiceOver okuması, çok büyük yazı
boyutu (Dynamic Type) — orada iki satırlık başlık orta basamakta `maxHeight` 400 sınırına kadar serbest.

## 2026-09-30 — Arama açılışı ve uygulama geneli ikinci performans turu (Selim, telefonda ölçüldü)

Kullanıcı arama açılırken kasma ve "klavye açıldı ama arama ekranı açılmadı"
bildirdi, uygulamanın geri kalanının da taranmasını istedi. Ölçüm: iPhone 16,
Release, geçici ölçüm kodu (commit'lenmedi) — her akış panel etiketiyle, JS ve
UI iş parçacığında 1 sn'lik pencerelerde >20/34 ms kareler + hesap süreleri.

| Akış                                  | Önce                                 | Sonra                                                             |
| ------------------------------------- | ------------------------------------ | ----------------------------------------------------------------- |
| Arama açılışı (çok il yüklü)          | JS 75 ms donma (havuz 44–57 ms)      | JS ~20 ms; UI 2–4 kare kayıp                                      |
| Aramada her tuş                       | 47–75 ms                             | hissedilmez (normalleştirme önbellekte)                           |
| Koridor taraması (yol tarifi / sürüş) | sürüş açılışında ~540 ms JS donması  | tarama 1–3 ms (2.500–3.000 istasyon); sürüş açılışı en uzun 90 ms |
| İstanbul listesi kaydırma (UI)        | 22–35 kare/sn                        | 44–55 kare/sn                                                     |
| Kategori/il değişimi                  | ~100 ms (indeks iki kez kuruluyordu) | tek kurulum                                                       |

**Düzeltmeler:**

1. `useUnifiedSearch`: istasyon havuzu yalnız istasyon aranırken kurulur —
   boş sorguyla açılışta yüklü illerin tamamını toplamak sayfa animasyonu
   başlarken JS'i kilitliyordu.
2. `unifiedSearch`: ad/operatör normalleştirmesi (`toLocaleLowerCase('tr')` +
   NFD + Unicode regex — Hermes'te pahalı) istasyon nesnesi başına bir kez,
   `WeakMap`'te.
3. `useMapStations({ statusOnly })`: ana ekranın durum çipi kümeleme indeksi
   kurmuyor; pinleri çizen `StationLayer` zaten kuruyor.
4. `koridorIzdusumcusu` (`src/utils/geo.ts`): rota segmentleri koridor payıyla
   ızgaraya; istasyon yalnız kendi hücresindeki segmentlere izdüşürülür.
   Koridor içi sonuç kaba kuvvetle birebir aynı (`tests/koridorIzdusumu.test.ts`).
5. **"Klavye açıldı ama arama açılmadı"** — `MapSheet`: gorhom'un önceki
   animasyondan gecikmiş `onChange(0)`'ı yeni "arama / büyük" hedefini
   reducer'da eziyor, `index={hedef}` prop'u da bu eski basamağı gorhom'a geri
   gönderip 2'ye giden animasyonu iptal ediyordu. Artık `index` yalnız ilk
   açılışta; programla gönderilen snap beklenirken uyuşmayan `onChange` yok
   sayılır, kullanıcı başka hedefe sürüklerse (`onAnimate`) bekleme düşer —
   `sayfaDegistiBildirimi`/`sayfaAnimasyonuBasladi` (saf, testli).
6. İstasyon listeleri `BottomSheetFlashList` (`@shopify/flash-list` 2.0.2, saf
   JS, `npx expo install`): FlatList kaydırdıkça her yeni satır için yeni yerel
   görünüm kuruyordu; simülatörde (Mac CPU) görünmüyor, telefonda UI iş
   parçacığını düşürüyordu. FlashList satırları geri dönüştürüyor.

**Sahiplik istisnası:** `src/services/unifiedSearch.ts`, `src/services/routeStations.ts`,
`src/hooks/useUnifiedSearch.ts`, `src/hooks/useMapStations.ts` Mirza'nın
katmanında; kullanıcının "uygulama geneli" talimatıyla Selim düzeltti.
**Mirza'ya haber verilmeli.** `package.json` ortak (ayrı commit).

**Kalan / ertelenen:** İstanbul listesi hızlı kaydırmada hâlâ 44–55 kare/sn
(60 değil); aday: harita arkada her karede çiziliyor (konum noktası nabzı),
satır başına SF Symbol. Hesap ekranı (formSheet) açıkken bir oturumda UI
iş parçacığı ~40 fps'e düşmüştü; son sürümde yeniden görülmedi, kaynak
belirlenemedi. İl ilk yüklenirken (İstanbul 3.316) tek seferlik ~170 ms JS.
Instruments (xctrace) cihaza `--launch` ile bağlanabiliyor, `--attach` süreç
bulamıyor; simülatörde `--launch` uygulamayı kapattı.

## 2026-10-01 — Başlık tipografisi: 34 pt kalın başlıklar ağır duruyordu (Mirza, kullanıcı bildirdi)

Kullanıcı Araçlarım ekran görüntüsüyle bildirdi: 34 pt kalın büyük başlık "modern değil, kaba" duruyor ve tutamağa
yapışık; "bu şekilde olan tüm yazıları düzenle". **Yapılan** (`src/theme/index.ts`, `SheetHeader`, `SectionHeader`, `Sheet`):

| Token / yer                                                                               | Önce                    | Sonra                                                                                   |
| ----------------------------------------------------------------------------------------- | ----------------------- | --------------------------------------------------------------------------------------- |
| `sheetTitle` (yeni): sayfa/panel başlığı (Araçlarım, Tercihler, İstasyonlar, Yol Tarifi…) | `largeTitle` 34/41, 700 | 28/34, 600 (Android 700), iOS aralık -0.4                                               |
| `sectionTitle` (yeni): bölüm başlığı ("Yakındaki İstasyonlar ›"), kapalı çekmece başlığı  | `title2` 22/28, 700     | 20/25, 600 (Android 700), iOS aralık -0.2 (`subtitle` ile aynı ölçü; rol adı için ayrı) |
| `title2`: hesap adı, avatar harfi, rota kartı süresi                                      | 700                     | 600 (Android 700)                                                                       |
| Ortalı başlık (`ortaBaslik`, yer/istasyon kartı)                                          | 700                     | 600                                                                                     |
| `Sheet.tsx` (modal seçici başlığı)                                                        | `title` 28/34, 700      | `sheetTitle` (aynı ölçü, tüm 28 pt başlıklar artık 600)                                 |
| `DuranBaslik` (native formSheet)                                                          | üst dolgu yok           | `paddingTop: spacing.md`: sistem tutamağı başlığa yapışıktı                             |

`largeTitle` (34/700) KALDI: giriş logosu (`AuthLayout`), sürüş manevra mesafesi (`ManeuverBanner`, sürüşte okunurluk), puan ortalaması
(`StationDetailContent`). Test: `tests/theme.test.ts` iki yeni tokenın boyut/ağırlığını ve Android'de aralık 0'ı sabitler.
Önceki girişteki ("Kapalı çekmecede başlık") "kompakt `large` başlık 22 pt `title2`" artık **20 pt `sectionTitle`**.

**Android'de 500 ve 600 NORMAL çiziliyor (emülatörde ölçüldü):** ilk sürümde `600` iOS'ta güzeldi ama Android'de "Yakındaki İstasyonlar"
satır metniyle aynı kalınlıkta çıkıp hiyerarşiyi siliyordu. `sans-serif` ailesi Android'de yalnız 400 ve 700'ü ayırıyor; 500 ve 600
denendi, ikisi de normal; 700 kalın. Çözüm: `theme`'de tek sabit `YARI_KALIN = Platform.select({ ios: '600', default: '700' })`, yeni
başlık stilleri (`sheetTitle`, `sectionTitle`, `title2`, `ortaBaslik`) bunu kullanıyor (`'600'` elle yazma). Test Android'de 700'ü sabitliyor.
**Mevcut `headline` (17/600) bu yüzden Android'de zaten normal çiziliyor**: önceden var olan durum, dokunulmadı.

**Doğrulama:** iOS simülatör (iPhone 17 Pro, debug): Araçlarım, Tercihler, Hesap (profil adı), İstasyonlar (açık + kapalı), ev bölüm
başlıkları. Android emülatör (release): ev bölüm başlıkları (500/600'de normal, 700'de kalın görüldü), Tercihler ve profil (Misafir) başlığı
kalın; formSheet üst boşluğu (`duranUst` 12 pt) iki platformda dengeli, N9'daki küçük üst boşluk bozulmadı. **Görülmeyenler:** Harita
Modları/Filtreler/Hesap Ayarları/Araç ekle tek tek (aynı bileşen), `Sheet.tsx` modalı, gerçek cihaz.

## 2026-10-01 — Kapalı çekmece başlığı: yazı ve ✕ kapsülün ortasına alındı (Mirza, kullanıcı bildirdi)

Kullanıcı gerçek iPhone'dan ekran görüntüsüyle bildirdi (Yol Tarifi, İstanbul → Trabzon, kapalı çekmece): "yazıları ortala, kaymalar
var". **Ölçüm** (görüntüden piksel pikseline): ✕ düğmesi kapsülün ortasındaydı ama yazı bloğu ondan ~8 pt aşağıdaydı; yazının üst
boşluğu tutamaktan 34 px, alt boşluğu 17 px, yani yazı alta kaymış duruyordu.

**Neden iki hata:** (1) Kapalıyken satır `maxHeight` ile 56 pt'e KIRPILIYOR ama `minHeight` yoktu: tek satırlık başlıkta içerik
~50 pt, satır 50 pt kalıyor, ✕ o satırda 25 pt'te ortalanıyordu; kompakt yazı katmanı ise 56 pt'lik kutuda 28 pt'te (3 pt fark +
yazı satır kutuları). (2) Gövde (56 pt) tutamağın (16 pt) ALTINDA başlıyor; gövdede ortalamak, kapsülün TAMAMININ ortasından
`handleHeight / 2` = 8 pt aşağıda ortalamak demek. Sürüş çekmecesindeki "Varış / Bitir" satırının düzeltmesi (2026-09-29) aynı nedendi.

**Düzeltme (`SheetHeader`, `CekmeceBasligi`):** satır stiline `minHeight` 56 → 0 ve `translateY` `-handleHeight/2` → 0 eklendi, ikisi de
`animatedIndex` 0 → `SINIR_KALKIS` (0.1) aralığında. Kapalıyken satır TAM 56 pt (✕ ve yazı aynı eksende) ve kapsülün tam ortasında;
0.1'den sonra eski düzen (orta/büyük basamak değişmedi).

**Doğrulama (iOS simülatör, görüntüden ölçüm):** kapsül ortası 2429 px, ✕ glifi merkezi 2429, yazı bloğu 2434 (4 px = 1,5 pt fark: üstte
başlık büyük harf boyu, altta özetin harf inişleri); yazı bloğunun üst/alt boşluğu eşit (55/55 px). Orta basamak (başlık + ✕) bozulmadı.
Hayalet (tam başlığın 0.01 opaklığı) ölçüldü: arka plandan en çok 3/255 sapma, görünmez. **Görülmeyenler:** gerçek cihazda yeni derleme,
sürüklerken ara kareler (0 → 0.1 aralığındaki kayma/yükseklik geçişi).

## 2026-10-01 — Harita kaydırma çekmeceyi etkilemiyor; harita payı yumuşak geçiyor (Selim, kullanıcı bildirdi)

**Belirti (telefon, Release):** "Haritayı kaydırınca ortalık karışıyor, çekmece
kapanıyor" + "çekmeceyi kaydırınca haritanın odağı bir anda atıyor".

**Kök neden:** İkisi de aynı zincir. (1) `onPanDrag` → `mapGesture` ana
sayfa/aramada çekmeceyi kapsüle indiriyordu (V2'den beri bilinçli, "Apple
gibi"). (2) Haritanın alt payı (`mapPadding`) basamağa bağlı; pay değişince
Google haritası görünür merkezi ANİMASYONSUZ kaydırıyor — küçük↔orta arasında
tek karede ~146 pt sıçrama (simülatörde ölçüldü: mavi nokta y 885 → 550).
Üstelik gorhom `onChange`'i animasyon BİTİNCE verdiği için sıçrama, çekmece
yerine oturduktan sonra geliyordu.

**Kararlar:**

| Konu            | Karar                                                                                                                                                                                                                                                                                                                 |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Harita kaydırma | Çekmeceyi ETKİLEMEZ (kullanıcı seçti: "yerinde kalsın"). Yalnız konum takibi kapanır. `mapGesture` eylemi reducer'dan ve testten kaldırıldı. Yukarıdaki "Açılış basamağı" notundaki "haritayı kaydırınca kapsüle iner" cümlesi artık geçerli değil.                                                                   |
| Pay geçişi      | `HomeMap` → `useYumusakPay`: alt pay hedefe `motion.duration.slow` (350 ms) içinde kübik yavaşla-hızlan-yavaşla ile kare kare gider (`yumusakAraDeger`, saf, testli). `react-native-maps`'te payı animasyonla verme yolu yok; kare başına birkaç pt'lik kayma göze sürekli hareket. "Hareketi azalt" açıksa tek adım. |
| Zamanlama       | `MapSheet.onAnimate` → `sayfaErkenBildirimi`: kullanıcı çekmeceyi bırakınca hedef basamak animasyon BAŞLARKEN reducer'a yazılır; harita çekmeceyle birlikte kayar. Programla gönderilen snap sürerken yazılmaz (reducer zaten biliyor).                                                                               |

**Doğrulama (simülatör, Release, video kare analizi 60 fps):** çekmece
bırakıldığı karede harita kaymaya başlıyor, ~300 ms'de oturuyor (528 → 490 →
459 → 425 → 403 → 389 → 386); eskiden tek kare. Pine dokununca kamera odağı
pay animasyonuyla çakışmıyor (pin görünür alanın ortasında). Harita kaydırınca
çekmece orta basamakta / kart açık kalıyor. **Telefonda henüz denenmedi.**

## 2026-10-01 — Konum tuşu: pusuladan takibe dönünce harita kuzeye dönüyor (Selim, kullanıcı bildirdi)

**Belirti:** Konum tuşu döngüsü kapalı → takip (kuzey sabit) → pusula (bakılan
yön) → takip. Pusuladan takibe dönünce harita son açıda kalıyordu; kullanıcı
elle kuzeye döndürmek zorundaydı (haritada pusula tuşu yok, `showsCompass={false}`).

**Kök neden:** Pusula modundan çıkınca `PusulaTakibi` (magnetometre aboneliği)
kapanıyor ama kameranın açısını sıfırlayan hiçbir şey yoktu; takip efekti
yalnız merkezi kaydırıyordu.

**Düzeltme:** Kamera kararı `src/screens/home/takipKamerasi.ts`'e alındı (saf,
`tests/takipKamerasi.test.ts`): `heading` → `follow` geçişinde merkezle
birlikte `heading: 0`. Diğer davranışlar aynı (takip az önce açıldıysa
dokunma; takipte yalnız merkez).

**Bilinçli sınır:** Haritayı ELLE döndürüp ardından konum tuşuna basınca
(kapalı → takip) açı korunuyor — yalnız pusula → takip geçişi kuzeye
çeviriyor. İstenirse takibe her girişte kuzeye çevrilebilir (tek satır).

**Doğrulama:** Simülatör, Release — harita iki parmakla döndürüldü, tuşa üç
kez basıldı (takip → pusula → takip): harita kuzeye döndü. Simülatörde
magnetometre yok; pusulanın döndürdüğü gerçek açıyla **telefonda denenmeli**.

## 2026-10-01 — Alttan açılan paneller: tam ekran karartma solar, opak panel kayar (Selim, kullanıcı bildirdi)

**Belirti:** Üstteki "İl/İlçe" çipine basınca panel açılırken ekranda siyah,
düz bir çizgi yukarı doğru çıkıyordu.

**Kök neden:** `src/components/Sheet.tsx` React Native `Modal`'ını
`transparent` + `animationType="slide"` ile açıyordu. Bu modda Modal'ın BÜTÜN
içeriği — karartma zemini (`colors.scrim`) dahil — aşağıdan kayar: ekranı
kaplayan yarı saydam siyah dikdörtgenin düz üst kenarı yukarı ilerler.

**İlk deneme yetmedi (aynı gün, kullanıcı videoyla gösterdi):**
`animationType="fade"` + panele kayma. İki kusur: (1) karartma tam ekran
değil, panelin ÜSTÜNDEKİ boşluğu dolduran `flex: 1` kardeşti — panelin oturacağı
dikdörtgen baştan parlak görünüyordu ("kartın geleceği yer önceden gözüküyor");
(2) `fade` paneli de solduruyor, yarı saydam panel arkadaki içerikle üst üste
biniyordu. Ders: Modal'ın kendi animasyonu karartma ile paneli AYIRAMIYOR.

**Düzeltme:** Modal `animationType="none"`; animasyonun ikisi de `Sheet`'te,
tek paylaşılan değerden (`acilis` 0→1, Reanimated):

- karartma `absoluteFill` (tam ekran), opaklığı `acilis`;
- panel OPAK, `translateY = (1 − acilis) × panel yüksekliği` (`onLayout`'la
  ölçülür); açılış `motion.duration.slow` + ease-out, kapanış
  `motion.duration.base` + ease-in;
- kapanış animasyonu bitene kadar Modal ekranda kalır (`monte` durumu), bitince
  `onClosed` çağrılır. `ProvincePicker` paneli görünmezken söktüğü için artık
  `onClosed`'ı bekliyor; `VehiclePicker` ve Android `SecimMenusu` zaten hep
  monte;
- "Hareketi azalt" açıksa kayma yok, panel yerinde belirir.

**Kapsam:** `Sheet`'i kullanan üç yer — `ProvincePicker` (İl/İlçe),
`VehiclePicker` (marka/model), Android `SecimMenusu`. Diğer yüzeylerde sorun
yok: Ayarlar/Hesap/Filtreler yerel `formSheet`, sürüşteki çıkış onayı
animasyonsuz.

**Doğrulama (simülatör, Release, video kare analizi):** açılışta karartma tüm
ekranda eşit (ara karede panelin üstü de altı da karanlık), panel 0,27 sn'de
yerine kayıyor (y 598 → 415 → 308 → 262 → 231 → 203); kapanışta tersi.
Android'de ve telefonda denenmedi.

## 2026-10-01 — Hızlı filtre çipleri (DC / HPC / AC) aç/kapa: aktif çip belli, tekrar dokununca kalkar (Selim, kullanıcı istedi)

**İstek:** Üstteki DC/HPC/AC çiplerine dokununca filtrenin aktif olduğu belli
olsun; tekrar dokununca kalktığı da anlaşılsın.

**Önce:** Çip kategori panelini açıyor ve haritayı o kategoriye süzüyordu ama
çipin görünümü hiç değişmiyordu; aktif çipe tekrar dokunmak aynı paneli
yeniden açıyordu. Filtreyi kaldırmanın tek yolu paneldeki ✕'ti.

| Konu             | Karar                                                                                                                                                                                                                                   |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Aktiflik kaynağı | Harita süzgeciyle AYNI: en üstteki panel kategori paneliyse onun kategorisi (`aktifKategori`, `HomeScreen.haritaKategorisi` ile aynı kural). Listeden bir istasyon kartı açılınca harita da süzülmüyor, çip de sönük — ikisi ayrışamaz. |
| Dokunuş          | `kategoriCipiEylemi`: aktif çipe tekrar → `pop` (filtre kalkar, önceki panele dönülür); başka çip → kategori değişir (yığın derinleşmez). Saf, `tests/sheetPanels.test.ts`.                                                             |
| Görünüm          | Aktif çip cam yerine KENDİ anlam rengiyle dolar (DC turuncu, HPC marka yeşili, AC teal — renk burada da anlam taşıyor, dekorasyon değil), ikon ve yazı beyaz. Sönükken eskisi gibi cam + renkli ikon.                                   |
| Erişilebilirlik  | Aç/kapa çipleri `accessibilityState.selected` taşıyor. İl/İlçe çipi aç/kapa değil (seçici açar), durumu duyurulmuyor.                                                                                                                   |

**Doğrulama (simülatör, Release):** DC → turuncu dolu + "Hızlı şarj (DC)"
paneli; AC → DC söner, AC teal dolar, panel "AC şarj"; AC tekrar → çip söner,
ana sayfa paneli. Android'de ve telefonda denenmedi (Android'de dolu çip düz
`View`, cam değil — görünümü emülatörde kontrol edilmeli).

## 2026-10-01 — İstasyon satırında ve kartında tür etiketleri: AC / DC / HPC (Selim, kullanıcı istedi)

**Belirti:** "HPC filtresinde hep DC'ler gözüküyor." Veri doğruydu (hepsi
150 kW+), sorun görseldi: satırdaki tek ikon yalnız akım tipini söylüyor
(turuncu şimşek = DC), HPC listesi DC listesinden ayırt edilemiyordu; hem AC
hem DC soketi olan istasyon da tek türmüş gibi görünüyordu.

| Konu             | Karar                                                                                                                                                                                                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tür hesabı       | `stationTiers` (`src/store/stationFilters.ts`): her soket TEK sınıfa düşer — AC, DC (150 kW altı ya da gücü bilinmeyen), HPC (150 kW+). Yalnız 180 kW soketi olan istasyon "HPC"; 60 + 180 kW olan "DC" ve "HPC". Sıra sabit: AC, DC, HPC. Soket bilgisi yoksa akım tipi + en yüksek güçten tek tür; o da yoksa etiket yok (uydurmuyoruz). |
| Filtreyle ilişki | Etiketlenen her tür o türün filtresinden de geçer (testte). Tersi doğru değil ve bilinçli: DC filtresi HPC'leri de gösterir (HPC de DC), yalnız "HPC" etiketli bir istasyon DC listesinde çıkabilir.                                                                                                                                       |
| Liste satırı     | `SearchResultRow`: sağ sütunda güç, altında etiketler (`TurEtiketleri`). Satır yüksekliği değişmedi. Bütün istasyon listeleri bu satırı kullanıyor (ana panel, İstasyonlar, kategori, arama).                                                                                                                                              |
| Kart başlığı     | `StationPanel`: "AC + HPC · 200 kW · operatör" (eskiden yalnız akım tipi: "DC · 200 kW").                                                                                                                                                                                                                                                  |
| Renk             | AC teal, DC turuncu, HPC marka yeşili — üstteki hızlı filtre çipleriyle aynı anlam.                                                                                                                                                                                                                                                        |
| Kapsam dışı      | Satır ikonu ve harita pini hâlâ akım tipine göre (turuncu/teal). Rota üstü istasyonlar listesi ve sürüş çekmecesi kendi satırlarını çiziyor, etiket eklenmedi.                                                                                                                                                                             |

**Sahiplik istisnası:** `src/store/stationFilters.ts` Mirza'nın katmanında;
DC soket kümesi ve HPC eşiği orada olduğu için `stationTiers` oraya,
`stationMatchesTier`'ın yanına eklendi (tek kaynak). **Mirza'ya haber verilmeli.**

**Doğrulama (simülatör, Release):** HPC listesinde ovolt "HPC", U-ŞARJ
"AC HPC"; ana panelde 22 kW'lıklar "AC", Geta Charge "DC"; U-ŞARJ kartı
"AC + HPC · 200 kW". Android'de ve telefonda denenmedi.

## 2026-10-01 — Kod incelemesi (tüm uygulama, iOS + Android): 16 düzeltme (Selim)

Dal: `selim/kod-inceleme-duzeltmeleri`. Diff değil kod tabanının tamamı
okundu; aşağıdakiler bulundu ve düzeltildi. Her biri için önce hatayı gösteren
test yazıldı (saf mantık olanlarda).

| Bulgu                                                                                                                                                                                                | Düzeltme                                                                                                                                                                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Çökme:** takas düğmesi, başlangıç "Konumunuz" ve konum yokken `coords: null` olan bir varış üretiyor, `RouteLayer` onu okurken render çöküyordu.                                                   | `useRoutePlanner.swap` konum yoksa hiçbir şey yapmıyor; `DirectionsPanel` o durumda düğmeyi gizliyor.                                                                                                                                                 |
| **İlçe süzmesi V2'de düşmüş:** seçici ilçeyi çipte gösteriyor, liste ilin tamamını veriyordu (v1 `StationsScreen`'de vardı).                                                                         | Saf `ilceyeGoreSuz` (`utils/stationListSort.ts`), `StationListPanel` kullanıyor. Karşılaştırma `normalizeSearch` ile ("Kadikoy" = "Kadıköy"); ilçesi bilinmeyen istasyon ilçe seçiliyken elenir.                                                      |
| **"Tekrar dene" ölü:** rota hatasındaki düğme `origin && destination` istiyordu; `origin === null` varsayılan durum ("Konumunuz").                                                                   | Koşul kaldırıldı.                                                                                                                                                                                                                                     |
| **Rota üstü istasyon ilerlemesi kayıyordu:** `progressMeters` 400 noktaya seyreltilmiş (daha kısa) rotada ölçülüp tam rotada kullanılıyordu — 480 km'lik virajlı rotada ~10 km (ölçüldü).            | `decimateIndices` (`utils/geo.ts`): seyreltilmiş köşelerin kümülatifi ÖZGÜN rotadan okunuyor. OSRM sapma ölçümü artık istasyonun yanından başlıyor; sürüşte istasyon yanına varmadan "önümüzdekiler" listesinden düşmüyor.                            |
| **Profil dinleyicisi hiç kurulmuyordu:** `ensureUserProfile` (transaction) çevrimdışı patlayınca `watchProfile` dönüyor, yeniden denemiyordu; `profile` oturum boyunca `null` (varsayılan araç yok). | `authStore`: 10 sn'de bir yeniden deneme (kuşak sayacı çıkışta düşürür); başarıda yalnız kendi yazdığı hata silinir.                                                                                                                                  |
| **Misafir çıkamıyordu (olası):** çıkış `deleteUser`'a bağlı; Firebase eski oturumda `auth/requires-recent-login` dönerse anonim kullanıcı yeniden doğrulayamaz.                                      | `useAuth.signOut`: bu kodda veri silindikten sonra oturum kapatılıyor (geriye boş anonim Auth kaydı kalır). Başka hatalarda davranış aynı.                                                                                                            |
| **Kamera yeni rotaya oturmuyordu:** effect `selected.id`'ye bağlıydı, kimlikler her hesapta `route-0`'dan yeniden veriliyor.                                                                         | `RouteLayer`: effect rota NESNESİNE bağlı (`useRoutes`'ta memo'lu). Süre balonunun `key`'ine süre eklendi (marker bitmap tuzağı — aynı kimlikli yeni rotada eski süre kalıyordu).                                                                     |
| **Çift "Yol Tarifi" paneli:** rota açıkken koridor istasyonu kartından "Yol tarifi" → `[home, directions, directions]`; ✕ rotayı siliyor, altta boş panel kalıyordu.                                 | `sheetReducer.replaceTop`: üstün altındaki panel aynı türdense onunla birleşir (`push`'un "aynı tür derinleştirmez" kuralının karşılığı).                                                                                                             |
| **Konum yokken rota sessizce hesaplanmıyordu:** panel rotasız, yükleme göstergesiz, hatasız kalıyor; konum gelince de denenmiyordu.                                                                  | `useRoutePlanner`: konum geldiği anda BİR kez hesaplıyor (koşul yükleme/hata/sonuç varken kapalı). Panel o sırada "Konumun henüz alınamadı — başlangıç seç" satırı gösteriyor. Durak ekle/kaldır artık isteği durum güncelleyicisinin içinde atmıyor. |
| **Manevra mesafesi iki ayrı cetvel:** adım sonları OSRM mesafelerinden, ilerleme polyline haversine'inden (olası; uzun rotada yüz metre mertebesinde).                                               | `routeMetrics`: adım sonları polyline uzunluğuna ölçekleniyor.                                                                                                                                                                                        |
| "Konumum" seçimi "Son Arananlar"a eski koordinatla yazılıyordu.                                                                                                                                      | `SearchPanel`: kaydedilmiyor.                                                                                                                                                                                                                         |
| Firestore çevrimdışı hatası (`unavailable`) "Bir şeyler ters gitti" oluyordu.                                                                                                                        | `toUserMessage`: çevrimdışı mesajı.                                                                                                                                                                                                                   |
| "Harita yapılandırılmamış" ekranı Android'de iOS anahtarını ve `npm run ios`'u söylüyordu.                                                                                                           | Platforma göre anahtar adı ve komut.                                                                                                                                                                                                                  |

**Düzeltilmedi (karar gerekiyor):** Türkiye görünümündeki il balonu sayıları
(`useMapStations`, `meta/provinceStationCounts`) etkin kategori/güç/uyumluluk
filtresini yok sayıyor — HPC çipi açıkken İstanbul yine ~2.700 gösteriyor.
Doğru sayı için önbelleğe tür bazlı sayılar yazılmalı (`province-counts`
script'i) ya da filtre açıkken sayı gizlenmeli; ikisi de ürün kararı.

**İncelemede görülen, bu turda dokunulmayan küçükler:** tanınmayan soket tipi
(`other`, ör. CCS1) `stationTiers`/`stationMatchesTier`'da AC sayılıyor;
`setDoc`/`deleteDoc` çevrimdışıyken hiç çözülmediği için puan gönderme düğmesi
dönmeye devam ediyor; `useAreaStations`, `usePlaceSearch`, `MapAppButtons` ve
`invalidateProvince` artık hiçbir yerden çağrılmıyor; sürüşte bir durağa
yaklaşırken (sıradaki adım ara `arrive`) manevra bandı boş kalıyor.

**Sahiplik istisnası:** `src/services/{routeStations,errors}.ts`,
`src/store/authStore.ts`, `src/hooks/useAuth.ts` Mirza'nın katmanında; kullanıcı
(Selim) tüm uygulamanın taranıp düzeltilmesini istedi. **Mirza'ya haber verilmeli.**

**Simülatör testinde bulunan ek hata — açılışta pinler çizilmiyordu:**
`HomeMap`'in ilk odaklanması animasyonsuz (`duration: 0`); harita ilk kez boşa
çıkmadan verilirse Google haritası yeni bölgeyi BİLDİRMİYOR, gelen tek olay
açılış çerçevesi (Türkiye geneli). Uygulama çerçeveyi o sanıp il balonu moduna
düşüyordu: sokak seviyesinde pin yok, "İstasyonları görmek için yakınlaş" çipi
var, haritayı kaydırınca düzeliyor. Geçici günlükle ölçüldü: 6 açılışın 4'ünde
(Serdivan), İstanbul'da 5'te 1. Benim değişikliklerimden bağımsız, eski bir
zamanlama yarışı — "açılışta istasyonlar gelmiyor, kaydırınca düzeliyor"
(N16) belirtisinin de olası kaynağı. Düzeltme: odaklanmadan 400 ms ve 1500 ms
sonra haritaya gerçek sınırları soruluyor (`getMapBoundaries`) ve durum
farklıysa eşitleniyor (`src/screens/home/haritaBolgesi.ts`, saf + testli).
Android'de denenmedi; eşitleme orada da zararsız.

**Doğrulama:** dört kapı temiz (typecheck, lint, format, test — 55 dosya,
398 test; 20'si bu turda eklendi). **iOS simülatörü (iPhone 17 Pro, iOS 26.5,
Debug, konum İstanbul/Levent):** ilçe süzmesi (İstanbul · Ataşehir → yalnız
Ataşehir), varış değişince kameranın yeni rotaya oturması ve süre balonunun
güncellenmesi, koridor istasyonu kartından "Yol tarifi" → tek ✕ ile kapanma,
konum izni yokken "Konumun henüz alınamadı" satırı + gizli takas düğmesi
(çökme yok), izin/konum gelince rotanın kendiliğinden hesaplanması, açılışta
bölge eşitlemesi, sürüş ekranının açılması (manevra bandı, koridor pinleri).
**Android emülatörü (Pixel 9, API 36, Debug, konum İstanbul/Levent):** aynı
akışlar denendi ve geçti — ilçe süzmesi, varış değişince kamera + süre balonu,
koridor istasyonu kartından "Yol tarifi" → tek ✕, konum izni yokken "Konumun
henüz alınamadı" satırı + gizli takas düğmesi, sürüş ekranı ve çıkış onayı.

**Android testinde bulunan ek hata — geç gelen konum rota kamerasını
eziyordu:** yol tarifi açıkken konum sonradan gelince (izin yeni verildi)
rota hesaplanıp kamera rotaya oturuyor, hemen ardından `HomeMap`'in "ilk
konuma odaklan" kilidi kamerayı kullanıcıya çekiyordu; rota ekran dışında
kalıyordu. Düzeltme: `HomeMap.focusOnFirstFix` — yol tarifi açıkken
(`planner.destination !== null`) odaklanma yapılmıyor, kilit yine tüketiliyor.
Emülatörde aynı senaryo tekrarlandı, kamera rotada kaldı; iki platformda
soğuk açılış odaklanması bozulmadı.

**Simülatörde/emülatörde denenemeyenler:** "Tekrar dene" (ağ hatası
gerekiyor), profil yeniden denemesi, misafir çıkışı, uzun rotada istasyon
ilerlemesi ve manevra ölçeklemesi — bunlar yalnız testle doğrulandı. Android'de
varış pininin başlık balonu yanındaki koridor pinini örtüyor (dokunulamıyor);
bu turda dokunulmadı. Gerçek telefonda DENENMEDİ.

## 2026-10-01 — Harita pinleri yerel bilgi balonu açmıyor (Selim, kullanıcı istedi)

**Belirti:** Yol tarifinde varış bayrağına dokununca Google haritasının kendi
bilgi balonu ("İstanbul Sabiha Gökçen Havalimanı") açılıyor, yanındaki rota
üstü istasyon pinini/kümesini örtüyor ve o pin seçilemiyordu. Android
emülatöründe bulundu; iOS simülatöründe de aynı (balon daha büyük, ekrandan
taşıyor).

**Neden:** `react-native-maps` pine `title` verilince dokunuşta bilgi balonunu
açıyor (Android'de her dokunuşta `marker.showInfoWindow()`). Başlığı yalnız
dört pin taşıyordu: `RouteLayer` ve `NavScreen`'deki başlangıç/varış işaretleri.

| Konu        | Karar                                                                                                                                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Düzeltme    | `HaritaPini` artık `title`/`description` KABUL ETMİYOR (tipten çıkarıldı) — özel görünümlü hiçbir pin yerel balon açamaz. Dört çağrıdaki başlıklar kaldırıldı.                                                    |
| Ad nerede   | Varış adı zaten Yol Tarifi panelinde. Pinin kendi etiketi gerekirse görünümün içine çizilir (`StationMarker.label` gibi), yerel balonla değil.                                                                    |
| Kapsam dışı | Android'de pine dokununca harita o pine kayıyor (`moveOnMarkerPress`, kütüphane varsayılanı) — varış bayrağına dokununca rota çerçevesi kayıyor. Eskiden de böyleydi, istasyon pinlerini de etkiler; dokunulmadı. |

**Doğrulama:** iOS simülatörü ve Android emülatörü (konum Levent, varış Sabiha
Gökçen): varış bayrağına dokununca balon açılmıyor; Android'de bayrağın
yanındaki Trugo pinine dokununca kartı açılıyor. Dört kapı temiz. Telefonda
denenmedi.

## 2026-10-01 — iOS performans: özel harita pinleri her kare bitmap'e çevriliyordu (Mirza, kullanıcı bildirdi)

Kullanıcı gerçek iPhone'da "donmalar, kasmalar var" dedi. **Önce ölçüm:** Instruments'ı gerçek cihaza bağlamak güvenilmedi
(kayıt başlamadı / iz boş; cihaz `unavailable`'a düşüyor), bu yüzden **iPhone 17 Pro simülatöründe Release derlemesi + Time
Profiler** (`xctrace record --attach <pid>`, `time-profile` tablosunu `xctrace export` ile çıkarıp elle topladım). Simülatör Mac CPU'sunda
çalıştığı için mutlak süreler telefonda birkaç kat kötü; ORAN ve neyin yediği önemli.

**Bulgu (70 sn kullanım, ana iş parçacığı 11,3 sn CPU; JS iş parçacığı yalnız 0,33 sn):** zamanın %85'i Google Haritalar çizim
döngüsünde (`GMSVectorMapView draw`), bunun yaklaşık yarısı `GMSOffscreenEntitiesHostView.newFrame` →
`UIGraphicsImageRenderer.imageWithActions`: **marker görünümlerinin her karede yeniden bitmap'e çevrilmesi**. Ben hiçbir şey
yapmazken (statik harita) bile ana iş parçacığının %93'ü bu döngüdeydi. **JS tarafı sorun değil** (Selim'in performans turları
oraya işledi); asıl yük native harita pinleriydi.

**Kök neden (kütüphane hatası, react-native-maps 1.27.2, yalnız iOS):** `HaritaPini` iOS'ta `tracksViewChanges={false}` veriyordu
ama bu değer YUTULUYOR. `AIRGoogleMapMarker.setTracksViewChanges:` değeri yalnız `_realMarker`'a yazıyor; prop marker haritaya
EKLENMEDEN önce geldiğinde `_realMarker` henüz nil. Sonra `didInsertInMap` gerçek marker'ı `_tracksViewChanges` ivar'ıyla kuruyor ve o
**varsayılan `true`**. İzleme hiç kapanmıyordu. (Android'de `setTracksViewChanges` kendi alanına yazıyor — hata yok.) Eski yorumdaki
"iOS'ta bitmap başka yoldan alınıyor ve sorun yok" (yukarıda "marker bitmap tuzağı") **yanlıştı**; bu giriş onun yerine geçer.

**Deney (aynı sahne: İstanbul Sultanahmet, aynı hareket, 28 sn, Release, ana iş parçacığı CPU):**

| Senaryo                                                    | CPU      | Harita çizimi | Marker bitmap'i |
| ---------------------------------------------------------- | -------- | ------------- | --------------- |
| Varsayılan Google pini (alt sınır)                         | 1.960 ms | 945 ms        | 9 ms            |
| Özel pin, önceki hâl                                       | 6.949 ms | 6.216 ms      | 1.909 ms        |
| Özel pin + kütüphane yaması (Podfile ile, denendi, atıldı) | 1.875 ms | 1.360 ms      | 6 ms            |
| **Özel pin + JS düzeltmesi (seçilen)**                     | 2.142 ms | 1.139 ms      | 5 ms            |

**Seçilen çözüm — yalnız JS (`useIlkCizimIzleme`):** hook artık iOS'ta da `true` başlayıp bir sonraki render'da `false`'a
dönüyor (Android'de zaten böyleydi). Kütüphane marker'ı eklediği için ikinci `false` artık `_realMarker`'a ULAŞIYOR ve izleme
kapanıyor. Ana iş parçacığı yükü **%69 düştü**, bitmap maliyeti 1,9 sn → 5 ms. Kütüphaneyi yamamak (config plugin + Podfile
`post_install`) neredeyse aynı sonucu verdi (1.875 ms) ama `node_modules` kaynağını düzenlemek, ayrı plugin, yeni test ve kütüphane
güncellemesinde kırılma riski demekti; **atıldı**. Gerekirse upstream'e (`react-native-maps`) ayrıca bildirilebilir.

**Bedeli — pin görünümü yerinde yenilenmez:** izleme kapanınca pin bitmap'i bir daha alınmaz. Pinin görüntüsünü değiştiren HER girdi
`Marker` `key`'inde olmalı (Android'de zaten böyleydi, kararlar "marker bitmap tuzağı"). İncelemede bir boşluk bulundu ve kapatıldı:
`RouteLayer`'daki süre balonu `route-${i}` kimliğiyle anahtarlanıyordu (rota her hesapta `route-0`); durak eklenip süre değişince balon
eski süreyi gösterirdi. Anahtar artık `sureBalonuAnahtari(rota, secili, enHizli)` (süre + "En hızlı" dahil; saf, testli:
`tests/sureBalonuAnahtari.test.ts`). `StationLayer`/`NavScreen` anahtarlarında `currentType` yok: bir istasyonun akımı (AC/DC)
oturum içinde değişmediği için bilinçli bırakıldı. İki platformda `tests/ilkCizimIzleme.test.ts` güncellendi (eski "iOS'ta hiç açılmaz" testi geçersizdi).

**Doğrulama:** iPhone simülatörü, Release. Pinler yeni paketle de doğru çiziliyor (etiketli istasyon pinleri, "2" kümeleri, turuncu
DC, rota süre balonları "3 dk En hızlı" / "4 dk Alternatif", varış bayrağı). Dört kapı temiz. **Görülmeyenler:** gerçek iPhone 13'te yeni
derleme (kullanıcının "kasma" şikâyetinin gerçekten geçip geçmediği — simülatörde 3,2× düşüş ölçüldü, telefonda gözle bakılmalı);
durak ekleyince balonun yenilenmesi simülatörde gözle karşılaştırılamadı (çift parmak hareketi yakınlaştırmadı, kaydırdı), yalnız
birim testle kanıtlı; Android (değişiklik yok, kod yolu zaten aynıydı).

**Kalan / sıradaki adaylar:** düzeltmeden sonra da harita çizimi baskın (1,1 sn / 28 sn); satırlarda SF Symbol ve
`_UIRenderViewImageAfterCommit` (%10) görünür. İl ilk yüklenirken ~170 ms JS (Selim'in notunda). Instruments gerçek cihaza
bağlanamadığı sürece telefon ölçümü yok; bir sonraki turda cihaz kablolu + ekran açık + `--attach` ayrıca denenebilir.

**Sahiplik notu:** `HaritaPini`, `ilkCizimIzleme`, `RouteLayer`, `NavScreen` Selim'in katmanında; kullanıcının performans isteği üzerine Mirza girdi.
Ek bulgu (inceleme): `NavScreen` küme/il pin anahtarında `count` yoktu (küme kimliği aynı kalıp sayı değişebilir; iOS'ta eskiden izleme
sürekli açık olduğu için görünmüyordu), eklendi. **Doğrulanmadı / açık:** "kasma" nedeninin gerçek iPhone'daki karşılığı (ölçüm yalnız
simülatörde); `setTimeout(0)` ile gelen ikinci `false`, ana iş parçacığı çok meşgulken Fabric tarafında ilk güncellemeyle birleşip yine yutulabilir
(inceleme okumasından, ölçülmedi) — öneri: gecikmeyi 50–100 ms yapıp yoğun kaydırmada yeniden ölçmek.

## 2026-10-05 — Yol tarifinde durak pini (Mirza, kullanıcı istedi)

Kullanıcı "durak eklediğimiz zaman eklediğimiz durak belli olsun, bir pin kullanabilirsin" dedi. Yol Tarifi haritası yalnız başlangıç
halkasını ve varış bayrağını çiziyordu; eklenen duraklar (`planner.stops`) haritada hiç işaretlenmiyordu (rota çizgisi üstünde
görünmez bir geçiş noktası). **Yapılan:** her durak için **sıra numaralı pin** (`RouteStopPin`, `RouteLayer`'da). Durak sıralanabildiği
için (2026-09-30 sürükle-bırak) numara "hangi sırayla uğranacak"ı gösteriyor; sıra değişince numaralar yer değiştiriyor.

**Tasarım kararı — koyu dolgu:** ilk deneme beyaz balon + koyu çerçeveydi; simülatörde yeşil dolu **istasyon kümesi** ("2" = iki istasyon,
`ClusterMarker`) ile karıştı (ikisi de numaralı daire). Koyu dolgulu + beyaz numara + beyaz çerçeve: varış bayrağıyla (`RouteEndPin`)
aynı rota-işareti ailesi, yeşil kümelerden ayrışıyor. Boyut 30 pt (bayrak 36 pt), ucu koordinatı gösterir (`anchor {0.5, 1}`), `zIndex` 2
(koridor istasyonları 0, varış 3). Gölge yok (bitmap'te saydam kare olarak çıkıyor, `RouteEndPin` notu).

**Anahtar (marker bitmap tuzağı):** pin bitmap'i bir kez alınır; numara görünüşü değiştirdiği için `key` = `durak:${id}:${sıra}`. Sürükleyip
sıra değişince pin yeniden kurulup numara yenileniyor — simülatörde görüldü (Charge Mahal "2" iken üste çekilince "1" oldu, TEDY "1"→"2").

**Doğrulama (iOS simülatör, Release):** iki durak eklendi (TEDY, Charge Mahal): pinler rota çizgisinin üstünde, numaralar doğru; sıra
değişince numaralar güncellendi; rota yeniden hesaplandı. **Yapılmayanlar:** `NavScreen` (sürüş ekranı) durak pinleri YOK — `params.waypoints`
orada var ama geçilen durağı gizleme/vurgulama mantığı ayrı karar; Android'de görülmedi (aynı bileşen, aynı kod yolu); gerçek cihaz.

## 2026-10-05 — Sürüş kamerası gidilecek yöne bakıyor (Mirza, kullanıcı istedi)

Kullanıcı "sürüş ekranında kamerayı gidilecek yöne doğru ayarla" dedi. **Neden gerekiyordu:** harita yönü `travelHeading`'den geliyordu: hız ≥ 1,5 m/s
ise GPS gidiş yönü, değilse **telefonun pusulası**, o da yoksa **kuzey**. Yani sürüşe başlarken araç duruyorsa (park hâlinde, kırmızı ışıkta) harita
telefonun baktığı yöne (araçta ilgisiz) ya da kuzeye dönüyordu; rotanın gittiği yöne değil. iOS simülatörde pusula ve GPS yönü olmadığı için
harita hep kuzeye bakıyordu (aynı sorun).

**Yeni kural (`useNavGuide`):**

| Aşama                                      | Kamera yönü                                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `guiding` (rotada) ve `arrived` (son 40 m) | **Rotanın önündeki 40 m'nin azimutu** (`routeHeadingAhead`, `YON_ONGORU_M`). Dururken, simülatörde, pusulasız da doğru; GPS gidiş yönünden kararlı; viraja yaklaşırken dönüşü önceden gösterir. İstisna (`guidingHeading`): araç hareket ediyorsa (≥ 1,5 m/s) ve GPS gidiş yönü rota yönüne 90°'den fazla ters ise GPS kazanır |
| `toRoute` ("Rotaya git")                   | Duruyorsak rotadaki EN YAKIN noktaya dön (`approachHeading`, `p.snapped`); ≥ 1,5 m/s hareket ediyorsak GPS gidiş yönü kazanır; hedef < 10 m ise eski davranış                                                                                                                                                                  |
| `offRoute`                                 | Eskisi gibi (`travelHeading`: GPS/pusula/kuzey). Rotadan çıkınca rota sürücünün gittiği yeri temsil etmez; yeniden hesaplama zaten başlıyor                                                                                                                                                                                    |

Ek: `bearingDegrees(a, b)` (`utils/geo`, 0 = kuzey, saat yönünde); ilk kamera `heading: 0` yerine `guide.heading` (ekran açılışında rotaya bakıyor).
`arrived` (rotanın son 40 m'si; `guiding` ancak ondan ÖNCE sürer) de rota yönünü kullanıyor: varışta kamera pusulaya/kuzeye sallanmasın (inceleme yakaladı). Rotanın SONUNA ≤ 5 m kala bakılacak yer kalmaz; son 40 m'lik kesite bakılır (rastgele sapmaz). Tek noktalı/sıfır uzunluklu rota `null` → eski
yöne düşer. **Geri dönüş koruması (`guidingHeading`):** rota kendi üstüne bindiği yerlerde (durağa gidip aynı yoldan dönmek, rotaya yakın U dönüşü) en yakın nokta yanlış kola oturabilir; harita arkada kalan yolu göstermesin diye hareketliyken ters GPS yönü kazanıyor (gerçek sürüşte olup olmadığı görülmedi). **Bilinçli ödün:** rotadayken telefonu çevirmek haritayı artık döndürmüyor (araçta telefon sabit; pusula zaten ilgisizdi).

**Doğrulama:** `tests/navGuide.test.ts` (düz, L biçimli rota: viraj öncesi/sonrası, rota sonu, aralık dışı ilerleme, bozuk rota; `approachHeading`; `guidingHeading`), `tests/bearing.test.ts` ve `tests/useNavGuide.test.ts` (hook düzeyi: rotadayken rota yönü, varışta rota yönü, ters hareket → GPS, "rotaya git" → en yakın noktaya). iOS simülatör, Release: duran konumda (rotadan 95 m uzakta) sürüş açıldı → rota başlangıç halkası **tam üstte**
(eskiden mavi konum noktasının sol-üstündeydi); konum rotaya taşınınca ("168 m sonra sağa") harita rotanın ilk kesitine dönük, sağ viraj sağda.
**Görülmeyenler:** pusula aboneliği sürüş boyunca hâlâ açık ve her ≥ 2°'lik pusula okumasında hook/NavScreen yeniden çiziliyor (rotadayken yön pusuladan gelmiyor; boşa iş, kapatmak ayrı karar); gerçek cihazda sürerken (ara karelerde yön sıçraması, dönüşlerde 40 m öngörünün hissi), Android, `animateCamera`'yla yumuşatma
(yön hâlâ her konum okumasında anlık `setCamera`; GPS 10 m aralıklı olduğu için viraj yaklaşırken ~20°'lik adımlar olabilir).

## 2026-10-05 — Android turu: yeni özellikler emülatörde denendi, iki hata bulundu (Mirza, kullanıcı istedi)

Kullanıcı "yaptıklarımızın hepsini Android'de de yap ve test et" dedi. Kodun büyük kısmı iki platformda ortak (React Native), yani iş
"Android derlemesini alıp her özelliği emülatörde (Pixel 9, API 36, Release) tek tek denemek ve Android'e özgü sorunları düzeltmek"ti.

| Özellik (bu hafta)                            | Android emülatörde                                                                                              |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Başlık tipografisi (sayfa 28 pt, bölüm 20 pt) | Doğru; Android'de ağırlık 700 (500/600 normal çiziliyordu, `YARI_KALIN`)                                        |
| Kapalı çekmece başlığı + özet                 | Yol Tarifi / İstasyonlar kapalı hâlde kompakt, ortalı (önceki tur)                                              |
| Yol Tarifi durak sürükle-bırak                | Çalışıyor: TEDY'yi Trugo'nun üstüne taşıyınca sıra, numaralar ve rota (6,1 → 6,5 km) güncellendi                |
| Durak pini (sıra numaralı)                    | Çalışıyor; sıralama değişince numaralar yer değiştiriyor. **Hata 1 (aşağıda)**                                  |
| Sürüş kamerası gidilecek yöne bakıyor         | Çalışıyor: rotanın ilk kesiti batıya, harita ilk kesit ekranda YUKARI olacak şekilde dönmüş                     |
| Klavye "Bitti" çubuğu, iOS pin performansı    | iOS'a özel (Android'de sayı klavyesinin onay tuşu var; `tracksViewChanges` Android'de zaten doğru). Dokunulmadı |

**Hata 1 — durak altındaki istasyon pini üst üste biniyordu (bu haftaki durak pininin yan etkisi):** bir istasyonu durak yapınca rota üstü
istasyon pini (turuncu/teal daire) numaralı durak pininin altında kalıyordu. Kimlikle ayıklamak yetmiyor (veri kaynağında aynı yer için iki kayıt
olabiliyor), bu yüzden konumla: durağa 30 m içindeki istasyon pini haritadan gizleniyor (`koridorPinleriniSuz`, saf, `DURAK_YAKINLIK_ESIGI_M`,
`tests/koridorPinleri.test.ts`). Yalnız HARİTA; liste (`RouteStationsPanel`) etkilenmiyor. Varış için eski 80 m eşiği aynen duruyor.

**Hata 2 — sürüşe girip çıkınca rota önizlemesi bozuluyordu (Android, ESKİDEN BERİ):** Yol Tarifi → Başlat → Bitir ile Home'a dönünce varış bayrağı,
durak pinleri, süre balonu ve rota çizgisinin yarısı kayboluyor, haritayı kaydırmak da düzeltmiyordu; istasyon pinleri (`StationLayer`) çiziliyordu.
**Bu turdaki değişikliklerden bağımsız:** sürüş kamerası ve durak pini ÖNCESİ sürümle (`2616c74`) aynı akışta birebir aynı bozulma üretildi.
Neden: sürüş ekranı ikinci bir Google harita görünümü açıyor; Android'de arkadaki Home haritasının `RouteLayer` overlay'leri bırakılıyor
ve geri dönüşte yeniden çizilmiyor (kesin kök neden doğrulanmadı; iOS'ta görülmedi). **Çözüm:** `HomeScreen` yığın navigatörünün `transitionEnd` olayını dinliyor; geçiş BİTİP ana ekran açığa çıkınca (`closing === false`) `RouteLayer`'ın
`katmanSurumu` prop'u artıyor ve katman çizgi/işaretçilerini `<Fragment key={katmanSurumu}>` içinde yeniden kuruyor. Yalnız **Android**. **Neden `focus`
değil `transitionEnd`:** `focus` geçişin BAŞINDA tetiklenir, harita o an hâlâ sürüş ekranının altında; o anda kurulan işaretçiler özel görünümlerini
alamadan varsayılan kırmızı iğneyle çiziliyordu (ilk deneme `useFocusEffect` + zamanlayıcıyla tam böyle bozuldu). **Anahtar `RouteLayer`'ın kendisinde
DEĞİL:** incelemede yakalandı, öyle olsaydı kamera sığdırma efekti de her geri dönüşte yeniden çalışıp kullanıcının harita konumunu rotaya geri atardı.
Düzeltmeden sonra aynı akış üç kez art arda denendi: bayrak, "1" durak pini, "11 dk En hızlı" balonu ve tam rota çizgisi yerinde, kırmızı iğne yok.

**Doğrulama:** Android emülatör, Release (`installRelease`). Eksik kalanlar: gerçek Android cihaz; sürükleme SIRASINDAKİ kareler (araç yalnız
bırakma sonrası kare alıyor); Hata 2'nin iOS'ta olup olmadığı simülatörde bu akışla denenmedi (düzeltme bilerek yalnız Android).

## 2026-10-05 — Açılış animasyonu: konum pininin içi uygulama hazırlanırken dolar (Mirza, kullanıcı istedi)

Kullanıcı "açılış ekranında animasyon olsun, yüklemeyi konum pininin içini doldurarak yapsın, uygulama animasyonlu açılsın" dedi.

**Nasıl çalışıyor.** Native açılış ekranı (`assets/splash-icon.png`) statik bir görüntü, animasyon yapamaz. Bu yüzden onu aynen bırakıp devamını JS'te çiziyoruz:
`App.tsx`, `AcilisAnimasyonu`'nu tüm uygulamanın üstüne koyuyor; ilk kare native ekranla BİREBİR aynı (aynı logo, aynı 300 pt, aynı yer), bu yüzden geçişte zıplama yok. Sonra:

1. Pinin içi alttan yukarı yeşile dolar (şimşek dolu kısımda zemin rengine döner). `hazir` (ikon fontu yüklendi + oturum çözüldü) gelene kadar %85'te bekler: dolum gerçek hazırlığı yansıtıyor, sahte ilerleme çubuğu değil. En az 0,9 sn sürer (logo göz açıp kapayana kadar kaybolmasın), en çok 6 sn bekler.
2. Altındaki uygulama sakinleşince (art arda 8 kare ≤ 30 ms içinde geldi; en çok 1,5 sn) dolum %100'e tamamlanır, pin küçük bir "pop" yapar.
3. Logo büyüyüp solar, pin logodan fazla büyür; altındaki uygulama açılır (0,46 sn). Bileşen sonra kaldırılır.

**Varlıklar.** Üç katman `splash-icon.png`'den türetildi (aynı 1200 px tuval): `acilis-logo.png` (pin silinmiş), `acilis-pin-kontur.png`, `acilis-pin-dolu.png` (pinin sınır kutusu kadar). Kontur+logo, orijinalle piksel piksel karşılaştırıldı (en büyük fark 13/255, ortalama 0,02). Dolum, dolu katmanın kayan bir pencereden (overflow hidden) görünmesiyle yapılıyor; yeni bağımlılık YOK (`react-native-svg` vb. eklenmedi). Ölçüler `src/components/acilisPlani.ts` içinde; `tests/acilisPlani.test.ts` PNG boyutlarını ve `app.config.ts` `imageWidth`'ini bu ölçülere karşı koruyor.

**Üç tuzak (hepsi simülatörde yaşandı):**

- **Görüntüler 4 kat büyük çizildi:** `Image`'a yalnız `StyleSheet.absoluteFill` verince kendi piksel boyutunda çizildi. Açık `width`/`height` verildi.
- **Çıkış animasyonu kare atlıyordu:** Reanimated iOS'ta ana iş parçacığında çalışıyor; altındaki uygulama (harita, liste) kurulurken o meşgul, animasyon "zıplıyordu". Çıkış, `requestAnimationFrame` aralıklarıyla ölçülen "sakinlik"ten sonra başlıyor (`akiciKareSayaci`). Dolum bu yüzden uygulama kurulurken de akıcı: uygulama ağacı animasyonla ÜST ÜSTE kuruluyor, açılış süresine eklenmiyor.
- **`simctl io recordVideo` çıkış karelerini kaydetmedi** (pin dolu, sonra doğrudan uygulama göründü). Çıkış süreleri geçici olarak 8 kat yavaşlatılıp zaman damgalı ekran görüntüleriyle bakılınca pin büyüyüp solarken altından harita beliriyor. Gerçek hızda çıkışı video ile doğrulamaya çalışma.

**Erişilebilirlik.** `useReducedMotion` açıksa dolum ve büyütme yok: 0,5 sn bekleme + 0,25 sn solma. Animasyon ekran okuyucudan gizli.

**Değişen:** `App.tsx` (eski `MIN_SPLASH_DURATION_MS = 1500` kapısı kalktı; süre artık animasyonun kendi çizelgesinde), yeni `src/components/AcilisAnimasyonu.tsx`, `acilisPlani.ts`, üç PNG, `tests/acilisPlani.test.ts`. `app.config.ts` DEĞİŞMEDİ.

**Android (Pixel 9 emülatörü, API 36, Release).** Android 12+ sistem açılış ekranı önce çıkıyor, JS başlayınca animasyon aynı yerden devralıyor; dolum, pop ve solma çalışıyor. Soğuk açılış çizelgesi (logcat): süreç başlar → JS +2,6 sn → ikon fontu hemen → oturum +1,7 sn sonra çözülür. Yani animasyon ~3,5 sn sürüyor ve bu süre Android'de uygulamanın GERÇEK açılış süresi; animasyon onu perdeliyor, eskiden aynı süre 1,5 sn'lik statik logo + yükleme göstergesiydi. Oturum 6 sn içinde çözülmezse (ilk kurulumdan sonraki soğuk açılışta ağ yavaşsa) animasyon yine de çıkar ve altındaki `RootNavigator` yükleme göstergesi görünür; bu sınır önce 4 sn'ydi, ilk soğuk açılışta Home'dan önce bir an boş beyaz ekran gösterdiği için 6 sn yapıldı.
**Görülmeyenler:** gerçek iPhone/Android cihazda akıcılık (yalnız simülatör/emülatör), `useReducedMotion` açıkken görünüm, koyu tema (uygulama açık tema), Android'de oturum çözülmeden zaman aşımına düşen yavaş-ağ yolu yalnız mantıkla incelendi.

## 2026-10-07 — Android açılış ekranı: sistem splash'ı logoyu kırpıyordu (Selim, kullanıcı bildirdi)

**Belirti:** Android'de açılışta logo bozuk görünüyordu ("e-route" yanlardan, slogan alttan kesik) ve iOS'taki pin dolum animasyonu yoktu.

**Kök neden:** Android 12+ sistem açılış ekranı simgeyi **daire maskesi** içine kırpıyor (görünen alan ≈ simge kutusunun 2/3'ü); geniş logo (`splash-icon.png`) sığmıyor. JS animasyonu (`AcilisAnimasyonu`) ancak uygulama yüklenince devralıyor — debug'da bu uzun sürdüğü için kırpık logo uzun süre ekranda kalıyordu.

| Konu                   | Karar                                                                                                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Native ekran (Android) | `app.config.ts` → `expo-splash-screen` `android.image: assets/splash-android-bos.png` (saydam 96×96): sistem açılışı yalnız zemin rengi (`#F1F4F6`). iOS değişmedi (`splash-icon.png`)                            |
| Logo                   | Yalnız Android'de `AcilisAnimasyonu` logoyu `ACILIS.girisMs` (260 ms) boyunca yumuşakça gösteriyor (`giris` paylaşılan değeri); sonrası aynı dolum/pop/çıkış                                                      |
| Bedel                  | JS başlayana kadar (release'te emülatörde ~2,6 sn) ekran düz zemin rengi. Alternatif: logoyu daireye sığacak kadar küçültüp native'e koymak + JS'te büyütmek — boyut eşlemesi cihaza göre doğrulanmalı, yapılmadı |

**Doğrulama (2026-10-07, Pixel 9 emülatörü, debug):** `screenrecord` karelerinde boş zemin → logo belirmesi → pin alttan yukarı doluyor → çıkış. Dört kapı yeşil.

**Tuzak:** `expo run:android --port 8082`'yi başlatan üst süreci öldürmek Metro'yu da öldürür; dev client varsayılan 8081'e bağlanır → `adb reverse tcp:8081 tcp:8082` ya da Metro'yu ayrı başlat.

## 2026-10-07 — Android son kontrol: release derlemesi emülatörde baştan sona denendi, düzeltmeler Mirza'ya devredildi (Selim)

Kullanıcı "yayınlamadan önce son kontrol" dedi. Android release derlemesi (Pixel 9 emülatörü, API 36, misafir, Serdivan)
ile açılış, harita, arama, istasyon kartı, yol tarifi, sürüş (manevra, rotadan çıkma, varış), il/ilçe, filtre, sıralama,
harita modları, hesap, izinler (ret, yaklaşık konum, ayarlardan dönüş), çevrimdışı açılış ve ağın dönüşü, %130 yazı,
Türkçe/İngilizce cihaz dili denendi. Çökme yok. **Ayrıntılı iş listesi ve Mirza'ya hazır prompt:**
[`docs/mirza-devir-notu-2026-10-07.md`](docs/mirza-devir-notu-2026-10-07.md). Dallar: `selim/android-acilis` (açılış),
`selim/android-son-kontrol` (düzeltmeler + belge); **main'e merge edilmedi**.

| Konu                         | Karar / sonuç                                                                                                                                                                                                               |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sürüş kamerası (ENGELLEYİCİ) | Android'de `animateCamera` (konum) ile ayrı `setCamera` (yön) birbirini iptal ediyor → kamera konumu takip etmiyordu. Android'de tek çağrı (`NavScreen`); iOS aynen. **Düzeltme doğrulanmadı** — Mirza ilk iş bunu doğrular |
| Android dili                 | `AppCompatDelegate.setApplicationLocales("tr")`, `plugins/withAndroidTurkishLocale.js`; çağrı `super.onCreate`'ten SONRA (önce sessizce çalışmıyor). `letterSpacing` ile ligatür kapatma ÇALIŞMADI (denendi)                |
| Açılış (Android)             | Sistem splash'ı logoyu daireye kırpıyor → native ekran boş, logo JS'te (önceki kayıt)                                                                                                                                       |
| OSRM                         | `osrm.cihatsengun.com` aralıklı asılı kalıyor; istemcide 6 sn ilk deneme + tek yeniden deneme. Kök sunucuda (Cihat / Cloudflare)                                                                                            |
| Elenen "bulgular"            | Dokunma hedefi küçük (çoğu `hitSlop`'lu; `uiautomator` göstermez); emülatör DNS'i (8.8.8.8 bu ağda engelli → "İnternet yok") uygulama hatası değil                                                                          |

**Tuzaklar:**

- Emülatörü `-dns-server <Mac'in DNS'i>` ile aç (`scutil --dns`); `8.8.8.8` UDP 53'te engelli olabilir.
- `expo run:android --port 8082`'nin üst süreci öldürülürse Metro da ölür; dev client varsayılan 8081'e bağlanır →
  `adb reverse tcp:8081 tcp:8082`.
- Geliştirme derlemesinde alt sayfa bazen hiç çizilmiyor (release'te görülmedi) → uygulamayı yeniden aç.
- `AppCompatDelegate.setApplicationLocales` `super.onCreate`'ten ÖNCE çağrılırsa hiçbir şey yapmaz, hata da vermez.

**Doğrulanmamış / açık** (hepsi devir notunda): sürüş kamerası düzeltmesi, varış kartı, kategori sırası, ilçe satırı,
harita modları dipnotu, dilin release'te ve Android ≤12'de davranışı; durak pini–süre balonu çakışması, "Filtrele" çipinde
aktif filtre göstergesi, fiyat sıralaması, N6/N8/N10/N15; gerçek telefon, kayıtlı hesapla yazma akışları, gece sürüşü.

## 2026-10-07 — Süre balonu durak pininin üstüne biniyordu (Mirza, Selim'in devir notu H1)

**Belirti:** Yol Tarifi'ne durak eklenince numaralı durak pini ("1"), rotanın süre balonunun ("8 dk · En hızlı") yazısını yarı örtüyordu
(Android emülatör; Charge Mahal rotasına solarşarj durağı). Aynı kök H8 ("balon bazen okunmuyor").

**Kök neden:** `RouteLayer` balonu rota noktalarının %40'ına (alternatifi %60'a) koyuyordu (`noktaYuzdede`); durak ya da başlangıç/varış
o noktaya yakınsa pin balonun üstüne düşüyordu. Balonun nerede olduğu ile pinlerin nerede olduğu hiç karşılaştırılmıyordu.

**Yapılan:** `sureBalonuNoktasi(rota, oran, engeller)` (saf, `src/screens/home/map/sureBalonuKonumu.ts`). Hedef dilim bir engelin
(eklenen duraklar, başlangıç, varış) yanındaysa balon rota üstünde hedefe indeksçe en yakın TEMİZ noktaya kayıyor (önce +1, sonra −1,
genişleyerek). Engel yoksa konum eskisiyle aynı. Hiçbir nokta temiz değilse (çok kısa rota, çok durak) en uzak kalan nokta; çökmez.

**Tuzak 1 — eşik metre değil oran.** Devir notu "30 m (`DURAK_YAKINLIK_ESIGI_M`)" öneriyordu; yetmez: o eşik başka bir şey için (istasyon pini
durağın altında kalmasın) ve balon ~63 dp geniş. Ekranda ayrışma rotanın ekrana sığdırılma ölçeğine bağlı (`fitCoordinates`), o yüzden
eşik `rota kapsamı × BALON_ENGEL_ORANI (0,18)`. Ölçü (Pixel 9, 411 dp): rota görünür genişliğin ~%75'i, balon ~63 dp + pin ~30 dp →
merkezleri en az ~47 dp ayrık → 47 / (0,75 × 411) ≈ 0,15, payla 0,18. Farklı ekran/yazı ölçeğinde bu oran yeniden bakılabilir.

**Tuzak 2 — testte eşik sınırı.** 101 noktalı düz rotada eşik tam 18,0 adım; eşitlikte sonuç kayan nokta yuvarlamasına kalıyor, küçük ve
büyük ölçekli rota farklı indeks seçti (test kırıldı, fonksiyon değil). Testler eşiğin adımlara denk gelmediği nokta sayısıyla (111) yazıldı.

**Doğrulama (2026-10-07):** Android emülatör, release: önce balon pinle örtüşüyor; sonra balon rotada yukarı kaymış, "1" ayrı, yazı tam.
İki durakta ("1" solarşarj, "2" TEDY) balon iki pinden de uzak. iOS simülatör, Release: duraksız rota birebir aynı (balon aynı yerde);
durakla Android'dekiyle aynı sonuç. **iOS'ta "önce" hâli ayrıca gözlenmedi** (yalnız sonrası). Dört kapı yeşil (451 test).

**Açık (H1'den bağımsız, bu işte düzeltilmedi):** rota ekrana sığdırılırken üstteki yüzen çip şeridi (DC / HPC / AC / İl-İlçe) hesaba katılmıyor;
durak pini rotanın en üstünde kalınca çiplerin altında gizleniyor (emülatörde iki durakla "1" pini HPC çipinin altında kaldı). `HARITA_KENARI.top`
(`HomeContext`, `spacing.xxl`) çip şeridinin yüksekliğini hesaba katmıyor; gözden geçirilmeli.

## 2026-10-07 — "Filtrele" çipi açık filtreyi göstermiyordu (Mirza, Selim'in devir notu H2)

**Belirti:** İstasyonlar panelinde HPC + 150 kW seçilince liste 38 → 5 istasyona iniyordu ama "Filtrele" çipi aynı kalıyordu; kullanıcı neden az
sonuç gördüğünü anlamıyordu. Haritadaki filtre tuşu zaten vurgulanıyordu (`MapChrome`); liste yüzeyinde yoktu.

**Yapılan:**

| Parça               | Karar                                                                                                                                                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aktifFiltreSayisi` | Saf, `src/store/stationFilters.ts`. DARALTAN gruplar: şarj tipi (kaç tip seçilirse seçilsin **tek** grup) + en düşük güç + yalnız uyumlu → 0–3. `showRestricted` sayılmaz: listeyi genişleten bir tercih, Tercihler'de ayrıca duruyor |
| Çip                 | Açıkken `Filtrele · N`, dolu (seçili). `menu` çiplerinde seçili durum erişilebilirlik ağacına geçmiyor → `accessibilityLabel` "Filtrele, N filtre açık"                                                                               |
| Boş liste           | Daraltan filtre açıkken "Seçili filtrelerle eşleşen istasyon bulunamadı." + **"Filtreleri temizle"** (`clearFilters`). Filtre yokken eski metin                                                                                       |
| `clearFilters`      | Yalnız daraltan üç filtreyi siler, `showRestricted`'a dokunmaz. Filtre sayfasındaki "Sıfırla" (`reset`) hepsini sıfırlar; ikisi bilerek ayrı                                                                                          |
| `MapChrome`         | Satır içi `tiers.size > 0 \|\| …` kuralı `aktifFiltreSayisi(s) > 0`'a bağlandı: iki yüzey "aktif"in ne olduğunda ayrışmasın. Davranış aynı                                                                                            |

**Tuzak 1 — çip genişleyince satır taşıdı.** "Filtrele · 2" + "Sakarya (yakınım)" + "Sırala" 411 dp'de birkaç dp aşıyordu; "Sırala" sağ kenardan
kırpıldı (Android emülatörde ekran görüntüsünde yakalandı, kodda fark edilmezdi). Çözüm: ortadaki konum çipi daralır — `Chip`'e isteğe bağlı `style`,
etikete `flexShrink: 1`, konum çipine `flexShrink: 1`. Bedel: filtre açıkken `Sakarya (yakı…` diye kısalır. Aynı kusur uzun ilçe listesinde ("Ardahan · Çıld…")
zaten vardı; o da düzeldi. `flexWrap` denenmedi: filtre açıkken en sık durumda ("<il> (yakınım)") "Sırala" ikinci satıra düşerdi.

**Tuzak 2 — `Button` kendi `alignSelf: 'flex-start'`ını getiriyor.** Boş durumdaki düğme üst kabın `alignItems: 'center'` değerine rağmen sola yaslandı
(ilk ekran görüntüsünde görüldü). `Button`'a `style={{ alignSelf: 'center' }}` verildi; kapta `alignItems` ile ortalanmaz.

**Doğrulama (2026-10-07):** Android emülatör, release: filtresiz `Filtrele` / 218 istasyon → HPC + 150 kW `Filtrele · 2` dolu, 48 istasyon (hepsi HPC) →
AC + 250 kW + Ardahan boş durum, düğme ortalı → "Filtreleri temizle" çipi eski hâline, 8 istasyon. Dört ilçe seçili uzun etikette satır sığıyor. Haritadaki filtre tuşu
"İstasyon filtreleri, açık". iOS simülatör, Release: aynı üç adım (HPC + 150 kW → boş durum → temizle). Dört kapı yeşil (454 test).

**Yapılmayan / açık:** `HomePanel` (Yakındaki İstasyonlar) ve `CategoryPanel` listeleri de aynı filtreleri sessizce uyguluyor ama çipleri yok; bu iş yalnız İstasyonlar paneline baktı.
Büyük yazı ölçeğinde (%130) çip satırı denenmedi.

## 2026-10-07 — Fiyata göre sıralama hiçbir şey yapmıyordu (Mirza, Selim'in devir notu H3)

**Belirti:** İstasyonlar → Sırala → "Fiyat: düşükten yükseğe / yüksekten düşüğe" listeyi değiştirmiyordu (detay ekranı ise tarifesi olan operatörlerde fiyatı gösteriyordu).

**Kök neden (devir notunun varsayımı yanlıştı):** Devir notu "fiyat verisi yok, seçenekleri gizle" öneriyordu. Veri VAR, yanlış yere bakılıyordu. Uygulamada iki ayrı fiyat var:

| Kaynak                                            | Durum                                                                                                                                                                                                                           |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Station.price` (ham metin)                       | TomTom'da hep `null`, OCM'de serbest metin. Liste sıralaması YALNIZ buna bakıyordu → hep `null` → hiçbir şey değişmiyordu                                                                                                       |
| Operatör tarifesi (`operatorPrices` → `priceFor`) | Operatör + tip (AC/DC/HPC) tarifesi; istasyon detayı bunu "≈ 14,98 ₺/kWh" diye gösteriyor. Üretimde doğrulandı: Trugo DC 14,98, Oncharge DC 13,5, ZES AC 9,99 / HPC 16,49; Charge Mahal (tabloda olmayan operatör) "Bilinmiyor" |

**Yapılan:**

- `siraliIstasyonlar(…, fiyatOf?)`: isteğe bağlı fiyat işlevi; verilmezse eski davranış (ham metin). `StationListPanel` `priceFor(s)?.pricePerKwh ?? fiyatDegeri(s.price)` veriyor.
  Bilinmeyen fiyat her iki yönde sonda (mevcut kural).
- **Şeffaflık:** fiyata göre sıralıyken satırda `≈ 14,98 ₺` ve listenin altında "Fiyatlar kWh başına, operatörün ilan ettiği yaklaşık tarifedir. Fiyatı bilinmeyen istasyonlar
  listenin sonundadır." Tarife yalnız birkaç operatör için var; not olmazsa sıra "en ucuz istasyonlar" gibi okunur (bilinmeyen = daha pahalı değil).
- **Eşitlikte yakın olan önce** (`karsilastirSonaBilinmeyen`). Tarife az sayıda değer alıyor (operatör × tip), listede "9,99" ile dolu büyük gruplar çıkıyor; grup içi sıra veri
  kaynağının sırasına kalınca 16 km'deki ZES 4,6 km'dekinin üstünde çıkıyordu. **Yan etki:** aynı kural güç sıralamasını da etkiliyor (çoğu istasyon 22 kW); mesafe sıralaması aynı.
- `fiyatEtiketi(n, birimli)`: detaydaki "Fiyat" satırıyla aynı biçim (`≈ 14,98 ₺/kWh`); satırda birimsiz ve boşlukları bölünmez (U+00A0).

**Tuzak 1 — `₺/kWh` `/` işaretinden kırılıyordu.** Dar satırda "≈ 14,98 ₺/" + "kWh" ikiye bölündü (Android ekran görüntüsü). Satırda birim kalktı (alt notta), boşluklar
U+00A0 — satır dolarsa fiyat bütün iner.

**Tuzak 2 — anonim REST okuması çalışmıyor.** `operatorPrices` kuralı giriş istiyor (`PERMISSION_DENIED`); veri uygulamanın misafir oturumuyla, ekrandan doğrulandı. Hesap açıp kuralı aşmak denenmedi.

**Doğrulama (2026-10-07):** Android emülatör, release: Sakarya'da "yüksekten düşüğe": ZES HPC 16,49 (yakından uzağa 2,4 → 12 km) → Trugo DC 14,98 …; "düşükten yükseğe": Trugo AC 9,95 → ZES/Oncharge
9,99 (yakın önce). Ardahan'da: 14,98 ×3 → 13,5 → 9,99 → fiyatı bilinmeyenler (Eşarj, GREEN SCIENCE ×2, yakından uzağa) + alt not. iOS simülatör, Release: Sakarya "yüksekten düşüğe" Android ile aynı.
Mesafe sıralamasında satırlar eskisi gibi (fiyat metni yok). Dört kapı yeşil (463 test).

**Açık:**

- **Tarifeler eskiyor:** `checkedAt` 2026-09-07 (3 operatör); `scripts/seedOperatorPrices.ts` elle tazeleniyor. Fiyat sıralaması tarifenin doğruluğuna bağımlı hâle geldi; tarih arayüzde gösterilmiyor
  (kullanıcı eski bir tarifeyi "≈" ile görür). Tazeleme sorumlusu ve sıklığı belirlenmeli.
- Kapsam dar: yalnız tabloda olan operatörler. Charge Mahal ve Eşarj'ın tarifesi yok (ekranda görüldü); `seedOperatorPrices.ts` notuna göre WAT Mobilite, Voltrun, Otopriz da eklenmemiş
  (Firebase Console'dan sonradan eklenenler bu kayıtta doğrulanmadı). Operatör eklendikçe sıralama kendiliğinden iyileşir.
- `HomePanel` ve `CategoryPanel` sıralamaları fiyat içermiyor; bu iş yalnız İstasyonlar panelini ele aldı. %130 yazı ölçeğinde satır uzunluğu denenmedi.

## 2026-10-08 — Android sistem koyuyken harita ve uyarı kutusu koyuya dönüyordu (Mirza, Selim'in devir notu H4)

**Belirti:** Uygulama yalnız açık tema (`app.json` → `userInterfaceStyle: light`; arayüz renkleri `theme/`'de sabit). Android'de sistem koyu temadayken
(`adb shell cmd uimode night yes`) **Google haritası teal zeminle koyu** açılıyor, sayfa/çip/kartlar açık kalıyordu; `Alert` kutuları koyu.
`expo prebuild` bu ayarın Android'de işlemediğini söylüyordu ("Install expo-system-ui").

**Devir notunun önerisi (`expo-system-ui` ekle) denendi ve YETMEDİ.** Paket kuruldu, prebuild uyarısı gitti, `strings.xml`'e `light` yazıldı; sistem koyuyken harita ve kutu yine
koyuydu. Ölçüm (`MainActivity`'ye geçici günlük): `defaultNightMode=1` (MODE_NIGHT_NO), **etkinlik** `uiMode` açık (16) ama **uygulama bağlamı** gece (32). Paket aynı çağrıyı etkinliğin
`onCreate`'inde yapıyor; etkinlik teması (`DayNight`) o sırada sistem koyuyken **koyu kolla zaten çözülmüş**. `uiMode` sonradan açık görünüyor ama tema koyu kalıyor.

**İki ayrı kök neden, iki ayrı düzeltme:**

| Parça        | Neden                                                                                                                                                                                                                                                                            | Düzeltme                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Uyarı kutusu | React Native uyarı BAŞLIĞINI kutunun temasıyla değil, etkinlik bağlamıyla şişiriyor (`AlertFragment.getAccessibleTitle` → `LayoutInflater.from(activityContext)`). Etkinlik teması koyu çözüldüyse başlık beyaz yazı + beyaz zemin: **görünmez**                                 | `AppCompatDelegate.setDefaultNightMode(MODE_NIGHT_NO)` `Application.onCreate`'te, HİÇBİR etkinlik yaratılmadan önce (`plugins/withAndroidLightTheme.js` → `MainApplication.kt`) |
| Harita       | Etkinlik açık olduğu hâlde harita koyu kaldı → Google Maps SDK renk şemasını etkinliğin değil uygulama bağlamının yapılandırmasından okuyor (mekanizma okunmadı; muhtemelen RN görünümleri uygulama bağlamıyla kuruluyor). Doğrulanan: `MapColorScheme` `light` verilince açıldı | `MapView`'a `userInterfaceStyle="light"` (`theme/mapStyle.ts` → `haritaRenkSemasi`, yalnız Android; iOS'ta `undefined`). `HomeMap` ve `NavScreen`                               |

`expo-system-ui` **eklenmedi** (artık gereksiz: aynı çağrı daha erken yapılıyor; ek native bağımlılık ve iOS pod'u getirirdi). `package.json` / `package-lock.json` değişmedi.
**Etki:** `expo prebuild` "Install expo-system-ui" uyarısını vermeye devam eder (eskiden de veriyordu); `userInterfaceStyle`'ı Android'de bu plugin karşılıyor. Etkinlik yeniden başlatılmıyor
(soğuk açılışta tek `onCreate`).

**Tuzaklar (bu iş sırasında yaşandı):**

- **`Light` uyarı teması da yetmedi, başlık yine görünmedi.** `withAndroidAlertDialog.js`'te `DayNight` → `Light` denendi; başlık etkinlik bağlamında şişiriliyor, kutu temasından etkilenmiyor. Geri alındı.
  Kutu `DayNight` kalıyor, Application seviyesindeki düzeltmeyle açık çözülüyor.
- **Native modülleri kaynaktan düzenlemek etkisiz.** Expo SDK 57 modülleri `local-maven-repo`'dan ÖNCEDEN DERLENMİŞ getiriyor; `node_modules/expo-system-ui/.../SystemUI.kt`'ye eklenen günlük hiç çalışmadı.
  Tanılama için günlüğü uygulamanın kendi `MainActivity.kt`'sine koy (`android/` yeniden üretilir, gitignore'da).
- **`dumpsys activity` AppCompat'in uygulama içi geçersiz kılmasını göstermez** (yalnız sistemin bildirdiği yapılandırma); etkinliğin `resources.configuration.uiMode`'unu uygulamada günlükle.
- **Gece sürüşü testi için konum saate bağlı.** Tokyo şu an (UTC 07:57) gündüz; `geceMi` Tokyo'da `false` verdi. O sırada gece olan bir yer seç (New York). Tokyo'ya taşımak "Vardınız" gösterdi (gözlem; muhtemelen konum rotanın en yakın noktasında varışa kıstırıldı, doğrulanmadı) ve gece/gündüz kararını etkilemedi.

**Doğrulama (2026-10-08, Pixel 9 emülatörü, API 36, release; sistem `night yes`):** ana ekran haritası açık; "Giriş yap veya hesap oluştur" kutusu beyaz ve **başlığı görünüyor**; yol tarifi haritası açık;
sürüş ekranı gündüz görünümünde (açık harita); konum New York'a taşınınca uygulamanın kendi gece sürüşü bozulmadı (koyu lacivert harita, koyu alt çubuk, beyaz geri oku); geri alınınca gündüz. Sistem `night no`
iken görünüm değişmedi (regresyon yok). iOS simülatör, Release: ana ekran öncekiyle birebir. Dört kapı yeşil (468 test; yeni: `tests/androidAcikTema.test.ts`).

**Açık / denenmedi:**

- Gerçek cihazlarda üreticinin "uygulamalarda zorla koyu mod" (Force Dark / Samsung, Xiaomi) ayarı: açık temalı uygulamayı sistem darkenlemesi ayrı bir mekanizma, bu iş onu ele almadı.
- Sistemin çizdiği parçalar (izin kutuları, Google "Konum Doğruluğu" penceresi, klavye) sistem temasını izlemeye devam eder; uygulamanın elinde değil.
- Android 11/12 ve Türkçe dilli cihaz denenmedi (emülatörde yalnız API 36 imajı var).

## 2026-10-08 — Android uyarı kutuları geri tuşuyla kapanmıyordu (Mirza, Selim'in devir notu H5 / N10)

**Belirti:** Android'de `Alert.alert` kutuları ("Sürüş güvenliği", "Giriş yap veya hesap oluştur", silme onayları …) geri tuşuyla da kutunun dışına dokunarak da kapanmıyordu;
kullanıcı bir düğmeye basmaya zorlanıyordu.

**Neden:** React Native Android'de `cancelable` varsayılanı `false` (`Libraries/Alert/Alert.js`: yalnız `options.cancelable` doğruysa ezilir). Uygulamada hiçbir çağrı bunu vermiyordu.

**Karar (devir notundaki soru: "kapansın mı, bilinçli kalsın mı"): HEPSİ kapanır.** 19 çağrı tek tek okundu, iki gruba ayrılıyor:

| Grup                                | Çağrı | Kapatınca olan                                                                                               |
| ----------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------ |
| Onay + hiçbir şey yapmayan "Vazgeç" | 11    | "Vazgeç"in kendisiyle aynı: onaylanan eylem (silme, çıkış, navigasyon başlatma, engelleme, şikâyet) YAPILMAZ |
| Tek düğmeli bilgi kutusu ("Tamam")  | 8     | "Tamam" ile aynı                                                                                             |

"Sürüş güvenliği": devir notu "kalması savunulabilir" diyordu; kapatmak navigasyonu **başlatmaz** (denendi), uyarı navigasyon her başlatılırken yine gösteriliyor → güvenlik kaybı yok.
Hesap silme gibi yıkıcı onaylarda dışarı dokunuş yanlışlıkla **iptal** demek, yani güvenli yönde.

**Yapılan:** `src/utils/uyari.ts` → `uyariGoster(baslik, mesaj?, dugmeler?, onDismiss?)` = `Alert.alert(…, { cancelable: true, onDismiss })`. 12 dosyadaki 19 çağrı buna taşındı.
`tests/uyariKurali.test.ts` kaynakta çıplak `Alert.alert` / `Alert.prompt` aranır ve bulursa kırılır (geçici çıplak çağrıyla kırdığı görüldü). iOS `cancelable`'ı yok sayar; davranış aynı.

**Tuzaklar / yeni kutu yazarken:**

- Kutu kapanınca düğmelerin `onPress`'i ÇAĞRILMAZ; RN yalnız `onDismiss`'i çağırır. "Kapatma = Vazgeç" olmayan bir kutuda (kapanınca bir şey yapılması gerekiyorsa, ya da bir `Promise`
  düğmeyi bekliyorsa) `onDismiss` ver. Mevcut 19 çağrıda böyle bir durum yok (hepsi okundu).
- ESLint kuralı yerine test seçildi: `eslint.config` ortak dosya. İstenirse `no-restricted-properties` ile de bağlanabilir.
- `actionSheet.ts` içindeki Android dalı ölü kod (Android `actionSheet.android.ts`/`SecimMenusu` kullanıyor); yine de aynı yardımcıyı kullanıyor, tutarlılık için.
- "Navigasyonu bitir?" bir `Alert` DEĞİL, sürüş ekranının kendi katmanı; geri tuşunu zaten `surusGeriEylemi` ile işliyor (kodda; bu işte yeniden denenmedi).

**Doğrulama (2026-10-08, Pixel 9 emülatörü, API 36, release):** "Giriş yap veya hesap oluştur": geri tuşu → kutu kapandı, hesap sayfası yerinde, "Misafir" hesap silinmedi; kutunun dışına dokunuş → kapandı.
"Sürüş güvenliği": geri tuşu → kutu kapandı, Yol Tarifi paneli yerinde, sürüş ekranı AÇILMADI. iOS simülatör, Release: "Sürüş güvenliği" iki düğmeyle ve aynı görünümle açılıyor. Dört kapı yeşil (472 test).

**Denenmedi:** hesap silme, araç silme, yorum şikâyet/engelle, "Tam konum kapalı", e-posta sıfırlama kutuları (kayıtlı hesap / yazma gerektirir; hepsi aynı yardımcıdan geçiyor, koruma testi yönlendirmeyi kanıtlıyor).
Gerçek cihazda 3 tuşlu gezinmede geri tuşu davranışı.

## 2026-10-08 — Aramadan seçilen yer haritada işaretsizdi (Mirza, Selim'in devir notu H6)

**Belirti (devir notu "önce doğrula" diyordu):** Arama → "Agora Alışveriş Merkezi": harita yere kayıyor, yer kartı doğru açılıyor ama o noktada **hiçbir işaret yok**.

**Doğrulama:** Android emülatör, kart açıkken erişilebilirlik ağacında yerde işaret yoktu (yalnız yakındaki iki istasyon pini). Kodda da yoktu: `HomeScreen` haritaya yalnız istasyon (`StationLayer`) ya da rota
(`RouteLayer`) çiziyor; yer kartı için katman hiç yazılmamıştı. **Tasarım kararı değil, eksik:** spec 2026-09-17 → `place` bölümü açıkça "Harita: büyük gri yer pini" der ("Yer kartı" satırı:
"pin büyük daire + beyaz kenar + alt uç + altında ad"). Kod yolu iki platformda ortak (iOS'ta "önce" hâli ekranda görülmedi, kodda katman yok).

**Yapılan:**

| Parça                                   | Karar                                                                                                                                                                                                                                                                   |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aktifYer(state)` (`utils/sheetPanels`) | Saf: panel yığınındaki EN ÜSTTEKİ yer kartı. Kartın üstüne panel açılınca ("Yakındaki istasyonlar", istasyon kartı) pin kalır — kart altta duruyor, geri dönünce aynı yer. Kart kapanınca ya da yol tarifine geçilince (kart `replaceTop` ile yer değiştirir) pin gider |
| `YerPini`                               | Gri (`colors.placeIcon`, "istasyon değil, gidilecek yer"; varış bayrağı koyu, istasyonlar turuncu/teal) daire + beyaz kenar + uç + ad kapsülü. 44 dp (seçili istasyon pini ile aynı)                                                                                    |
| `PlaceLayer`                            | `HaritaPini`, `anchor 0.5/0.5`, `zIndex 1`. `HomeScreen`'de YALNIZ rota modu dışında: rota modunda varışı `RouteLayer` bayrakla çiziyor, çift işaret olmasın                                                                                                            |

**Tuzak 1 — ucun koordinatta olması için kap dengelenmeli.** Seçili istasyon pininde (`StationMarker`) etiket altta, çapa `y: 1` → uç, koordinattan etiket yüksekliği kadar YUKARIDA kalıyor. Arama sonucu gibi
konumun kendisi önemli bir işarette bu kayma yanıltıcı. `YerPini` etiketin altına görünmez bir boşluk koyup uç kabın tam ortasına düşecek şekilde dengelendi (`ALT_BOSLUK`), çapa `0.5/0.5`. Ölçüm:
geçici bir `RouteEndPin` (uç `y: 1`, ucu koordinatta olduğu bilinen) aynı koordinata çizildi; gri pinin ucu bayrağın ucunun arkasında kaldı (altından taşmadı), üst kenar farkı beklenen 44−36 = 8 dp'ye yakın görüldü (ekran görüntüsünden ~9 dp tahmin; piksel piksel ölçülmedi). Geçici kod geri alındı.

**Tuzak 2 — etiket kırpılıyordu.** `maxWidth: 160` ile "Agora Alışveriş Merk…" (iOS'ta görüldü); 200'e çıkarıldı (Android'de tam yazıyor). Çok uzun adlar yine `…` ile kısalır (`numberOfLines={1}`).

**Tuzak 3 — bitmap.** Pin bir kez bitmap'e çevrilir; `key` `yer:${id}:${ad}` (ad değişirse yeniden kurulur). Gölge yok (bitmap'te saydam kare).

**Doğrulama (2026-10-08, Pixel 9 emülatörü, API 36, release):** yer pini sayısı (erişilebilirlik ağacındaki 155×102 dp'lik işaretçi) — açılışta 0 → yer kartı açıkken 1 → "Yakındaki istasyonlar" açıkken 1 → geri (kart kalır) 1 →
✕ ile kart kapanınca 0. Yol tarifine geçince yer pini 0, varış bayrağı 1 (çift işaret yok). "Son Arananlar" satırından açınca da 1 (iki tekrarda). İlk denemede bu yolda 0 saymıştım; tıklama hatasını çıktıdan
yuttuğum bir turdu, tekrarlanmadı. iOS simülatör, Release: **ana ekran öncekiyle birebir, yer pini yok.** Dört kapı yeşil (476 test; yeni: `aktifYer` 4 test).

**Doğrulanmayan:** iOS'ta gerçek akış (arama): simülatör aracı arama kutusuna yazamıyor (`text` panoya yapıştırıyor, uygulama alanı kabul etmiyor). iOS'ta pin yalnız geçici SABİT koordinatlı bir derlemede çizdirilip görüldü
(YerPini + etiket doğru çizildi; etiketi 160'ta kırpıldığı o derlemede fark edildi). 200'lük hâli iOS'ta görülmedi. Haritaya uzun basınca açılan yer (doğrudan Yol Tarifi'ne gidiyor, yer kartı açılmıyor) bu işin dışında.

## 2026-10-08 — Android destek e-postası: Gmail karşılaması uygulamayı arka plana atıyordu (Mirza, Selim'in devir notu H7 / N8)

**Belirti (devir notu):** İstasyon kartı → "Sorun bildir" (ve Hesap → "Destek") → Gmail karşılama ekranı; oradan geri tuşu "ana ekrana düşüyor". Devir notu "Gmail kurulu bir cihazla tekrar bak" diyordu.

**Yeniden üretildi ve nedeni bulundu (emülatörde Gmail kurulu ama hesapsız):** geri tuşu E-Route'a değil Android ana ekranına gidiyordu; `dumpsys`: Gmail'in `WelcomeTourActivity`'si **E-Route'un görevinin içindeydi**
(`Hist #1`, altında `MainActivity`), geri tuşundan sonra da ORADA duruyordu (kapanmamış), görev ise arka plana alınmıştı. Yani Gmail kendi ekranını kapatmıyor, görevi arka plana atıyor; görev bizimle ortak
olduğu için **uygulamanın tamamı** gidiyor. Ek tuzak: "Son uygulamalar"dan E-Route'a dönmeye çalışan kullanıcı Gmail karşılamasını görüyor (görevin en üstü o). `MAIN/LAUNCHER` intent'iyle dönüş sorunsuz (adb ile gönderildi; gerçek simge dokunuşu denenmedi)
(`MainActivity` `singleTask`: üstündeki Gmail ekranını temizliyor).

**Neden:** `expo-mail-composer` Android'de `composeAsync` içinde `startActivityForResult(chooser)` kullanıyor, `NEW_TASK` yok → e-posta uygulaması bizim görevde açılıyor.

**Yapılan:** Android'de `destekEpostasiAc` `Linking.openURL('mailto:eroute.dev@gmail.com?subject=…')` kullanıyor. RN `IntentModule.sendOSIntent`, hedef BAŞKA paketse `FLAG_ACTIVITY_NEW_TASK` ekliyor
(ActivityTaskManager günlüğünde `flg=0x10000000`, uygulamamızın uid'inden görüldü). iOS aynen `composeAsync`. Konu `encodeURIComponent` ile (`utils/destekEposta.ts`, saf, testli).
`MailComposer.isAvailableAsync` iki platformda da kullanılmaya devam ediyor (cihazda e-posta uygulaması yoksa adresi gösteren uyarı).

**Bedel:** `composeAsync`'in "birden fazla e-posta uygulaması" seçicisi Android'de yok; sistem varsayılan uygulamayı kendisi seçiyor ya da kendi seçicisini gösteriyor (her uygulamada olan davranış).

**Doğrulama (2026-10-08, Pixel 9 emülatörü, API 36, release; Gmail kurulu, hesap YOK):** Sorun bildir → Gmail `Task #84` (E-Route `#83`'ten AYRI); geri tuşu → **E-Route**, kart ve kaydırma konumu yerinde; Home → "Son uygulamalar"da iki
ayrı kart (Gmail, E-Route), E-Route kartına dokununca E-Route üstte, kart yerinde. Hesap sayfası → Destek → geri → hesap sayfası yerinde. Önce: aynı akışta geri tuşu launcher'a, son uygulamalardan dönüş Gmail'e.
iOS simülatör, Release: Destek → "E-posta hesabı gerekli" uyarısı (simülatörde hesap yok; mevcut davranış). Dört kapı yeşil (482 test; yeni: `tests/destekEposta.test.ts`, Android dalı geçici olarak
eski hâle çevrilince 2 test kırıldı).

**Gözlem (düzeltilmedi, uygulamamızın dışında):** hesapsız Gmail'e aynı `mailto` intent'ini `adb` ile art arda göndermek tutarsız: 1. ve 3.'de karşılama, 2.'de HİÇBİR ŞEY (ekran değişmiyor). Uygulamadan
"Destek"e art arda basınca da ikinci basış sessiz kaldı. Bu Gmail'in hesapsız davranışı; yalnız emülatör/hesapsız-Gmail durumunda görünür.

**Açık / denenmedi:**

- **Hesaplı Gmail ile oluşturma ekranı** (alıcı, konu dolu mu): emülatörde Gmail hesabı yok, ekleyemem (kimlik bilgisi girmem). Konunun intent'e girdiği yalnız günlükte `dat=mailto:…` uzunluğundan ve birim testlerinden
  görüldü (günlük içeriği maskeliyor). **Telefonda elle bakılacak:** Sorun bildir → Gmail'de "Kime: eroute.dev@gmail.com", "Konu: İstasyon bildirimi: <ad>" dolu mu.
- **Başka e-posta uygulaması (Outlook vb.)** ve Android 11/12: denenmedi.
- **"Adresi kopyala" yedeği** (devir notunun önerisi) yapılmadı: panoya kopyalama `expo-clipboard` (yeni native bağımlılık, `package.json`) ister; yeni yol sorunu yapısal olarak çözdüğü için gerekmedi.
  Hesapsız Gmail'de kullanıcı yine e-posta gönderemez (Gmail'in kurulumunu bitirmesi gerek); bu uygulamanın çözebileceği bir şey değil.

## 2026-10-08 — Rota önizlemesinde kamera canlı konumu takip etmiyordu (Mirza, kullanıcı bildirdi)

**Belirti:** "Rota oluşturduğumuzda canlı konumu kamera takip etmiyor." Yol Tarifi paneli açıkken kullanıcı rota boyunca ilerliyor; mavi nokta ve gri "geçilen yol" ilerliyor ama kamera rotaya sığdırılmış hâlde sabit kalıyor, nokta ekranın kenarından çıkıyordu.

**Önce hangi ekran? (Pixel 9 emülatörü, API 36, release):** "Başlat"tan sonraki sürüş ekranı (`NavScreen`) kamerayı konumla birlikte taşıyor (konum 4 kez değiştirildi, nokta hep aynı yerde, harita kaydı) — orada sorun yok (2026-10-07 `f7c7c95` düzeltmesi tutuyor). Takip etmeyen yer **rota önizlemesi** (`HomeScreen` + `RouteLayer`). Bu, 2026-09-17 "Kamera kapsam daraltması (bilinçli)" kararının sonucuydu ("Apple Haritalar'ın Yol Tarifi önizlemesi de canlı takip etmiyor"); kullanıcı bunu istemiyor, karar değişti.

**Neden her zaman takip değil:** Önizlemenin işi rotayı BÜTÜN hâliyle göstermek (alternatifleri karşılaştırmak). Takibi rota kurulur kurulmaz açmak, yerinde duran kullanıcıda ilk GPS okumasında kamerayı kullanıcıya çeker, rotanın yarısı ekrandan çıkardı.

**Yapılan:** Kullanıcı rota boyunca `HAREKET_ESIGI_M` (40 m) yer değiştirince konum tuşuna basılmış gibi takip açılır (`follow` modu + yakınlaşarak odaklanma, `focusCoords`). Rota başına **en fazla bir kez**. Karar `rotaTakibiAdimi`'nda (`src/screens/home/rotaOnizlemeTakibi.ts`, saf, `tests/rotaOnizlemeTakibi.test.ts` 9 test), kabuk `useRotaOnizlemeTakibi` (`HomeScreen`'de `planner.selected` ile). Açılmayan durumlar:

- **Rota "Konumunuz"dan başlamıyorsa** (`planner.origin !== null`, başka şehirde planlama): kullanıcının hareketi rotayla ilgisiz.
- **Ana ekran önde değilse** (`useIsFocused`): sürüş ekranı üstteyken arka plandaki harita boşuna kamera çağırmasın; ölçüm durur, dönünce yeni noktadan başlar (dönüşte kamera kullanıcıya fırlamıyor).
- **Kullanıcı takibi kendi açtıysa** ya da **haritayı elle kaydırdıysa** (`kaydirildi`): o rota için bir daha kendiliğinden açılmaz — elle kaydırırken altından çekmeme kuralı (2026-10-01) aynen geçerli. Konum tuşu zaten yeniden açıyor.
- **Önbellekten gelen bayat konum** (`live: false`) sayılmaz: ilk gerçek GPS okumasıyla "hareket etmiş" görünüp takibi yersiz açmasın.

Rota değişince (alternatif seçimi, yeni varış) karar baştan verilir; takip açıkken alternatif seçilirse kamera yeni rotaya sığdırılır, sonraki konum okumasında kullanıcıya döner (sürüş halindeki kullanıcı için beklenen davranış).

**Doğrulama (2026-10-08, Pixel 9 emülatörü, release APK yeniden derlendi):** rota kuruldu → konum ~22 m kaydırıldı: kamera ve rota görünümü DEĞİŞMEDİ (nokta yalnız döndü) → ~130 m ilerlenince konum tuşu doluya döndü, nokta görünür harita merkezinde, sonraki ilerlemede harita nokta ile birlikte kaydı → haritayı elle kaydırınca tuş boşa döndü, konum ilerlese de kamera yerinde kaldı, takip geri gelmedi. Sürüş ekranı açıkken (konum ~400 m ilerledi) ana ekran kamerasına dokunmadı; "Bitir"le dönünce önizleme sığdırılmış hâlde, tuş boş. Dört kapı yeşil.

**iOS doğrulaması (2026-10-08, iPhone 17 Pro Max simülatörü, `expo run:ios --configuration Release` ile güncel `main` yeniden derlendi):** Android'dekiyle aynı sonuç. Rota kuruldu → konum ~22 m kaydırıldı: kamera değişmedi → ~130 m ve sonra ~250 m ilerlenince konum tuşu doldu, nokta harita merkezinde, harita nokta ile birlikte kaydı, geçilen yol griye döndü → elle kaydırınca tuş boşaldı, konum ilerlese de kamera yerinde kaldı. Sürüş ekranı (`NavScreen`) iOS'ta da konumu izliyor (konum ~130 m kaydırılınca nokta ekranda aynı yerde kaldı, harita kaydı). Android'e özel hiçbir dal yok: ikisi de aynı `setTrackingMode` + `focusCoords` + `takipKamerasi` yolundan geçiyor, ekstra kamera çağrısı eklenmedi (karar saf ve hafif: rota yokken ya da karar verildikten sonra her GPS okumasında tek karşılaştırmayla çıkıyor).

**Not (araştırılmadı, bu işin dışında):** İlk iOS denemesinde kurulu eski derleme rota hesabında sonsuz dönen göstergede kalmıştı; yeniden derlenen sürümde rota 5 sn içinde geldi, yani kalıcı bir hata değil, eski derlemeden.

**Son kontrolde bulunan hata (2026-10-08, Android emülatörü + iOS simülatörü):** takip açıkken (otomatik ya da konum tuşuyla) rota kapatılıp YENİ rota kurulunca kamera rotaya sığdırılıyor, ama bir sonraki GPS okuması takip yüzünden kamerayı kullanıcıya çekip sığdırılmış görünümü eziyordu (rota ekranın kenarına kalıyordu). Otomatik takip bu durumu sık erişilir kıldı: bir kez açılınca rota kapanınca da açık kalıyordu. Düzeltme `rotaTakibiAdimi`'nda: **takip açıkken yeni rota kümesi gelirse (yeni varış/başlangıç, takas, durak ekleme) takip kapatılır**; karar o rota için baştan verilir, kullanıcı yine `HAREKET_ESIGI_M` ilerlerse takip yeniden açılır. Kapatma isteği verilip `mod` henüz `none` olmadıysa bizim isteğimiz "kullanıcı kendisi açtı" diye okunmasın diye `kapaniyor` bayrağı var (+3 test, toplam 12). Doğrulama: iki platformda da rota → ilerle (takip açıldı) → ✕ → yeni rota (tuş boşaldı) → 15 m okuma: kare birebir aynı, görünüm bozulmadı; önceki derlemede aynı adımda kamera kullanıcıya dönüyordu.

**Android–iOS farkı (kod ve cihaz):** özelliğin kodunda platform dalı yok (`HomeScreen`'deki `Platform.OS` yalnız Android'in `transitionEnd` katman yeniden kurulumu için ve takip kararına dokunmuyor; sürüş ekranının platforma ayrılmış kamera efektleri bu işten önce de vardı). Konum akışı iki platformda aynı (`distanceInterval: 10`, `Accuracy.High`) → 40 m eşiği ≈ 4 okuma. Cihazda iki platform aynı davranıyor (titremede kare sabit, 130 m'de takip, kaydırınca kapanma, yeni rotada kapanma). Tek görünür fark yerel: Android'de mavi nokta yön oku taşıyor, iOS'ta yok. Log taraması: Android logcat'te çökme/JS hatası yok (yalnız emülatörün Firestore'a ulaşamadığı ağ uyarısı); iOS'ta yalnız simülatör gürültüsü (klavye, CoreTelephony, proxy), uygulamaya ait hata yok.

**Alternatif rotalar (2026-10-08 kontrolü, iki platformda):** rotalar süreye göre sıralı (`route-0` = en hızlı, `computeRoutes`), kartlar/balonlar/çizgi aynı `select`'e bağlı. Cihazda doğrulandı: karta dokunmak ve haritadaki süre balonuna dokunmak seçimi değiştiriyor (gri çizgiye dokunmak denenmedi) — seçili rota kalın yeşil, diğeri gri, balonlar ("En hızlı"/"Alternatif") yer değiştiriyor, kamera seçilen rotaya sığıyor, üst özet (`12 dk · 5,1 km · Varış …`) güncelleniyor. **"Başlat" seçili alternatifi taşıyor** (Android'de sürüş ekranı alternatifin `12 dk · 5,1 km`'sini gösterdi; en hızlı `11 dk · 4,4 km`'ydi) ve sürüşten dönünce alternatif seçili kalıyor. **Takip açıkken alternatif seçmek** artık kamerayı ve takibi etkilemiyor (2026-10-08 sonraki tur: seçim kamerayı oynatmıyor, bkz. "Alternatif rotalar hangi yol belli değildi"). Ara durak varken alternatif istenmiyor (eski karar, `alternatives=false`); alternatif her rotada çıkmıyor (kısa rotalarda tek kart normal).

**Açık — alternatif seçilince "Başlat" yarım görünüyor (iki platformda, DÜZELTİLMEDİ):** orta basamakta ikinci kart sayfanın alt kenarında kalıyor; seçilince kartın "Başlat" düğmesi ekran kenarında yarıya kadar kesiliyor (dokunulabilir ama kesik). Nedeni `BottomSheetScrollView`'in orta basamakta KAYDIRILACAK taşması olmaması: gorhom kaydırma alanı en büyük basamağın yüksekliğinde, alttaki içerik ekran kenarının ALTINDA duruyor. Denendi: seçilen kartı `scrollTo` ile görünür alana getirmek — hiçbir şey yapmıyor (taşma yok), geri alındı. Seçenekler (tasarım kararı, Selim'in katmanı): (1) rota kartlarını başlangıç/varış satırlarının ÜSTÜNE almak, (2) "Başlat"ı sayfa başlığına (her basamakta görünen yere) taşımak, (3) alt karta dokununca sayfayı büyük basamağa çıkarmak (haritayı örter). Öneri: (2) — kapsül basamağında da rota hemen başlatılabilir.

**Açık — Android: sürüş ekranından dönünce rota katmanında kırmızı VARSAYILAN Google pinleri (aralıklı, bu işle ilgisiz):** alternatif seçiliyken sürüşe girip dönünce bir denemede 3 işaretçi varsayılan kırmızı pin olarak (76×105 px, biri iki kez üst üste) çizildi ve sürekli kaldı; aynı adımlar iki kez daha tekrarlanınca (en hızlı seçiliyken ve alternatifle) çıkmadı — bayrak/balon özel görünümleriyle çizildi. 2026-10-05'teki `transitionEnd` yeniden kurulumu (`katmanSurumu`) bu yarışı tamamen kapatmıyor gibi. Araştırılmadı.

**Güncelleme (2026-10-20 taraması):** 2026-10-18 "Android, iOS ile eşitlendi" kaydındaki harita yeniden kurulumu
(`HomeMap key={surum}` — Android'de sürüşten dönünce `MapView` baştan kuruluyor, işaretçiler yeni haritada ilk
çizimle yeniden oluşuyor) bu sorunu **muhtemelen kapattı, ama doğrulanmadı**: o kayıttaki emülatör doğrulaması
tek akışta bayrak/süre balonunun doğru çizildiğini gösteriyor; aralıklı olan bu yarış özellikle yeniden üretilmeye
çalışılmadı. Telefonda/emülatörde "alternatif seç → Başlat → Bitir" birkaç kez tekrarlanıp varsayılan kırmızı pin
görülmezse bu madde kapatılabilir.

**Doğrulanmayan:** gerçek cihaz. 40 m eşiği ve yakınlaşma düzeyi (`ODAK_ZOOM = 15`) elle seçildi; yürüyerek/araçla denenmedi, iki platformda da simülatör/emülatör konum atlamalarıyla görüldü. Gerçek telefonda kapalı alanda GPS 20–50 m savrulabilir; bu eşiği aşıp takibi yersiz açabilir (zararsız: harita kullanıcıya döner, konum tuşu elle kapatır) — sahada görülürse eşik büyütülür.

## 2026-10-08 — Alternatif rotalar hangi yol belli değildi (Mirza, kullanıcı bildirdi)

**Belirti:** İzmit → İstanbul rotası kurulunca 4 rota çıktı; hepsi "Alternatif" etiketliydi, balonlar rotaların ortak kısmına düşüyordu, teker teker dokunulunca harita her seferinde zıplıyordu. "Hangisi hangi yol anlamakta zorlandım."

**Neden:** (1) Kart ve balon yalnız süre/mesafe gösteriyordu, yolun adı yoktu. (2) Süre balonu rotanın %40/%60 diliminde duruyordu — dört rota yolun büyük kısmını paylaşınca balonlar ortak yola düşüyor, hangi balonun hangi çizgiye ait olduğu belli olmuyordu. (3) Kamera yalnız SEÇİLİ rotaya sığdırılıyordu: her dokunuşta harita oynuyor, seçilmeyen rotaların balonları da çerçeve dışında (yarım) kalıyordu.

**Yapılan:**

- **Yol adı etiketi (`src/services/routeVia.ts`, saf).** OSRM adımlarındaki `name`/`ref` (`RouteStep.ref` yeni; `Route.via` yeni, `computeRoutes` sıralamadan SONRA doldurur) rota başına "O-4 + O-1", "D100" gibi bir etikete çevriliyor. Her rotanın en çok yol aldığı yol temel olur (sıra: numaralı yol `O-4/D100` → otoyol/köprü/tünel adı → diğer adlar); başka bir rotayla aynı etiketi taşıyorsa o rotayı ötekilerden AYIRAN yol eklenir (en çok üç yol), turun başında belirlenen tekrarlarla ki gruptaki herkes birlikte ayrışsın. "D-100" ile "D100" aynı yol, yazılış TÜM rotalara bakılarak seçilir. Gerçek veride (İzmit → Bakırköy, 4 rota): `O-4 + O-1`, `O-4 + O-2`, `O-4 + D100`, `D100`. İlk denemede ayıran ama "Süreyya İlmen Paşa Caddesi" gibi şehir içi sokak adı seçiliyordu; numaralı yol önceliği eklendi.
- **Kart ve balon.** Kartın alt satırı "En hızlı · O-4 + D100 üzerinden" / "O-4 + O-1 üzerinden" (adsızsa eski "En hızlı"/"Alternatif"). Balonun alt satırı birden çok rotada yol adı (22 karaktere kısaltılır, bitmap sabit ölçülü), tek rotada eskisi gibi "En hızlı". Balon anahtarı `via`'yı da içeriyor (marker bitmap tuzağı).
- **Balon yerleşimi (`ayrismaBalonNoktasi`).** Her balon, rotasının ÖTEKİ rotalardan en çok ayrıştığı noktaya (seyreltilmiş aday + seyreltilmiş öteki rota, `distanceToPolylineMeters`) konur; uçlardan (%8) ve yan kenarlardan (%7) içeride, durak/uç pinlerinden `BALON_ENGEL_ORANI`, önceki balonlardan `BALON_BALON_ORANI` (0,3) uzakta; sığmazsa belirgin ayrışanlar arasında öncekilerden en uzak olan. Yerleşim rota SIRASIYLA, seçimden bağımsız: seçimi değiştirmek balonları oynatmaz, yalnız renk değişir (ilk sürüm seçiliyi önce yerleştiriyordu, her dokunuşta balonlar yer değiştiriyordu).
- **Kamera (`RouteLayer`).** Rota KÜMESİ değişince (yeni hesap) TÜM alternatifler birlikte sığdırılır (rota başına 400 noktaya seyreltilmiş); bir alternatife dokunmak kamerayı OYNATMAZ. Bu, 2026-09-17'deki "Seçim sonrası harita seçili rotaya sığdırılıyor" kararını değiştirir: dört rota arasında gezerken harita zıplamasın, hiçbir balon çerçeve dışında kalmasın (Google/Apple davranışı). Otomatik takip kararı (`useRotaOnizlemeTakibi`) artık `planner.routes` kimliğine bağlı: alternatif seçimi takibi etkilemez, yeni hesap kapatır.

**Doğrulama (2026-10-08):** Pixel 9 emülatörü, release, konum İzmit, "İstanbul" araması → 4 rota: kartlarda `O-4 + D100` (en hızlı, 1 sa 20 dk), `O-4 + O-1`, `D100`, `O-4 + O-7`; dört balon ayrı bölgelerde (kuzey O-7, kıyı D100, orta, doğu O-1) ve yol adlarıyla okunuyor; 4. karta ve bir alternatife dokununca kamera oynamadı (kıyı şeridi birebir aynı), balonlar yerinde, seçili olan yeşil. iOS simülatörü (yeni Release derlemesi): kart "En hızlı · Kirişhane Caddesi üzerinden", balonlar "4 dk Kirişhane Caddesi" / "5 dk Üstün Sokak"; tek rotada kart "En hızlı · 7. Cadde üzerinden", balon "En hızlı". Dört kapı yeşil (513 test; yeni: `routeVia` 8, `rotaEtiketi` 4, balon yerleşimi +7, sabit gerçek OSRM verisi `tests/fixtures/izmit-istanbul-rotalari.json`).

**Bilinen sınırlar:**

- Birbirine paralel giden iki rotanın (ör. `O-4 + D100` ile `D100`) balonları 110 km'lik görünümde yine yan yana/kısmen değebiliyor; okunur kalıyor. Etiketler ancak OSM'de `ref`/`name` varsa çıkar (kırsalda adsız yolda etiket yok → eski "Alternatif").
- iOS'ta dört rotalı İzmit → İstanbul denenemedi: simülatör aracı arama kutusuna yazamıyor (ekran klavyesi de güvenilir değil). iOS'ta çok rotalı görünüm yakın bir rotayla (3 rota: Kirişhane Caddesi / Muhsin Yazıcıoğlu / Üstün Sokak) doğrulandı: alternatife dokununca kamera ve balonlar yerinde kaldı, yalnız renk değişti; kod iki platformda ortak.
- Etiket "yol adı" veriyor, trafik/ücret (köprü-otoyol) bilgisi vermiyor.

## 2026-10-08 — Seçili rota yolun kendisinde belirgin (Mirza, kullanıcı bildirdi)

**İstek:** "Seçtiğim rota yalnız kartta değil, yol üzerinde belli olsun." Dört alternatifli rotada hangisinin seçili olduğu ancak karta bakınca anlaşılıyordu; haritada seçili çizgi (6 px yeşil) ile alternatifler (4 px gri) yan yana, ortak yollarda ve iOS'ta yeşil trafik çizgilerinin yanında ayırt edilmiyordu.

**Yapılan (`RouteLayer`):** seçili rota 7 px marka yeşili + altında TÜM rota boyunca 13 px beyaz kenar (casing), katman sırası açık (`zIndex`: alternatif 1 < kenar 2 < seçili 3); alternatifler 5 px soluk gri. Geçilen/kalan ayrımı (`routeTraveled` / `brand`) aynen duruyor, kenar ikisinin altında. Renkler token'dan (`colors.surface`, `brand`, `inkMuted`); `NavScreen` bu çizimi kullanmıyor, dokunulmadı.

**Doğrulama:** Pixel 9 emülatörü (İzmit → İstanbul, 4 rota; 4. karta dokununca D100 kıyı hattı kalın yeşil beyaz kenarlı, ötekiler ince gri) ve iPhone 17 Pro Max simülatörü (Serdivan içi 2 rota; alternatife dokununca yeşil/gri yer değiştirdi, yeşil trafik çizgilerinin yanında da seçili belli). Dört kapı yeşil.

**Not:** Rota konumun bulunduğu yere BİTİYORSA (ör. varış "Konumunuz", takas sonrası) tüm rota "geçilmiş" sayılıp soluk griye dönüyor — mevcut davranış (`splitRouteAtProgress`), bu işte değişmedi; ama seçili rotanın gri görünmesine yol açıyor. Gerekirse ayrı bir iş: geçilen/kalan ayrımı yalnız konum rotanın BAŞINDAYSA/üstündeyse anlamlı.

## 2026-10-08 — Önizlemede rota yeşil değil, tamamen soluk griydi (Mirza, kullanıcı telefonda gördü)

**Belirti:** Avcılar → İzmit rotası kuruldu (başlangıç elle seçildi), harita rotayı yeşil değil soluk gri gösterdi.

**Neden:** Önizleme, rotayı telefonun konumuna göre "geçilen" (soluk gri) ve "kalan" (yeşil) diye bölüyor (2026-09-09, canlı takip işi). Konum, rotaya uzaklığına bakılmadan en yakın rota noktasına oturtuluyordu (`progressOnRoute`'un `perpendicularMeters`'ı hiç kullanılmıyordu). Başlangıcı elle seçince rota kullanıcının bulunduğu yerden geçmiyor; Sakarya/İzmit'te duran kullanıcının konumu rotanın İzmit ucuna en yakın noktaya oturup rotanın TAMAMINI "geçilmiş" sayıyordu. Aynı hata, varışı "Konumunuz" olan (takaslı) rotada da vardı — 2026-10-08 seçili-rota-yolda turunda bunu not etmiştim ("Not: rota konumun bulunduğu yere BİTİYORSA…"), düzeltmemiştim.

**Yapılan (`src/screens/home/map/onizlemeBolumleri.ts`, saf):** ayrım YALNIZ rota "Konumunuz"dan başlıyorsa (`planner.origin === null`) VE konum rotanın `ROTA_UZERINDE_M` (100 m, sürüş sapma eşiği 50 m'nin iki katı) yakınındaysa yapılıyor; aksi hâlde `null` → rotanın tamamı yeşil. Önizleme planlanan bir rotayı gösteriyor; sürülmeyen rotada "geçilen" yok. Sürüş ekranı (`NavScreen`, `useNavGuide`) kendi hesabını kullanıyor, değişmedi. "Konumunuz"dan başlayan rotada davranış aynı: ilerledikçe geçilen yol grileşiyor.

**Doğrulama (2026-10-08):** Pixel 9 emülatörü, release, konum Serdivan: başlangıç Avcılar, varış İzmit (Kocaeli) → seçili `O-4` rotası baştan sona yeşil, beyaz kenarlı. `tests/onizlemeBolumleri.test.ts` 6 test (konum yok, rota başı, rota ortası, uzakta, eşik payı, elle seçilmiş başlangıç). Dört kapı yeşil.

**Doğrulanmayan:** iOS simülatörü (aynı saf mantık, kod iki platformda ortak); iPhone 13'e yeni Release kuruldu, gözle bakılmadı.

## 2026-10-08 — Konumdan başlamayan rota sürüşte ezilmesin (Mirza, kullanıcı telefonda gördü)

**Belirti (iPhone, ekran görüntüsü):** Yol Tarifi'nde başlangıç elle seçilmiş bir rota (Avcılar → İzmit) için "Başlat" denince sürüş ekranı kırmızı "Rotadan çıktın — Yeni rota aranıyor" gösteriyor; seçilen rota kullanıcının konumundan yeniden hesaplanıp EZİLİYORDU.

**Neden:** `useNavGuide` rotaya yakın başlamayan (300 m'den uzak) konumu "sapma" sayıp `offRoute` yapıyor, `NavScreen` da 10 sn'de bir rotayı KONUMDAN varışa yeniden hesaplıyordu (`REROUTE_MS`, en çok 3 deneme). Konumdan başlayan rotada bu doğru (rota zaten konumdan kurulur); elle seçilmiş başlangıçta kullanıcı doğal olarak rotanın başında değil. Yan etki: uzaktaki konum rotanın SON noktasına oturunca ilerleme %100 oluyor, "Vardınız" çıkabiliyor ve alt kart "1 dk · 0 m" yazıyordu.

**Yapılan:**

- `Navigation` parametresine `konumdan?: boolean` (varsayılan `true`); `DirectionsPanel` `origin === null` geçiriyor.
- `useNavGuide(…, rotaKonumdanBaslar = true)`: `false` iken kullanıcı rotaya İLK kez oturana kadar uzaklık ne olursa olsun `toRoute` ("Rotaya git · 35 km ötede"), sapma sayılmaz, yeniden hesap yok. Rotaya oturduktan sonra sapma normal (`offRoute` → yeniden hesap). `true`: eski davranış aynen.
- `NavScreen`: yeniden hesaplanmış rota (`hesaplananRota`, sapma ya da "Durağa ekle") konumdan başlar, o andan sonra `konumdan` gibi davranır.
- Rotadan UZAKTAKİ `toRoute`'ta referans rotanın BAŞI (ilerleme 0, oturan nokta ilk köşe): kalan yol rotanın tamamı, geçilen yol yok.
- "Vardınız" ilerleme koşulu yalnız rotaya yakınken (`perpendicularMeters ≤ 300 m`); hedefe fiilen ≤ 40 m yaklaşmak her durumda varış.

**Doğrulama (2026-10-08):** Pixel 9 emülatörü, release, konum Serdivan: Avcılar (elle) → İzmit/Kocaeli, Başlat → "Rotaya git · 35 km ötede", alt kart "1 sa 29 dk · 125 km"; 30 sn sonra hâlâ aynı, rota yeniden hesaplanmadı (önce 7. sn'de "1 dk · 0 m"). Konumdan başlayan rota (Serdivan → Körfez) eskisi gibi. `tests/useNavGuide.test.ts` +6 test (uzak + konumdan değil → toRoute kalır; varsayılan hâlâ offRoute; oturduktan sonra sapma offRoute; uzak konum "Vardınız" demez; hedefe yaklaşınca varış; uzakta kalan yol tamamı). Dört kapı yeşil.

**Doğrulanmayan / not:**

- iOS: simülatör aracı arama kutusuna yazamadığı için iOS'ta elle seçilmiş başlangıç denenmedi; mantık iki platformda ortak (`useNavGuide`). iPhone 13'te bakılmalı.
- Sürüş ekranında "Durağa ekle" hâlâ rotayı KONUMDAN yeniden kurar (eski karar); elle seçilmiş başlangıçlı bir rotada durak eklemek rotayı konumdan başlatır. Bu turda dokunulmadı.
- Başka şehirde duran kullanıcı için "Rotaya git · 35 km" yol tarifi vermiyor, yalnız mesafe söylüyor; rotanın başına kadar yönlendirme kapsam dışı.

## 2026-10-08 — Rota çizgisinin köşeleri yuvarlak (Mirza, kullanıcı bildirdi)

**İstek:** "Rota oluştururken dönüşleri keskin gösterme, ovalleştir, modern yap o çizgileri."

**Neden keskindi:** Kütüphane çizgi birleşimi zaten yuvarlak (`react-native-maps` `Polyline` varsayılanı `lineJoin='round'`, `lineCap='round'`); sorun çizim değil GEOMETRİ: OSRM (`overview=full`) kavşak köşelerini olduğu gibi (90°'lik) veriyor, çizgi testere dişi görünüyordu.

**Yapılan:** `src/utils/polylineYumusat.ts` (saf): dönüş açısı ≥ 25° olan her köşe için köşeden iki yana 16 m (en çok komşu parçanın yarısı kadar, böylece yaylar üst üste binmez) geri gidilip iki nokta arası ikinci dereceden Bezier yayıyla (kontrol noktası köşe) çiziliyor; yay başına 2–8 örnek. Hafif virajlar (< 25°, yolun kendi eğri noktaları), düz parçalar, ilk/son nokta ve çakışık noktalar aynen. O(n): 40 bin nokta < 200 ms (testte), pratikte birkaç ms.

**YALNIZ ÇİZİM:** yumuşatılmış kopya sadece `<Polyline coordinates>`'a gidiyor; yay köşeyi 16 m'ye kadar içeri keser, bu yüzden ilerleme/sapma/mesafe/balon hesapları ORİJİNAL noktalardan yapılıyor (`RouteLayer`: rota kümesi başına bir kez `Map`, geçilen/kalan konum değişince; `NavScreen`: `rotaBolumleri`'nden). Durak/varış/başlangıç pinleri orijinal koordinatta.

**Doğrulama:** `tests/polylineYumusat.test.ts` 9 test (düz değişmez, hafif viraj değişmez, 90° yay, orijinalden en çok yarıçap sapma, kısa parçalarda yaylar binmez, U dönüşü, çakışık nokta, 40 bin nokta süre). Pixel 9 emülatörü, release: önizlemede (Serdivan içi rota) ve sürüş ekranında köşeler yuvarlak.

**Bilinen sınır:** yarıçap sabit 16 m (zoom'dan bağımsız); uzak zoom'da yaylar görünmez, çok yakın zoom'da (zoom 19+) 16 m büyük görünebilir. Yarıçap `YUMUSATMA_YARICAPI_M`'de tek sabit.

## 2026-10-10 — Klavye çekmeceyi örtüyordu (Mirza, kullanıcı iPhone'dan bildirdi)

**Bildirilen:** il/ilçe çekmecesinde ("Şanlıurfa" ilçe araması) klavye açıkken liste klavyenin altında kalıyor, "iller aşağı kaymıyor", klavye ana sayfadaki arama çekmecesi gibi aşağı çekilerek indirilemiyor.

**Neden:** `Sheet` bir RN `Modal`'ı; `Modal` klavyeden habersiz. Klavye açılınca panel yerinde kalıyor, sabit 364 yükseklikli liste ve "Uygula" klavyenin altına giriyordu (kaydırınca da alt satırlar görünmüyordu). Listelerde `keyboardDismissMode` yoktu ve ilçe aramasında bir il seçilince klavye açık kalıyordu (`keyboardShouldPersistTaps="handled"`).

**Yapılan:**

- `Sheet`: klavye yüksekliğini dinler (`keyboardWillChangeFrame` iOS, `keyboardDidShow/Hide` Android) ve klavyeyle aynı sürede panelin alt boşluğunu/`maxHeight`'ını ve "İptal"in `maxHeight`/opaklığını animasyonlar. Panel klavyenin ÜSTÜNE oturur, üst güvenli alana kadar kısalır; klavye açıkken "İptal" gizlenir. Yükseklik = `pencere − endCoordinates.screenY` (Android'de `endCoordinates.height` sistem gezinme çubuğunu düşüyor: Pixel 9'da 312 dp, gerçek 336 dp → panel klavyenin altına kaçıyordu).
- `Sheet`: tutamaç + başlık aşağı çekilince (`GestureDetector`, `Modal` içinde `GestureHandlerRootView`): klavye açıksa YALNIZ klavye iner, ikinci çekiş paneli kapatır.
- `ProvincePicker`: iki listede `keyboardDismissMode="on-drag"`; liste yüksekliği `height: 364` + `flexShrink: 1` + `minHeight: 96` (klavyede kısalır); il seçilince `Keyboard.dismiss()`.
- `MapSheet.onAnimate`: sayfa daha alçak basamağa inerken `Keyboard.dismiss()`. Arama panelinde sayfayı aşağı çekince klavye açık kalıp küçük sayfanın üstünü örtüyordu. gorhom'un `enableBlurKeyboardOnGesture`'ı denendi, Android'de klavyeyi kapatmadı (klavye durumunu kendi takip ediyor) → açık çağrıya geçildi.

**Doğrulama (2026-10-10):**

- Android (Pixel 9 emülatörü, debug, gerçek ekran klavyesi): il seçici — klavye açıkken panel klavyenin üstünde, "Uygula" görünür, liste 5-7 satır; listeyi sürüklemek klavyeyi kapatır; il seçince klavye kapanır, ilçe listesi tam boy; ilçe araması + dokunma + "Uygula" çalışır ("Ankara · Keçiören" uygulandı). Başlığı çekmek: 1. çekiş klavye, 2. çekiş paneli kapatır. Ana sayfa arama paneli: sayfayı aşağı çekince klavye iner. Giriş ekranı: alanlar klavyenin üstünde, sürükleyince kapanır.
- iOS (iPhone 17 Pro simülatörü, gerçek ekran klavyesi, debug + Metro): il/ilçe — "urfa" yazınca liste klavyenin üstünde, "Uygula" görünür; "Şanlıurfa"ya dokununca klavye iner, ilçe listesi tam boy (kullanıcının bildirdiği ekran); ilçe aramasında klavye açıkken liste yukarı kaydırılınca klavye kapanır; başlığı çekmek: 1. çekiş klavye, 2. çekiş paneli kapatır. Ana sayfa arama paneli: sayfayı tutamaçtan aşağı çekince klavye iner. Hesap Ayarları: "Ad" ve en alttaki "Şifreni gir" alanı klavyenin üstüne kayar, sürükleyince klavye kapanır. Araç formu (elle giriş): sayı klavyesinde "Bitti" çubuğu, dokununca kapanır. Puan ver: yorum alanında "Bitti" çıkar, kapatır. Marka seçici (klavyesiz `Sheet`): liste, kaydırma, "Listede yok, elle gir", "İptal" bozulmadı. Hiçbir ekranda veri kaydedilmedi/gönderilmedi.
- Simülatörün ekran klavyesi: bu Xcode'da Simulator.app yok, ekranı Claude paneli sunuyor ve cihaz "donanım klavyesi bağlı" sanıyordu (klavye hiç çıkmıyordu). Çözüm: CoreSimulator'ın `SimDevice.setHardwareKeyboardEnabled:keyboardType:error:` çağrısı küçük bir Objective-C aracıyla `0` verilerek yapıldı (Simulator.app'in "I/O > Keyboard > Connect Hardware Keyboard" menüsünün yaptığı), iş bitince `1` ile geri alındı. Aynı yol sonraki iOS klavye doğrulamalarında kullanılabilir.

**Doğrulanmayanlar:** Android'de araç formu, hesap ayarları ve puan ver (oturum gerektiriyor; emülatörde oturum açmadım/hesap oluşturmadım) — Android'de bu üç ekranın klavyesi hiç denenmedi. iOS'ta Giriş/Kayıt: oturumu kapatmak gerekirdi, simülatördeki hesaba geri girilemediği için yapılmadı; Android'de Giriş denendi (alanlar klavyenin üstünde, sürükleyince kapanır), Kayıt Giriş'le aynı `AuthLayout`'u kullanıyor.

**Bilinen sınır:** Android'de ana sayfa arama paneli içerik ekranı doldurmadığında listeyi sürüklemek klavyeyi kapatmaz (kaydırma hiç başlamıyor; iOS'ta bu durum ayrıca denenmedi). Android'de klavye geri tuşuyla/klavyenin aşağı okuyla kapanır; sayfa tutamacından çekmek de kapatır.

## 2026-10-10 — Giriş ekranı sadeleştirildi (Mirza, kullanıcı istedi)

**İstek:** "Giriş yap ekranı çok karmaşık; şifremi unuttum ve hesap oluştur yan yana olsun, hesap oluştur çok aşağıda kaldı."

**Önce:** başlık + açıklama cümlesi, alanlar, "Şifremi unuttum", "Giriş yap", "Misafir olarak devam et", misafir notu, "Destekle iletişime geç" düğmesi, yasal paragraf, üç yasal bağlantı satırı ve en altta "Hesabın yok mu? Hesap oluştur" — ekran görüntüsünde ~10 öğe, "Hesap oluştur" en altta.

**Şimdi:** alanlar → "Giriş yap" → tek satırda **"Şifremi unuttum" (sol) · "Hesap oluştur" (sağ, kalın)** → "Misafir olarak devam et". Altta tek küçük yasal paragraf: üç yasal metin cümlenin İÇİNDE alt çizgili bağlantı, altında alt çizgili "Destekle iletişime geç" bağlantısı.

**Kaldırılanlar:** başlık altı açıklama cümlesi ("Araç profilin ve kayıtlı tercihlerin hesabına bağlı."), misafir notu ("Harita, istasyonlar ve rota hesabı misafir olarak kullanılabilir…"), destek DÜĞMESİ (bağlantıya indi), ayrı yasal bağlantı satırı (cümleye gömüldü), alt "Hesabın yok mu?" satırı. **Korunanlar:** Apple 5.1.1(i) gizlilik bildirimi ve üç yasal metne erişim (hâlâ ekranda ve dokunulabilir), KVKK cümlesi "işlenir" (rıza değil, bkz. 2026-09 yasal kararlar), destek e-postası erişimi.

**Dikkat — bilgi kaybı:** misafir notu kalktı; misafire "Profil/araç/puan hesap gerektirir" bilgisi giriş ekranında artık verilmiyor (misafir profili ayrı ekranda hesaba geçişi zaten gösteriyor). Geri istenirse `LoginScreen`'de "Misafir olarak devam et"in altına bir `footnote` olarak eklenebilir.

**Kodda:** `AuthLayout.intro` isteğe bağlı (giriş vermiyor, kayıt veriyor). Ortak `YasalBaglanti` (`LegalLinks.tsx`, iç içe `Text` bağlantısı, `yasalMetniAc`) `LoginScreen`'de kullanılıyor; `SupportEmailButton`/`LegalLinks compact` giriş ekranında artık kullanılmıyor (başka ekranlarda kullanılıyor, bileşenler duruyor). Kayıt ekranına dokunulmadı.

**Doğrulama (2026-10-10):** iOS (iPhone 17 simülatörü) ve Android (Pixel 9 emülatörü), debug + Metro. Her iki platformda: yeni düzen aynı; "Hesap oluştur" → kayıt ekranı açılıyor, geri dönüyor; boş "Şifremi unuttum" → "Şifreni sıfırlamak için geçerli e-posta adresini yaz."; boş "Giriş yap" → "E-posta ve şifre gerekli."; klavye açıkken alanlar, "Giriş yap" ve iki bağlantı klavyenin üstünde. iOS: gömülü "KVKK Aydınlatma Metni" bağlantısı tarayıcıda `eroute.tr`'yi açtı; "Destekle iletişime geç" simülatörde e-posta hesabı olmadığı için "E-posta hesabı gerekli" uyarısı verdi (beklenen). **Denenmedi:** gerçek giriş (hesap bilgisi yok, çıkış yapılmadı), "Misafir olarak devam et" (anonim hesap oluşturur — bu turda dokunulmadı), "Kullanım Koşulları"/"Gizlilik Sözleşmesi" bağlantıları (KVKK ile aynı `YasalBaglanti`), Android'de bağlantılar/destek.

## 2026-10-10 — Kayıt ekranı sadeleştirildi (Mirza, kullanıcı istedi)

**İstek:** "Hesap oluştur ekranı da çok kalabalık, sadeleştir"; örnek ad/e-posta metinlerinde kişi adı olmasın; "Kullanım Koşulları ve Gizlilik Sözleşmesi metin içinde uzun ve kaba görünüyor — kutucuk olsun, kullanıcı işaretlesin".

**Önce:** başlık + açıklama cümlesi, 3 alan ("Selim", "ornek@eposta.com" örnekleri), "Şifre en az 6 karakter" alt notu, 4 satırlık onay metni (iki yasal metin + "uygunsuz, saldırgan veya yanıltıcı içerik paylaşmayacağımı…"), KVKK cümlesi, 3 yasal bağlantı satırı, düğme, en altta "Zaten hesabın var mı? Giriş yap".

**Şimdi:** başlık → 3 alan (örnekler: "Adın", "E-posta adresin", "En az 6 karakter" — kişi adı yok, şifre kuralı placeholder'da) → **tek onay kutusu**: "Kullanım Koşulları ve Gizlilik Sözleşmesi'ni kabul ediyorum." (iki isim alt çizgili bağlantı) → "Hesap oluştur" → hemen altında "Zaten hesabın var mı? Giriş yap" → en altta tek satır "Verilerin KVKK Aydınlatma Metni'ne göre işlenir."

**Denenip bırakılan:** iki yasal metni ayrı "çip" kutucukları yapmak (`YasalCip`) — kullanıcı "böyle değil, kutucuk olsun kullanıcı işaretlesin" dedi (istenen onay KUTUSUYDU, çip değil); `YasalCip` silindi.

**Korunan:** zorunlu onay kutusu (UGC; bkz. "Kayıtta zorunlu kutu" kararı), boş/eksik alan doğrulamaları, KVKK "işlenir" (rıza değil). **Kaldırılan:** onay satırındaki "uygunsuz, saldırgan veya yanıltıcı içerik paylaşmayacağımı; … hesabımın kapatılabileceğini biliyorum" cümlesi. Sıfır tolerans maddesi koşullar sayfasında (`eroute.tr/kullanim-kosullari`, kayıt ve giriş buraya bağlı) duruyor; Apple 1.2 koşulların bunu açıkça belirtmesini ve kullanıcının koşulları kabul etmesini istiyor, ikisi de sağlanıyor. **Risk:** App Review ekranda görünür bir uyarı cümlesi isterse bu cümle geri eklenmeli (`RegisterScreen` onay satırının altına bir `footnote` olarak).

**Kodda:** `RegisterScreen` yeniden kuruldu; ortak `YasalBaglanti` (`LegalLinks.tsx`) giriş ve kayıtta; onay satırı `PressableScale` (checkbox) içinde iç içe `Text` bağlantıları — bağlantıya dokunmak tarayıcıyı açar, kutuyu DEĞİŞTİRMEZ (iOS'ta doğrulandı).

**Doğrulama (2026-10-10):** iOS (iPhone 17 simülatörü), debug + Metro: yeni düzen; boş "Hesap oluştur" → üç alan hatası + kutu hatası ("Hesap oluşturmak için sözleşmeyi kabul etmelisin."); kutuyu işaretlemek kutu hatasını kaldırıyor; onay metnindeki bağlantı gerçek gizlilik sayfasını (`eroute.tr`) açıyor ve kutuyu değiştirmiyor (bu, önceki iki satırlı sürümde denendi; son sürümde aynı yapı); "Giriş yap" bağlantısı giriş ekranını açıyor; klavye açıkken üç alan görünür. Android (Pixel 9 emülatörü): ara sürümlerde aynı düzen, bağlantı Chrome'u açıyor, kutu işaretlenebiliyor. **Denenmedi:** gerçek hesap oluşturma (hesap oluşturmadım), Android'de SON kısa onay satırı ve klavye açıkken Android kayıt düzeni.

**Yan etki (Android testi):** emülatörde yanlış bir dokunuşla "Misafir olarak devam et" basıldı ve Firebase'de anonim (misafir) bir hesap oluştu; kayıt/hesap verisi yok, uygulamanın kendi "Giriş yap" çıkışıyla (anonim hesabı silme onayı) temizlenebilir.

### Selim'e not — 2026-10-10 (Mirza): klavye, giriş ve kayıt ekranları

Senin katmanındaki dosyalara üç iş dokundu (hepsi `main`'de, ayrıntılar yukarıdaki üç 2026-10-10 kaydında). Bilmen gerekenler:

- **`Sheet` artık klavyeye duyarlı** (il/ilçe, marka seçici, Android seçim menüsü kullanıyor). Klavye açılınca panel klavyenin üstüne oturuyor ve kısalıyor; **içine koyduğun sabit yükseklikli liste `flexShrink: 1` taşımalı** (`ProvincePicker.sabitAlan` gibi), yoksa klavyede taşar. Başlığı aşağı çekmek: 1. çekiş klavyeyi indirir, 2. çekiş paneli kapatır. `MapSheet`, daha alçak basamağa inerken klavyeyi kapatıyor.
- **Giriş ekranı sade:** "Şifremi unuttum" + "Hesap oluştur" tek satırda; açıklama cümlesi, misafir notu ve destek düğmesi kalktı (destek artık altta alt çizgili bağlantı). `AuthLayout.intro` isteğe bağlı.
- **Kayıt ekranı sade:** tek onay kutusu "Kullanım Koşulları ve Gizlilik Sözleşmesi'ni kabul ediyorum"; örnek ad/e-posta metinlerinde kişi adı yok. Ortak `YasalBaglanti` `LegalLinks.tsx`'te (iç içe `Text` bağlantısı; kutuyu değiştirmez).
- **Geri alınabilir iki ödün:** (1) onay satırından "uygunsuz içeriğin kaldırılıp hesabımın kapatılabileceğini biliyorum" cümlesi çıktı — App Review ekranda görünür uyarı isterse `RegisterScreen`'e `footnote` olarak geri ekle; (2) giriş ekranından misafir notu çıktı.
- **Test edilmedi:** iPhone'da gerçek cihaz (Release derlemesi yenilenmedi); Android'de araç formu/hesap ayarları/puan ver klavyesi ve son kayıt onay satırı; gerçek hesap oluşturma.
- **Not:** `LegalLinks` içindeki `compact` kipi ve varsayılan bileşen artık hiçbir ekranda kullanılmıyor (`YasalBaglanti` ve URL sabitleri kullanılıyor) — istersen sil. **→ Silindi (Selim, 2026-10-11):** varsayılan `LegalLinks` bileşeni ve `compact` kipi kaldırıldı; dosyada URL sabitleri, `yasalMetniAc` ve `YasalBaglanti` kaldı.

## 2026-10-10 — E-posta alanı tam görünsün (Mirza, kullanıcı bildirdi)

**Bildirilen:** giriş yaparken e-posta yazılınca adres tam görünmüyor (giriş, hesap oluşturma ve benzeri her formda).

**Neden:** `ListInputRow` (etiket solda, girdi sağda) satırı etiketle girdiye EŞİT böldü: `ListRow`'un başlık kabı `flex: 1`, girdi de `flex: 1`. "E-posta" gibi kısa bir etiket bile satırın yarısını alıyor, adres kalan ~yarıya sıkışıp ~16 karakterden sonra kayıyordu. Eşit pay, "En yüksek güç (kW)" gibi uzun etiketler kırpılmasın diye bilerek konmuştu (bkz. `ListInputRow` eski yorumu).

**Yapılan:** `ListRow`'a `titleFit` eklendi: başlık kabı içeriği kadar (`flexShrink: 1`, en çok %55 — uzun etiket yine `titleLines` kadar sarar), girdi geri kalan alanın tamamını alır. `ListInputRow` bunu kullanıyor; böylece düzeltme giriş, kayıt, Hesap Ayarları ve araç formunun hepsine tek yerden gidiyor. Başka `ListRow` kullanımı (`titleFit` verilmeyen) aynen eski davranışta.

**Doğrulama (2026-10-10):** iOS (iPhone 17 + 17 Pro simülatörleri) ve Android (Pixel 9 emülatörü), debug + Metro. Giriş ve (iOS) kayıt formunda `mecelik1905@gmail.com` (21 karakter) tam, 31 karakterlik adres de tam görünüyor (iOS ve Android); simülatörün ASCII `text` eylemi iOS'ta `@`/`.`'yı `'`/`ç` yazdığı için adres iOS'ta bozuk yazıldı ama uzunluk sınaması geçerli. Hesap Ayarları: e-posta satırı tam, "Mevcut şifre" / "Yeni şifre (tekrar)" etiketleri kırpılmadan. Araç formu (elle giriş): "Batarya (kWh)", "En yüksek güç (kW)" etiketleri tam, değerler sağda. Profil sayfasındaki e-posta da tam. **Denenmedi:** Android'de Hesap Ayarları/araç formu (oturum gerektirir), çok büyük yazı boyutu (Dynamic Type), 40+ karakterlik adres (alan yine yatay kayar, tek satırlık `TextInput` sınırı).

## 2026-10-10 — İstasyon kümeleri yakınlığa göre analiz edildi; kesir zoom'da şişme düzeltildi (Mirza, kullanıcı istedi)

**İstek:** "İstasyon pin gruplarını kamera yakınlığına göre analiz et, belli yakınlıkta gruplamadan çıksın."

**Yöntem:** Canlı `provinceStations` verisinden İstanbul (3.316), Ankara (1.735), Sakarya (223) istasyonu **yalnız okundu** (Admin kimliği, yazma yok; kopya geçici klasörde, repoda değil). Uygulamanın kendi `buildStationIndex`/`queryMapItems` kodu 390×700 pt çerçeveyle z12–18, 0,5 adımla çalıştırıldı (Kadıköy, Maslak, Kızılay, Serdivan).

**Bulgu 1 — kapanış eşiği (z16) doğru yerde, değiştirilmedi.** Kümeleme kapatılırsa 30 pt'lik pinlerden kaçı başka pine değiyor (İstanbul / Ankara / Sakarya): z15 %40 / %37 / %34 · z15,5 %29 / %25 / %28 · **z16 %17 / %16 / %22** · z17 %6 / %6 / %9. Maslak çerçevesinde z15'te 47 tekil pin ve 18 üst üste çift, z15,5'te 40 pin / 11 çift, z16'da 30 pin / 1 çift. Yani z16'dan önce kapatmak dolu bölgelerde pinleri yığar. Eşik artık tek sabit: `CLUSTER_OFF_ZOOM = 16` (`src/types/map.ts`); ekranda ≈ 700 m. Ayar için: büyüt → daha geç aç (kümeler sokak görünümüne kadar sürer), küçült → daha erken aç (pinler yığılır; ölçüm yukarıda).

**Bulgu 2 — asıl sorun geçişteydi (düzeltildi).** supercluster tam sayı kademe biliyor; `queryMapItems` kesir zoom'u AŞAĞI yuvarlıyordu (z15,9 → kademe 15). 56 pt'lik eşik fiilen 79 pt (z15,5) ile 112 pt (z15,99) oluyor; küme içindeki en uzak iki pin Maslak z15,5'te 131 pt, z14,5'te 133 pt arayla gruplu kalıyordu (ekranın dörtte biri), z16,0'da hepsi bir anda patlıyordu (14 küme → 30 pin). Kararlar'daki "eşik ekranda 56 pt" sözü ihlal ediliyordu.

**Yapılan:** kesir zoom artık YUKARI yuvarlanıyor (`Math.ceil`); eşik kademeye göre 28–56 pt, kümedeki hiçbir pin ekranda 56 pt'den uzak değil. Bunun için indeks kademesi `CLUSTER_OFF_ZOOM` (16) da kümeli kuruldu (eski `CLUSTER_MAX_ZOOM = 15` kalktı, yerine `CLUSTER_OFF_ZOOM`); z ≥ 16'da ham nokta. Küme dokunma yakınlaşması (`expansionZoom`) 16 ile sınırlı (kademe 17 yok). İndeks kurulumu ihmal edilebilir yavaşladı (İstanbul 3.316 nokta: ~1,0 → ~1,2 ms Node'da).

**Sonuç (gerçek veri, Maslak z15,5):** öncesi 3 tekil + 13 küme, en geniş küme 131 pt; sonrası 14 tekil + 14 küme, en geniş 39 pt. z16 ve üstünde fark yok. Kızılay/Kadıköy aynı yönde (z15,5: Kızılay 4 → 7 tekil).

**Doğrulama (2026-10-10):** `tests/stationClusters.test.ts` +6 test (z15,5'te 70 pt arayla çift ayrı, 30 pt arayla birleşik; 15,01–15,99 arası 60 pt çift hiç birleşmez; z16'da 5 pt arayla bile ayrı; z15,99'da 5 pt arayla hâlâ kümede; `expansionZoom` ≤ 16). Mutasyon denemesi: `Math.floor`'a geri alınca iki test kırılıyor. iOS simülatörü (iPhone 17 Pro, Maslak konumu, debug + Metro): z15,00 → 7 küme/4 tekil (kümeler "2–5", sıkı), z15,26 → 7/10, z15,38 → 6/10, z17,64 → tümü tekil; "5" kümesine dokununca z16,61'e yakınlaşıp 5 istasyon ayrı pin oldu (günlükte 0 küme, 7 tekil). **Denenmedi:** simülatörde 15,5–16 bandı görsel olarak (iOS simülatöründe pinç-uzaklaşma zoom'u küçültmedi), Android, gerçek telefon. Pin etiketleri z ≥ 15'te açılıyor (`StationLayer.etiketliZoom`, Selim'in dosyası) — 15–16 aralığında artık daha çok tekil pin var, etiketler yan yana gelebilir; telefonda bakılmalı.

### Ek (aynı gün, kullanıcı telefonda baktıktan sonra): kapanış z14,9'a indi; rota koridoru hiç kümelenmez

**1) Kapanış eşiği 16 → 14,9.** Kullanıcı telefondan z15–16 arasında bir Maslak/Etiler uydu görünümünün ekran görüntüsünü attı ("bu açıdayken hepsini göster"): "2/3" kümeleri hâlâ vardı. Tekil pinlerde etiket vardı (yalnız z ≥ 15'te çıkıyor), kümeler de vardı (benim düzenlemede yalnız kapanışın altında) → görünüm z15–16. İsteğe uyularak `CLUSTER_OFF_ZOOM` **14,9** yapıldı (yukarıdaki "z16 doğru yerde" bulgusu kullanıcı kararıyla aşıldı; bedeli bilerek kabul edildi: kümeleme kapatılınca 30 pt'lik pinlerin başka pine değme oranı İstanbul/Ankara/Sakarya'da z15'te %40/%37/%34, z16'da %17/%16/%22). Neden 15 değil 14,9: uygulamanın AÇILIŞ yakınlığı (Google zoom 15) `zoomForViewport` ile ölçülünce 14,99x çıkıyor; tam 15 eşiğinde ilk açılışta kümeler kalıyordu (simülatörde görüldü). Sabit artık kesirli olabilir: supercluster kademesi `KADEME_TAVANI = ceil(OFF)` ile türetiliyor. Geri almak: `src/types/map.ts` → `CLUSTER_OFF_ZOOM = 16`.

**2) Rota koridoru hiç kümelenmez.** İstek: "rota oluşturulduğu zaman rota üzerinde küme pin olmasın, istasyonlar direkt gözüksün." `useMapStations` `source` verilince (yalnız rota koridoru: `RouteLayer` önizleme ve `NavScreen` sürüş kullanıyor) `queryMapItems(…, kumele=false)` ile her yakınlıkta ham nokta döndürüyor. Sınır aynı: çerçevedeki merkeze en yakın 250 istasyon. İl/alan haritası (normal ana ekran) 14,9 kuralıyla kümelenmeye devam ediyor.

**Doğrulama:** `tests/stationClusters.test.ts` 13 test (kumele=false: düşük zoom'da kümelenmez, limit uygulanır), `tests/hooks.test.ts` +1 (source ile zoom 10'da iki istasyon ayrı pin; il yüklemesi yok), mutasyon denemesi: hook `kumele`'yi `true`'ya çevirince test kırılıyor. iPhone 17 Pro simülatörü (Maslak): açılış görünümünde (z≈15,0) küme yok, tüm istasyonlar tekil pin; Maslak → Taksim Meydanı rotası kuruldu: tüm rota boyunca küme balonu yok, koridor istasyonları tekil pin. **Görülen bedel:** rota tüm uzunluğuyla göründüğünde (z≈11–12) Etiler/Beşiktaş/Kabataş kesimlerinde pinler yığın hâlinde üst üste biniyor (kümeler tam bunun için vardı); açılış görünümünde de bazı pinler kısmen örtüşüyor. İstenirse alternatif: yalnız çok uzaklaşınca (örn. z < 12) kümelemek. **Denenmedi:** Android, gerçek telefon, sürüş ekranı (`NavScreen`) simülatörde (aynı hook, aynı seçenek), uzun şehirlerarası rota (250 pin sınırı).

**Selim'e:** `RouteLayer.tsx` (satır ~61 "aynı kümeleme katmanıyla") ve `StationLayer.tsx` (`source` yorumu "kümelenir") yorumları artık yanlış; Mirza kendi katmanı dışında olduğu için dokunmadı, güncellenmeli. `StationLayer.etiketliZoom` (≥ 15) eşiği kümeleme eşiğine (14,9) çok yakın; 14,9–15 arası pinler etiketsiz. **→ Yorumlar güncellendi (Selim, 2026-10-11);** etiket eşiğine dokunulmadı (`CLUSTER_OFF_ZOOM` yorumu yakınlığı kasıtlı sayıyor).

## 2026-10-11 — Rota koridorunda pin ayıklama: Android'de kasma ölçüldü ve giderildi (Mirza, kullanıcı istedi)

**İstek:** "Android ve iOS için test et, her telefonda en optimize şekilde çalışsın." Önceki tur kümeyi kapattı (14,9) ve rota koridorunu hiç kümelemez yaptı; bunun performans bedeli ölçüldü.

**Ölçüm A — kaç öğe çiziliyor (gerçek veri, uygulamanın kendi `queryMapItems` kodu, 4 ekran boyutu):** ana harita, kümeleme kapanırken (z14,9) İstanbul'da p95 ≈ 47–61, en kötü 74–94 pin (360×640 → 430×800); tablet (820×1100) p95 ≈ 127, en kötü 145. Bunlar ÜST SINIR: analiz kısıtlı (erişimi sınırlı) istasyonları da sayıyor, uygulama filtre ile gizliyor. Sorgu süresi p95 ≤ 0,17 ms — hesaplama sorun değil.

**Ölçüm B — Android emülatörü (Pixel 9, debug), `dumpsys gfxinfo`, aynı kaydırma betiği:** ana harita Maslak, 31 pin: takılan kare %7,4 (medyan 16 ms). İstanbul→Ankara (449 km) rota önizlemesi, koridor 250 pin (üst sınır): **%49–62 takılma, medyan 31 ms, p99 101–450 ms**. Aynı rota, koridor pinleri kapalı: %3,4.

**Neden:** kümesiz modda rota boyunca 250 pin (hepsi native bitmap) üst üste binip okunmayan bir zincire dönüyordu; maliyet pin başına native marker.

**Çözüm:** `cakismaAyikla` (`src/services/stationClusters.ts`): kümesiz (rota koridoru) modda `KORIDOR_AYIKLAMA_BITIS_ZOOM` (15) altında birbirine `KORIDOR_PIN_ARALIGI_PT` (36 pt, pin çapı 30 pt) içindeki pinlerden yalnız en güçlü (`maxPowerKw`, boşsa en sona, eşitte kimlik) çizilir. Küme balonu YOK (kullanıcı isteği korundu); yaklaşınca (zoom ≥ 15) hepsi ayrı pin. Öncelik güce bağlı, merkeze uzaklığa değil: kaydırırken aynı pinler kalır, pin ekleme/çıkarma (her biri bitmap) en aza iner.

**Sonuç (aynı rota, aynı betik, debug):** koridor 250 → 8 pin; takılan kare **%5,6 – %10,6, medyan 16 ms, p99 17 ms**. Kontrol: ayıklamayı geçici kapatınca (eşik 0) aynı rota yine %49–62 → kazanç ayıklamadan. (Bir ara ölçümde geçici günlük satırı yüzünden %46 görülmüştü; günlük kaldırıldı, günlüksüz yeniden ölçüldü.)

**iOS:** simülatör, aynı kod yolu. Maslak→Kocaeli (103 km) rotasında 7 koridor pini, küme yok, okunaklı; ana harita 14,9 görünümünde küme yok. **iOS'ta kare hızı ÖLÇÜLMEDİ** (Instruments gerekir; simülatör sayıları gerçek cihazı yansıtmaz).

**Test:** `tests/stationClusters.test.ts` +5 (güçlü kalır, bilinmeyen güç en sona, eşitlikte kimlik kararlı, aralığın dışındaki çift ikisi çizilir, bitiş zoom'unda ayıklama yok) ve kümeli modda ayıklama olmadığı; `tests/hooks.test.ts` koridor testleri güncellendi. Dört kapı temiz (549 test).

**Bilinen sınır:** yoğun ama kısa rotalarda (z ≥ 15) ayıklama yok, hepsi çizilir (≤ 250 sınırı). Debug emülatör sayıları mutlak değil, ORAN anlamlı; Release telefonda daha iyi beklenir ama ölçülmedi. Aralık (36 pt) ve bitiş zoom'u (15) tek sabit; çok ayıklıyor ya da az ayıklıyorsa oradan ayarlanır.

### Mirza'ya not — 2026-10-11 (Selim): `GOOGLE_GIZLILIK_URL` kullanılmıyor

Ölü `LegalLinks` bileşenini sildim (senin 10 Ekim notun). Onunla birlikte `GOOGLE_GIZLILIK_URL` sabitini (`src/components/LegalLinks.tsx`) kullanan yer kalmadı; sabiti bıraktım. Aynı dosyadaki yoruma göre Google Maps Platform Hizmet Şartları §3.2.2(a) kullanıcıya İKİ metnin de bildirilmesini istiyor, ama Hesap ekranı (`AccountScreen`) yalnız "Google Haritalar Ek Hizmet Şartları"na bağlantı veriyor, Google Gizlilik Politikası'na vermiyor. **Karar ve iş sende:** ya Hesap ekranına ikinci bağlantıyı ekle, ya da gerekmediğine karar verip sabiti (ve `components/index.ts` dışa aktarımını) sil. Benim dosyam ama bu iş için dokunabilirsin.

## 2026-10-11 — App Store Connect durumu ve 1.1.1 arşivi (Mirza, kullanıcı istedi)

**Mağaza durumu (App Store Connect'ten okundu, 2026-10-11):** yayında **1.1.0 (7)** (6 Ekim'de yüklendi, repoya HİÇ yansımamıştı: repoda 1.0.0 / build 6 yazıyordu). TestFlight yüklemeleri: 1.1.0 (7), 1.0.0 (6), 1.0.0 (5), 1.0.0 (4) iki kez "Failed" (eksik `NSMotionUsageDescription`, bkz. önceki kayıt). **1.1.1 "Prepare for Submission" taslağı açık**; build bağlı DEĞİL, "What's New" boş, ekran görüntüleri (7/10) devralınmış, review bilgisi/demo hesap dolu, yayın "otomatik, herkese anında".

**Build numarası:** 1.1.0 (7) zaten var; Apple farklı sürümde aynı numarayı kabul eder ama TestFlight'ta karışmasın diye 1.1.1 için **8** seçildi (`app.config.ts` `buildNumber: '8'`). Android `versionCode` 2 (Play'e hiç yüklenmediyse 1 de olurdu; yükseltilmesi zararsız).

**Arşiv (2026-10-11):** `npm run prebuild:ios:release` + `pod install` + `xcodebuild … archive` → `build/ERoute-1.1.1-8.xcarchive` (160 MB, gitignore'da). Doğrulama: `ARCHIVE SUCCEEDED`; Info.plist sürüm 1.1.1, build 8, `NSLocalNetworkUsageDescription` yok, `ITSAppUsesNonExemptEncryption=false`; `main.jsbundle` gömülü; bundle `com.eroutes.app`, takım `2U56CW5JDG`. Arşivdeki imza "Apple Development" (otomatik imzada beklenen); Apple Distribution imzası dışa aktarma/yükleme sırasında atılır. `build/ExportOptions.plist` (app-store-connect, upload) hazır.

~~**YÜKLEME YAPILMADI** (Mirza'nın Apple hesabı ister). Yol: `open build/ERoute-1.1.1-8.xcarchive` → Organizer → Distribute App → App Store Connect → Upload; ya da `xcodebuild -exportArchive -archivePath build/ERoute-1.1.1-8.xcarchive -exportOptionsPlist build/ExportOptions.plist -exportPath build/export-8 -allowProvisioningUpdates`. Sonra: build işlenince 1.1.1 sayfasında seç, "What's New" yaz, "Add for Review".~~ — **Yanlış, düzeltildi (2026-10-15):** bu satır yüklemeden ÖNCE yazılmıştı ve yükleme sonra yapıldığı hâlde güncellenmemişti.

**Gerçek durum — build 8 YÜKLENDİ (2026-10-11 00:43 yerel saat).** Kaynak: Xcode dağıtım günlükleri (`/var/folders/…/T/ERoute_2026-10-11_00-42-07.722.xcdistributionlogs`; geçici klasör, silinebilir). Sürüm 1.1.1, build 8, `app-store-connect` / `upload` seçenekleriyle: `UPLOAD SUCCEEDED with no errors`, Delivery UUID `3d9478d0-d1ae-4bbc-8637-a50b44905e44`, 24,6 MB, uyarı listesi boş. 00:38'de 1.1.1 (7) yüklemesi de başarılı görünüyor (Delivery `2ab086a0-1b95-4ce4-9751-3183b44d1c2d`).

- **Yüklenen arşiv 13 Ekim değişikliklerinden ÖNCEKİdir.** Selim'in sürüş konum tuşu / iOS kamera takibi düzeltmesi, ölü kod temizliği ve Expo SDK 57.0.28 hizalaması build 8'de YOK.
- **2026-10-15'te `main`'den 1.1.1 (8) arşivi yeniden alındı** (`ARCHIVE SUCCEEDED`, `main.jsbundle` içinde `surusKamerasi` var) ama sürüm + build numarası yüklenmiş olanla aynı → Apple reddeder, **yüklenmemeli**. Yüklenen arşiv yerelde `build/ERoute-1.1.1-8-ESKI-13-Ekim-oncesi.xcarchive` adıyla duruyor.
- **Selim'in değişikliklerini göndermek için** `app.config.ts` → `buildNumber: '9'`, `npm run prebuild:ios:release` + `pod install` + yeniden arşiv gerekir. 1.1.1 henüz incelemeye gönderilmediyse build 9 aynı sürümde seçilir; gönderildiyse 1.1.2'ye kalır.
- **Bilinmiyor:** App Store Connect'te build 8'in işlenip işlenmediği, 1.1.1'e bağlanıp bağlanmadığı, "What's New"un yazılıp yazılmadığı, incelemeye gönderilip gönderilmediği. 11 Ekim'den sonra App Store Connect okunmadı.

## 2026-10-13 — Sürüş ekranı: konum tuşu ilk dokunuşta çalışmıyordu, kamera konumu takip etmiyordu, gece listesi beyazdı (Selim, kullanıcı bildirdi)

**Bildirilen:** (1) Gece sürüşünde çekmecedeki istasyon listesi koyu zeminde beyaz kart olarak çiziliyor. (2) Sürüş ekranında "konumuma dön" ilk dokunuşta çalışmıyor, ikincide çalışıyor. (3) Ana ekrandaki konum tuşunun davranışı (ilk dokunuş telefonun baktığı yön, ikinci dokunuş kuzeye kilit) sürüş ekranına da konsun.

**Kök neden (2) — iOS'ta kamera takibi hiç çalışmıyordu:** `NavScreen`'in iOS dalı her konum okumasında iki ayrı çağrı yapıyordu: `animateCamera({ center })` ve hemen ardından AYNI render'da `setCamera({ heading })`. `react-native-maps` yeni mimaride `setCamera`'yı `[GMSMapView setCamera:]` ile anında uyguluyor ve eksik alanları haritanın O ANKİ (animasyon ortası) kamerasından dolduruyor: ikinci çağrı birincisini iptal edip merkezi eski yerde bırakıyor. Yön her okumada değiştiği için merkez hiç ilerlemiyor, sürücü ekranın kenarına kayıyordu. Bu, 2026-09-15 "Rota ekranı konumuma dön" kaydındaki hatanın (kural: _süren `animateCamera` ile aynı render zincirinde `setCamera` çağıran effect tetikleme_) NavScreen'de unutulmuş ikinci örneğiydi. "İlk dokunuşta çalışmıyor" belirtisi de buradan çıkıyordu: `takip` false→true geçince yön effect'i `ortala`'nın animasyonunu kesiyordu; ikinci dokunuşta `takip` zaten true olduğu için effect çalışmıyordu.

**Yeniden üretim (iOS simülatörü, iPhone 17 Pro, `xcrun simctl location start --speed=20` ile gerçek rota üzerinde):** HEAD'deki kodla "410 m sonra sağa" anında mavi nokta ekranın SOL KENARINDA (merkezden ~190 pt solda), harita rotaya dönmüş ama konumu takip etmiyor. Düzeltmeyle rotanın aynı yerinde nokta ekran merkezinde.

**Yapılan:**

- Üç kamera effect'i (iOS merkez, Android birleşik, iOS yön) TEK effect'e indi: her konum/yön değişiminde tek `animateCamera({ center, heading, pitch, zoom })`, iki platformda aynı. `setCamera` kalmadı.
- Kip `takip: boolean` yerine üç değerli (`none` / `follow` / `heading`, ana ekrandaki `TrackingMode` ile aynı değerler, aynı simgeler). Kip geçişini effect değil `konumTusu` tek çağrıyla uyguluyor; kip effect bağımlılığında yok.
- Döngü: kapalı → **gidiş yönü** (harita yöne dönük, eğim 45°) → **kuzeye kilit** (yön 0, eğim 0) → gidiş yönü. Elle kaydırınca kapanır. Simgeler ana ekranla aynı: boş ok / dolu ok (kuzey kilidi) / kuzey çizgili ok (gidiş yönü). Etiket yapılacak eylemi söylüyor.
- Saf karar `src/utils/surusKamerasi.ts` (`surusKamerasi`, `sonrakiSurusTakibi`), testi `tests/surusKamerasi.test.ts`.
- Gece listesi: `ListSection`/`ListRow`'a isteğe bağlı `koyu` (ListSection çocuklara kendiliğinden geçirir), yeni tokenlar `colors.surfaceDark` / `colors.separatorDark`. "Vardınız" kartı da aynı sebeple `koyu`. Çağıranlar `koyu` vermedikçe davranış değişmedi.

**Karar — ilk basış neden "gidiş yönü", ana ekranda neden "takip":** ana ekran kuzeye sabit bir harita, ilk basış yalnız konuma götürür (`follow`), ikinci basış pusula yönüne döner. Sürüş ekranı zaten gidiş yönüne dönük takiple başlar; "konumuma dön" burada o görünüme dönmek demek. Kapalıdan ilk basış bu yüzden `heading`'e gidiyor, ana ekrandaki `follow`'a değil. Yön kaynağı pusula değil `guide.heading` (rotadan gelen yön — 2026-10-05 sürüş kamerası kararı).

**Doğrulama (iOS simülatörü, iPhone 17 Pro, debug + Metro):** durağan ve hareket halinde (`simctl location start --speed=20`). Haritayı kaydır → tek dokunuş: harita İLK basışta merkeze döndü ve yöne dönük takibe girdi (durağanken de, hareket halindeyken de). İkinci dokunuş kuzeye kilit (düz, kuzey yukarı), üçüncü yöne dönük. Hareket halinde iki takip kipinde de (gidiş yönü, kuzey kilidi) nokta ekran merkezinde kaldı. Gece görünümü `gece` geçici olarak zorlanarak (sim saati gündüz; zorlama geri alındı, kodda yok): çekmecedeki liste koyu kart, beyaz başlık, açık gri alt metin. `typecheck`, `lint`, `format:check`, `test` temiz (555 test).

**Doğrulanmadı:** Android (emülatör açılmadı; Android dalı zaten tek çağrıydı, davranışı değişmedi — yalnız bağımlılık dizisi `kameraYonu`ya geçti). Gece "Vardınız" kartı (varışa gidilmedi, yalnız aynı bileşenin liste hâli görüldü). Gerçek cihazda GPS (simülatör düzgün bir akış veriyor, gerçek GPS'te yön gürültüsü olabilir). Pusula aşamalarında (`toRoute`/`offRoute`) iOS'ta yön artık anlık `setCamera` değil animasyonlu `animateCamera` ile dönüyor; kısa süreli takılma olursa yön için `useCompassHeading`'in eşiği büyütülebilir.

**Mirza'ya not:** `NavScreen` senin katmanın; kamera effect'leri ve konum tuşu değişti (yukarıdaki sahiplik tablosuna satır eklendi). Yeni bir kamera çağrısı eklerken tek `animateCamera` kuralını koru.

## 2026-10-13 — Ölü kod ve güvenlik taraması (Selim, kullanıcı istedi)

**İstek:** "Gereksiz kodları tara; ölü kod, güvenlik açığı vs. olmasın."

**Yöntem:** `knip` (kullanılmayan dosya/export/bağımlılık), `tsc --noUnusedLocals --noUnusedParameters`, kimlik bazlı `grep` doğrulaması (knip'in "kullanılmıyor" dediği her şey tek tek aranıp barrel dışında kullanıcı olup olmadığına bakıldı), `npm audit`, takipli dosyalarda gizli anahtar taraması, `firestore.rules` ve `app.config.ts` okuması, URL kurma/`Linking.openURL`/`eval` kalıpları.

**Silinen ölü kod (kullanıcısı yoktu, davranış değişmedi):**

- Bileşenler: `Badge`, `Input`, `MapAppButtons`; `SupportEmailButton`'ın düğmesi (yalnız `destekEpostasiAc`/`SUPPORT_EMAIL` kullanılıyordu → `components/destekEpostasiAc.ts`'e taşındı).
- Hook'lar: `useAreaStations` (+ `filterToViewport`, `Region`, 5 test — üretimde `useMapStations` kullanılıyor), `usePlaceSearch` (yerini `useUnifiedSearch` almıştı), `useVehicle`.
- Servis/veri: `isFirebaseConfigured`, `getUserProfile`, `listVehicles`, `requestsUsedToday`, `VEHICLE_MAKES`, `modelsForMake` (veri dosyasındaki kopya; hook kendi türevini kullanıyor), `sonYerEkle`/`sonIstasyonEkle` (v1 yazıcıları; v1 anahtarları artık yalnız ilk açılışta okunup `recents:v2`'ye birleştirilir), `SORT_PREFERENCES`/`SORT_PREFERENCE_LABELS`, `env.googleMapsIosConfigured`.
- Script: `scripts/scanGoogleStations.ts` (yalnız `throw` eden devre dışı taslak; politika CLAUDE.md'de duruyor).
- Bağımlılıklar: `@react-navigation/bottom-tabs` (hiçbir yerde import edilmiyordu, glass tab denemesinden kalmış), `@types/supercluster` (supercluster 9 kendi tiplerini getiriyor).
- Yalnız belge: `.env.example`'a `GOOGLE_PLACES_API_KEY` eklendi (`scripts/geocodeEpdk.ts` okuyor, listede yoktu); CLAUDE.md'deki `useAreaStations`/`scanGoogleStations` anmaları güncellendi.

**Bilerek bırakılanlar:**

- `@shopify/flash-list`: knip "kullanılmıyor" diyor ama `@gorhom/bottom-sheet`'in `BottomSheetFlashList`'i peer olarak ister (`StationListPanel`, `RouteStationsPanel` kullanıyor).
- `scripts/applyEpdkAccess.ts`: npm script'i yok ama `match-epdk` akışının belgelenmiş ikinci adımı.
- `GOOGLE_GIZLILIK_URL`: ayrı karar bekliyor (2026-10-11 "Mirza'ya not").
- Barrel (`services/index.ts` vb.) yeniden dışa aktarımları ve yalnız dosya içinde kullanılan `export`'lar (ör. `HARITA_KENARI`): ölü kod değil, dışa açık yüzey; knip gürültüsü.
- Eski belgeler (`docs/perf-rota-olusturma-2026-09-09.md` vb.) tarihsel, silinen sembollere atıf yapıyor; düzeltilmedi.

**Güvenlik bulguları:**

1. **Gizli anahtar:** takipli dosyalarda yok; `.env`, `*.pem`, `*.p8`, `scripts/.credentials/` `.gitignore`'da. İyi.
2. **Firestore kuralları:** varsayılan kapalı, alan beyaz listeli, sahiplik yoldan çıkıyor, misafir yazamıyor, `serverTimestamp` zorunlu, collection-group listesi `userId == auth.uid` ile kısıtlı. Değişiklik gerekmedi.
3. **`app.config.ts`:** `allowBackup: false`, gereksiz Android izinleri bloklu, arka plan konumu kapalı, şifreleme beyanı doğru. Not: `withUserScriptSandboxingDisabled` plugin'i Xcode "User Script Sandboxing"i kapatıyor (build zamanı sertleştirmesi; "module map file not found" hatası için bilinçli) — kabul edilmiş risk, yalnız derleme makinesini etkiler.
4. **İstemci kodu:** `eval`/`innerHTML` yok; dış URL'lerde (`directionsUrl`, TomTom, `mailto`) kullanıcı girdisi `encodeURIComponent`'ten geçiyor; `Linking.openURL` yalnız sabit/kurulmuş URL alıyor; günlükte (`console.warn`) kişisel veri yok.
5. **`npm audit`: 43 → 37** (kritik 1 → 0, yüksek 26 → 24). Düzeltilen (bu sürümde, `npm update` ile YALNIZ ilgili paketler, `audit fix` bütün ağacı oynattığı için kullanılmadı): `shell-quote` 1.10→1.12 (**kritik**, komut enjeksiyonu; dev sunucusu zincirinde), `brace-expansion`, `source-map-js`, `decode-uri-component`+`query-string` (`@react-navigation/core` 7.21.13→7.23.0 ile kalktı; derin bağlantı çözümlemesinde DoS).
   **Kalan 37**: hepsi Expo/React Native/Metro araç zinciri (`@expo/cli`, `metro*`, `node-forge` ← kod imzalama sertifikaları, `xcode`/`uuid` ← config plugin'leri) ya da `firebase`'in Node'da kullandığı `@grpc/grpc-js`. Uygulama paketine girmiyorlar (RN'de Firestore WebChannel kullanır, grpc-js değil) ve `npm audit`'in önerdiği "düzeltme" `expo@44` / `react-native@0.72` gibi **eski sürüme düşmek**; Expo SDK matrisini bozar (CLAUDE.md → "Sürümleri elle yükseltme"). Çözüm: sonraki Expo SDK yaması + `npx expo install --fix`.
6. **Sürüm kayması (düzeltilmedi, haberdar et):** `npx expo install --check` → `expo-navigation-bar` 57.0.2 (beklenen ~57.0.3), `expo-splash-screen` 57.0.9 (~57.0.10), `react-native-worklets` 0.10.2 (beklenen 0.10.1). Bu paketler native; değiştirmek yeni iOS/Android derlemesi ister, bu işin kapsamı dışında.
7. **Yerel `.env` (repoda değil):** Selim'in makinesindeki `.env`'de artık okunmayan `EXPO_PUBLIC_GOOGLE_DIRECTIONS_API_KEY` ve `GOOGLE_PLACES_API_KEY` duruyor. Directions kaldırıldı (kod okumuyor, pakete girmiyor), ama anahtar Google Cloud'da hâlâ geçerli: **kullanılmıyorsa silinmeli ya da kısıtlanmalı**.

**Doğrulama:** `typecheck`, `lint` (kullanılmayan import dahil), `format:check`, `test` 550/550; `expo export` iOS + Android paketleri derlendi (bütün import'lar çözülüyor); iOS simülatöründe açılış, istasyon detayı, hesap sayfası, araçlar listesi, araç ekleme formu ve marka seçici (yeni `@react-navigation/core` ile) elle gezildi.

**Mirza'ya not:** `src/services`, `src/hooks`, `src/config/env.ts` senin katmanın; silinenlerin hiçbirinin kullanıcısı yoktu (knip + grep). Yeni bir servis fonksiyonu eklerken barrel'a eklemeden önce gerçekten kullanıldığından emin ol; kullanılmayan "olur da lazım olur" fonksiyonları buraya birikiyordu.

## 2026-10-13 — Dal temizliği ve güvenlik yamaları (Selim, kullanıcı istedi)

**Dal temizliği (git):**

- Yerel: `main` dışındaki 49 merge edilmiş dal (`-d`, git ancak birleşmişleri siler) + main'e girmemiş eski dördü (`feature/liquid-glass-redesign` 12 commit, `selim/harita-hedef-secimi` 1, `…-v2` 2, `selim/navscreen` 2; hepsi 8–9 Eylül, kullanıcı sildirdi) silindi. Eski dördünün yedeği: `~/Desktop/Projects/e-routes-eski-dallar-2026-10-13.bundle` (`git bundle verify` geçti; `git clone <bundle>` / `git fetch <bundle> <dal>` ile geri alınır). Yerelde yalnız `main` kaldı.
- Uzak (`origin`): merge edilmiş 38 dal silindi (37 `selim/*` + `esma/kt1-veriyi-tanima`). Açık PR yoktu. `origin/mirza/*`: önce dokunulmadı (kullanıcı "Mirza'nınkilere dokunma" demişti); sonra kullanıcı açıkça "Mirza'nın merge edilmiş dallarını da sil" dedi ve 112 merge edilmiş dalın hepsi silindi (açık PR yoktu, hepsi `main`'in atası; silinen adların listesi oturum geçici dizininde, uçları `main` geçmişinde). **Merge edilmemiş 3 Mirza dalı KALDI** ve silinmedi: `mirza/aboveslot-navscreen`, `mirza/liquid-glass-gorev-10-11`, `mirza/main-conflict-ve-hiz-siniri-duzeltme` (iş içeriyorlar; kararı Mirza versin). Uzakta artık yalnız `main` + bu üç dal var.
- Worktree: dizini kalmamış iki kayıt `git worktree prune` ile temizlendi; `nerede-kaldiyssan-devam-et-bc930d` worktree'si DOSYALARIYLA durdu, yalnız `selim/paket-4-cila` checkout'u `--detach` ile bırakıldı (dalın silinebilmesi için).
- **Bilerek bırakılan:** `git stash` içindeki "liquid-glass redesign WIP (Codex, limit doldu, yarım)" kaydı — silinen dalın işi; kullanıcı stash'in silinmesini istemedi.
- Silinen dal adı ve uç SHA'larının listesi (94 satır) yalnız oturumun geçici dizininde; merge edilmişlerin uçları zaten `main` geçmişinde erişilebilir.

**Güvenlik yamaları (ikinci tur):** `npm audit` 37 → **19** (hepsi `high`, `moderate`/`low`/`critical` sıfır).

- `overrides` (package.json): `@grpc/grpc-js ^1.14.6` (Firebase JS SDK `~1.9.0` sabitliyordu, yüksek önemli `getAuthContext` açığı), `uuid ^11.1.1` (`xcode`, `gaxios`, `teeny-request`'in 7.x/9.x kopyaları; v3/v5/v6 tampon sınırı). Doğrulama: `xcode` ile gerçek `ERoute.xcodeproj` ayrıştırıldı + uuid üretildi, `firebase-admin`/`google-gax`/`gaxios`/`teeny-request`/`@firebase/firestore` Node'da yüklendi, `expo export` iki platform, 550 test, simülatörde açılış.
- **Kalan 19 hepsi iki kaynaktan ve ÜST AKIMDA DÜZELTME YOK:** `braces <=3.0.3` (en son yayımlanan sürüm 3.0.3; Metro/Expo CLI dosya eşleme) ve `node-forge <=1.4.0` (en son 1.4.0; `@expo/code-signing-certificates`). Zinciri oluşturan `expo`, `react-native`, `metro*`, `@expo/*` girdileri bunların yansıması. Hepsi **geliştirme/derleme zamanı** araç zinciri; uygulama paketine girmiyorlar. `npm audit fix --force` bunları "çözmek" için `expo@44`/`react-native@0.72`'ye düşürür — YAPMA. Üst akım yama yayımlayınca `npm update braces node-forge` yeter.
- SDK 57 yama hizalaması (`npx expo install --fix`): `expo` 57.0.23→57.0.28, `expo-constants` →57.0.21, `expo-glass-effect` →57.0.4, `expo-location` →57.0.21, `expo-navigation-bar` →57.0.3, `expo-splash-screen` →57.0.10. **`react-native-worklets` 0.10.2'de SABİT KALDI** (0.10.1 debug açılışta çöküyor — 2026-09-17); `expo install --fix` onu geri indirmesin diye `package.json` → `expo.install.exclude`'a yazıldı. Artık `npx expo install --check` "Dependencies are up to date" diyor.
- Doğrulama (iOS): `npm run ios` ile native proje yeniden üretildi, Pods kuruldu, Debug derleme **başarılı**; simülatörde açılış, konum noktası, yakın istasyon mesafeleri (konum değişince güncellendi), cam sayfa, konum tuşu takibi çalıştı. `typecheck`/`lint`/`format:check`/`test` (550) temiz, `expo export` iOS+Android temiz.

**Doğrulanmadı:** Android (emülatör açılmadı; `expo-navigation-bar` yalnız Android'de etkili, 57.0.2→57.0.3 yama düzeyi). Gerçek cihaz. Yayın (Release) derlemesi.

**Mirza'ya not:** yeni `pod install` + derleme gerekir (native modül sürümleri). `package.json`'daki `overrides` ve `expo.install.exclude` bilerek; kaldırma. `main`'e girmemiş Mirza dalların varsa (özellikle `mirza/aboveslot-navscreen`, `mirza/liquid-glass-gorev-10-11`, `mirza/main-conflict-ve-hiz-siniri-duzeltme` dokunulmadı) rebase'te `package-lock.json` çakışması çıkabilir: `main`'inkini al, `npm install` çalıştır.

## 2026-10-14 — Koyu tema (Selim, kullanıcı istedi; iOS + Android)

**İstek:** "hem iOS'ta hem Android'de koyu tema yapmaya başla" → ardından "hiçbir yerde koyu temadan kaynaklı ya da başka bir şeyden kaynaklı hata olmasın".

**Karar — nasıl açılır:** yalnız ELLE seçim (Tercihler → "Koyu tema"), varsayılan AÇIK, telefonun temasını İZLEMEZ. Seçim `src/store/themeMode.ts`'te (AsyncStorage `theme-mode:v1`). Sistemi izlememe kararı kullanıcının; bu yüzden native taraf (`userInterfaceStyle: light`, `withAndroidLightTheme`) DEĞİŞMEDİ, koyu tema tamamen JS katmanında.

**Mimari:**

- `src/theme/index.ts`: `Palette` tipi, `darkColors` (açık palettekiyle AYNI anahtar kümesi — TypeScript zorlar), `createType(palette)`; eski `colors`/`type` açık tema olarak duruyor.
- `src/theme/useTheme.ts`: `useTheme()`, `useColors()`, `makeStyles((c, t) => ({…}))`. Statik `StyleSheet.create` yerine bileşen içinde `useMemo`.
- Yeni tokenlar: `inkSurface` (koyu lacivert YÜZEY — `ink` koyu temada açık metin rengi olduğu için zemin olamaz), `brandFill`/`dangerFill` (DOLGU; üstünde beyaz metin — `brand`/`danger` koyuda metin olarak okunsun diye açılaştı).
- 38 bileşen, 28 ekran/panel, `RootNavigator` (formSheet seçenekleri + `NavigationContainer` teması palete bağlı), `App.tsx` (zemin, `StatusBar`) geçirildi. Betik + elle düzeltme; kural testi: `tests/temaKurali.test.ts`.
- `Appearance.setColorScheme(seçili)` (App.tsx): yerel uyarı kutuları, klavye, anahtarlar, form sayfaları seçili temayı izler. Android gezinme çubuğu da (`NavigationBar.setStyle`).
- Harita: normal haritada `karanlikHaritaStili` (daha önce yalnız gece sürüşünde); NavScreen koyu temada HER ZAMAN gece görünümü, açıkta güneşe göre (`geceMi`). Pinler bitmap: tema değişince `key` ile yeniden kurulur.
- Harita karo yer tutucusu: Google yüklenmemiş karoları açık gri/bej çiziyor ve stil buna etki etmiyor → koyu temada `HaritaPerdesi` (`onMapLoaded` ya da en geç 12 sn). Açılış animasyonu her temada AÇIK (native splash ve logo görseli açık zeminde tasarlı).

**Yolda bulunan ve düzeltilen hatalar:** (1) Uydu/Hibrit karolarının ikonu koyu temada görünmezdi; (2) giriş logosu koyu zeminde kare kutu gibi duruyordu → yuvarlak köşe; (3) manevra bandı/varış pini `ink` zeminle beyaza dönerdi → `inkSurface`; (4) `BottomSheetFlashList` kullanımdan kalktığı için LogBox uyarısı veriyordu → `FlashList` + `useBottomSheetScrollableCreator`; (5) Android'de koyu tema açıkken açılışta harita bej parlıyordu.

**Doğrulama:** iOS (iPhone 17 Pro simülatörü) ve Android (Pixel 9 API 36 emülatörü): ana ekran, istasyon listesi/detayı, yol tarifi, sürüş (hareketli, manevra bandı, Bitir, varış, çıkış onayı), Tercihler, Hesap, Araçlar, araç formu, Filtreler, Harita Modları, Giriş/Kayıt, il seçici, yerel uyarı kutuları. `typecheck`, `lint`, `format:check`, `test` (560) temiz.

**Bilinen sınırlar:** açık tema seçiliyken telefon koyuysa uygulama açık kalır (bilerek). Koyu seçili kullanıcıda uygulama açılırken tercih async okunduğu için ilk karede kısa süre açık zemin görünebilir (açılış animasyonu zaten açık). Android debug derlemesinde native splash'ten sonra birkaç siyah kare var — açık temada da var (JS paketi yüklenirken), koyu temadan değil; release'te doğrulanmadı. Kümeler (`ClusterMarker`) arayüzden tetiklenip görülmedi; renkleri token düzeyinde doğrulandı. Gerçek cihaz ve release derlemesi denenmedi.

**Mirza'ya not:** yeni ekran/bileşende `colors`/`type`'ı modül düzeyinde import etme (`tests/temaKurali.test.ts` kırmızı olur); `makeStyles`/`useColors` kullan. Dolgu için `brandFill`/`dangerFill`, koyu yüzey için `inkSurface`.

### Ek — 2026-10-20: `main` ile birleştirme ve iki düzeltme (Selim)

Dal 14 Ekim'den beri `main`'in 62 commit gerisindeydi; birleştirmede 12 dosyada çakışma çıktı (Mirza'nın filtre,
uydu camı, Durağa ekle, rota rozeti, Android eşitleme işleri). Hepsi iki tarafı koruyarak çözüldü; Mirza'nın yeni
stilleri `makeStyles`'a taşındı (`ActionTile` `kompakt`, panellerdeki `filtreBos`/`temizle`, `MapChrome`/`QuickFindBar`
`…Koyu` stilleri, `RootNavigator` `FORM_SHEET_FILTRE`), `StationFiltersScreen`'deki yeni `YakinListe` temaya bağlandı.
Uydu/hibrit koyu cam (`haritaCamiKoyu`) koyu temayla birlikte çalışır; standart harita koyu temada yine koyu stil.

- **Bilinen sınır kapandı:** koyu seçili kullanıcı açılışta ilk karede açık zemin görmüyor — `useThemeHydrated`
  (`themeMode.ts`), `App` ağacı ve açılış animasyonu tercih okunana kadar bekliyor.
- **Perde yeniden kurulumda da:** Mirza'nın "sürüşten dönünce ana harita baştan kurulur" (`HomeMap key={surum}`)
  işiyle birlikte `HaritaPerdesi` yalnız ilk açılışta çalışıyordu; koyu temada dönüşte harita bej parlayabilirdi.
  `useHaritaYuklendi(anahtar)` artık kurulum anahtarına göre yeniden kapanıyor.
- Ayrı kalan değişiklik: `HomeContext.ODAK_ZOOM` 15 → 11,5 commit'lenmemiş bir denemeydi, kullanıcı isteğiyle geri alındı (15).
- **Doğrulama (koyu tema, birleştirme sonrası):** iOS (iPhone 17 Pro simülatörü, 13 Ekim debug derlemesi + Metro):
  açılış (açık parlama yok), ana ekran, Filtreler (km çipleri, km listesi, "Daha fazla göster", kırmızı/pasif
  "Filtreleri temizle"), listeden istasyon detayı, Harita Modları, uydu + koyu cam çipler/kapsül, Yol Tarifi,
  4 karolu kart ("Durağa ekle", "Haritalarda / aç" kelime sınırında bölünüyor — Mirza'nın beklediği). Android
  (Pixel 9 API 36, 13 Ekim debug derlemesi + Metro): ana ekran, istasyon kartı, Yol Tarifi, "Sürüş güvenliği"
  yerel penceresi, sürüş ekranı, "Navigasyonu bitir?" ve **sürüşten dönüş**: art arda 8 karede harita bölgesi
  hep koyu (ortalama parlaklık 22–47; bej yer tutucu ~220 olurdu); 3. karede yeniden kurulan haritanın üstünde
  perde görülüyor, 8. karede koyu harita + rota. Dört kapı temiz (684 test).
  **Denenmedi:** gerçek cihaz, release derlemesi; Android'de `react-native-maps` yamalı yeni derleme (yama
  rota çizgisiyle ilgili, tema değil).

## 2026-10-16 — Selim'in yarım bıraktıkları (1.1.2 hazırlığı) (Mirza, kullanıcı istedi)

Kaynak: Selim'in 2026-10-01 kod incelemesinin "düzeltilmedi / dokunulmayan küçükler" listesi, 2026-10-11 ve 2026-10-13 notları. Hepsi `mirza/surum-1-1-2` dalında, iş başına ayrı commit. Dört kapı temiz (typecheck, lint, format:check, test 568).

| #   | Konu                                                         | Karar / sonuç                                                                                                                                                                                                                                                                                                                                                           |
| --- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | `NavScreen` kamera effect yorumu                             | "Kip bağımlılıkta yok, tuşa basınca effect ayrıca çalışmaz" yanlıştı: `kameraYonu` kipe bağlı, `heading` ↔ `follow` geçişinde effect bir kez daha çalışıyor. Zararsız (iki çağrı AYNI hedefi taşıyor); yorum düzeltildi, kod aynı.                                                                                                                                      |
| A2  | Tanınmayan soket (`other`, ör. CCS1) AC sayılıyordu          | `stationMatchesTier` / `stationTiers` artık `other`'ı ne AC ne DC sayıyor; türü bilinen soket yoksa istasyon her filtreye uyar (soketsizle aynı kural), etiket akım tipinden türer. Karışık istasyonda karar yalnız bilinen soketlere göre. Test: `tests/stationFilters.test.ts`.                                                                                       |
| A3  | Çevrimdışıyken puan gönder/sil düğmesi sonsuza dek dönüyordu | `setDoc`/`deleteDoc` sunucu onayını bekleyip çözülmüyor. `src/services/writeTimeout.ts` → `withWriteTimeout` (10 sn), `deadline-exceeded` ile reddeder; `toUserMessage` bunu zaten "İnternete ulaşılamıyor…"a çeviriyor. **Yazma İPTAL EDİLMEZ**: kuyruktaki puan bağlantı gelince yine gider (belge kimliği uid olduğundan idempotent).                                |
| A4  | Ara durağa yaklaşırken manevra bandı boş kalıyordu           | OSRM her bacağı `arrive` ile bitirip yenisini `depart` ile açıyor; `manevra()` her `arrive`'ı varış sayıp `null` dönüyordu. Artık yalnız rotanın SON adımındaki `arrive` `null` (→ `phase: 'arrived'`); ara durakta banner "N m sonra durak" / "Şimdi durak" der, ardındaki `depart` "sonra ..." satırına yön uydurmaz. `yonMetni(modifier, type)`: `arrive` → "durak". |
| A5  | `invalidateProvince` hiçbir yerden çağrılmıyordu             | Silindi (+ `store/index.ts` dışa aktarımı, iki testten biri; diğeri `resetStationStore` ile aynı korumayı sınıyor).                                                                                                                                                                                                                                                     |
| B2  | Google Gizlilik Politikası bağlantısı                        | Hesap ekranına "Google Gizlilik Politikası" satırı eklendi (`GOOGLE_GIZLILIK_URL`); Maps şartları §3.2.2(a) iki metni de ister. İki adres 200 döndü. Sabit artık kullanılıyor, silinmedi.                                                                                                                                                                               |

**Doğrulama (2026-10-16, Android emülatörü, Pixel 9 API 36, Release, `docs/android-test-yardimcilari/drive.py` ile):**

- **A4:** solarşarj'ı ara durak yapıp (Serdivan, 4,2 km, iki bacak) sürüldü. Durağa girişte "sonra durak — 355. Sokak" (ardındaki satır), ardından ana satır "202 m sonra durak" → … → "38 m sonra durak" → "Şimdi durak", geçince sıradaki gerçek manevra ("88 m sonra sola"). Düzeltmeden önce son dönüşten durağa kadar banner BOŞTU.
- **B2:** Hesap ekranında "Google Gizlilik Politikası" satırı görünüyor; dokununca tarayıcı açılıyor (emülatörde Chrome ilk-kurulum ekranı, bilinen durum), geri tuşu uygulamaya dönüyor.
- **A1, A5:** yorum / ölü kod, davranış değişmedi. **A2, A3:** yalnız birim testle doğrulandı (cihazda değil).
- **iOS'ta hiçbir şey cihazda doğrulanmadı** (simülatör paneli çalışmıyor, bkz. Tuzaklar).

**Çıkmaz/yan yoldaki duraklar — ÇÖZÜLDÜ (aynı gün).** Durak bir yan yolun ucundaysa (benzin istasyonu otoparkı, çıkmaz sokak) ya da rota kendi üstünden geçiyorsa (Agora rotasında Çark Caddesi gidişte ve dönüşte AYNI yol) bir konum iki ilerlemeye de uyuyordu; `projectOntoPolyline` hafızasız "en yakın segment" seçtiği için ilerleme gidiş ↔ dönüş bacağı arasında sıçrıyor, sürüş ekranı durağa son ~100 m'de çıkış manevrasını gösteriyordu.

- **Çözüm:** `projectOntoPolylineNear(point, polyline, cumulative, hintMeters)` (`utils/geo.ts`): en yakından `PROJEKSIYON_ADAY_PAYI_M` = 5 m içindeki bütün segmentler aday; aralarından SON bilinen ilerlemeye en yakın olan seçilir, geride kalan 2 kat cezalı (eşitlikte ileri: uçtan dönen sürücü dönüş bacağına geçer, gecikme ≤ ~3 × uca kalan mesafe). İpucu yalnız adaylar arasında eşitliği bozar; konum gerçekten tek yere yakınsa (ışınlanma, yeniden hesap, tünel çıkışı) ipucu ezilir. `perpendicularMeters` ipucundan bağımsız gerçek en yakın mesafe: rotadan çıkma kararı değişmedi.
- **Bağlantı:** `progressOnRoute(..., hintMeters)`; `useNavGuide` son ilerlemeyi `{route, progress}` durumunda tutuyor (render'da `ref` yasak, varış/oturma mandalları gibi koşullu `setState`; ipucu = sonucun kendisi olunca kararlı, en çok bir ek render). Rota değişince (yeniden hesaplama) ipucu yok sayılır. Başka çağıran yok (`remainingWaypoints`, koridor taraması ipucusuz kaldı).
- **Gerçek geometride ölçüm** (Agora rotası, 8,2 km, 2 bacak): ilerleme geri sıçraması eski izdüşümde 10 m adımla **126**, 30 m adımla **42**; yenisinde **0**.
- **Emülatör (Release, Agora durağı):** durağa giriş, "sonra durak — 611. Sokak", "Şimdi durak" ve çıkış kesintisiz, çıkış manevrası durağın ÖNÜNE geçmiyor; çıkıştan varışa kalan mesafe örneklerde hiç artmadı (3300 → 1800 m, 60 örnek). 30 m/s'de bir kez 2,8 → 3,1 km tutarsız örnek görüldü, 12 m/s'de ve gerçek geometride yeniden üretilemedi (emülatör konum akışı/örnekleme; algoritma değil).
- **Test:** `tests/projeksiyonIpucu.test.ts` (8).
- **Bilinen küçük bedel:** köşede, geride kalan segmentin ucu da aday olduğundan ilerleme en fazla ~5 m geri kalabilir; bir sonraki okumada düzelir.

**Yapılmadı:**

- **B1** (il balonlarında kategori filtresi sayıyı etkilemiyor): ürün kararı, 1.1.2'ye alınmadı.
- **Aynı çevrimdışı askıda kalma** başka iki yazmada da var, dokunulmadı: `contentSafety.blockUser` (`setDoc`) ve `users.updateUserProfile` (`updateDoc`). A3'teki `withWriteTimeout` oraya da takılabilir.
- Sürüm 1.1.2 / build 9 yükseltmesi ve yeni arşiv: ayrı iş.

**Tuzaklar (bu turda bulundu):**

- **Xcode 27.1'de `Simulator.app` yok** ve Claude'un simülatör paneli (`mcp__Claude_Code_iOS_Simulator__control`) CoreSimulator'u yükleyemiyor ("couldn't be loaded because its executable couldn't be located"). `xcrun simctl` ve `expo run:ios` çalışıyor (derle, kur, aç, `simctl io screenshot`); **dokunma/kaydırma yapılamıyor.** iOS'ta etkileşimli test için telefon ya da çalışan bir panel gerekir.
- **`expo prebuild --clean --platform android` `android/local.properties`'i siliyor** → derleme "SDK location not found" der. Çözüm: `export ANDROID_HOME=$HOME/Library/Android/sdk`. `expo run:android --device` AVD **adını** ister (`Pixel_9_API_36`), `emulator-5554` değil.
- **Yalnızca hesapsız doğrulama:** `drive.py`'ye verilen hedef koordinatı istasyonun kendisi değilse varış bayrağıyla mavi nokta arasında ~100 m fark görünür; uygulama hatası değil (test girdisi).

**Selim'e haber:** `utils/geo` (yeni `projectOntoPolylineNear`), `hooks/useNavGuide`, `utils/navGuide`, `utils/maneuver`, `ManeuverBanner`, `AccountScreen` (Sahiplik satırı eklendi), `store/stationFilters`, `services/ratings`, `types/nav` dokunuldu.

## 2026-10-16 — Ana yol önceliği (Mirza, kullanıcı bildirdi)

**Bildirilen:** iPhone'da yol tarifi ana yolu değil `182. Sokak` gibi arayolları gösteriyor (7 dk · 2,6 km). "1. öncelik anayollar, arayollar değil; bu tür rotaları kontrol et."

**Kök neden:** OSRM varsayılan araba profili yalnız **süreye** bakıyor (`alternatives=3`, süreye göre sıralı, ilki seçili). Yoğun mahallede sokaktan (25 km/s) geçen kısa rota, ana caddeden (ışıklar, dönüş cezaları) geçenden birkaç sn hızlı çıkınca "en hızlı" oluyor.

**Ölçüm** (150 rastgele Serdivan–Adapazarı rotası, 1,5–6 km kuş uçuşu, kendi OSRM sunucumuz; aracı: `docs/osrm-ana-yol/olc.py`):

- En hızlı rotanın **arayol payı** (adımların ortalama hızı ≤ 30 km/s): %0–10: 61 · %10–25: 43 · %25–40: 18 · %40–60: 14 · %60–100: 14 çift. Yani **~%19'unda (28/150) en hızlı rota %40+ arayol.**
- Bu 28 çiftin **16–17'sinde OSRM HİÇ alternatif döndürmüyor** (örneklemde 150 çiftin 70'inde tek rota var). İstemci yalnız OSRM'in verdiği rotalar arasından seçebilir.
- Alternatifi olan 80 çiftte seçilen ana yol rotası: **medyan +%9 süre** (en fazla ×1,32), medyan **~700 m daha az arayol**, medyan ×1,39 mesafe (en fazla ×2,17 — şehir içi dolambaç, EV menzili için sınır konuldu).

**Yol sınıfı nasıl bilinir:** OSRM yol sınıfını vermiyor ama profil hızı sınıfı belli ediyor (konut/servis 25, üçüncül 40, ikincil 55, birincil 65, trunk 85 km/s). `annotations=speed` ile ölçülen gerçek sınıfa karşı, **mevcut `steps`'in ortalama hızı** rota uzunluğunun ortalama **%0,8**'i kadar şaşıyor (medyan %0,1; 263 rota) ve alternatifli 80 çiftin 72'sinde aynı rotayı seçiyor. Yol ADINDAN ("Sokak") çıkarmak %15 şaşıyordu → kullanılmadı. Ek veri çekmediği için yük artmıyor (`annotations` uzun rotada MB'lar tutardı).

**Yapılan (`src/services/anaYol.ts`):**

- `computeRoutes` her rota için `arayolMetre` hesaplıyor (adım hızı ≤ `ARAYOL_HIZ_ESIGI_KMH` = 30 km/s olanların uzunluğu).
- `anaYolIndeksi`: en hızlı hariç alternatifler arasından, süre ≤ en hızlı × 1,4 ve mesafe ≤ × 2,5 olanlardan arayolu EN AZ olanı seçer; yalnız kazanç ≥ max(250 m, en hızlının arayolunun %30'u) ise. Aksi hâlde en hızlı kalır (küçük farklarda kullanıcının alıştığı rota bozulmaz). Seçilen rota `anaYolOnerisi: true` alır.
- `useRoutes.search` varsayılan olarak ana yol önerisini (yoksa en hızlıyı) seçer. **Sıralama süreye göre kalır, "en hızlı = route-0" sözleşmesi bozulmadı.** Kullanıcı kartlardan en hızlıyı seçebilir.
- Etiket: kart "Ana yol · Çark Caddesi üzerinden" / "En hızlı · 182. Sokak üzerinden"; balon yol adı (yoksa "Ana yol"). Yeniden hesap (sapma) de aynı yoldan geçtiği için sürüşte de geçerli.
- Test: `tests/anaYol.test.ts` (9), `routing`, `rotaEtiketi`, `hooks` (varsayılan seçim). Toplam 586.

**Emülatör (Android Release, Serdivan → VerdePunto Enerji):** en hızlı 5 dk / 3,0 km "7. Cadde" (gri), varsayılan seçili **"Ana yol · Mehmet Altınışık Caddesi" 7 dk / 4,4 km** (yeşil); en hızlı karta dokununca seçim ona geçiyor.

**Sınırlar (bilerek / bilinen):**

- **Alternatif yoksa uygulama bir şey yapamaz** (28 ağır çiftin 16–17'si). **Asıl çözüm sunucuda:** konut/servis yollarının profil AĞIRLIĞINI artırmak (hız/ETA aynı kalır). Taslak ve doğrulama adımları: [`docs/osrm-ana-yol/README.md`](docs/osrm-ana-yol/README.md) — **sunucuda denenmedi** (bu makinede OSRM yok); **Cihat'a iletilmeli.** Sonuç `olc.py` ile aynı 150 çiftte önce/sonra ölçülür.
- **Ara duraklı istekte alternatif zaten istenmiyor** (OSRM `/route` yalnız iki uçlu istekte alternatif veriyor) → ara duraklı rotada öneri yok.
- Eşik (30 km/s) **sunucudaki profil hızlarına bağlı**: hızlar değişirse `ARAYOL_HIZ_ESIGI_KMH` yeniden ayarlanmalı (sunucu ağırlık değişikliği hızı etkilemez).
- iOS'ta cihazda doğrulanmadı (simülatör paneli çalışmıyor); mantık platformdan bağımsız saf kod. Kullanıcının ekran görüntüsündeki tam başlangıç/varış bilinmiyor; aynı sınıftan gerçek bir çift (VerdePunto) ile doğrulandı.
- Ana yol seçimi **kullanıcının "ana yol önceliği"ne** dayanıyor; ayar yok. İstenirse Tercihler'e "Ana yolları tercih et" anahtarı eklenebilir (şimdilik hep açık).

**Selim'e haber:** `screens/home/map/rotaEtiketi`, `sureBalonuAnahtari` (yalnız etiket/anahtar). `types/route.ts`'e `arayolMetre` ve `anaYolOnerisi` eklendi.

## 2026-10-16 — TUZAK: Xcode 27.1 (Swift 6.4) cihaz derlemesini bozuyor — önceden derlenmiş Expo modülleri (Mirza)

**Belirti:** `expo run:ios --device …` / arşiv `xcodebuild` kodu 65 ile düşüyor:
`failed to build module 'ExpoModulesCore'; this SDK is not supported by the compiler (the SDK is built with 'Apple Swift version 6.3.1' … this compiler is 'Apple Swift version 6.4')` ve `cannot find type '__ObjC::expo' in scope` (`ExpoModulesJSI.swiftinterface:733`). **Yalnız cihaz (arm64-apple-ios) dilimi**; simülatör derlemesi aynı Xcode'da geçti. Dünkü arşiv Xcode 27.0 ile sorunsuzdu; Xcode 27.1'e bu sabah güncellendi.

**Neden:** (1) Expo SDK 57'nin üretilen `Podfile`'ı varsayılan `ENV['EXPO_USE_PRECOMPILED_MODULES'] ||= '1'` → `ExpoModulesCore` Expo'nun **Swift 6.3.1 ile derlediği hazır xcframework**'ten geliyor; Swift 6.4 içe aktaramıyor. (2) `node_modules/expo-modules-jsi/apple/Products/ExpoModulesJSI.xcframework`'ün `ios-arm64` dilimi eski Xcode'dan (15 Ekim) kalmıştı ve derleme aşaması yeniden üretmedi. `DerivedData` temizliği TEK BAŞINA işe yaramadı.

**Çözüm (yerel, işe yaradı):**

```bash
export EXPO_USE_PRECOMPILED_MODULES=0          # Expo modülleri kaynaktan derlenir
bash node_modules/expo-modules-jsi/apple/scripts/clear-caches.sh
(cd ios && pod install)                         # aynı env ile; Pods artık hazır çerçeveye bağlı değil
npx expo run:ios --configuration Release --device <UDID> --no-bundler   # aynı env ile
```

**App Store arşivi için de geçerli:** 1.1.2 arşivi Xcode 27.1'de aynı adımları ister (yoksa 65 hatası). Kalıcı yapmak için `ios/Podfile.properties.json`'a `"EXPO_USE_PRECOMPILED_MODULES": "false"` düşmeli (`ios/` üretilen klasör; `expo-build-properties` projede YOK → küçük bir config plugin gerekir, `app.config.ts` ortak dosya → **karar bekliyor**). Alternatif: Expo'nun Swift 6.4 uyumlu yaması (`expo` 57.0.30 çıkmış, denenmedi; sürüm hizalaması için `npx expo install --fix`).

**Bedel:** Expo modülleri kaynaktan derlendiği için ilk derleme daha uzun (~ek birkaç dk).

**Telefona kurulum (2026-10-16):** "Mirza iPhone" (iPhone 13, iOS 26.6.2, UDID `00008110-000168611422401E`). Dev imzalı Release derlemesi, `mirza/ana-yol-onceligi` dalından (1.1.2 çalışmaları + ana yol önceliği). **Sürüm numarası 1.1.1 (8) kaldı** (bump yapılmadı), TestFlight'taki aynı sürümün üstüne kuruldu; ayırt etmek için Hesap ekranında "Google Gizlilik Politikası" satırı ve rota kartında "Ana yol" etiketi. Başlatma doğrulandı (8 sn sonra süreç çalışıyor), cihazda gezilmedi.

### Ek — kullanıcı telefonda denedi: "daha saçma olmuş" (2026-10-16, Mirza)

**Rota:** Loca (Kemalpaşa 180. Sokak) → Oncharge (Üniversite Caddesi 31AC), Serdivan. Yeniden üretildi: OSRM en hızlı **2,6 km / 6,5 dk / arayol %95** (`182. Sokak`, `233. Sokak`, `237. Sokak`…), tek alternatifi **5,3 km / 7,0 dk / arayol %8** (Girne Cd. → 32 Evler Cd. → 2. Cadde…). Kullanıcının çizdiği yol, Charge Mahal'in (6. Cadde) hemen güneyindeki ana cadde (**Üniversite Caddesi**).

**Bulgu 1 — ilk sürümüm dolambacı seçiyordu:** mesafe sınırı ×2,5 idi, alternatif ×2,06 olduğu için "Ana yol" diye 2,6 km'lik yolculuğa 5,3 km'lik bir dolambaç varsayılan seçildi → "saçma". **Düzeltildi:** mesafe ≤ ×1,6 **ve** ek mesafe ≤ 2 km (`ANA_YOL_AZAMI_EK_MESAFE_M`); örneklemde bu iki sınırla 11 alternatif seçilir (en fazla ×1,41, +1,8 km). Bu rota için sonuç artık yine "En hızlı · 182. Sokak" (regresyon testi `tests/anaYol.test.ts`).

**Bulgu 2 — çizilen ana yol rotası VAR ama OSRM onu SUNMUYOR:** `Loca → (Üniversite Caddesi üzerinde bir ara nokta) → Oncharge` = **2,7 km / 6,6 dk / arayol %30** (en hızlıdan +0,1 dk, +160 m). Alternatif algoritması bunu üretmiyor, onun yerine büyük dolambacı veriyor. İstemci yalnız OSRM'in verdiği rotalar arasından seçebilir.

**Bulgu 3 — istemci tarafında ana yolu BULMAK güvenilir değil (ölçüldü, sıfır iyileşme):** arayol ağırlıklı 29 çiftte (28 örneklem + bu rota) üç aday üretme stratejisi denendi, hiçbiri mevcut politikadan iyi değil (ağır çiftlerin 22'si ≥ 1000 m arayolda kalıyor): (a) rota boyunca dik ofsetli ara noktalar (±150/300 m, 12 istek), (b) `/nearest` ile adı cadde/bulvar olan yollara ara nokta (≤ 8 istek), (c) hedefin ötesine uzun rota isteyip A–B hattına yakın noktalarını ara nokta yapmak (≤ 7 istek). Yol sınıfı tahmin edilemediği için ince bir ana cadde tesadüfen vurulmuyor; çok istek de gerekiyor. **Bunlar uygulamaya EKLENMEDİ.** (Ara nokta yalnız `waypoints=0;2` ile "sessiz via" olur: bacak bölünmez, `arrive`/`depart` çıkmaz — gerekirse.)

~~**Sonuç: asıl çözüm OSRM sunucusunda** (konut/servis yollarına ağırlık cezası, süre aynı kalır)~~ — **YANLIŞ, aynı gün düzeltildi:** bu rotanın nedeni OSM etiketi (`vehicle=destination`), bkz. "2026-10-16 — Ara sokaklara sapmanın asıl nedeni". Ağırlık yaması yalnız açık ana yolların seçilmediği durumlar için;: [`docs/osrm-ana-yol/README.md`](docs/osrm-ana-yol/README.md). **Kabul testi bu rota:** yama sonrası `Loca → Oncharge` en hızlı rotası Üniversite Caddesi üzerinden (≈ 2,7 km) çıkmalı. Yama hâlâ sunucuda DENENMEDİ; yerelde doğrulamak için OSRM + bir Türkiye çıkarımı gerekir (kurulum/indirme onayı bekliyor).

## 2026-10-16 — Ara sokaklara sapmanın asıl nedeni: OSM erişim etiketleri (Mirza, kullanıcı bildirdi)

**Bildirilen (2. kez):** "Ortada dümdüz yol varken ara sokaklara sokuyor; sadece Sakarya değil her yer için kontrol et." Ekran: Loca → Oncharge, 2,6 km / 7 dk, `182. Sokak`; harita döndürülmüş (yukarısı DKD), düz yol **Üniversite Caddesi**.

**Kök neden — veri:** Üniversite Caddesi OSM'de `highway=tertiary`, iki yönü ayrı `oneway=yes`, ama **`vehicle=destination`** (2013'teki ilk çizimden beri, 11 sürüm). OSRM araba profili `destination`'ı kısıtlı sayar: yalnız başlangıç/varış o yoldaysa girer, **içinden geçişe izin vermez**. Caddenin başından başlatılan rota bile ilk fırsatta sokaklara çıkıyor (ölçüldü). Kampüs poligonu (`amenity=university` "Sakarya Üniversitesi") ile kontrol: Kampüs İçi Yolu ve adsız yollar kampüs İÇİNDE (kısıt doğru); **Üniversite Caddesi'nin ana parçaları (way 215584327, 215586082) tamamen DIŞINDA → büyük olasılıkla etiket hatası.**

**Kanıt (mini yönlendirici, aynı OSM verisi, OSRM car.lua hızları):** kısıtlara uyunca OSRM'in rotasının sokak sokak aynısı (2570 m / 6,0 dk / ana yol %5); `destination` yok sayılınca **2032 m / 3,8 dk / ana yol %57, 180 → 223 → 182 → Üniversite Caddesi** (kullanıcının çizdiği yol).

**Bu yüzden önceki iki çözüm de bu rotayı düzeltemezdi:** istemci ana yol önceliği (yalnız OSRM'in verdiği rotalar arasından seçer) ve sunucu ağırlık yaması (kısıtlı yol yine yasak). İkisi de yerinde kalıyor (başka durumlar için), ama bu sınıf sorunun çözümü **veri**.

**Türkiye geneli tarama** (Overpass, ana sınıf yollar; ayrıntı ve tablolar: [`docs/osrm-ana-yol/osm-kisitli-ana-yollar.md`](docs/osrm-ana-yol/osm-kisitli-ana-yollar.md), tüm liste CSV):

- **3.765 parça / 4.305 km** kısıtlı ya da yapım hâlinde: yapım hâlinde 3.285, `access=no` 300, `access=private` 66, `access=destination` 47, `motor_vehicle=no` 33, `vehicle=destination` 14…
- OSRM ile ölçüldü: `destination`/`private` 70 parçanın **39'unda geçiş trafiği kaçıyor** (Ankara 12, Sakarya 6, İzmir 5, İstanbul 4, Ordu 3); `access=no` türünde 111; yapım hâlinde en uzun 400'ün 185'i.
- Hepsi hata değil (Cumhurbaşkanlığı Bulvarı, kampüs/askerî alanlar, otoyol servis bağlantıları gerçek kısıt; "yapım hâlinde"nin bir kısmı gerçekten yapımda). Liste **gözden geçirme listesi**, otomatik düzeltme değil.

**Neden profille toptan açılmıyor:** `destination`'ı ana yollarda yok saymak kampüs içi ve özel alan yollarını da geçişe açar (aynı etiket, doğru kullanım). Doğru yer veri.

**Yapılacaklar (karar/eylem bekliyor):**

1. **Mirza (yerel):** Üniversite Caddesi'nde "yalnız … gidenler / yetkili araç" levhası var mı bak; yoksa OSM'de way 215584327, 215586082 (+ 1485707783/84) üzerinden `vehicle=destination`'ı kaldır (iD editörü, kendi OSM hesabıyla — herkese açık düzenleme, Claude yapmaz).
2. **Cihat:** OSRM sunucusunun OSM verisini güncelle ve düzenli (ör. haftalık) güncellemeye bağla; sunucu verisinin tarihi şu an bilinmiyor. Güncelleme yoksa OSM düzeltmesi rotaya hiç yansımaz; "yapım hâlinde"den açılan yollar da yansımaz.
3. Liste (CSV) il il gözden geçirilebilir; Sakarya'da 6 parça (hepsi kampüs çevresi).

**Araçlar (repoda):** `docs/osrm-ana-yol/mini_router.py` (OSM grafında kısıtlı/kısıtsız karşılaştırma), `ulke_analiz.py` + `il_ata.mjs` (ülke taraması + OSRM ölçümü), `olc.py` (rastgele rota örneklemi). Overpass `overpass-api.de` yoğunken 502/504 verir, `User-Agent` başlığı olmadan 406.

## 2026-10-18 — Rota koridorunda sayı rozeti: üst üste binen istasyonlar gruplanır, yakınlaşınca ayrılır (Mirza, kullanıcı istedi)

**İstek (sürüş ekranından iki ekran görüntüsüyle):** "Bu iki fotoğraftaki istasyonlar aynı yerde. Aynı yerde olanları sayı olarak gruplandır ama bu kamera açısıyla yakınlaştıkça belli olsun istasyonlar."

**Sebep:** Koridor modunda (`NavScreen` + `RouteLayer`, `useMapStations(source)`) 2026-10-11'den beri `cakismaAyikla` birbirine 36 pt'den yakın pinlerden yalnız en güçlüsünü çiziyor, ötekileri SAYISIZ gizliyordu; ayrıca z ≥ 15'te ayıklama tamamen kapandığı için aynı sahadaki (akaryakıt istasyonunda ZES + Trugo gibi birkaç metre arayla) istasyonlar üst üste çizilip tek pin gibi görünüyordu. İki ekran görüntüsünde aynı yerde bir ekranda 8, ötekinde 3 pin vardı. Üstüne sürüş kamerası eğimli (45°, yön dönük): `region` görünen yamuğun sınır kutusu, ondan türetilen zoom gerçeğinden yaklaşık 1 düşük çıkıyor, pinler olması gerekenden çok toplanıyordu.

**Karar:**

| Konu          | Karar                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gruplama      | `cakismaAyikla` → `cakismaGrupla` (`src/services/stationClusters.ts`): ekranda birbirine `KORIDOR_PIN_ARALIGI_PT` (36 pt) içindeki istasyonlar tek **sayı rozeti**. Temsilci yine en güçlü (`maxPowerKw`, boşsa en sona, eşitte kimlik) — kaydırırken aynı pinler kalır. Hücre ızgarasıyla O(n); öğe sayısı eskisiyle aynı (250 → ~8), performans kazancı durur.                                                              |
| Zoom kapanışı | **YOK.** `KORIDOR_AYIKLAMA_BITIS_ZOOM` (15) silindi. Rozet, ekran mesafesi 36 pt'yi aşınca kendiliğinden ayrı pinlere bölünür; aynı sahadaki istasyonlar ancak çok yakınlaşınca (~z18,5–19,5) ayrılır — rozetin gerekçesi bu. Ana harita (`kumele = true`, `CLUSTER_OFF_ZOOM` 14,9) değişmedi.                                                                                                                                |
| Rozet konumu  | Üyelerin ortalaması (bir istasyonun değil, bir yerin işareti). `id`: `cluster:koridor:<temsilci>`. `bounds: null` — birkaç metre arayla sınır kutusu neredeyse bir nokta, `fitToCoordinates` kamerayı en yakın zoom'a fırlatırdı.                                                                                                                                                                                             |
| Dokunma       | `expansionZoom` = en uzak üyenin temsilciden ayrılacağı zoom (`zoom + log2(36 / enUzakPt)`, tavan 20). `StationLayer` (ana ekran rota önizlemesi) zaten `focusCoords(coords, expansionZoom + 0.5)` çağırıyor. `NavScreen` aynısını `animateCamera` ile yapıyor ve **takibi kapatıyor** (kaydırmayla aynı): açık kalsa sonraki konum okuması kamerayı `SURUS_ZOOM`'a çekip rozeti geri kapatırdı; konum tuşu takibi geri açar. |
| Eğimli kamera | `MapViewport.zoom?` eklendi (`src/types/map.ts`): verilirse `zoomForViewport` onu kullanır. `NavScreen` `onRegionChangeComplete`'te `mapRef.getCamera()` ile gerçek kamera zoom'unu okuyup çerçeveyle TEK `setState`'te saklıyor; `getCamera` başarısız olursa eski yol (çerçeveden türet). `region` sorgu kutusu olarak kalıyor (yamuğu kapsadığı için doğru).                                                               |

**Doğrulama:** `tests/stationClusters.test.ts` (24 test): üçlü tek rozet sayı 3 + uzak olan tekil; çift → rozet 2, en güçlünün kimliği, ortada, `bounds` yok; bilinmeyen güç sona / eşitlikte kimlik kararlı; aralık dışı çift ayrı; z15 / z17 / z18,5'te kapanma yok; aynı çift z12'de rozet, z17'de iki pin; `expansionZoom + 0,5`'te ayrılır, − 0,5'te hâlâ rozet; aynı koordinat tavanı aşmaz; zincirde (A–B–C) her üye temsilcisinin aralığında; `viewport.zoom` verilince türetilen zoom yerine o; `zoomForViewport` kırpma/NaN; `tests/hooks.test.ts` koridor testi rozete güncellendi. **Mutasyon:** `zoomForViewport`'tan `zoom` satırı çıkarılınca iki test kırılıyor. Dört kapı temiz (594 test).

**iOS simülatöründe görüldü (iPhone 17 Pro, debug + Metro, 2026-10-18):**

- **Rota önizlemesi** (Serdivan → Kocaeli/İzmit ve → Adapazarı): koridorda yeşil sayı rozetleri çıkıyor ("22", "12", "2"). Adapazarı rotasında Yeşil Bosna Cd. üzerindeki iki istasyon (~200 m arayla) uzak görünümde "2" rozeti; rozete dokununca harita yakınlaşıp ikisi ayrı pine bölündü (mavi AC + turuncu DC, etiketli). Yani gruplama → dokunma → açılma zinciri `StationLayer` yolunda çalışıyor.
- **Eğimli kamera ÖLÇÜLDÜ** (geçici günlük, sonra silindi): sürüş kamerası eğim 45°, gerçek kamera zoom'u hep **17,00**; `region`'dan türetilen zoom **16,33** (yön ~349°, kabaca kuzeye dönük) ve **15,44** (yön 276°, yana dönük). Yani sapma 0,7–1,6 zoom, yön döndükçe büyüyor. Eski yolla (36 pt eşiği 2^1,56 ≈ 3 kat şişip) ~106 pt'ye kadar uzaktaki pinler gereksiz rozete girerdi; `getCamera().zoom` bunu düzeltiyor. `getCamera` iOS Google Haritalar'da çalışıyor.
- Sürüş ekranı rota üstünde açılıyor, koridor pinleri çiziliyor, çökme yok.

**Denenmedi:** sürüş ekranında bir RAZET (yakın bir çift 36 pt'nin altında kalınca) ve ona dokununca `rozetiAc` — denediğim iki konumda (İzmit merkezi, Serdivan çıkışı) 17'de çift yoktu, Adapazarı çiftine simüle konumla gidemeden harita takıldı; Android; gerçek telefon. Sürüş ekranında `rozetiAc` yalnız kod okumasıyla incelendi.

**TUZAK — simülatörde rota alınamıyor (kodla ilgisi YOK, bu Mac'in ağı):** simülatördeki uygulamada rota isteği "İnternete ulaşılamıyor" ile bitiyordu, Mac'ten `curl` aynı isteği 0,1–0,7 sn'de alıyordu. İki ayrı sebep: (1) `osrm.cihatsengun.com` `alt-svc: h3` bildiriyor, simülatör QUIC (UDP 443) deniyor ve bu ağda bağlantı hiç kurulmuyor; (2) Mac'te `ProxyAutoConfigURLString = http://wpad/wpad.dat` + otomatik keşif açık (`scutil --proxy`): her yeni bağlantı PAC değerlendirmesini (`kCFErrorDomainCFNetwork 308`) bekleyip uygulamanın 15 sn'lik zaman aşımına takılıyor, localhost'a bile. Çözüm DENEMELERİ: "Tekrar dene"yi arka arkaya basmak (PAC hatası bitince sonraki istek geçiyor, ~1–2 dk); test için aynı sunucuya TCP ile ileten yerel bir vekil (`EXPO_PUBLIC_OSRM_URL=http://localhost:PORT`, vekil `::` dinlemeli — yalnız 127.0.0.1 dinlerse `localhost` önce `::1`e gidip takılıyor). Sistem proxy ayarı DEĞİŞTİRİLMEDİ. Ayrıca: simülatörde kurulu eski uygulama gömülü JS paketliydi (Metro'ya bağlanmıyordu); `npm run ios` ile debug derleme gerekti, ilk açılışta Metro hazır değilse "No script URL provided" çıkıyor (uygulamayı kapatıp yeniden açmak yetiyor), debug açılışı ~1 dk sürüyor.

**Bilinen sınırlar:** (1) Rozetin içine giren istasyon ayrı pin olarak çizilmez: "Durağa ekle" ile eklenmiş (`eklendi`) ya da ana ekranda seçili istasyon bir rozetin üyesiyse onun büyük pini görünmez — seçili/eklenmiş istasyonu gruplamadan muaf tutmak ayrı iş (aynı sınır eski ayıklamada da vardı, orada pin tamamen kayboluyordu). (2) Aynı koordinattaki iki kayıt hiçbir zoom'da ayrılmaz; veri tarafında (`dedupe-provinces`) farklı işletmeciler bilerek birleştirilmiyor.

**Selim'e:** `NavScreen.tsx` (`cerceveBitti`, `rozetiAc`, `HaritaOgesi.onKumePress`) ve `StationLayer`/`RouteLayer` yorumlarına dokunuldu; rozet görünümü (`ClusterMarker`, marka yeşili) değişmedi.

## 2026-10-18 — İstasyon kartında "Durağa ekle" (Mirza, kullanıcı istedi)

**İstek (sürüş ekranından ekran görüntüsüyle):** "Oluşturulan rota üzerindeki istasyona tıkladığımız zaman çıkan kartta da rotaya ekle kısmı ekleyelim." Sürüşte bir istasyon pinine ya da listedeki satıra dokununca açılan kartta (`StationDetail`) yalnız "Haritalarda aç" / "Puan ver" vardı; "Durağa ekle" yalnız çekmecedeki listede (artı ikonu) duruyordu.

**Karar:**

| Konu            | Karar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Karo            | `StationDetailContent`'e isteğe bağlı `durak: { eklendi, onEkle }`. Verilirse "Durağa ekle" `ActionTile`'ı çıkar (artı ikonu); zaten ara durak ise "Rotada" (onay ikonu), pasif. Sürüşte "Yol tarifi" karosu olmadığı için birincil (marka dolu) karo bu; ana ekranda ikincil (yan yana dört karo).                                                                                                                                                                                                                                          |
| Sürüş ekranı    | `NavScreen`, güncel `durakEkle`'sini + eklenmiş durak kimliklerini + varış kimliğini `useNavDurakDeposu`'na (zustand, `src/store/navDurakDeposu.ts`) yayınlar, ekran kapanınca bırakır. Kart (`StationDetailScreen`) depodan okur; "Durağa ekle"ye basınca `durakEkle(istasyon)` çağrılır ve kart KAPANIR (sürücü "Rota güncelleniyor…"u haritada görsün; ağ hatasında `durakEkle` durağı kendisi geri alır). Depo seçildi, gezinti parametresi değil: fonksiyon serileştirilemez (React Navigation uyarısı) ve "eklendi" durumu bayatlardı. |
| Ana ekran       | Bir varış (rota) varken (`planner.destination`) istasyon panelinde aynı karo: `planner.addStopFromStation` + `pop` (yol tarifi paneline dönülür, durak listede). Rota yokken karo çıkmaz: "Yol tarifi" zaten varışı belirliyor. Rota varken "Yol tarifi" karosu hâlâ varışı DEĞİŞTİRİR (davranış aynı).                                                                                                                                                                                                                                      |
| Varış istasyonu | Durak yapılamaz: karo hiç çıkmaz (`durakDurumu` → `varis`). Sürüşte varış istasyonu pin ve listeden zaten düşüyor (`varisKimligi`), ama karta başka yoldan açılırsa diye ayrıca korunuyor.                                                                                                                                                                                                                                                                                                                                                   |
| Durum           | Saf `src/utils/durakDurumu.ts`: `eklenebilir` / `eklendi` / `varis` (varış önce gelir).                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

**Doğrulama:** `tests/durakDurumu.test.ts` (8 test: üç durum, varış önceliği, Set/dizi, depo yayın/yeniden yayın/bırakma). Dört kapı temiz. **Denenmedi (cihazda/simülatörde):** karo görünümü ve yerleşimi (özellikle ana ekranda dört karo yan yana, "Haritalarda aç" iki satıra sarıyor mu), sürüşte basınca kartın kapanıp rotanın güncellenmesi, ana ekranda durağın yol tarifi paneline düşmesi, Android. **Bilinen sınır:** sürüşte karo, kartı açan istasyonun koridorda olup olmadığına bakmaz; kart yalnız sürüş ekranındaki pin/listeden açıldığı için pratikte hep koridordaki istasyon.

## 2026-10-18 — Konum tuşu tek dokunuşta konuma döner; sürüş ekranında harita modları + filtreler (Mirza, kullanıcı istedi)

**İstek (ana ekran ekran görüntüsüyle, sağdaki kapsül işaretli):** "Yuvarlak içine aldığım kısmı sürüş ekranına da ekle; canlı konuma geri gelme tuşu tek tıkta canlı konuma gelmesi gerekirken 2 defa tıklamak gerekiyor."

**Konum tuşu — bulunan sebepler (kod okuması; telefonda yeniden üretilmedi):**

1. **Ana ekranda pusula kipi kamerayı yarıda kesiyordu.** `PusulaTakibi` her pusula değişiminde yalnız `animateCamera({ heading })` gönderiyordu; takip effect'i de yalnız `{ center }`. Yeni mimaride eksik alan haritanın O ANKİ (animasyon ortası) değerinden doluyor (`NavScreen`'de 2026-10-13'te bulunan hatanın aynısı): telefonda pusula sürekli güncellendiği için merkeze dönüş animasyonu her seferinde yarıda kalıyor, harita konuma varamıyordu. Simülatörde pusula olmadığı için görünmüyordu. **Düzeltme:** pusula kipinde kamerayı YALNIZ `PusulaTakibi` taşıyor, merkez + yön TEK çağrıda (pusula yoksa yalnız merkez); `takipKamerasi` `heading` → `heading` için `null`.
2. **Takip "açık" görünüp harita konumdan kaymış olabiliyor.** İstasyona odaklanma (`focusCoords`) ve rota sığdırma takibi kapatmıyor; sürüşte döndürme/eğme/çift dokunuş `onPanDrag` vermiyor; Google pine dokununca kamerayı pine kaydırıyor (`didTapMarker` → `NO`). Bu durumda ilk dokunuş kipi değiştiriyordu (ana ekranda takip → pusula — ki 1. yüzünden konuma varamıyordu; sürüşte gidiş yönü → kuzey), konuma dönmek ikinci dokunuşu istiyordu. **Düzeltme:** saf `src/utils/takipGorunumu.ts` → `takipGorunumunde(kamera, hedef)`. Konum tuşu önce `getCamera` ile bakar: harita takip görünümünde değilse (merkez kayması > 60 pt; sürüşte ayrıca zoom > 0,5, yön > 20°, eğim > 10°) yalnız görünümü geri getirir, kipi DEĞİŞTİRMEZ; görünümdeyse eskisi gibi kip döngüsü. Eşikler cömert: sürüşte kamera araca 400 ms'lik animasyonla yetişiyor, hızlı giderken geride kalması "kaymış" sayılsaydı kip değiştirmek iki dokunuş isterdi. `getCamera` başarısızsa eski davranış.

**Sürüş ekranı kapsülü:** ana ekranın kapsülünün aynısı — harita modları (`MapModes`), istasyon filtreleri (`StationFilters`, açık filtre varsa tuş vurgulu), konum. Sürüş haritası artık `useMapPreferences`'ı uyguluyor (`mapType`, `showsTraffic`; uydu/hibritte özel stil yok, gece koyu stil yalnız standartta). Filtre haritadaki koridor pinlerine uygulanır (zaten `useMapStations` süzüyordu); çekmecedeki liste, ana ekranın rota listesi gibi süzülmez. Yığın üç tuşa göre konumlanıyor (`KONTROL_TUS_SAYISI`) ve çekmece büyük basamağa açılırken solup dokunulmaz oluyor (`MapChrome` deseni; iPhone SE'de büyük basamakta manevra bandının altına giriyordu). **Bedel:** konum tuşu da çekmece açıkken gizli (Apple Haritalar gibi).

**React Compiler notu:** ana ekranda konum tuşu işleyicisi `mapRef`'e dokunduğu için `yigin.length` render'da ref okuması sayıldı (`react-hooks/refs`); yükseklik sabit `YIGIN_TUS_SAYISI`'ndan.

**Doğrulama:** `tests/takipGorunumu.test.ts` (yeni: eşik altı/üstü kayma, ekran noktasıyla ölçüm, zoom/yön/eğim, 360° sarma, verilmeyen alanlar, zoom bilinmiyorsa eski davranış), `tests/takipKamerasi.test.ts` (pusula kipinde `null`). Dört kapı temiz. **Denenmedi (telefon/simülatör):** iki dokunuş hatasının telefonda gerçekten bu sebeplerden geldiği (yeniden üretilmedi — simülatörde pusula yok), sürüş kapsülünün görünümü, uydu/trafik sürüşte, çekmece açılınca solma, Android. **Telefonda bakılacak:** ana ekranda takip açıkken bir istasyona dokun → konum tuşuna BİR KEZ bas → konuma dönmeli; pusula kipinde (kuzey çizgili ok) harita konumda kalmalı ve dönmeli.

## 2026-10-18 — Yakındaki istasyon filtreleme (km) (Mirza, kullanıcı istedi)

**İstek:** "Filtreler kısmına 'Yakındaki istasyon filtreleme (km)' bunu ekle, kullanıcı istediği yakınlığa göre de istasyon seçebilsin."

**Karar:**

| Konu                 | Karar                                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Seçenekler           | Filtreler sayfasında "En düşük güç"ün altında çipler: **1, 3, 5, 10, 25, 50 km**; seçili çipe yeniden dokununca kalkar (güç çipleriyle aynı `ChipRow`, artık birimli). Dipnot: konuma uzaklık, rota üstüne ve konum izni yokken uygulanmaz.                                                                                                                                           |
| Ölçüt                | Kullanıcının KONUMUNA kuş uçuşu uzaklık (`distanceMeters`), yol mesafesi değil. Yeni alan `StationFilterValues.maxDistanceKm` (varsayılan `null`); `passesStationFilters`'a 4. parametre `konum` — verilmezse mesafe filtresi yok sayılır.                                                                                                                                            |
| Uygulandığı yerler   | Ana harita pinleri (`useMapStations` → `distanceOrigin`, `StationLayer` kullanıcının konumunu verir), "Yakındaki İstasyonlar" (`HomePanel`), İstasyonlar listesi (`StationListPanel`), Hızlı Bul kategori paneli (`CategoryPanel`, panel merkezinden değil kullanıcının konumundan).                                                                                                  |
| Uygulanmadığı yerler | ~~Rota koridoru (ana ekran rota önizlemesi + sürüş): rota boyunca uzak istasyonlar zaten amaç.~~ **Aynı gün değişti:** rotada da uygulanıyor, rota boyunca ölçülerek — bkz. "2026-10-18 — Filtreler rotada ve sürüşte de geçerli". Konum bilinmiyorken. Türkiye görünümündeki il balonlarının sayıları (önbellek sayıları; diğer filtreler de bu sayılara uygulanmıyor — aynı sınır). |
| Sayaç                | `aktifFiltreSayisi` mesafeyi de daraltan filtre sayar (filtre tuşu vurgusu, "Filtrele · N", "Filtreleri temizle"); `clearFilters`/`reset` kaldırır. Sürüş ekranının filtre tuşu vurgusunda SAYILMAZ (koridora uygulanmadığı için yanıltırdı).                                                                                                                                         |
| Performans           | Konum ~100 m'ye yuvarlı (`mesafeFiltresiKonumu`); harita havuzu + supercluster indeksi ve kategori havuzu her GPS okumasında (≈10 m) değil ~100 m'de bir yeniden kurulur. Filtre kapalıyken konuma hiç bağlanılmaz (eski davranış, ek maliyet yok). ≥ 1 km yarıçapta 100 m sapma önemsiz.                                                                                             |

**Doğrulama:** `tests/stationFilters.test.ts` +6 (içeride/dışarıda, konumsuz yok sayma, kapalıyken uzaklık önemsiz, sayaç, mağaza temizleme, yuvarlama), `tests/hooks.test.ts` +1 (`useMapStations`: uzak konumda il istasyonları gizli, `source` ile görünür, yakın konumda görünür). Mutasyon: mesafe karşılaştırması kapatılınca iki test kırılıyor. Dört kapı temiz. **Denenmedi (cihazda/simülatörde):** filtre sayfasında çiplerin görünümü, haritada/listelerde süzme, filtre tuşu vurgusu, Android.

## 2026-10-18 — Filtreler rotada ve sürüşte de geçerli; "Filtreleri temizle" (Mirza, kullanıcı istedi)

**İstek:** "Sürüş ekranında ya da rota oluşturduğumuz zamanda filtreden kullanıcı neyi seçmişse ona göre bulsun istasyonları; ayrıca filtreleri temizle kısmı yok, bunu da ekle."

**Önceki durum:** rota istasyonlarının PİNLERİ tip/güç/uyum filtrelerinden geçiyordu (`useMapStations` koridor kaynağını süzüyordu), LİSTELERİ geçmiyordu (yol tarifi önizlemesi, tam rota listesi, sürüş çekmecesi) — haritada olmayan istasyon listede çıkıyordu. Mesafe filtresi rotada hiç yoktu.

**Karar:**

| Konu                             | Karar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Süzme yeri                       | Saf `passesRouteStationFilters(rotaIstasyonu, filtre, aracSoketleri, baslangicMetre)` (`src/store/stationFilters.ts`). **Ana ekran:** `useRoutePlanner.routeStations` süzülür → önizleme, tam liste ve rota pinleri aynı listeyi okur; araç olarak rotanın aracı (`effectiveVehicle`). **Sürüş:** `ilerideki` süzülür (çekmece + pinler); eklenmiş duraklar filtreye takılsa da kalır.                                                                                                                                                  |
| Mesafe filtresi rotada           | Kuş uçuşu konuma uzaklık değil, ROTA BOYUNCA: yol tarifinde rotanın ilk X km'si (`progressMeters` ≤ X), sürüşte aracın önündeki X km (`progressMeters − guide.progressMeters` ≤ X). Filtre sayfasının dipnotu bunu söylüyor.                                                                                                                                                                                                                                                                                                            |
| `useMapStations` koridor kaynağı | Artık SÜZÜLMEZ (`source` olduğu gibi çizilir): iki çağıran listeyi kendisi süzüyor; burada ikinci kez süzülseydi sürüşte filtreye takılan eklenmiş durağın pini kaybolurdu.                                                                                                                                                                                                                                                                                                                                                             |
| Filtreleri temizle               | Filtre sayfasının en altında "Filtreleri temizle (N)" düğmesi (filtre yokken pasif) → `clearFilters` (yalnız daraltan filtreler; "Özel istasyonları göster" tercihine dokunmaz). Sol üstteki küçük "Sıfırla" kaldırıldı (gözden kaçıyordu, özel istasyon tercihini de sıfırlıyordu). Filtre yüzünden boşalan rota listelerinde (yol tarifi önizlemesi, tam rota listesi, sürüş çekmecesi) "Seçili filtrelerle eşleşen … yok" + "Filtreleri temizle" (`StationListPanel` deseni). Sürüşün filtre tuşu vurgusu artık mesafeyi de sayıyor. |
| React Compiler                   | `NavScreen`'de render'da kurulan filtre nesnesini süzme fonksiyonuna vermek, derleyicinin geri tuşu `useCallback`'inin bağımlılıklarını yanlış çıkarmasına yol açtı (`react-hooks/preserve-manual-memoization`, bisect ile bulundu). Süzme modül düzeyinde `ileridekiIstasyonlar`'a taşındı, filtre değerleri ayrı ayrı geçiyor.                                                                                                                                                                                                        |

**Doğrulama:** `tests/stationFilters.test.ts` +4 (rotada tip/güç, rota boyunca ilk X km, sürüşte önündeki X km, kapalıyken uzaklık önemsiz), `tests/hooks.test.ts` +1 (koridor kaynağı süzülmez). Dört kapı temiz. **Denenmedi (cihazda/simülatörde):** yol tarifi ve sürüşte süzülmüş liste/pinler, boş liste + "Filtreleri temizle", filtre sayfasının yeni düğmesi, Android.

## 2026-10-18 — Seçili km'deki istasyon listesi; "Filtreleri temizle" kırmızı (Mirza, kullanıcı istedi)

**İstek:** "Kullanıcı seçtiği km'ye göre o uzaklıktaki istasyonlar listelensin, kullanıcı o uzaklıkta hangi istasyon var görebilsin; ve filtreleri temizle butonunu kırmızı yap."

**Karar:**

| Konu          | Karar                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Liste yeri    | Filtre sayfasında km çiplerinin ve dipnotun HEMEN altında, yalnız bir km seçiliyken: başlık "**5 km içinde 12 istasyon**", altında istasyon satırları (`SearchResultRow`: ad, işletmeci/tür, mesafe), yakından uzağa. Satıra dokununca istasyon kartı (`StationDetail`) açılır. İlk 8 satır, "Daha fazla göster (N)" her basışta 20 ekler (hepsini birden çizmek, kalabalık illerde yüzlerce satırlık kaydırılabilir sayfayı ağırlaştırırdı). |
| Küme          | Haritada/listelerde görünenin AYNISI: kullanıcının TÜM filtrelerinden (tip, güç, aracıma uygun, özel istasyon tercihi, yarıçap) geçenler. Saf `yakinIstasyonlar` (`src/utils/yakinIstasyonlar.ts`); mesafe ve sıra gerçek konumdan, süzme ~100 m yuvarlı konumdan (`CategoryPanel` ile aynı gerekçe).                                                                                                                                         |
| Veri          | `useYakinIstasyonlar` (`src/hooks`): yarıçapın kapladığı illeri (`provincesForBounds`, sınırda 2–4 il) `ensureProvince` ile yükler, depodan okur. Filtre kapalıyken ya da konum yokken hiçbir il yüklenmez. Konum için sayfa `useLocation()` çağırıyor (kendi GPS aboneliği, sayfa açıkken; `StationDetailScreen` ile aynı desen).                                                                                                            |
| Boş durumlar  | Konum yok: "Konumun alınamadı. Listeyi görmek için konum iznini açık tut." Yükleniyor: gösterge. Boş: "Bu mesafede, seçili filtrelerle eşleşen istasyon yok. Mesafeyi artırmayı ya da diğer filtreleri temizlemeyi dene."                                                                                                                                                                                                                     |
| Kırmızı düğme | Filtre sayfasındaki "Filtreleri temizle (N)" `destructive` (dolu `colors.danger`, beyaz yazı; filtre yokken pasif/soluk). Aynı etiketli DÖRT düğme (İstasyonlar listesi, yol tarifi önizlemesi, tam rota listesi, sürüş çekmecesi) görünüm tutarlı olsun diye aynı renge çekildi; sürüşte gece/gündüz ayrımı kalktı (kırmızı iki zeminde de okunuyor). **Bedel:** boş liste ekranlarında daha gürültülü bir düğme.                            |

**Doğrulama:** `tests/yakinIstasyonlar.test.ts` (yeni, 6: yarıçap + yakından uzağa sıra, yarıçap büyüyünce liste büyür, tip/güç filtresi, özel istasyon tercihi, gerçek konumdan mesafe, filtre kapalıyken sınır yok), `tests/hooks.test.ts` +2 (kapalıyken il yüklenmez; km seçilince `Sakarya` yüklenir ve sıralı döner; konum yokken boş). Mutasyon: sıra ters çevrilince 4, il yükleme kapatılınca 1 test kırılıyor. Dört kapı temiz. **Denenmedi (cihazda/simülatörde):** listenin görünümü ve satır dokunuşunda kartın açılması, konum izni yokken mesajı, büyük illerde "Daha fazla göster" akıcılığı, kırmızı düğmenin görünümü, Android.

### Ek (aynı gün, telefonda bakılınca): filtre sayfası çekmeceye sığmıyordu

**Bildirilen (ekran görüntüsüyle):** Filtreler sayfasında yeni "Yakındaki istasyon filtreleme (km)" çipleri çekmecenin dibinde kesiliyor, sığmıyor.

**Sebep:** (1) Sayfa `FORM_SHEET` ile 0,6 yükseklikte açılıyordu; tip (3 satır) + güç + km bölümleri bu alana sığmıyor (ölçüm: başlık ~100 + tip ~220 + güç ~90 + km ~150 pt ≈ 560 pt, sayfa ≈ 495 pt). (2) Seçili km'nin listesi km çipleriyle "Özel istasyonları göster / Yalnız aracıma uygun" anahtarları ve "Filtreleri temizle" düğmesinin ARASINA girmişti: km seçilince bu üç kontrol çok aşağı itiliyordu (kaydırarak ulaşılabilir ama kesik görünüyordu).

**Düzeltme:** (1) Yeni `FORM_SHEET_FILTRE` (`RootNavigator`): `sheetAllowedDetents: [0.85, 1.0]` — ilk üç grup (tip, güç, km) rahat sığar, harita üstte görünür kalır, filtreler anında uygulandığı için değişim izlenir. (2) Km listesi sayfanın EN ALTINA taşındı (anahtarlar ve "Filtreleri temizle"den sonra); km dipnotu kısaltıldı ("Seçince liste en altta"). Davranış değişmedi, yalnız yerleşim.

**Denenmedi (telefonda):** 0,85 yüksekliğin görünümü (özellikle küçük ekranlarda), listenin en altta bulunması, Android (aynı detent alanı).

## 2026-10-18 — Uydu haritada DC/HPC/AC çipleri okunmuyordu (Mirza, kullanıcı bildirdi)

**Bildirilen (ekran görüntüsüyle):** Uydu haritada koyu bir bölgenin (deniz) üstünde DC / HPC / AC / İl/İlçe çiplerinin yazıları görünmüyor.

**Sebep:** iOS 26'daki gerçek Liquid Glass arkasındaki görüntüye göre kendiliğinden açılıp koyulaşıyor; çiplerin yazısı ve ikonları ise sabit koyu mürekkep rengi (`colors.ink`). Standart harita hep açık (`acikHaritaStili`), orada sorun yok; uydu/hibritte görüntü kestirilemez (deniz koyu, çatılar açık). Aynı sorun sağdaki kontrol kapsülünde, durum çipinde ve sürüşte (harita tipi artık sürüşte de uygulanıyor) geri tuşu/kapsülde de vardı. Android'de yüzey zaten OPAK (`Glass.android.tsx`) → etkilenmiyor.

**Karar:** Luminansı kestirmek yerine uydu/hibritte camı baştan KOYU sabitlemek (Apple Haritalar'ın uydu modundaki yaklaşımı): koyu cam hem koyu hem açık görüntüde açık yazıyı okutur. Saf `haritaCamiKoyu(mapType, platform)` (`src/utils/haritaCami.ts`): yalnız iOS ve `standard` dışı. Uygulandığı yerler: `QuickFindBar` çipleri (cam `koyu` + yazı `onInk`; aktif/dolu çipte yazı zaten beyaz), `MapChrome` kapsülü (`MapControlStack koyu`) ve durum çipi (cam + yazı + ikon + gösterge), `NavScreen` geri tuşu ve kapsül (`gece || uydu`). Kartlar/liste/alt sayfa değişmedi (zemini harita değil, okunuyorlardı).

**Doğrulama:** `tests/haritaCami.test.ts` (iOS'ta uydu/hibrit koyu, standart açık; Android hiçbirinde). **iOS simülatöründe görüldü** (iPhone 17 Pro, Gölcük koyu, uydu): çipler beyaz yazı + koyu cam, kapsül koyu cam + açık ikon; standart haritada açık cam + koyu yazı (değişmedi). **Denenmedi:** hibrit, gerçek telefon, sürüş ekranında uydu, açık görüntülü uydu bölgesinde koyu cam (koyu cam açık görüntünün üstünde de beyaz yazıyı okutmalı ama görülmedi). **Görülen ayrı bulgu (yapılmadı):** uyduda koyu bölgede sistem durum çubuğundaki saat de koyu yazıyla zor okunuyor (`StatusBar` stili harita tipine göre değişmiyor).

## 2026-10-18 — Tüm ekranlar gezildi: kayma/görünmeme/eksik taraması (Mirza, kullanıcı istedi)

**İstenen:** "Tüm ekranları test et; kayma var mı, görünmeme var mı, eksik yerler var mı; hata varsa düzelt."

**Nasıl:** iPhone 17 Pro simülatöründe debug derleme, standart ve uydu harita, normal ve "erişilebilirlik XXXL" yazı boyutu. Yazı boyutu testi bayat yerleşimi yanlış hata gösterebiliyor: boyutu çalışırken değiştirince bir kez "kırpılma" gördüm, uygulamayı **yeniden başlatınca** yoktu — AX boyutunda her bulguyu taze açılışta doğrula.

**Gezilen ve sorunsuz bulunanlar:** Ana ekran (standart + uydu), Harita Modları sayfası, arama paneli, "Yakındaki İstasyonlar" listesi, "Hızlı şarj (DC)" kategori paneli, "İl seç" sayfası (arama, liste, Uygula/İptal), istasyon kartı (3 karolu), Puan ver, Filtreler (km çipleri, "Filtreleri temizle", km listesi), Hesap, Araçlarım, araç düzenleme formu, Yol tarifi paneli (açık/kapalı), sürüş ekranı (manevra bandı, 3 tuşlu kapsül, "Varış / Bitir", "Durağa ekle" karosu), XXXL yazıda ana ekran, istasyon kartı, yol tarifi ve sürüş.

**Bulunan ve düzeltilen iki hata:**

| #   | Belirti                                                                                                                                                        | Sebep                                                                                                                                             | Düzeltme                                                                                                                                                                                            |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Yol tarifi önizlemesinde "Rota üzerindeki istasyonlar" satırına dokununca hiçbir şey olmuyordu                                                                 | `DirectionsPanel` ve `RouteStationsPanel` satırlarına `onPress` bağlanmamıştı (yalnız sağdaki "+" çalışıyordu); haritadaki pin ise kartı açıyordu | Satıra dokununca istasyon kartı açılır ve harita ona odaklanır (`dispatch push station` + `focusCoords`) — haritadaki pinle aynı akış. `RouteStationsPanel`'de satır bileşenine `onSelect` geçti    |
| 2   | Rota seçiliyken istasyon kartında 4 karo (Yol tarifi, Durağa ekle, Haritalarda aç, Puan ver) yan yana sığmıyor, "Haritalarda aç" kelime ortasından kırılıyordu | 3 yerine 4 karo aynı genişliği paylaşıyor; etiket 13 pt + geniş iç boşlukla sığmıyordu                                                            | `ActionTile`'a `kompakt` kipi: iç boşluk `spacing.xs`, etiket 12/16, `maxFontSizeMultiplier` 1,3. `StationDetailContent` yalnız `onDirections && durak` (4 karo) iken açar; 3 karolu kart değişmedi |

**Doğrulama:** İkisi de simülatörde görüldü: satıra dokununca kart açılıyor; 4 karoda etiket artık "Haritalarda" / "aç" diye kelime sınırında iki satıra bölünüyor, kelime ortasında kırılma yok. Dört kapı temiz (634 test). Bu iki düzeltme için yeni birim testi yok (saf mantık değil, yerleşim/bağlama).

**Denenmedi:** Giriş/Kayıt (kimlik bilgisi girilmez, hesap açılmaz), küçük ekran (iPhone SE boyu), Android, gerçek telefon, hibrit harita, arama panelinde yazılmış metinle sonuç listesi, "Tercihler" sayfasının içi, AX boyutunun üstündeki ek yazı boyutları. Uyduda koyu bölgede sistem durum çubuğundaki saat koyu yazıyla zor okunuyor (önceki kayıttaki bulgu, hâlâ yapılmadı).

**Simülatör tuzağı (ek):** Mac'in WPAD proxy'si yüzünden uygulamanın rota isteği bazen proxy'ye 3–5 "Tekrar dene"ye kadar ulaşmıyor (Safari ve curl anında ulaşıyor) — kod hatası değil, dört denemede geçti. Geliştirici menüsü olmadan açılıyorsa ("No script URL provided") kırmızı ekrandaki **Reload** düğmesi uygulamayı Metro'ya bağlıyor; `simctl launch` / `openurl` tek başına yetmedi.

## 2026-10-18 — Android, iOS ile eşitlendi (Mirza, kullanıcı istedi)

**İstenen:** "Android ile iOS aynı olsun; iOS'ta ne varsa Android'de de yap." Bugünkü işlerin hiçbiri Android'de denenmemişti.

**Nasıl:** Pixel 9 emülatörü (API 36, Google Play imajı), debug derleme (`expo run:android`), Serdivan konumu (`npm run emu:tr`). Emülatörde kurulu eski `com.eroutes.app` farklı imzalıydı (Release/yükleme anahtarı) → kurulum `INSTALL_FAILED_UPDATE_INCOMPATIBLE` verdi, kaldırıp yeniden kurduk. **Giriş ekranını kullanıcı elle geçti** (hesap/kimlik bilgisi girmek asistana yasak).

**Android'de iOS ile aynı çıkanlar (kod ortak, gözle görüldü):** ana ekran ve yakındaki liste, Harita Modları (standart/uydu/hibrit), DC kategori çipleri, istasyon kartı (4 karoda "Haritalarda aç" TEK satır — Android'de sığıyor), Filtreler (0,85'te açılıyor, km çipleri, "Filtreleri temizle" kırmızı, km listesi en altta, "Daha fazla göster"), arama (yazılan metinle sonuç), yol tarifi, rota üzerindeki satıra dokununca kart açılıyor, sürüş ekranı (manevra bandı, 3 tuşlu kapsül, gece/uydu koyu cam, çekmece), sürüşte "Durağa ekle" (rota yenileniyor, istasyon ✓), ana ekranda konum tuşu TEK dokunuşta konuma dönüyor, rota üzerinde sayı rozetleri (22, 12, 7…) ve yakınlaşınca ayrılıyor.

**Yapılan değişiklikler:**

1. **Koyu uydu camı Android'de de.** `haritaCamiKoyu(mapType)` artık platform almıyor (`mapType !== 'standard'`). Android yüzeyi opak olduğu için okunurluk sorunu yoktu, ama iki platformun görünümü aynı olsun diye: `GlassSurface koyu` Android'de opak koyu zemin çiziyor (`Glass.android.tsx` zaten destekliyordu). Test tek teste indi (`tests/haritaCami.test.ts`).
2. **Sürüşten dönünce ana harita uydu yerine standart çiziliyordu (yalnız Android).** Sebep: `react-native-maps` 1.27.2 `MapView`'ı pencereden ayırıp geri takınca (ana ekran sürüş ekranının altında kalınca) haritayı yeniden kuruyor; `onMapReady` kamera/stil/trafiği geri yüklüyor, `mapType`'ı değil (kaynakta `MapView.java` `onAttachedToWindow` → `getMapAsync`). Cam koyu kalıyor, harita standart oluyordu. **Çözüm:** `HomeScreen` yalnız Android'de ve yalnız sürüşten dönüşte (`state` olayı yığında `Navigation` gördü, ardından `transitionEnd` `closing=false`) `haritaSurumu`'nu artırıyor; `HomeMap surum` prop'u `MapView`'a `key` olarak veriliyor → harita sıfırdan kuruluyor, `onMapReady`'de son bölgeye `animateToRegion(…, 0)` ile dönüyor. Sayfa (formSheet) kapanışlarında yeniden kurulmuyor. Mevcut 2026-10-05 `katmanSurumu` (rota katmanını `transitionEnd`'de yeniden kurma) duruyor.

**Doğrulama (2. madde):** Android emülatöründe aynı akış (rota → Başlat → Bitir) tekrarlandı: harita uydu kalıyor, kamera yerinde, bayrak/süre balonu çiziliyor; geçişin olayları günlükle doğrulandı (sürüşe girişte bayrak kalkıyor, dönüşte `closing=false` ile harita yeniden kuruluyor). Dört kapı temiz (673 test). 3. **Android: rota çizgisi yol tarifi kapanınca bazen SİLİNMİYORDU — kök neden bulundu, yamalandı.** Belirti: "TEDY" rotası (2,7 km) açılıp ✕ ile kapatılınca bayrak ve süre balonu kalkıyor, yeşil çizgi (beyaz kenarıyla) haritada kalıyordu; sürüşe girmeden taze açılışta da oluyordu ("solarşarj", "Charge Mahal" rotalarında olmuyordu). React tarafı doğruydu (`RouteLayer` unmount günlüğü geldi). **Sebep, native günlükle kanıtlandı:** `react-native-maps` 1.27.2 Android `MapView.safeAddFeature` çocuğu `features.set(index, …)` ile listeye YERLEŞTİRİYOR; Fabric ise çocukları `zIndex`'e göre sıralayıp araya `index`'te EKLİYOR ve sonrakileri kaydırıyor. Rota açılınca işaretçiler 0, 5, 1. indekse eklendi (günlükte `add idx=0 … size=7`) ve aynı sıradaki çizgilerin listedeki yerini ezdi; ezilen çizgi haritada kalıyor ama listede olmadığı için Fabric `getChildAt(index)` ile bulamayıp silmeyi ATLIYOR (kapanışta 10 çocuktan yalnız 1 `removeFeatureAt` çağrısı geldi). Aynı rota ancak araya ekleme tetiklendiğinde bozuyordu (zamanlamaya/rotaya bağlı görünmesi bundan). **Çözüm:** `set` → `features.add(index, …)` (Fabric'le aynı anlam). Bağımlılık eklemeden: `scripts/yamaReactNativeMaps.js` (düz metin değiştirme, idempotent) `package.json` `postinstall`'ında çalışıyor; `tests/reactNativeMapsYamasi.test.ts` kurulu `MapView.java`'nın yamalı olduğunu denetliyor (yama uygulanmadıysa testler kırılır). **`npm install` sonrası kendiliğinden uygulanır; mevcut kurulumda bir kez `node scripts/yamaReactNativeMaps.js` yeter, sonra Android'i yeniden derle.** Paket sürümü değişir ve metin bulunamazsa betik uyarır, test kırılır. Doğrulama (emülatör, günlüksüz son derleme): "TEDY" aç → ✕ → çizgi kalkıyor; "Charge Mahal" → Başlat → Bitir → ✕ → harita uydu kalıyor, çizgi/bayrak/balon yerinde, kapanışta temiz; Kocaeli (41 km, 3 alternatif) → alternatif seçimi → ✕ → temiz; kapanışta native günlükte 9/9 çocuk siliniyor. Önceki 2026-10-05 `katmanSurumu` ve bu işin `HomeMap surum` yeniden kurulumu duruyor (ikisi başka sorunlar: yeniden bağlanan haritanın harita tipini unutması, özel işaretçi görünümleri). **iOS'ta etkisi yok** (yama yalnız Android Java kaynağı).

**Denenmedi:** Android Release derlemesi (yükleme anahtarıyla imzalı APK debug kurulumun üstüne yazılamıyor, kaldırmak kullanıcının girişini silerdi), gerçek Android telefon, küçük ekran, Giriş/Kayıt, hibrit haritada sürüş, Android'de çok yüksek yazı boyutu, koyu uydu camının açık görüntülü uydu bölgesinde görünümü. Android durum çubuğu saati uyduda koyu bölgede koyu yazıyla zor okunuyor (iOS'taki bulguyla aynı, yapılmadı).

## 2026-10-20 — App Store Connect: 1.1.2 (9) arşivlendi ve YÜKLENDİ (Mirza, kullanıcı istedi)

**Karar (kullanıcıya soruldu):** sürüm **1.1.2**, build **9** (1.1.1 (8) zaten Apple'da ve 13 Ekim öncesi koddan; 1.1.1 incelemede/yayında olsa da yeni sürüm sorun çıkarmaz). Yükseltme: `app.json` + `package.json` `1.1.2`, `app.config.ts` `buildNumber: '9'` (Android `versionCode` 2'de bırakıldı, bu iş yalnız iOS). Ortak dosyalar (`app.config.ts`, `package.json`) tek amaçlı sürüm commit'inde.

**Kaynak:** `main` `7520107` (Selim'in 13 Ekim düzeltmeleri, filtre/km işleri, koyu uydu camı, rota rozeti, Android eşitleme, Play belgeleri) + sürüm yükseltmesi. Yeni dal `mirza/surum-1-1-2-yukleme` (`mirza/surum-1-1-2` eski 1.1.2 hazırlık dalı, `main`'e zaten merge edilmişti ve sürümü hiç yükseltmemişti).

**Adımlar (tekrarlanabilir; Xcode 27.1 / Swift 6.4 için hazır Expo modülleri KAPALI):**

```bash
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 EXPO_USE_PRECOMPILED_MODULES=0
bash node_modules/expo-modules-jsi/apple/scripts/clear-caches.sh
npm run prebuild:ios:release          # expo prebuild --clean (ios/ baştan; yerel ağ debug izni YOK)
(cd ios && pod install)
xcodebuild -workspace ios/ERoute.xcworkspace -scheme ERoute -configuration Release \
  -destination 'generic/platform=iOS' -archivePath build/ERoute-1.1.2-9.xcarchive \
  -allowProvisioningUpdates archive
xcodebuild -exportArchive -archivePath build/ERoute-1.1.2-9.xcarchive \
  -exportOptionsPlist build/ExportOptions.plist -exportPath build/export-9 -allowProvisioningUpdates
```

**Doğrulama:** `ARCHIVE SUCCEEDED` (150 MB, `build/ERoute-1.1.2-9.xcarchive`, gitignore'da). Arşivde Info.plist: `CFBundleShortVersionString` 1.1.2, `CFBundleVersion` 9, `com.eroutes.app`, takım `2U56CW5JDG`, `ITSAppUsesNonExemptEncryption=false`, `NSLocalNetworkUsageDescription` YOK; `main.jsbundle` gömülü (6,3 MB, `localhost:9099` geliştirme proxy'si YOK, güncel iOS kodu içinde). Yükleme: `app-store-connect` / `upload` ile `Upload succeeded`, "Uploaded ERoute", **Delivery UUID `f16879f0-a08f-4fc7-a117-c4641a1369fb`**, 11:08 yerel saat (Xcode dağıtım günlüğü geçici klasörde, silinebilir). Yerel `build/export-9` oluşmaz (hedef `upload`).

**Uyarı (zararsız):** `Upload Symbols Failed` — `React.framework`, `ReactNativeDependencies.framework`, `hermesvm.framework` için arşivde dSYM yok (Expo'nun hazır xcframework'leri). Bu çerçevelerin çökme raporları sembolsüz görünür; uygulamanın kendi kodu etkilenmez.

**YAPILMADI / bilinmiyor:** App Store Connect okunmadı. Apple'ın build'i işleyip işlemediği (e-posta gelir), 1.1.2 sürüm sayfasının açılıp build'e bağlanması, "What's New", ekran görüntüleri ve incelemeye gönderim senin işin (Apple hesabı). TestFlight'ta 1.1.2 (9) işlendikten sonra gerçek telefonda denenmedi (yalnız 16 Ekim'deki dev imzalı Release iPhone'a kuruldu). Not: `prebuild --clean` `ios/` klasörünü yeniden üretti; sonraki `npm run ios` kendi `preios` adımıyla yerel ağ debug iznini geri ekler.

## 2026-10-20 — Android ve iOS performans turu: 11 Ekim ölçümleri tekrarlandı; sürüşte 3B bina kapatıldı (Mirza, kullanıcı istedi)

**İstek:** "Android ve iOS için test yap, optimize bir şekilde çalışsın, her yer." 11 Ekim'deki aynı istek ve aynı iki ölçüm yöntemi kullanıldı; o günden sonra rota rozeti, filtreler, harita yeniden kurulumu ve Android yaması eklendi, gerileme var mı bakıldı.

**Ortam tuzağı (önemli):** Android ölçümü sırasında **iOS simülatörü açık kalınca** aynı sahne %15–34 takılma verdi (Mac yükü ~6); simülatör kapatılınca %2,3–5,3. **Ölçümden önce simülatörü ve Gradle/Kotlin arka plan işlerini kapat**, ölçümü en az 3 kez tekrarla. Düşük zoomda (z6–z9) ilk geçişte harita karoları indirilirken %40–55 takılma çıkıyor; **karoları ısıtmadan ölçme** (2 ısınma turu) ve kamera rotadan kaymasın diye net-sıfır sapmalı kaydırma kullan (art arda tek yönlü kaydırma haritayı Sudan'a kaydırmıştı).

**Ölçüm A (çevrimdışı, gerçek İstanbul verisi 3.316 istasyon, uygulamanın kendi `queryMapItems`'i, 4 ekran boyutu):** sorgu süresi p95 ≤ 2,1 ms (en kötü tablet z11 kümesiz). Ana harita z14,9'da çizilen öğe p95 54 / 69 / 80 (360 / 390 / 430 pt) ve 161 (tablet): 11 Ekim'le aynı bant. (Kümesiz tablosu İstanbul'un TÜM istasyonlarını koridor sayıyor, yani üst sınır; gerçek koridor çok daha az.)

**Ölçüm B (Pixel 9 emülatörü, Release, `dumpsys gfxinfo`):**

| Senaryo                                                                         | Takılan kare | p50 / p95                | 11 Ekim (debug) |
| ------------------------------------------------------------------------------- | ------------ | ------------------------ | --------------- |
| Soğuk açılış (`am start -W`)                                                    | —            | 490 ms                   | —               |
| Maslak ana harita (31 pin), kaydırma                                            | %2,3–5,3     | 16 / 17 ms               | %7,4            |
| Rota koridoru İstanbul→Ankara, z9, rozetli pinler açık                          | %5,4–7,3     | 16 / 17–23 ms            | %5,6–10,6       |
| Aynı, pinler kapalı (karolar ısınmış)                                           | %3,3–4,6     | 16 / 17 ms               | %3,4            |
| Ana ekran alt sayfa sürükleme + liste                                           | %0,9–1,7     | 16 / 17 ms               | —               |
| **Sürüş ekranı (eğim 45°, takip, 60 sn GPS 15 m/sn, Levent 3B binalar) — ÖNCE** | **%40,9**    | **31 / 81 ms** (p99 117) | —               |
| **Sürüş ekranı — SONRA (`showsBuildings={false}`, `showsIndoors={false}`)**     | **%10,4**    | **16 / 17 ms** (p99 17)  | —               |

Gerileme YOK (rozet, filtre, yeniden kurulum, Android yaması maliyet getirmedi). Düşük zoomda (z6) rota ve pin YOKKEN bile %52–55 takılma çıkıyor (kontrol): bu emülatörün/harita karolarının sınırı, uygulama kaynaklı değil.

**Sorun ve çözüm — sürüş ekranı:** eğimli (45°) sürüş kamerasında Google'ın 3B bina kabartması emülatörde %41 takılma ve p95 81 ms üretti (takip kamerası her konum güncellemesinde animasyon yapıyor, her karede bina çiziliyor). `NavScreen` haritasına `showsBuildings={false}` ve `showsIndoors={false}` eklendi (iki platform): takılma %41 → %10, kare sayısı 631 → 887, p95 81 → 17 ms. Bedel: sürüşte bina kabartması yok, düz bina taban alanları görünüyor. Ana harita (eğimsiz) değişmedi.

**iOS:** simülatörde sürüş ekranı bu ayarla sorunsuz çizildi (rota, manevra bandı, kontrol kapsülü); **kare hızı ölçülmedi** (simülatör sayıları gerçek cihazı yansıtmaz, Instruments gerekir). Aynı ayar iOS'ta `buildingsEnabled=false` demek.

**Gözlem (tekrarlanmadı):** bir akışta sürüşte kamera takibi kendiliğinden kapandı (pusula yerine konum oku); konum tuşu takibi geri getirdi, sonraki iki 60 sn'lik akışta tekrar olmadı. Emülatörde `geo fix` ile sıçrayan konumlarla görüldü; gerçek cihazda görülürse `NavScreen` `onPanDrag`/`setTakip` yolu incelenmeli.

**Denenmedi:** gerçek iPhone/Android telefonda kare hızı (iPhone'a 1.1.2 Release kurulu ama cihazda gezilmedi), düşük donanımlı cihaz, iOS Instruments, uydu/hibrit sürüş, tablet. Android `android/` klasörü bu turda yeniden üretilmedi (sürüm adı 1.1.1 görünür); `npm run android` `preandroid` ile üretir.

## 2026-10-20 — Play Veri güvenliği taslağı ve landing tamamlama (Selim, Mirza'nın devir notu)

Mirza'nın [`docs/selim-devir-notu-2026-10-20.md`](docs/selim-devir-notu-2026-10-20.md) notu devralındı.
Play Console'da 11 kurulum görevinden 10'u Mirza tarafından tamamlanmıştı; kalan tek görev **Veri güvenliği**.

**Play Console — Veri güvenliği (TASLAK, gönderilmedi):** [`docs/play-veri-guvenligi-2026-09-28.md`](docs/play-veri-guvenligi-2026-09-28.md)
cevaplarıyla dolduruldu ve taslak kaydedildi: toplama Evet, aktarımda şifreleme Evet, hesap türü "Kullanıcı adı ve
şifre", silme adresi `https://eroute.tr/hesap-silme`; 12 veri türünün hepsi "Tamamlandı" (Maps SDK satırları —
uygulama işlemleri, kilitlenme günlükleri, teşhis, cihaz kimlikleri — "paylaşıldı" ve zorunlu). İsteğe bağlı
"hesap silmeden kısmi veri silme" sorusu **boş** bırakıldı (uygulamada tek yorum/puan silme doğrulanmadı).
Google, adres 404 iken "URL'de sorun" uyarısı veriyor → **landing deploy edildikten sonra** 5. adım önizleme + gönder.

**Landing (`seelimsenn/e-route-landing`, `main`'e alındı, DEPLOY BEKLİYOR — Cihat):**

- `/hesap-silme` (Play şartı) + gizlilik/KVKK/koşullar/destekteki eski "Profil → Ayarlar → Hesabı sil" yolu
  "Profil → Hesap Ayarları → Hesabı sil" oldu; misafir silme iki yoldan yazıldı (`signOut` misafirde veriyi siler).
- Mağaza bağlantıları **admin panelinden** yönetilir (`content.stores`, `androidStatus: test|live`). Play üretim
  onayı gelince panelde "Yayında" seçmek yeter; deploy gerekmez. App Store: `id6810215748`.
- `/indir` (QR/sosyal medya için tek adres; iPhone→App Store, Android→Play ya da `/android-test`),
  `/android-test` (kapalı test başvuru formu → `/api/contact` `android_test`), iOS akıllı uygulama bandı, JSON-LD, OG.
- İleriye dönük: `.well-known/assetlinks.json` (Play imza SHA-256 `AA:DF:3C:…:F9:53`) ve `apple-app-site-association`
  (`2U56CW5JDG.com.eroutes.app`, yalnız `/istasyon/*`) + `/istasyon/<id>` web yedeği. **Uygulama tarafı yok**:
  istasyon paylaşımı yapılırsa `associatedDomains: ['applinks:eroute.tr']` ve Android `intentFilters` (`autoVerify`,
  `https://eroute.tr/istasyon/*`) eklenmeli; landing'e yeniden deploy gerekmez.
- Yasal metinler Veri güvenliği beyanıyla tutarlı: gizlilik + KVKK'da Google Maps SDK'nın Google'a ilettiği veriler,
  18 yaş sınırı (Play hedef kitle 18+), koşullarda Google Play Hizmet Şartları.

**Landing'de bulunan ve düzeltilen hatalar:** (1) Ana sayfa build'de statik üretildiği için **admin panelinde
kaydedilen hiçbir değişiklik canlıya yansımıyordu** → `force-dynamic`. (2) İletişim e-postası form girdisini
kaçırmadan HTML'e gömüyordu (ekibin gelen kutusuna HTML/bağlantı enjeksiyonu) → `escapeHtml`. Testler:
`tests/landing-completeness.cjs` (eski içerik dosyası uyumu dahil, bozma denemesiyle doğrulandı).

**Sırada:** Cihat deploy → `eroute.tr/hesap-silme` 200 → Play Veri güvenliği gönder → kapalı test kanalı (Türkiye,
`2 (1.1.1)`), en az 12 test kullanıcısı (`/android-test` başvuruları `eroute.dev@gmail.com`'a düşer) → 14 gün →
üretim başvurusu → panelde Android "Yayında". Mirza'da: Firestore `users/{uid}` silme ve `contentReports`
kurallarının canlıda olduğunun test hesabıyla doğrulanması; e-postayla silme talebi prosedürü (sayfa "30 gün" diyor).

## 2026-10-20 — Koyu tema Apple Haritalar'ın koyu görünümüne göre yeniden renklendirildi (Selim, kullanıcı istedi; iOS + Android)

**İstek:** "dark mode'u tam beğenemedim. iOS'ta dark mode'a alıp Apple Maps'e bak, ona göre tekrar düzenle; aynısını
Android'de de uygula."

**Yöntem — ölçüm, tahmin değil:** iPhone 17 Pro simülatörü (iOS 26.5) sistem koyu moda alındı, Apple Haritalar'da ana
ekran, yer kartı ve uzak görünüm açıldı; ekran görüntülerinden piksel örneklendi (küçük kutu ortalaması + bölge
histogramı). Ölçülen: harita arazisi `#304054` (arduvaz), yol dolgusu `#5C6C80`–`#64748C`, yol kenarı `#28384C`,
yol etiketi `#BCCCE8`, dere/su `#1C3478`; çekmece `#262F3B`, satır kartı `#313A45`, arama alanı ve daire düğmeler
çekmeceden KOYU `#1C242C` (~%25 siyah), tutamaç `#606870`, ikincil metin `#A8A8B0`, alt yazı `#989CA8`, vurgu
tonlu ikincil karo `#213A52` (vurgunun ~%12'si), sağdaki kapsül `#2A3441`.

**Karar:** önceki koyu palet lacivert ve doygundu (`#0B1A26` zemin, `#16293A` harita); Apple'ınki nötr-soğuk arduvaz.

- `darkColors` (`src/theme/index.ts`): `paper`/`groupedBackground` `#242C37`, `surface` `#313A46`, `ink` `#F2F4F7`,
  `inkSoft` `#A6ABB4`, `inkMuted` `#7E8692`, `inkSurface` `#333D4B`, `fill` artık açık yıkama değil
  `rgba(0,0,0,0.20)` (arama alanı/daire düğme Apple'daki gibi çekmeceden koyu), `tintSoft` %14, cam tokenları arduvaz.
  Marka yeşili Apple'ın mavisinin yerinde; DC turuncu / AC camgöbeği anlamları değişmedi.
- Açık paletteki gece tokenları (`glassDark*`, `groupedBackgroundDark`) da aynı arduvaza çekildi: gece sürüşü ve
  uydu koyu camı aynı koyu haritayı paylaşıyor, lacivert cam arduvaz haritada sırıtırdı.
- `karanlikHaritaStili` (`mapStyle.ts`) ölçülen renklerle yeniden yazıldı; ton merdiveni (su < arazi < yol < ana
  yol < otoyol) korundu ve artık testle bekleniyor. İnce sokaklarda Google çoğunlukla KENARI çiziyor: koyu kenar
  yolları araziden koyu gösteriyordu, `road.local` kenarı kapatıldı (Apple'da yollar zeminden açık).
- `HaritaPerdesi` artık `paper` değil harita zemini `karanlikHaritaZemini`ni boyuyor (yüklenince ton sıçramıyor).
- **Android (`Glass.android.tsx`):** opak yüzey koyu temayı izlemiyordu (yalnız `koyu` prop'u); koyu temada
  `surface` = satır rengi olduğu için çekmece ile satır kartları aynı renkteydi, kartlar seçilmiyordu. iOS'taki
  mantıkla (`koyu || dark`) koyu temada çekmece/çip/kapsül `groupedBackgroundDark`, satırlar üstünde kart. Açık
  tema Android'i (opak beyaz Material, kararlaştırılmış) değişmedi.

**Doğrulama:** iOS simülatörü — ana ekran (harita arazisi ölçümle birebir `#304054`, kapsül `#28323F` ≈ Apple
`#2A3441`), Harita Modları, profil sayfası, uydu; Android emülatörü (Pixel 9 API 36) — ana ekran (kartlar artık
ayrışıyor), yol tarifi, sürüş (manevra bandı `#333D4B`, alt kart, arduvaz harita). Dört kapı temiz (689 test; yeni:
ton merdiveni, perde = harita zemini, yol etiketi kontrastı, kart-çekmece ayrımı, ikincil metin kart üstünde AA;
merdiven testi bozma denemesiyle doğrulandı). **Denenmedi:** gerçek cihaz, release derlemesi, gece sürüşü açık
temada (aynı tokenlar), iOS 26 öncesi BlurView yedeği.

## 2026-10-20 — Expo 57.0.30 yama hizalaması (Selim, proje taramasında bulundu)

**Ne:** `npx expo install --check` iki paketin SDK 57'nin beklediği yamanın gerisinde olduğunu söyledi. Yalnız
`npx expo install --fix` ile hizalandı: sürüm elle yazılmadı, `npm audit fix --force` çalıştırılmadı.

- `package.json`: `expo` ~57.0.28 → ~57.0.30, `expo-constants` ~57.0.21 → ~57.0.22. `overrides` (`@grpc/grpc-js`,
  `uuid`) ve `expo.install.exclude` değişmedi; **`react-native-worklets` 0.10.2'de kaldı** (fix "Skipped fixing
  dependencies: react-native-worklets" dedi, kurulu sürüm fix sonrası da 0.10.2).
- Kilitte zincirle gelen yamalar: `expo-modules-core` 57.0.22 → 57.0.23, `expo-modules-autolinking` 57.0.15 → 57.0.16,
  `@expo/cli` 57.0.29 → 57.0.31, `babel-preset-expo` 57.0.15 → 57.0.16, `expo-asset` 57.0.19 → 57.0.20,
  `@expo/prebuild-config` 57.0.18 → 57.0.19, `@expo/package-manager` 1.13.1 → 1.14.2, `@expo/osascript`,
  `@expo/xcpretty`. RN 0.86.3 / React 19.2.3 aynı. Kilidin kök `version` alanı 1.1.1'de kalmıştı; npm onu
  `package.json`'daki 1.1.2'ye eşitledi.
- `postinstall` (`scripts/yamaReactNativeMaps.js`) çalıştı, `MapView.java` yaması yerinde. `npx expo install --check`
  → "Dependencies are up to date".

**Doğrulama:** dört kapı temiz (689 test). **iOS:** `npm run ios` (worktree'de, Metro `--port 8082`) — prebuild +
`pod install` + Debug simülatör derlemesi **0 hata, 0 uyarı** (Xcode 27.1); iPhone 17 Pro (iOS 26.5) açıldı, ana
ekran + Google harita (koyu tema) + konum noktası + yakındaki istasyonlar çizildi. **Android:**
`npm run android -- --port 8082` (aynı Metro; JDK Zulu 17) — prebuild + Gradle Debug **BUILD SUCCESSFUL** (yalnız
`expo-modules-core` içinde Kotlin kullanımdan kalkma uyarıları); Pixel 9 API 36 emülatöründe açıldı, ana ekran +
Google harita + konum + yakındaki istasyonlar çizildi, logcat'te çökme / JS hatası yok.

**Xcode 27.1 cihaz tuzağı (2026-10-16) bu yamayla büyük olasılıkla ÇÖZÜLMÜYOR:** o kayıtta "`expo` 57.0.30 denenmedi"
denmişti. `expo-modules-core` 57.0.23'ün hazır çerçevesi (`prebuilds/output/*/xcframeworks/ExpoModulesCore.tar.gz`)
`.swiftinterface` başlığına göre hâlâ **Apple Swift 6.3.1** ile derlenmiş; değişiklik notunda Swift 6.4 maddesi yok.
Cihaz/arşiv derlemesinde `EXPO_USE_PRECOMPILED_MODULES=0` yolu geçerli. Cihaz derlemesi bu işte DENENMEDİ.

**Mirza'ya not:** native modül sürümleri değişti (`expo-modules-core`, `expo-constants`, `expo-modules-autolinking`)
→ dalı aldıktan sonra `npm install` + **yeniden native derleme** gerekir (`npm run ios` prebuild + `pod install`
yapar; Android `npm run android`). Yalnız Metro'yu yeniden başlatmak yetmez. Dalında `package-lock.json` çakışması
çıkarsa `main`'inkini al, `npm install` çalıştır.

**Denenmedi:** gerçek cihaz, Release derlemesi, App Store / Play paketleri. `npm audit`'teki 19 "high" (derleme araç
zinciri: metro, braces, micromatch, node-forge, `@expo/cli`) bu işin konusu değil, dokunulmadı.

## 2026-10-20 — Dal ve worktree temizliği (Selim, kullanıcı istedi)

2026-10-20 proje taramasında "bayat" diye listelenenler temizlendi. Kural 2026-10-13 temizliğiyle aynı: başkasının
(Mirza, Esma, Cihat) `main`'e alınmış dallarına açık izin olmadan dokunulmadı.

- **e-routes, uzak:** `selim/koyu-tema`, `selim/landing-play-kayit`, `selim/expo-57-0-30-yama`,
  `claude/musing-jepsen-4d6be6` (hepsi bugün `main`'e alındı) + Mirza'nın Eylül'den kalma, `main`'e girmemiş ama
  içeriği `main`'de başka yoldan bulunan üç dalı: `mirza/aboveslot-navscreen` (`85b9025`) ve
  `mirza/liquid-glass-gorev-10-11` (`f39e385`) — ikisi de `NSLocalNetworkUsageDescription` commit'i, `main`'de
  `app.config.ts`'te var; `mirza/main-conflict-ve-hiz-siniri-duzeltme` (`01affc8`) — TomTom taramasında 429
  yeniden deneme, `main`'de `scripts/scanProvinceStations.ts`'te var. Uç SHA'lar burada; gerekirse
  `git push origin <sha>:refs/heads/<ad>` ile geri gelir.
- **e-routes, yerel:** `selim/koyu-tema`, `claude/musing-mclean-504ad3`. Worktree: `android-surumu` ve
  `nerede-kaldiyssan-devam-et-bc930d` (ikisi de temiz, uçları `main`'de) kaldırıldı + `git worktree prune`.
- **e-route-landing:** `selim/hesap-silme`, `selim/landing-tamamlama`, `feat/premium-product-story`,
  `fix/app-store-yasal` (Selim'in, hepsi `main`'de) yerelden ve uzaktan silindi.
- **Bilerek bırakılan:** Mirza'nın ve Esma'nın `main`'e alınmış 12 uzak dalı (izin sorulacak); Esma'nın
  aktif `esma/arac-verisi-bicim` dalı (6 commit, inceleme bekliyor); landing'de bot/Cihat'ın
  `fix/docker-public-permissions` dalı; bugünkü iki yan oturumun worktree'leri (`musing-jepsen-4d6be6`,
  `musing-mclean-504ad3` — uygulamanın yönettiği oturum worktree'leri, dalları `main`'de; oturumlar arşivlenince
  kalkar) ve onlarda checkout'lu yerel `claude/musing-jepsen-4d6be6` / `selim/expo-57-0-30-yama`.

## 2026-10-30 — Hesap silme sayfası canlıda; Android 1.1.2 (3) paketi derlendi (Mirza, kullanıcı istedi)

**Hesap silme sayfası canlıda (30 Ekim, `curl` ile görüldü):** `https://eroute.tr/hesap-silme` ve `www` **200**, giriş/çerez
duvarı yok, `canonical` doğru, site haritasında. `/android-test` 200, `/indir` 302 (cihaza göre yönlendirme). Gizlilik,
kullanım koşulları ve destek sayfasında yol artık "Profil → **Hesap Ayarları** → Hesabı sil". Yayınlanan sürüm Selim'in
landing sürümü (Cihat deploy etti; site haritasının `lastmod`'u 30 Ekim 07:57 UTC, aynı sabah 07:42 UTC'de sayfa hâlâ 404'tü);
`e-route-landing` deposuna Mirza'nın GitHub hesabıyla erişim yok (404), commit görülmedi. 20 Ekim'deki "deploy bekliyor" notu ve
Android / Veri güvenliği kayıtlarındaki "404" ifadeleri buna göre güncellendi.

**Sayfa ile uygulama arasındaki farklar (düzeltilmedi, engel değil):** adım 3 "**Hesabı sil** bölümünde şifreni gir" diyor,
uygulamada (`SettingsScreen.tsx`) bölümün adı **Tehlikeli bölge**, "Hesabı sil" onun içindeki satır. "Arama çubuğunun yanındaki
profil simgesi" ifadesi uygulamada kontrol edilmedi. E-postayla silme talebini kimin, nasıl işleyeceği hâlâ yazılı değil
(sayfa "en geç 30 gün" diyor).

**YAPILMADI / bilinmiyor:** Play Veri güvenliği formu bu oturumda gönderilmedi (taslak hazır, silme adresi artık açılıyor).
`users/{uid}` silme ve `contentReports` Firestore kurallarının canlıda olduğu test hesabıyla doğrulanmadı.

**Yedek, kullanılmadı:** Cihat gelene kadar sunucusuz yol olarak Firebase Hosting denendi, Cihat'ın kendi yayını yetince
gerekmedi. Yerel dal `mirza/hesap-silme-sayfasi` (push edilmedi, `main`'e alınmadı): tek dosyalık `docs/hesap-silme-sayfasi/index.html`,
`firebase.json` `hosting` bloğu (`public: docs/hesap-silme-sayfasi`, `/hesap-silme` yeniden yazımı) ve Cihat için `docs/cihat-hesap-silme/route.ts`
(Next.js `app/hesap-silme/route.ts`, çıktısı `index.html` + `canonical` ile birebir). Gerekirse: `npx firebase-tools deploy --only hosting --project e-routes`
(`--only hosting` şart: Firestore kuralları elle yapıştırılıyor, `deploy` onları ezmesin). Proje kimliği `e-routes`, adres `e-routes.web.app`.

**Android `.aab` derlendi — Play'e YÜKLENMEDİ:** `npm run android:aab` (kaynak `origin/main` `0f30ee8` + `app.config.ts`
`versionCode 2 → 3`, commit `71ad0e7`; Play'de yüklü olan `2 (1.1.1)` 11 Ekim öncesi koddan, koyu tema, filtre/km, rota rozeti,
rota çizgisi yaması ve sürüşte 3B bina kapatmasını İÇERMİYOR). `BUILD SUCCESSFUL` 2 dk 52 sn, `android/app/build/outputs/bundle/release/app-release.aab`
67 MB; `android/app/build.gradle`: `versionCode 3`, `versionName "1.1.2"`. `jarsigner -verify`: **jar verified**, sahibi `CN=Mirza Celik, OU=E-Route`,
SHA-1 `9A:6F:33:0F:AD:3B:FD:EC:7A:99:33:58:81:FC:44:7E:33:50:AA:AE` = Play'deki **yükleme anahtarı** (Maps için gereken imza anahtarı
`1D:27:…` Play'den kurulumda devreye girer, tabloda zaten kayıtlı). Derleme öncesi dört kapı: typecheck, format:check, **689 test** temiz;
lint 0 hata, 1 uyarı (`scripts/.credentials/backupGoogleStations.ts`, git'te yok, bu işle ilgisi yok). `.env`'de `GOOGLE_MAPS_API_KEY_ANDROID`
dolu, `react-native-maps` yaması uygulanmış. Not: `android:aab` `android/` klasörünü baştan üretti.

**Sonraki Play yüklemesi `versionCode 4` olmalı** (3 yüklendi sayılmasa bile aynı numarayı iki paket taşımasın). Kapalı testte sürüm olarak
`3 (1.1.2)` seçilmeli, `2 (1.1.1)` değil. **Denenmedi:** `.aab`'nin Play'den kurulumu, telefonda harita/giriş/hesap silme, Play inceleme sonucu.
Ortak dosya `app.config.ts` ve `kararlar.md` bu işte değişti (Selim'e haber verilmeli).

## 2026-11-01 — Android 1.1.2 (4) Alpha kapalı teste incelemeye gönderildi; sürümde açılış doğrulandı (Mirza, kullanıcı istedi)

**Play Console'un gerçek durumu (Chrome'dan okundu, 1 Kasım):** önceki kayıtlardaki "Alpha'da yayınlanmış sürüm yok, test
kullanıcısı yok" **eskiydi**. Kapalı test – **Alpha** kanalı **Etkin** (1 ülke/bölge); kanalda `2 (1.1.1)` **30 Ekim 11:35'te**
"belirli test kullanıcıları tarafından kullanılabilir" olarak kullanıma sunulmuş; test kaynağı **e-posta listesi** `E-Route kapalı test`
(sabah: **14 kişi listeli, 2'si opt-in olmuş**; üretim için 12 opt-in gerekiyor; akşam kaynak Google Grubu'na çevrildi, aşağıya bak). Dahili test: `2 (1.1.1)`, 18 Ekim. Üretim: etkin değil, "üretim erişimi" başvurusu 12 kullanıcı × 14 gün
bekliyor. Herkese açık Play sayfası 404; `eroute.tr/indir` Android'i "kapalı testte" diye `/android-test` formuna yönlendiriyor.

**Gönderilen sürüm:** `app.config.ts` `versionCode 3 → 4` (commit `9dab64c`, dal `mirza/android-kapali-test`; sonra `main`'e alındı — `fc139e1` — ve `origin/main`'e push edildi).
`npm run android:aab` `BUILD SUCCESSFUL` 2 dk 47 sn, 67 MB; `jarsigner`: jar verified, `CN=Mirza Celik, OU=E-Route`, SHA-1
`9A:6F:33:0F:AD:3B:FD:EC:7A:99:33:58:81:FC:44:7E:33:50:AA:AE` (yükleme anahtarı); `build.gradle` `versionCode 4` / `versionName "1.1.2"`;
manifestte Maps anahtarı var. Dört kapı temiz: typecheck, lint (0 hata, 1 uyarı git dışı dosyada), format:check, 689 test.
Play'de: API 24+, hedef SDK 36; tek uyarı R8 eşleme (kod gösterme) dosyası yok — engelleyici değil; `2 (1.1.1)` yeni sürüme **dahil
edilmedi**; sürüm adı `4 (1.1.2)`; tr-TR sürüm notu 483 karakter. Yayın özeti → "1 değişikliği incelemeye gönder" kullanıcı onayıyla
basıldı; Play "incelemeler genellikle 7 gün içinde, uzayabilir" dedi, ekranda "İncelenmekte olan değişiklikler" ve ön kontroller
(en fazla 14 dk) görüldü. **Yönetilen yayınlama kapalı:** onaylanınca sürüm Alpha'da kendiliğinden yayına çıkar. **İnceleme sonucu
bilinmiyor.** Bu, 30 Ekim kaydındaki "kapalı testte `3 (1.1.2)` seçilmeli" ifadesinin yerini alır (yüklenen sürüm `4`).

**Yükleme tuzağı:** Chrome aracı tek mesajda en fazla 10 MB taşıyor (`.aab` ~67 MB) — dosyayı kullanıcı Finder'dan sürükledi, kalanı
(sürüm adı, not, önizleme, kaydet, gönder) Chrome'dan yapıldı. Geçici yerel sunucu + sayfada `fetch` yolu da takıldı (Chrome'un yerel
ağ izni bekliyor gibiydi, istek tamamlanmadı); tekrar denenmemeli.

**Sürümde açılış doğrulaması (emülatör `Pixel_9_API_36`, release APK):** `./gradlew assembleRelease` ile aynı projeden universal APK
(aynı yükleme anahtarıyla imzalı), emülatördeki `1.1.1 (2)` üzerine `adb install -r` (aynı imza, oturum korundu). Açılışta **harita
çiziliyor** ve **"Yakındaki İstasyonlar" listesi açık** geliyor (panel `INITIAL_SHEET` → `medium`): solarşarj 1,1 km, TEDY 1,2 km,
Charge Mahal 1,3 km. İkinci soğuk açılış: 3. sn logo, 6. sn harita + liste. İzin yokken açılış → "Konum izni gerekli" → sistem
penceresi → izin sonrası ~2 sn içinde liste. Emülatörün ilk (boot sonrası) açılışı yavaş: ~15 sn "Konum kontrol ediliyor…", en geç ~23 sn
liste. **Denenmedi:** sıfırdan yeni hesapla ilk giriş, son bilinen konumu olmayan gerçek telefon (GPS-only ilk sabit), Play'in kendi
imzasıyla dağıtılan kurulum. "İlk girişte yakındaki liste gözükmüyor" bildirimi **yeniden üretilemedi**; belirti hangisiyse (izin satırı /
"Konumun bekleniyor…" / "Bağlantı bekleniyor…" / boş panel) kök neden değişir (N16 ile aynı aile).

**iOS ile fark:** iOS `1.1.2 (9)` `main` `7520107`'den arşivlenmişti; Android paketi ondan **11 commit / 75 dosya** (`src/`) yeni (koyu
tema, sürüşte 3B bina kapatma, FlashList geçişi, expo 57.0.30 hizalaması) — sürüm adı aynı, içerik aynı değil. iOS'u eşitlemek
`buildNumber '10'` + yeniden arşiv ister; **yapılmadı** (Apple hesabı).

**Tester kaynağı: Google Grubu'na geçildi (1 Kasım, akşam).** Play, Alpha → Test kullanıcıları sekmesinde **"E-posta listeleri" ya da
"Google Grupları"nı** (radyo düğmesi, ikisi birden olmaz) seçtiriyor. Sabah okunduğunda seçili olan 14 kişilik `E-Route kapalı test`
listesi (2 opt-in) yerine, form çalışmadığı ve sosyal medyadan gelenleri elle eklememek için **Google Grubu** kullanıldı:
`eroute-android-test@googlegroups.com` (`groups.google.com/g/eroute-android-test`, Mirza'nın hesabında açıldı; Google captcha istedi,
kullanıcı geçti). Ayarlar: katılım **herkes katılabilir**, grup araması **web üzerindeki herkes** (katılma bağlantısı herkes için
açılsın diye), iletiler üyelere, **gönderi atma ve üye listesini görme yalnız yöneticiler**. Eski listeden 10 kişi gruba doğrudan
eklendi (hoş geldiniz mesajı + Play test bağlantısıyla; "Üye ekleyin" düğmesine kullanıcı bastı); **3 kişi bilerek dışarıda
bırakıldı**. Play'de kaynağı kullanıcı gruba çevirdi (Play Console'da doğrulandı: "Google Gruplar" seçili, grup adresi ekli, e-posta
listesi seçili değil). Grupta 11 üye (sahip + 10), bekleyen davet yok; opt-in sayısı bilinmiyor. Bağlantılar (giriş yapmamış biri gibi
`curl` ile kontrol edildi, hepsi 200): grup, Play test bağlantısı (Google girişine yönleniyor), `eroute.tr`, `instagram.com/app.eroute`,
App Store `id6810215748`; Play mağaza bağlantısı herkese açık değil (404, test kullanıcısının telefonunda çalışır). Sosyal medya
metni, bağlantılar, grup ayarları ve iş akışı: [`docs/android-kapali-test-rehberi.md`](docs/android-kapali-test-rehberi.md).
**Başvuru formu `eroute.tr/android-test` 1 Kasım'da ÇALIŞMIYORDU:** kullanıcı kendi adıyla ve Gmail adresiyle doldurdu, Cloudflare
doğrulaması "Başarılı", gönderince "Mesajınız iletilemedi. Lütfen tekrar deneyin veya eroute.dev@gmail.com adresine yazın." hatası
çıktı; neden bilinmiyor (sunucu `e-route-landing`, Cihat'ın deposu, erişim yok), başvurunun gelen kutusuna ulaşıp ulaşmadığı
doğrulanmadı. Paylaşımda form kullanılmıyor.

**Emülatör tuzağı:** `adb shell am force-stop com.google.android.gms` emülatör ağını/DNS'ini bozdu (Wi-Fi `!`, ad çözmüyor; uçak modu
döngüsü düzeltmedi, emülatör yeniden başlayınca geçti) — konum önbelleğini silmek için **kullanma**. Emülatörü `-dns-server 8.8.8.8`
ile açınca ağ sorunsuz. Ortak dosyalar `app.config.ts` ve `kararlar.md` bu işte değişti (Selim'e haber verilmeli).

**Sırada:** `5 (1.1.2)` incelemesi (aşağıdaki kayıt) → telefonda ilk açılış denemesi; 12 opt-in → 14 gün → üretim başvurusu; form hatası
(Cihat); iOS `buildNumber '10'`.

## 2026-11-01 — İlk açılışta liste gelmiyor: kaba konum okuması; Android 1.1.2 (5) incelemeye gönderildi (Mirza, kullanıcı istedi)

**Bildirim:** Mirza: "uygulamaya gir çık yapınca yakındaki istasyon listesi görünüyor" (ilk açılışta liste yok, çıkıp girince geliyor) ve
"yeni builde bu sorun düzeliyor değil mi". Yayındaki `1.1.2 (4)`'te bunun için bir düzeltme **YOKTU**; kullanıcıya "hayır" denildi.

**Kod okuması ("gir-çık" ipucu):** `useLocation` `AppState` `active`'te izni yeniden okuyup izlemeyi baştan kuruyor
(`getLastKnownCoords` yeniden bakılıyor); `stationStore` hatalı illeri yeniden deniyor. İlk açılışta son bilinen konum yoksa (yeni
kurulum, ilk açılış) liste GPS'in soğuk sabitini bekliyor — iç mekânda dakikalar; çıkıp girince arada bir sabit önbelleğe düşmüş
oluyor. N16 ile aynı aile (2026-09-27). Bu **tahmini** kök neden (güven ~%65), kesin değil. Ana ekran paneli açılış basamağı `medium`
(`INITIAL_SHEET`), gövde şeffaflığı `animatedIndex`'e bağlı; emülatörde sorun görülmedi, kod okumasında açılışı gizleyen bir yol
bulunmadı.

**Düzeltme (`33f51d5`, dal `mirza/ilk-acilis-hizli-konum`; `main`'e alındı `903c04f`, push edildi):** `services/location.ts`
yeni `getQuickCoords()` (`Accuracy.Balanced`, `mayShowUserSettingsDialog: false`); `hooks/useLocation.ts` `dinlemeyeBasla`: son bilinen
konum YOKSA GPS izlemesi beklenmeden kaba/hızlı bir okuma isteniyor; gelirse ve henüz `coords` yoksa yazılıyor (`live: false`,
önizleme sayılır; gerçek GPS sabiti gelince harita bir kez daha odaklanır; gerçek fix'in üstüne yazmaz); hata sessiz. 5 yeni test
(`tests/location.test.ts` 4, `tests/locationService.test.ts` 1): 694 test; dört kapı temiz.

**Emülatör ölçümü (Pixel_9_API_36, release APK):** son bilinen konum `cmd location set-location-enabled false/true` ile sıfırlandı,
`npm run emu:tr`, izin penceresi → "While using the app", ekran metni `uiautomator` ile ~2 sn aralıkla okundu. "Konumun
bekleniyor…" ilk ~2,6–3,1 sn'de; "Yakındaki İstasyonlar" ilk görülme: **eski (`1.1.2 (4)`) 8,6 / 7,4 / 9,0 sn; düzeltmeli 8,9 / 8,6 /
8,3 sn** — fark yok (çözünürlük ~±2 sn): emülatörde kaba ve GPS konumu aynı sanal kaynaktan geliyor. **Fayda emülatörde
gösterilemedi, gerçek telefonda doğrulanmadı.** Sorunun tarif edilen türü emülatörde üretilebildi (son bilinen konum sıfırlanınca);
önceki denemelerde dolu olduğu için görülmemişti.

**Sürüm:** `app.config.ts` `versionCode 4 → 5` (`9053177`). `npm run android:aab` BUILD SUCCESSFUL 2 dk 54 sn, 67.053.996 bayt;
`jarsigner` jar verified, `CN=Mirza Celik, OU=E-Route`, SHA-1 yükleme anahtarı; `build.gradle` `versionCode 5` / `versionName "1.1.2"`;
manifestte Maps anahtarı var. Play: paketi kullanıcı yükledi (ayrı taslağa düştü); paket kitaplığında `5 (1.1.2)` (1 Kasım) göründü ve
taslağa "Kitaplıktan ekle" ile bağlandı; sürüm adı `5 (1.1.2)`, tr-TR notu ("İlk açılışta yakındaki istasyon listesinin daha hızlı
gelmesi için iyileştirme. Çeşitli hata düzeltmeleri."), önizleme temiz (tek uyarı R8 eşleme, engelleyici değil; cihaz desteği
değişmedi), `4 (1.1.2)` dahil edilmedi. **"İncelemeye gönder"e kullanıcı bastı**; Play Yayın özeti "İncelenmekte olan değişiklikler:
Kapalı test - Alpha, 5 (1.1.2)" gösterdi (ön kontroller bitmek üzereydi). `4 (1.1.2)`, gönderimden yaklaşık yarım saat–bir saat sonra
yayına çıkmıştı (15:10). **İnceleme sonucu bilinmiyor.**

**Telefonda deneme (güncelleme gelince):** konumu kapat-aç ya da telefonu yeniden başlat → uygulamayı kapat, aç → liste geliyor mu, ne
kadar sürede, gelmezse panelde ne yazıyor (ekran görüntüsü). Sürerse adaylar: il verisi yükleme hatası ("Bağlantı bekleniyor…") ve
panel gövdesinin ilk açılışta görünmemesi.

**Süreç tuzakları:** (1) Chrome aracı 10 MB sınırı — `.aab` elle sürüklenir. (2) Kullanıcı "yükledim" dese de paket taslakta
görünmeyebilir; paket Play'in paket kitaplığındaysa "Kitaplıktan ekle" ile taslağa bağlanır. Ortak dosyalar `app.config.ts` ve
`kararlar.md` bu işte değişti (Selim'e haber verilmeli).

**Sırada:** `5 (1.1.2)` inceleme sonucu → telefonda ilk açılış denemesi; 12 opt-in → 14 gün → üretim başvurusu; form hatası (Cihat);
iOS `buildNumber '10'`.

## 2026-11-01 — Sürüş ekranı: yönlü konum oku ve kameranın canlı konuma kendiliğinden dönmesi (Mirza, kullanıcı istedi)

**İstek:** "Sürüş ekranında canlı konum nokta değil, Google Haritalar'daki gibi animasyonlu ok olsun; kamera hâlâ canlı konumu takip etmiyor — konum kadrajdan çıkınca kamera onu göstermiyor."

**Kök neden (kamera):** takip kipi (`takip`) haritayı elle kaydırınca `none`'a düşüyor (`onPanDrag`) ve YALNIZ konum tuşuyla geri geliyordu. 13 Ekim'deki düzeltme (tek `animateCamera`) takip AÇIKKEN çalışıyordu; ama kullanıcı haritaya bir kez dokununca (parmak, yanlışlıkla kaydırma, rozete dokunma) kamera sürüş boyunca konumdan ayrı kalıyor, konum ekran dışına çıkıyordu. Kodda takibi kıran başka bir yol bulamadım: takip açıkken simülatörde (rota üstünde, `simctl location start --speed=12`) kamera konumla birlikte ilerledi.

**Yapılan:**

- **Otomatik dönüş:** harita `TAKIP_DONUS_MS` (8 sn) DOKUNULMAZSA takip kaldığı kipten (gidiş yönü ya da kuzey kilidi) devam eder ve kamera tek `animateCamera` (600 ms) ile canlı konuma döner. Sayaç her kaydırmada ve her kullanıcı hareketinde (`onRegionChangeComplete` → `isGesture`, yalnız Google Haritalar'da var; iki platformda da Google kullanıyoruz) sıfırlanır: kullanıcı bir istasyona bakarken kamera elinden alınmaz. Sayaç ref'te (`sonEtkilesimRef`), saf karar `takipDonmeli` (`utils/surusKamerasi.ts`). Konum tuşu beklemeden geri döndürmeye devam ediyor. Sayı rozetine dokunmak da takibi bırakır ve aynı sayaca bağlı.
- **Yönlü, gölgeli ok (`KonumOku`, `components/`):** Google'ın mavi noktası (`showsUserLocation`) kapandı; yerine `flat` + `rotation` ile haritayla yatan iki yüzlü mavi gezinti oku: sol yüz açık, sağ yüz koyu (katlanmış ok), beyaz kenar, yönsüz yumuşak gölge ve hafif hale. Görsel `assets/konum-oku.png` (+ `@2x`, `@3x`; 72x72 pt tuval) ve `Marker.image` ile veriliyor. İlk sürüm MCI `navigation` glifiydi (düz mavi, gölgesiz); "daha modern, gölgeli" istendi. **Neden resim, `View` değil:** gradyan ve yumuşak gölge `View` ile çizilemiyor, projede SVG/gradyan kütüphanesi yok (eklemek yerel modül = yeniden derleme + `package.json`); `Marker.image` ayrıca görünümün bitmap'e alınması yarışına girmiyor (`useIlkCizimIzleme` notu). **Gölge/hale YÖNSÜZ** (merkezden simetrik): ok haritayla döndüğü için yönlü bir gölge de dönerdi. Resim `scripts/konumOkuUret.py` ile üretiliyor (Pillow + numpy): renk, kenar, gölge, hale sabitleri orada; değiştirip `python3 scripts/konumOkuUret.py` çalıştırmak yeter. Tema tokenı eklenmedi: resim açık ve koyu zeminde aynı (ikisinde de önizlendi). Ok, kameranın baktığı NOKTADA (`kameraHedefi`: rotadayken rotaya oturmuş nokta, rotadan çıkınca gerçek okuma) durur → takip açıkken hep ekranın ortasında; konum kadrajdan çıkamaz. Gidiş yönü kipinde harita yöne döndüğü için ok hep yukarı bakar; kuzey kilidinde ok gidiş yönüne döner (`guide.heading`). Not: ok `flat` (yola yatık), harita 45° eğikken Apple Haritalar'daki gibi hafif basık görünür; ekrana dönük (`flat={false}`) yapmak haritanın anlık yönünü bilmeyi gerektirir (takip kapalıyken kullanıcı haritayı döndürebilir), yapılmadı.
- **Animasyon:** ok konum ve yön olarak GPS okumaları arasında 400 ms kayar (kameranın takip süresiyle aynı; ok önde gidip kamera yetişmesin). `Marker.Animated`/`AnimatedRegion` KULLANILMADI: yeni mimaride (Fabric) JS sürümlü animasyonun marker'a ulaşıp ulaşmadığı belirsiz ve repoda hiç kullanılmıyor; bileşenin kendi durumunda `requestAnimationFrame` ile ara değer (`utils/konumOku.ts`: `okuAra`, en kısa dönüşlü `yonuAra`, `yumusat`) — her karede yalnız ok yeniden çizilir, `NavScreen` değil. Yeni hedef, o an GÖSTERİLEN durumdan başlar (animasyon yarıda kesilince geri sıçramaz).

**Doğrulama (iOS simülatörü, iPhone 17 Pro, debug + Metro):** Charge Mahal'e rota kuruldu, "Navigasyonu başlat"; rota üstünde `simctl location start --speed=12` ile sürüş. Ok iki yüzlü mavi, beyaz kenarlı, yumuşak gölgeli (yeni görsel simülatörde 3x resimden net çiziliyor), ekran ortasında; konum ilerledikçe kamera onunla birlikte ilerliyor. Haritayı kaydırınca konum tuşu "takip kapalı" simgesine döndü, ok kadrajdan çıktı; yaklaşık 17 sn sonra (kaydırma ucu + 8 sn + ek tur) kamera kendiliğinden canlı konuma, gidiş yönü kipinde döndü (konum tuşu yeşil kuzey çizgili ok). Konum tuşuyla kuzey kilidine geçince ok kuzeydoğuya (gidiş yönüne) döndü. `typecheck`, `lint`, `format:check`, `test` temiz (711 test).

**Denenmedi:** Android (emülatör açılmadı; kod iki platformda aynı, `isGesture` Google Haritalar'ın özelliği), açık tema/gündüz görünümü (simülatör koyu sürüş temasında açıldı: gece/koyu tema), gerçek cihazda GPS (yön gürültüsü okun titremesine yol açabilir; gerekirse `yon` için eşik/süzgeç), yavaş/duran araçta okun yönü (rota yönünden geliyor, durma sırasında sabit), eşzamanlı çok sık okuma (ok her yeni hedefte önceki animasyonu keser).

**Ek (aynı gün, kullanıcı istedi) — konum ile rota başlangıcı arasındaki boşluk; sürüşte otomatik gece modu kalktı:**

- **Boşluk → kesikli bağlantı çizgisi (`konumBaglantisi`, `utils/`).** OSRM rotayı en yakın SÜRÜLEBİLİR yola oturtuyor; sürücü otoparkta/bahçede/yol kenarında olabilir. Rotaya henüz oturmamış (`toRoute`, "Rotaya git") ya da rotadan çıkmış (`offRoute`) aşamalarda ok ile rota başlangıcı arasında açıklanamayan bir boşluk kalıyordu. Şimdi bu iki aşamada konumdan rotanın devam ettiği noktaya (`guide.snapped`) kesikli marka yeşili çizgi çiziliyor (`lineDashPattern [8, 7]`, kalınlık 4). Çizilmeme sınırları: 8 m'den yakın (GPS gürültüsü; ok zaten rotada) ve 300 m'den uzak (başka şehirden planlanmış rotada ekranı kesen uzun çizgi; `useNavGuide` `TO_ROUTE_MAX_M` ile aynı sınır). `guiding` ve `arrived`'da çizgi yok: ok orada zaten rotaya oturmuş noktada. İlk deneme `[1, 10]` + yuvarlak uçtu; iOS Google'da yuvarlak uç yok sayılıyor, kesikler çizgiye dik ince tik gibi göründü, bu yüzden düz kesikli çizgiye geçildi. Android'de `lineCap` ve `lineDashPattern` görünümü denenmedi.
- **Sürüşte otomatik gece modu kaldırıldı (Selim'in 2026-10-14 koyu tema kararındaki "açıkta güneşe göre" kuralının yerini alır).** Sürüş ekranı açık temada bile güneş batınca kendiliğinden koyuya geçiyordu; kullanıcı açık temayı seçtiyse açık kalmasını, koyu isterse koyu olmasını istedi. `gece` artık yalnız `useTheme().dark` (kart, liste, harita stili, cam, Android gezinme çubuğu hep bu bayrağa bakıyor, değişken adı korundu). Bunun sonucu `utils/gunes.ts` (`geceMi`, `gunesYuksekligi`) ve `tests/gunes.test.ts` hiçbir yerde kullanılmaz oldu, ölü kod olarak silindi (git geçmişinde duruyor; günün saatine göre otomatik tema yeniden istenirse oradan geri alınır). Bedeli: gece uzun yolda açık temada açık harita göz kamaştırabilir (2026-09'daki gece sürüşü gerekçesi); karar kullanıcıya ait, geri dönüş tek satır.
- **Doğrulama (iOS simülatörü, açık tema):** sürüş ekranı akşam 19:55'te açık harita + açık çekmece ile açıldı (önceden koyuydu). "Rotaya git · 95 m ötede": ok ile rota başlangıcı halkası arasında kesikli yeşil çizgi. **Denenmedi:** koyu tema seçiliyken sürüşün koyu kalması (kod yolu aynı bayrak, simülatörde yeniden denenmedi), `offRoute` aşamasında çizgi (yalnız `toRoute` görüldü), Android.

**TUZAK — simülatörde "No script URL provided" ve çok yavaş ağ (aynı gün, Mirza'nın Mac'i):** Mac'te "Otomatik Proxy Keşfi" açık ve PAC adresi `http://wpad/wpad.dat`; bu ağda `wpad` adı çözülmediği için simülatör uygulamasının her ağ isteği (Metro `/status` yoklaması dahil) zaman aşımına düşüyordu: açılışta kırmızı "No script URL provided" ekranı, Firebase girişi 1 dk sonra "İnternet bağlantısı kurulamadı". Metro ve Mac'in kendi isteği (curl, URLSession) hep anında yanıt veriyordu; simülatörün Safari'si de açabiliyordu. Çözüm: Otomatik Proxy Keşfi'ni kapat (`sudo networksetup -setproxyautodiscovery Wi-Fi off` ya da Sistem Ayarları → Wi-Fi → Ayrıntılar → Proxy'ler); kapatınca uygulama sorunsuz açıldı. Kod ile ilgisi yok. Başka bir Mac/ağda aynı belirti çıkarsa önce `scutil --proxy` ve simülatör günlüğünde `wpad` aramak yeterli.

## 2026-11-01 — Sürüş ekranı Android'de denendi: ok yönü düzeltildi (Mirza, kullanıcı istedi)

**İstek:** "Bugün eklediğimiz her şeyi Android'e de ekle." Bugünkü işlerin hepsi ortak kodda (`Platform.OS` dalı yok), yani Android'e kendiliğinden geçiyor; asıl iş Android'de GÖRMEKTİ. Pixel 9 emülatörü (API 36), `npx expo prebuild --clean --platform android` + `./gradlew assembleRelease` (yükleme anahtarıyla imzalı universal APK, `adb install -r`), `adb emu geo fix` ile rota üstünde sürüş.

**Android'de doğrulananlar:** (1) Giriş ekranında sahte bir e-posta/şifreyle "E-posta veya şifre hatalı." çıktı; kayıt ekranına geçince ve geri dönünce hata kalmadı. (2) Kayıt ekranında "Ad Soyad" etiketi ve "Adın ve soyadın" ipucu; boş gönderince alan hataları çıktı; Ad Soyad'a yazınca yalnız o alanın hatası gitti. (3) Sürüş ekranı açık temada açık harita ve açık çekmeceyle açıldı (güneş batmış, 20:16; koyu tema seçili değil). (4) Ok görseli (gradyan, beyaz kenar, gölge) Android'de de net çiziliyor. (5) Rotadan çıkınca konumdan rotaya kesikli bağlantı çizgisi görüldü. (6) Konum tuşu iki kipi döndürdü, haritayı kaydırınca takip kapandı.

**Android'e özgü hata (bulundu, düzeltildi): ok haritayla birlikte DÖNÜYORDU.** `Marker` `flat` + `rotation`, Android'de harita gidiş yönüne dönükken ok yukarı bakmıyordu: rotası yukarı (kuzey) giden araçta ok sağa/yana bakıyordu (iOS'ta doğruydu; ilk simülatör denemelerinde göremedik çünkü iOS'ta düz görünüyordu). Kök neden `flat` markerın `rotation`ının harita yönüne göre, billboard'ın ise EKRANA göre olması. **Çözüm:** `flat` kaldırıldı (ok ekrana dönük/billboard) ve dönüşü `okEkranYonu` hesaplıyor (`utils/konumOku.ts`): `heading` kipinde 0 (hep yukarı), `follow` kipinde gidiş yönü, takip kapalıyken gidiş yönü − kamera yönü. Kamera yönü `onRegionChangeComplete` sonrası `getCamera().heading`'den geliyor (`NavScreen` `gorunum.heading`); henüz ölçülmediyse harita kuzeye dönük sayılır. Yan kazanç: 45° eğimli kamerada ok artık basık değil (iOS'ta da, simülatörde görüldü). Android'de üç kip (gidiş yönü, kuzey kilidi, takip kapalı) denendi, hepsinde ok rotanın gittiği yöne bakıyor.

**Denenmedi:** gerçek Android telefon (GPS yön gürültüsü), Android'de koyu tema ile sürüş (kod aynı bayrak), 3 tuşlu gezinme, kamera yönü ölçümü gecikirse takip kapalıyken okun bir kare yanlış bakması, Play'e yüklenen paket (`versionCode` 5 aynı kaldı, bu iş yüklenmedi). Emülatörde Release APK `versionCode=5 / 1.1.2` olarak kurulu (Play'deki `5` ile aynı numara, içeriği farklı: bugünkü işler dahil).

## 2026-11-01 — iOS ile Android yan yana test: bulunan 4 fark düzeltildi (Mirza, kullanıcı istedi)

**İstek:** "iOS ile Android'i test et, fark olmasın, hata bulursan hemen düzelt." **Yöntem:** iOS simülatörü (iPhone 17 Pro) ve Android emülatörü (Pixel 9, API 36, Release APK) AYNI ekranda yan yana; her ekranda ikisinin ekran görüntüsü tek resimde karşılaştırıldı. Kodda `Platform` dallarının tam dökümü de çıkarıldı (27 dosya, çoğu tipografi/dokunma payı/klavye; sürüş ve harita katmanında yalnız `NavScreen`'deki Android gezinme çubuğu).

**Karşılaştırılan ekranlar:** sürüş (rotadan çıkma, "Navigasyonu bitir?" kutusu, "Rotaya git"), ana ekran ve yakındaki liste, yol tarifi paneli, istasyon kartı, Harita Modları (standart/uydu, trafik), Filtreler, Hesap, Tercihler, koyu temada ana ekran/arama/Tercihler.

**Bulunan ve düzeltilenler:**

1. **Kesikli bağlantı çizgisi farklıydı** (iOS kesik, Android ince nokta). İki sebep, ikisi de `react-native-maps` 1.27.2'de: (a) `lineDashPattern` Android'de PİKSEL, iOS'ta nokta (pt) (yoğunluğu 2,6 olan ekranda 2,6 kat küçük; `strokeWidth` ise iki platformda pt'ye çevriliyor); (b) kütüphane `lineCap`'i varsayılan `'round'` geçiyor, Android yuvarlak uçta kesik uzunluğunu YOK SAYIP her kesiği tek nokta çiziyor. Çözüm: `utils/haritaCizgisi.ts` → `kesikliDesen` (Android'de deseni `PixelRatio`yla çarpar) ve `KESIKLI_UC = 'butt'`; `NavScreen` bağlantı çizgisi ikisini kullanıyor. Android'de yeniden derlenip gözle görüldü (düz kesikler).
2. **İstasyon adı etiketleri yalnız iOS'ta çıkıyordu.** `StationLayer` etiketi `zoom >= 15`te gösteriyordu; uygulamanın odak/açılış yakınlığı (Google zoom 15) `getCamera().zoom` ile iOS'ta 15,00x, Android'de 14,99x çıkıyor → Android'de komşu pinlerin adı yoktu. Eşik, kümelemenin kapandığı `CLUSTER_OFF_ZOOM` (14,9) ile aynı yapıldı (`types/map.ts` açıklaması da güncellendi). Android'de komşu pinde etiket görüldü.
3. **iOS'ta koyu temayı Tercihler'den açınca alt sayfanın camı açık kalıyordu** (yazılar koyu paletle çizilince okunmuyordu; uygulama yeniden açılınca düzeliyordu). Yerel `GlassView` `colorScheme` prop'unun çalışma sırasında değişmesini uygulamıyor → `Glass.tsx`'te `key={koyu ? 'koyu' : 'acik'}` ile renk şeması değişince yeniden kuruluyor. iOS simülatöründe aç-kapa turu sonrası cam koyu.
4. **Android'de koyu temada yerel uyarı kutusunun mesajı görünmüyordu** (beyaz zeminde beyaz yazı; "Hesap gerekiyor" kutusu, misafir "Puan ver"). Sebep: `App.tsx` `Appearance.setColorScheme('dark')` Android'de etkinliğin gece kipini çeviriyor, ama `withAndroidLightTheme` gece kipini bilerek HAYIR'a kilitler ve kutunun zemini açık kalır (metin gece paletiyle beyaz). Çözüm: `setColorScheme` yalnız iOS'ta; Android'de yerel parçalar hep açık kalır (koyu uygulamada açık ama OKUNUR kutu). Android'de kutu mesajı okundu.

**Bilinçli kalan fark:** Android'de koyu temada uyarı kutuları AÇIK (iOS'ta koyu). Koyu yapmak için `uyariGoster`'ı Android'de, `SecimMenusu` (zaten JS çizilen Android seçim menüsü) desenindeki bir JS kutuya çevirmek gerekir (yeni bileşen + depo + geri tuşu/`onDismiss` uyumu); ayrı iş, yapılmadı.

**Fark SAYILMAYANLAR (cihaz durumu, kod değil):** trafik anahtarı/koyu tema cihaz başına saklanıyor; hesap iOS'ta girişli, Android'de misafir.

**Denenmedi:** sürüşte koyu tema yan yana, giriş/kayıt koyu, araçlar/araç formu/Hesap Ayarları yan yana, yatay mod, küçük ekran (iPhone SE), tablet, gerçek cihaz.
