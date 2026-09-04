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

| Faz                                      | Durum                             | Sorumlu                     |
| ---------------------------------------- | --------------------------------- | --------------------------- |
| **0 — Ortam kurulumu ve proje iskeleti** | ✅ Tamamlandı (2026-09-04, Selim) | Ortak                       |
| 1 — Navigasyon iskeleti                  | Sırada                            | Selim                       |
| 2 — Firebase, Auth, Profil               | Bekliyor                          | Selim (UI) + Mirza (servis) |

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

| Dosya               | Kim kurdu     | Kim sahiplenecek | Not                                                                                                                                                                                                          |
| ------------------- | ------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/config/env.ts` | Selim (Faz 0) | **Mirza**        | Görev bölüşümünde "API key yönetimi" Mirza'da, ama roadmap'te Faz 0 adımı olduğu için kurulumla birlikte yazıldı. **Mirza: Faz 2'de Firebase'i bağlarken bunu ikinci kez yazma, var olanı kullan/genişlet.** |
| `app.config.ts`     | Selim (Faz 0) | Ortak            | Yeni bir native anahtar gerektiğinde (ör. Faz 3 harita) buraya eklenir                                                                                                                                       |
| `.env.example`      | Selim (Faz 0) | Ortak            | Yeni anahtar ekleyen, örneği de günceller                                                                                                                                                                    |
| `src/theme/`        | Selim (Faz 1) | **Selim**        | Renk/tipografi/boşluk belirteçleri. Bileşen değil, o yüzden `src/components/` altına konmadı. UI katmanı olduğu için Selim'de. **Ekran dosyalarına doğrudan hex renk yazılmaz**, renk buradan gelir.         |
| `src/gecici/`       | Selim (Faz 2) | **SİLİNECEK**    | Mirza'nın hook'ları gelene kadar ekranların çalışmasını sağlayan geçici sahte katman. Yukarıdaki sözleşme bölümüne bak.                                                                                      |

Hatırlatma: `src/types/` tiplerini **Mirza tanımlar**, Selim sadece kullanır.

---

## Açık Sorular

Sırayla numaralı; cevaplanan soru "Alınan Kararlar"a taşınır.

### S1 — Önceki kod tabanı neden silindi? (Mirza'ya)

`ffb287f` commit'i ("." mesajlı, Melik Mirza Çelik, 2026-09-04) önceki kod
tabanını tamamen sildi: **62 dosya, 16893 satır**. Silinenler arasında çalışan
bir Supabase monorepo'su (`shared/` + `backend/` + `mobile/`), Edge Function'lar,
testler, CI iş akışı ve iki mimari belgesi vardı.

Yeni roadmap **farklı bir yığın** tarif ettiği için (aşağıdaki S2) bunu bilinçli
bir sıfırlama varsayıp Faz 0'ı sıfırdan kurduk. Eski kod kaybolmadı, geçmişte
duruyor:

```bash
git show 341ef19              # silinmeden önceki son commit
git show 341ef19:kararlar.md  # eski karar kaydı
```

**Mirza: bu sıfırlama bilinçliyse onayla, değilse haber ver.**

### S2 — Eski mimari kararları geçerli mi? (Mirza'ya)

Silinen `kararlar.md`, yeni roadmap ile **çelişen** kararlar içeriyordu:

| Konu            | Eski karar                                            | Yeni roadmap                |
| --------------- | ----------------------------------------------------- | --------------------------- |
| Backend         | Supabase (Postgres + Edge Functions + RLS)            | Firebase (Auth + Firestore) |
| Harita          | Platformun kendi haritası (iOS Apple, Android Google) | Google Maps Platform        |
| Rota            | OSM tabanlı (OpenRouteService), lisans gerekçesiyle   | Google Directions API       |
| Navigasyon      | expo-router                                           | React Navigation            |
| Platform sırası | iOS önce, Android sonra                               | Belirtilmemiş               |

Faz 0 boyunca **yeni roadmap'i tek doğru kaynak** kabul ettik. Ama eski kayıtta
ciddi bir gerekçe vardı ve şu an geçersiz sayılıyor:

> Google'ın kullanım şartları, Routes/Directions API çıktısının Google olmayan
> bir haritada gösterilmesini yasaklıyor.

Yeni yığında hem harita hem rota Google olduğu için bu sorun **yok** — ama
bilinçli seçildiğini teyit etmekte fayda var, çünkü Google Maps ücretsiz kotayı
aştığında ücretlidir; eski karar tam da bunu ücretsiz tutmak için alınmıştı.

**Mirza: Firebase + Google Maps yönü kesin mi? Kesinse bu tabloyu "Alınan
Kararlar"a taşıyalım.**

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

**Faz 2'nin servis tarafı — Mirza.** Firebase projesi, Auth, Firestore şeması
(`users`, `vehicles`) ve yukarıdaki sözleşmedeki iki hook. Ekranlar hazır ve
bekliyor; hook'lar gelince `src/gecici/` silinip import'lar çevrilecek.

Faz 3'e (harita + konum izni) ikisi birden bittikten sonra geçilecek.

**Hâlâ cevapsız:** S1, S2 (Mirza'ya), S3 ve S5 (ikimize).
