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

## Sahiplik — kim neye dokunuyor

Görev bölüşümündeki katman kuralı geçerli. Faz 0'da **tek istisna** doğdu:

| Dosya               | Kim kurdu     | Kim sahiplenecek | Not                                                                                                                                                                                                          |
| ------------------- | ------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/config/env.ts` | Selim (Faz 0) | **Mirza**        | Görev bölüşümünde "API key yönetimi" Mirza'da, ama roadmap'te Faz 0 adımı olduğu için kurulumla birlikte yazıldı. **Mirza: Faz 2'de Firebase'i bağlarken bunu ikinci kez yazma, var olanı kullan/genişlet.** |
| `app.config.ts`     | Selim (Faz 0) | Ortak            | Yeni bir native anahtar gerektiğinde (ör. Faz 3 harita) buraya eklenir                                                                                                                                       |
| `.env.example`      | Selim (Faz 0) | Ortak            | Yeni anahtar ekleyen, örneği de günceller                                                                                                                                                                    |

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

**Faz 1 — Navigasyon iskeleti (Selim).** React Navigation ile alt sekmeler
(Harita, İstasyonlar, Rota, Profil), her sekme için placeholder ekran, alt
sayfalar için stack navigator, ve `src/components/` altında temel UI bileşenleri

- renk paleti.

Faz 1 tamamen Selim'de; Mirza'nın bu fazda beklenen bir işi yok. Mirza
paralel ilerlemek isterse Faz 2'nin servis tarafına (Firebase projesi,
`users` / `vehicles` şeması) başlayabilir — ama önce yukarıdaki **S1 ve S2**
cevaplanmalı.
