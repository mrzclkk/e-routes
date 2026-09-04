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

## Durum

| Faz                                      | Durum                                                      | Sorumlu                     |
| ---------------------------------------- | ---------------------------------------------------------- | --------------------------- |
| **0 — Ortam kurulumu ve proje iskeleti** | ✅ Tamamlandı (2026-09-04, Selim)                          | Ortak                       |
| **1 — Navigasyon iskeleti**              | ✅ Tamamlandı (2026-09-04, Selim)                          | Selim                       |
| **2 — Firebase, Auth, Profil**           | 🟡 İki taraf da yazıldı (2026-09-04) — bağlanmadı, bkz. S6 | Selim (UI) + Mirza (servis) |
| 3 — Harita + konum izni                  | Bekliyor                                                   | Selim (UI) + Mirza (servis) |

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
| Bundle ID / package   | `com.eroute.app`                                                                              | Faz 3'te native harita derlemesi için gerekecek; şimdiden sabitlendi                                                                                                                                                                               |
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

| Konu                             | Karar                                                                           | Gerekçe                                                                                                                                                                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Firebase SDK                     | `firebase` JS SDK v12, **`@react-native-firebase` değil**                       | Expo'nun SDK 57 belgesi managed projeler için JS SDK diyor. Native modül gerektirmediği için Expo Go'da çalışıyor; RN Firebase şimdiden development build zorunlu kılardı                                                                                        |
| Auth oturum kalıcılığı           | `initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) })` | Firebase'in varsayılan kalıcılığı tarayıcı için yazılmış. React Native'de yazacak yer bulamayıp oturumu **yalnızca bellekte** tutuyor — yani uygulama kapanınca kullanıcı çıkış yapmış oluyor. Kalıcılığı elle vermek zorunlu                                    |
| `getReactNativePersistence` tipi | Tek bir `as unknown as` dönüşümü, `src/services/firebase.ts` içinde             | Fonksiyon RN derlemesinde **var**, tipinde **yok**: `@firebase/auth`ın `package.json`ında `"types"` anahtarı `"react-native"` koşulundan önce geliyor, TypeScript her koşulda web tiplerini okuyor. Metro doğru derlemeyi seçiyor (üretilen paketten doğrulandı) |
| Firestore ayarı                  | Ek ayar yok — düz `getFirestore(app)`                                           | SDK, React Native'de bağlantı yöntemini (long polling) kendisi seçiyor; `experimentalAutoDetectLongPolling` varsayılan olarak açık                                                                                                                               |
| Araç koleksiyonu                 | `users/{uid}/vehicles/{id}` **alt koleksiyonu**, kök `vehicles` değil           | Bir araç her zaman tek kişinin. Yol sahipliği söylediği için güvenlik kuralı tek satıra iniyor ve "bana ait araçlar" sorgusu bileşik dizin (composite index) istemiyor                                                                                           |
| Varsayılan araç nerede tutuluyor | `UserProfile.defaultVehicleId` — araç belgesinde `isDefault` alanı **yok**      | Araçta tutulsaydı varsayılanı değiştirmek iki belgeyi birden yazmak olurdu (eskisini kapat, yenisini aç) ve ikisi arasında tutarsızlık penceresi doğardı                                                                                                         |
| Zaman damgaları                  | Firestore'a `serverTimestamp()`, uygulamada `number` (epoch ms)                 | Zamanı sunucu koyunca telefonun saati yanlış olsa da kayıtlar bozulmuyor. Sınırda sayıya çevirmek de ekranları Firebase'e özgü `Timestamp` tipinden kurtarıyor                                                                                                   |
| State yönetimi                   | Zustand (`src/store/authStore.ts`), React Context değil                         | Context, uygulamanın tepesine `<AuthProvider>` sarmayı gerektirirdi; o dosyalar (`App.tsx`, `RootNavigator`) Selim'in. Zustand sarmalayıcı istemediği için servis katmanı UI dosyalarına hiç dokunmadan oturum durumu verebiliyor                                |
| Hata mesajları                   | Firebase kodları → Türkçe sözlük (`src/services/auth.ts`)                       | `auth/invalid-credential` kullanıcıya gösterilecek bir cümle değil. Sözlükte olmayan kod genel mesaja düşüyor. "Kullanıcı yok" ile "şifre yanlış" bilerek ayrılmıyor — ayırmak bir e-postanın kayıtlı olduğunu sızdırır                                          |
| Hook adı                         | `useVehicles` (çoğul) + tekil seçici `useVehicle(id)`                           | Görev bölüşümü belgesinde `useVehicle` yazıyor ama hook bir **liste** ve üzerindeki işlemleri döndürüyor; çoğul ad doğrusu. Tekil biçim de var, ayrı sorgu atmadan listeden seçiyor                                                                              |
| Güvenlik kuralları               | `firestore.rules` repoda, Firebase Console'a elle yapıştırılıyor                | Firestore'a istemciden doğrudan yazılıyor; "kim neyi yazabilir" sorusunun tek cevabı bu dosya. Konsola yapıştırma yolu, ekibin Firebase CLI kurmasını beklemeden kuralların yürürlüğe girmesini sağlıyor                                                         |
| Hook'ların hata biçimi           | Yazma işlemleri `Promise<boolean>` döndürüyor, hata fırlatmıyor                 | Form ekranları her çağrıyı `try/catch` ile sarmak zorunda kalmasın: `if (await signIn(...)) navigate(...)`. Hata mesajı `error` alanına düşüyor, ekranın işi onu göstermek                                                                                       |

### Faz 2'de kurulan servis katmanı — Selim'in kullanacağı sözleşme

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

### Selim'in Faz 2'de yapması gerekenler

1. `LoginScreen` / `RegisterScreen` — `useAuth().signIn` ve `.register` çağırır.
2. `ProfileScreen` — `profile` + `vehicles` listesi, araç ekle/düzenle/sil.
3. Araç formu — `CONNECTOR_TYPES` ve `validateVehicle` kullanır.
4. **Oturum kapısı** — `RootNavigator` içinde: `isLoading` iken bekleme,
   `isSignedIn` değilken giriş yığını, girişliyken `Tabs`.

Hook'ları çağırmak için hiçbir sarmalayıcı (provider) eklemek gerekmiyor;
`useAuth()` ilk çağrıldığında oturum dinleyicisini kendisi başlatıyor.

---

> **Uyarı — bu sözleşme ile gerçekleşen imzalar birebir aynı değil.**
> Ekranlar aşağıdaki öneriye göre yazıldı, servis katmanı ise yukarıdaki
> tabloya göre. Farkların listesi ve nasıl kapatılacağı **S6**'da; iki bölüm de
> geçmiş kayıt olarak duruyor, S6 kapanınca bu bölüm sadeleştirilecek.

## Faz 2 Arayüz/Servis Sözleşmesi

Faz 2'de Selim ekranları, Mirza da Firebase tarafını yazıyor. Ekranların
hook'ları BEKLEMEDEN yazılabilmesi için beklenen şekil önceden tanımlandı ve
ekranlar ona göre kuruldu. Tanımın kendisi kodda:
[`src/gecici/sozlesme.ts`](src/gecici/sozlesme.ts).

`src/gecici/` klasörünün tamamı **geçicidir ve silinecektir.** İçinde ayrıca
bellekte çalışan sahte bir kimlik/araç katmanı var — kayıt, giriş, çıkış ve
araç ekleme akışının tamamı bugün tıklanabiliyor. Kalıcılık taklit
EDİLMİYOR: uygulama kapanınca veri siliniyor. Bu kasıtlı, yoksa gerçek
Firestore bağlanmadan "çalışıyor" sanıp eksik işi gözden kaçırabiliriz.

### Mirza'nın yapacağı üç şey

1. **Tipleri taşı.** `AppUser`, `Vehicle`, `VehicleInput`, `SoketTipi`
   `src/gecici/sozlesme.ts` içinde duruyor; `src/types/` altına taşı (orası
   senin). Alanları değiştirmek istersen değiştir, ama **önce haber ver** —
   formlar bu alanlara göre yazıldı.
2. **Hook'ları yaz.** `src/hooks/` altında, aşağıdaki imzalarla:

   ```ts
   useAuth(): {
     user: AppUser | null;
     initializing: boolean;   // Firebase ilk cevabı verene kadar true
     signIn(email, sifre): Promise<void>;
     signUp(email, sifre, displayName): Promise<void>;
     signOut(): Promise<void>;
   }

   useVehicles(): {
     vehicles: Vehicle[];
     loading: boolean;
     add(input: VehicleInput): Promise<void>;
     update(id, input: VehicleInput): Promise<void>;
     remove(id): Promise<void>;
   }
   ```

3. **Geçici katmanı sil.** Ekranlardaki `@/gecici/...` import'larını
   `@/hooks/...` yap, `App.tsx`'teki `GeciciAuthProvider` sarmalayıcısını
   kaldır, `src/gecici/` klasörünü sil.

### Anlaşmaya varılması gereken iki nokta

**`initializing` neden ayrı bir alan:** uygulama açılırken "bu cihazda kayıtlı
oturum var mı" sorusu cevaplanana kadar bekliyoruz. Bu ayrım olmasa uygulama
her açılışta bir an login ekranını gösterip sonra ana ekrana atlardı.

**Hatalar nasıl taşınacak:** Firebase kendi kodlarını fırlatıyor
(`auth/wrong-password` gibi); ekran bunu kullanıcıya olduğu gibi gösteremez.
Anlaşma: hook hatayı `AuthError`a çevirip fırlatır, ekran `mesaj` alanını
gösterir. `AuthError` sınıfı da sözleşme dosyasında.

---

## Sahiplik — kim neye dokunuyor

Görev bölüşümündeki katman kuralı geçerli. Roadmap'in klasör listesinde
olmayan, sonradan doğan dosyalar:

| Dosya               | Kim kurdu     | Kim sahiplenecek | Not                                                                                                                                                                                                                                                             |
| ------------------- | ------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/config/env.ts` | Selim (Faz 0) | **Mirza**        | Görev bölüşümünde "API key yönetimi" Mirza'da, ama roadmap'te Faz 0 adımı olduğu için kurulumla birlikte yazıldı. **Mirza: Faz 2'de Firebase'i bağlarken bunu ikinci kez yazma, var olanı kullan/genişlet.**                                                    |
| `app.config.ts`     | Selim (Faz 0) | Ortak            | Yeni bir native anahtar gerektiğinde (ör. Faz 3 harita) buraya eklenir                                                                                                                                                                                          |
| `.env.example`      | Selim (Faz 0) | Ortak            | Yeni anahtar ekleyen, örneği de günceller                                                                                                                                                                                                                       |
| `src/theme/`        | Selim (Faz 1) | **Selim**        | Renk/tipografi/boşluk belirteçleri. Bileşen değil, o yüzden `src/components/` altına konmadı. UI katmanı olduğu için Selim'de. **Ekran dosyalarına doğrudan hex renk yazılmaz**, renk buradan gelir.                                                            |
| `firestore.rules`   | Mirza (Faz 2) | **Mirza**        | Firestore güvenlik kuralları. Kod değil ama davranışı belirliyor: istemci doğrudan veritabanına yazdığı için "kim neyi yazabilir" sorusunun tek cevabı burası. Yeni koleksiyon ekleyen, kuralını da ekler ve Firebase Console → Firestore → Rules'a yapıştırır. |
| `src/gecici/`       | Selim (Faz 2) | **SİLİNECEK**    | Mirza'nın hook'ları gelene kadar ekranların çalışmasını sağlayan geçici sahte katman. Yukarıdaki sözleşme bölümüne bak.                                                                                                                                         |

Hatırlatma: `src/types/` tiplerini **Mirza tanımlar**, Selim sadece kullanır.

---

## Açık Sorular

Sırayla numaralı; cevaplanan soru "Alınan Kararlar"a taşınır. Numaralar
sabit kalıyor — S1 ve S2 cevaplandı ve yukarıdaki "Proje yönü" tablosuna
taşındı, o yüzden liste S3'ten başlıyor.

### S3 — Ücretsiz kota ve maliyet (ikimize)

Google Maps Platform aylık ücretsiz kredi veriyor, sonrası ücretli. Faz 3'e
geçmeden önce faturalandırma hesabının kimin adına açılacağı ve kota uyarısının
kurulup kurulmayacağı netleşmeli.

### S5 — Uygulama girişsiz kullanılamasın mı? (ikimize)

Roadmap Faz 2 adım 6 "giriş yapılmamışsa login ekranına at" diyor ve UI da
öyle yazıldı: oturum yoksa harita bile görünmüyor.

Bunun bir bedeli var. Şarj istasyonu arayan biri, uygulamayı ilk kez açtığında
haritayı göremeden kayıt formuyla karşılaşıyor. Bu tür uygulamalarda en sık
terk edilen nokta burasıdır — insan aracıyla yolda, şarj arıyor, üye olmak
istemiyor.

Alternatif: harita ve istasyon listesi girişsiz açık olsun; giriş yalnızca
araç profili, puanlama ve kişisel tercihler için istensin. Teknik olarak fark
küçük (RootNavigator'da sekmeler her zaman görünür, korumalı ekranlar giriş
ister), ama ürün açısından fark büyük.

Şu an roadmap'e uyuldu. **Değiştirmek isterseniz Faz 3'ten önce karar verin** —
sonra değiştirmek daha fazla ekranı etkiler.

### S6 — Sözleşme ile gerçekleşen imzalar tutmuyor (ikimize)

Faz 2'de ikimiz paralel çalıştık: Selim ekranları
[`src/gecici/sozlesme.ts`](src/gecici/sozlesme.ts) içindeki **öneriye** göre
yazdı, Mirza servisleri kendi tasarımına göre. İkisi büyük ölçüde örtüşüyor
ama birebir değil. Bağlantı kurulmadan önce hangi tarafın uyacağına karar
verilmeli.

| Konu               | Sözleşme (ekranlar buna göre yazıldı)                                             | Gerçekleşen (`src/hooks/`, `src/types/`)                                                      |
| ------------------ | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Kullanıcı tipi     | `AppUser { id, email, displayName }`                                              | `AuthUser { uid, email, displayName, emailVerified }` + ayrı `UserProfile`                    |
| Yükleniyor bayrağı | `initializing`                                                                    | `isLoading` (`status === 'loading'`)                                                          |
| Kayıt              | `signUp(email, sifre, displayName)`                                               | `register(email, password, displayName)`                                                      |
| Hata taşıma        | hook `AuthError` **fırlatır**, ekran `try/catch` ile yakalar                      | hook fırlatmaz; çağrı `false` döner, mesaj `error` alanına düşer                              |
| Araç alanları      | `marka`, `model`, `bataryaKwh`, `soketTipleri`, `maksSarjGucuKw`, sahibi `userId` | `make`, `model`, `batteryCapacityKwh`, `connectorTypes`, `maxChargePowerKw`, sahibi `ownerId` |
| Soket değerleri    | `'Type 2'`, `'CCS'`, `'CHAdeMO'`, `'Type 1'`                                      | `'Type2'`, `'CCS2'`, `'CHAdeMO'`, `'Tesla'`, `'Type1'`                                        |
| Araç işlemleri     | `add` / `update` / `remove` → `Promise<void>`                                     | `addVehicle` / `updateVehicle` / `removeVehicle` → `Promise<boolean>`                         |
| Firestore yolu     | `userId` alanı kök `vehicles` koleksiyonunu ima ediyor                            | `users/{uid}/vehicles/{id}` alt koleksiyonu                                                   |

**Mirza'nın önerisi — ikisi arasında bölüştürelim:**

1. **Veri modeli servis tarafında kalsın** (alan adları, soket değerleri,
   Firestore yolu). Sebep: bu adlar Firestore belgelerinin İÇİNE yazılıyor ve
   `firestore.rules` onlara göre doğruluyor. Sonradan değiştirmek, kayıtlı
   veriyi taşımak demek. Ayrıca kod tabanının geri kalanı İngilizce
   tanımlayıcı + Türkçe yorum düzeninde (`colors.ink`, `spacing`,
   `RootStackParamList`, `ChipSelect`); `bataryaKwh` bu düzenden sapıyor.
   `'CCS'` yerine `'CCS2'` de bilinçli: Faz 4'te Open Charge Map verisi
   eşlenirken CCS1/CCS2 ayrımı gerekiyor.
2. **Hook yüzeyi sözleşmeye yaklaşsın.** `initializing` ve `signUp` adlarını
   servis tarafına takma ad olarak eklemek bedava; ekranların o satırları
   değişmez.
3. **Hata modeli servis tarafında kalsın.** `error` alanını okumak, her çağrıyı
   `try/catch`e sarmaktan az kod. Ekranlarda birkaç satır değişir.

Net etki: ekranlarda alan adları ve hata yakalama değişir, hook çağrılarının
adları değişmez.

**Kim düzeltecek:** sözleşme dosyası "import'ları Mirza çevirsin" diyor, ama
görev bölüşümü "kimse diğerinin klasörüne dokunmasın" diyor. İkisi çelişiyor —
bu fazda istisna yapıp Mirza'nın ekranlara dokunmasına izin verilecek mi,
yoksa Mirza hook'ları hazırlayıp Selim mi bağlayacak? Karar verin.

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

---

## Sonraki Adım

**Faz 2'nin iki tarafı da yazıldı ama henüz birbirine bağlanmadı.**

- **Selim (UI) — bitti.** Giriş/kayıt ekranları, Profil, araç formu ve
  navigasyonun oturum kapısı. Şu an `src/gecici/` altındaki sahte katmanı
  çağırıyor, gerçek Firebase'i değil.
- **Mirza (servis) — bitti.** Firebase kurulumu, Auth, Firestore şeması,
  `firestore.rules` ve hook'lar. Firebase Console tarafı da hazır: web
  uygulaması eklendi, e-posta/şifre girişi açıldı, veritabanı kuruldu,
  kurallar yayınlandı.

**Kalan tek iş: bağlama.** Ekranlardaki `@/gecici/...` import'ları
`@/hooks/...` olacak, `App.tsx`'teki `GeciciAuthProvider` kalkacak,
`src/gecici/` silinecek. Ama önce **S6** kapanmalı — sözleşme ile gerçekleşen
imzalar birebir aynı değil, hangi tarafın uyacağına karar verilmeli.

Bağlantı kurulunca Faz 2'nin kabul kriteri denenebilir: yeni kullanıcı kayıt
olabiliyor, giriş yapabiliyor, en az bir araç profili ekleyip Profil ekranında
görebiliyor.

**Faz 3'e geçmeden S3 (Google Maps maliyeti) ve S5 (girişsiz kullanım)
kapanmalı.**
