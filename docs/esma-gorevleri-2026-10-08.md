# Esma — Veri tabanı görevleri (2026-10-08)

> **Terim düzeltmesi (Mirza, 2026-10-08):** Bu belgede "şarj takibi" = aracın **rota üzerinde giderken takibi** (tahmini kalan şarj, varışta yüzde, güvenli rezerv, şarj molası önerisi, sonraki durağa kalan mesafe — eroute.tr'deki "Canlı Takip" ve varış bataryası hesabı). **Şarj seansı geçmişi (şarj oturumu, harcama, aylık kWh) kapsam dışıdır;** önceki taslaklardaki `charging_sessions` tablosu ve ona bağlı her satır bu yüzden kaldırıldı. Araç **özellik** verisi tam bu yüzden istenir: net batarya, tüketim, şarj gücü, şarj eğrisi.

> **Esma'ya verilecek GÜNCEL görev listesi ayrı belgede:** [`esma-veritabani-gorev-listesi-2026-10-08.md`](esma-veritabani-gorev-listesi-2026-10-08.md) (bugünkü verilerle veri tabanı kurma, V1–V11). Bu belge **arka plan, mimari, ileride Firebase'ten çıkış (F görevleri) ve hedef şema** içindir. İki belge çelişirse yeni liste geçerli.

Esma'yı ekibe, **ilerde Firebase'ten çıkıp kendi veri tabanımıza geçmek** için aldık.

> **Şu anki karar (Mirza, 2026-10-08): veri tabanını ŞİMDİ yapmıyoruz, Firebase'te kalıyoruz.** Geçişe (F görevleri) şimdi
> başlanmaz. Şimdiki iş: (1) araç verisini kurmak, (2) küçük bir **demo** ile "kendi veri tabanımız nasıl görünür/davranır"ı
> ve Esma'nın çalışmasını ekibe göstermek. Demoyu **Esma yapar** (hazır kod verilmez).

Bu belge üç şeyi birlikte yürütür:

1. **Bugün:** araç verisini (katalog + kullanıcı aracı) rota üzerinde takibe (tahmini kalan şarj, varışta %) uygun, doğru ve **taşınabilir** biçimde kurmak (G görevleri).
2. **Bugün:** kendi veri tabanımızın küçük bir örneğini, bizim verilerimizle, **kullanıcı dostu** bir arayüzle göstermek (D görevi).
3. **Yarın ("ilerde"):** uygulamanın Firebase'e bağlı her parçasını, uygulama hiç kırılmadan, adım adım kendi altyapımıza taşımak (F görevleri).

İlk somut iş araç verisi, çünkü en değerli ve en taşınabilir varlık o: hangi veri tabanında olursak olalım
doğrulanmış bir araç kataloğuna ve rota üzerinde takibin dayanacağı araç özellik alanlarına (net batarya, tüketim, şarj eğrisi) ihtiyacımız var.

Bu belge **yalnızca Esma'nın işini** anlatır. Selim (arayüz) ve Mirza (servis/entegrasyon) işleri
`docs/e-route-gorev-bolusumu.md` ve `kararlar.md`'de.

Önce bunları oku: [`kararlar.md`](../kararlar.md) → "Faz 2 (servis)", "Firestore referans koleksiyonları",
"DB öncelikli istasyon verisi". Sonra [`firestore.rules`](../firestore.rules).

**Veri tabanında ne olacağı:** [Ek — Hedef şema](#ek--hedef-şema-veri-tabanında-neler-olacak-postgresql-taslağı).

## Yön ilkeleri (Mirza, 2026-10-08)

1. **Firebase'e yeni bağımlılık eklenmez.** Yeni veri veri tabanından bağımsız tasarlanır (alanların anlamı, sınırları,
   yetkilendirme matrisi); Firestore'a özgü numaralara (`collectionGroup`, `serverTimestamp` varsayımları, "model başına belge"
   gibi) güvenilmez.
2. **Şimdilik Firebase'te kalıyoruz;** yeni araç alanları Firestore'da geliştirilir (G5). Ama "köprü" gibi davranılır: ince,
   silinebilir, Firestore'a özgü akıllı çözüm yok. Geçiş ilerde.
3. **Önce taşınabilir varlıklar:** katalog tablosu (CSV), şema, doğrulama kuralları, yetkilendirme matrisi.
4. **Çıkış aşamalıdır:** parça parça, her adımda uygulama çalışır durumda. Büyük patlama göçü yok.

## Claude Code'a başlangıç mesajın (kopyala)

> Ben Esma. Önce `docs/esma-veritabani-gorev-listesi-2026-10-08.md` (güncel görev listesi), sonra `docs/esma-gorevleri-2026-10-08.md` dosyasını ve `CLAUDE.md` + `kararlar.md`'yi oku. Ben bu projenin
> veri tabanı sorumlusuyum; uzun vadeli hedefimiz Firebase'ten çıkıp kendi veri tabanımıza geçmek, ama ŞİMDİLİK
> Firebase'te kalıyoruz. Görevleri **sırayla** yap (G0 → G1 → D → G2 → G3 → G5; G4 diğerleriyle paralel yürüyebilir).
> **F görevlerine başlama** (ilerde, ekip ayrıca karar verecek). D (demo) için arayüzün Firebase'e benzemesi gerekmez,
> **kullanıcı dostu olması** önemli. Her görev
> bitince dur, ne yaptığını ve nasıl test ettiğini özetle, onayımı bekle. Ekran dosyalarına
> (`src/screens/`, `src/components/`), harita/rota servislerine dokunma. Üretim Firestore'una ve üretim sunucusuna
> yazma. Dalım `esma/<konu>`, direkt `main`'de çalışma. Karmaşık kısımları (veri tabanı, yetkilendirme, göç) kod
> dışında kısaca açıkla — veri tabanına yeniyim.

---

## 1. Firebase'ten çıkmak ne demek?

Koddan çıkarılan bağımlılık haritası (G1'de Esma doğrular ve tamamlar):

| Bugün Firebase'in yaptığı                                              | Kodda nerede                                                                                     | Çıkınca neyin sahibi oluruz                                           |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| **Veri tabanı (Firestore)**                                            | 13 dosya: `src/services/{auth,contentSafety,firebase,operatorPrices,provinceStationCounts,provinceStationsCache,ratings,timestamps,users,vehicleCatalog,vehicles}.ts` + `src/store/{authStore,vehicleStore}.ts` | Veri tabanı + onu saran bir **API sunucusu** (istemci DB'ye doğrudan bağlanamaz) |
| **Kimlik doğrulama:** e-posta+şifre, misafir (anonim), şifre sıfırlama e-postası, yeniden doğrulama, hesap silme | `auth.ts`, `authStore.ts`                                                  | Kendi kimlik sistemi: parola saklama, oturum/jeton, **e-posta gönderimi** — en riskli parça |
| **Güvenlik kuralları** (`firestore.rules`, 264 satır)                  | —                                                                                                | API'de **yetkilendirme kodu** + veri tabanı kısıtları (CHECK, FK)     |
| Gerçek zamanlı dinleyiciler (`onSnapshot`, ~12 yer)                    | araçlar, profil, puanlar                                                                         | Çoğu istek/yanıt + yenileme olabilir; gerçekten canlı gereken var mı, G2'de sorulur |
| Transaction (6), batch (4), `collectionGroup` (3)                      | `users.ts`, `vehicles.ts`, `ratings.ts`                                                          | SQL transaction; **`ON DELETE CASCADE` ile hesap silme listesi kalkar** |
| Admin SDK script'leri                                                  | 9 dosya: tarama, dedup, EPDK, seed (`scripts/`)                                                  | SQL / API üzerinden; `scripts/provinceStore.ts` ortak katman          |
| **Barındırma, ölçek, TLS, yedek, güncelleme, izleme, alarm**           | Google                                                                                           | **Biz.** Yeni işlerin en büyüğü bu                                    |
| Verinin işlendiği yer (KVKK, mağaza gizlilik formları)                 | `docs/play-veri-guvenligi-*.md`, App Privacy                                                     | Sunucunun yeri, işleyen sözleşmesi, gizlilik metinleri ve formlar güncellenir |

Kullanmadığımız (çıkışı kolaylaştıran) Firebase parçaları: **Cloud Functions, Storage, App Check, push** — yok.

**Kolaylaştıranlar**

- **Servis katmanı sınırı:** ekranlar Firebase'i hiç görmüyor (`CLAUDE.md`); taşınacak yüzey `src/services/` + `src/store/`.
- **Kullanıcı tabanı muhtemelen küçük.** Kayıtlardan anlaşıldığı kadarıyla uygulama henüz geniş yayında değil (Play kapalı test,
  iOS gönderim/TestFlight). Gerçek sayıyı Mirza Console'dan söylesin — göç ne kadar erken olursa o kadar ucuz.
- **Kendi sunucumuz zaten var:** OSRM ve site, Cihat Şengün'ün yönettiği sunucuda (Docker Compose, Cloudflare).

**Zorlaştıranlar / dikkat**

- **Kimlik doğrulama elle yazılmaz.** Parola saklama ve oturum yönetimi en kolay yanlış yapılan, en pahalıya patlayan iş;
  kanıtlanmış bir kütüphane/ürün kullanılır (G2'de seçilir).
- **Operasyon yükü:** yedek yoksa veri yoktur. Geri yükleme **denenmeden** "yedek var" sayılmaz.
- **Eski uygulama sürümleri** Firestore'a konuşmaya devam eder → "en düşük desteklenen sürüm" kapısı şart.
- **OSRM sunucusu aralıklı asılı kalıyor** (`kararlar.md` → Android son kontrol). Veri tabanı aynı makineye, nedeni anlaşılmadan konmamalı.

---

## 2. Şu an elimizde ne var

| Koleksiyon                                            | Kim yazar               | Not                                                                          |
| ----------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------- |
| `users/{uid}`                                         | Kullanıcı (misafir hariç) | Profil; `defaultVehicleId` burada, araçta `isDefault` yok (bilinçli karar)    |
| `users/{uid}/vehicles/{id}`                           | Kullanıcı (misafir hariç) | **Esma'nın ilk konusu.** `isValidVehicle` `hasOnly` ile 8 alana kilitli      |
| `users/{uid}/blockedUsers/{id}`                       | Kullanıcı               | Moderasyon                                                                   |
| `stations/{id}/ratings/{uid}`, `contentReports/{id}`  | Kullanıcı               | Puan/yorum, şikâyet                                                          |
| `vehicleCatalog/{modelId}`                            | Admin SDK / Console     | Referans; 40 model, formdaki marka/model seçicisinin kaynağı                 |
| `operatorPrices/{operatorId}`                         | Admin SDK / Console     | Referans; elle girilen tarifeler, `checkedAt` taşıyor                        |
| `provinceStations/{il}` (+`parts/{n}`), `meta/…`      | Admin SDK (tarama)      | İstasyon önbelleği (81 il, ~12.800 istasyon). Mirza'nın alanı                |

Araç belgesinde bugün: `make`, `model`, `batteryCapacityKwh`, `maxChargePowerKw`, `connectorTypes`, `ownerId`,
`createdAt`, `updatedAt` ([`src/types/vehicle.ts`](../src/types/vehicle.ts), [`src/services/vehicles.ts`](../src/services/vehicles.ts)).

### Rota üzerinde takip için eksik olanlar (koddan çıkarılan bulgular)

1. **`maxChargePowerKw` tek sayı ve katalogda DC.** AC şarjda hızı yerleşik şarj cihazı (çoğunlukla 7–22 kW) belirler;
   AC şarj molasının süresi bu alanla tahmin edilemez.
2. **Brüt/net batarya ayrımı yok.** Şarj yüzdesini (SoC) kWh'ye çevirirken brüt kapasite kullanılırsa her hesap sapar.
3. **Tüketim/menzil yok.** "Varışta %X" ve kWh/100 km karşılaştırması bunsuz olmaz (`kararlar.md` → sürüş ekranı notu).
4. **Katalog eksik ve doğrulanmamış.** [`vehicleCatalog.ts`](../src/data/vehicleCatalog.ts) **40 model**; Türkiye'de satılan
   elektrikli araçların tamamı değil. 2025 satış sıralamasında (ODMD verisi, basında aktarıldığı hâliyle) ilk 10'daki
   **Togg T10F, MINI Countryman, KG Mobility Torres EVX, Kia EV3, Opel Frontera ve BYD Seal U katalogda yok.**
   Dosya başında "ölçülmedi" uyarısı, BYD Atto 2'de "DOĞRULANMALI" notu var; kaynak/tarih alanı yok
   (`operatorPrices` aynı sorunu `checkedAt` ile çözmüş). Çözüm: **G4**.
5. **Kullanıcının aracı kataloğa bağlı değil.** Yalnız marka+model metni eşleşiyor; varyant model adının içinde gömülü.
6. **Şarj eğrisi ve hıza göre tüketim yok.** Bir şarj molasının kaç dakika süreceği (%10→%80 aynı hızda gitmez) ve 110–120 km/s'de tüketimin ne olduğu hesaplanamıyor.

### Güvenlik ağı eksikleri (köprü döneminde de geçerli)

- Kurallar otomatik test edilmiyor; tek koruma elle Console'a yapıştırmak.
- `VEHICLE_LIMITS` ↔ `firestore.rules` sayıları elle senkron (yalnız yorumla belirtilmiş).
- `deleteUserData` koleksiyon adlarını elle sayıyor ([`users.ts:153`](../src/services/users.ts:153)); yeni koleksiyon
  unutulursa hesap silinince veri kalır (Apple/Play şartı). Yeni DB'de `ON DELETE CASCADE` bunu yapısal olarak çözer.
- Seed script var olan belgeye yeni alan eklemiyor ([`seedVehicleCatalog.ts`](../scripts/seedVehicleCatalog.ts)):
  belge varsa atlıyor, `--force` ise Console'dan elle düzeltilmiş değerleri eziyor.

---

## 3. Esma'nın alanı ve çalışma kuralları

> **Mirza onayı bekliyor.** Onaylanırsa `kararlar.md` → "Sahiplik" tablosuna satır eklenir.

| Esma'ya geçer                                                                                                                                                                                                                                       | Mirza'da kalır                                                                           | Selim'de kalır                               |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------- |
| **Yeni sunucu ve veri tabanı** (öneri: **ayrı depo**, ör. `e-route-api`; şema, göç dosyaları, API, dağıtım), `firestore.rules` + `firestore.indexes.json` (köprü), `scripts/seed*.ts`, `src/types/{vehicle,charging}.ts`, `src/services/{vehicles,vehicleCatalog,chargingSessions}.ts`, `src/store/vehicleStore.ts`, `src/hooks/{useVehicles,useVehicleCatalog}.ts`, ilgili `tests/`, `docs/veri-modeli.md` | Auth (şimdilik), konum/istasyon/rota servisleri, tarama script'leri, **üretime yayın** | Tüm ekranlar (`VehicleFormScreen`, `VehiclesScreen` dahil), bileşenler, tema |

**Her F görevi iki yarıdır:** sunucu tarafı (Esma) ve uygulamadaki servisin yeni API'ye geçmesi (`src/services/*`, Mirza'nın
katmanı). Önce **API sözleşmesi** (uç noktalar, istek/yanıt, hata kodları) yazılır; iki taraf buna göre ilerler. Auth ve
istasyon verisi Mirza'nın alanına dokunduğu için o görevler **birlikte** (eşli) yapılır.

Ortak dosyalar (`package.json`, `.env.example`, `app.config.ts`, `kararlar.md`): küçük, tek amaçlı commit.

**Kurallar**

1. **Dal:** `esma/<konu>`. Direkt `main`'de çalışma.
2. **PR + Mirza incelemesi** zorunlu: `firestore.rules`, yetkilendirme kodu, göç script'leri, üretime dokunan her şey.
   (Mirza'nın PR'sız doğrudan merge düzeni yeni katılan için geçerli değil.)
3. **Üretime yazma yok** (Firestore da yeni sunucu da). Geliştirme yerelde (Docker) ve staging'de. Üretime kural/şema/veri
   yayını Mirza'yla, Mirza'nın yanında. Admin SDK anahtarı (`scripts/.credentials/firebase-adminsdk.json`) başta **verilmez**;
   göç aşamasında Mirza'yla birlikte, süreli ve kayıtlı kullanılır.
4. **Geriye dönük uyum:** Firestore tarafında yeni alanlar **opsiyonel**, sıra "önce kural, sonra uygulama sürümü".
   API tarafında sürümlü yol (`/v1/…`) ve "en düşük desteklenen uygulama sürümü" kapısı.
5. **Yeni Firebase bağımlılığı ekleme** (yön ilkesi 1).
6. **İş parçaları arasında dur:** özetle, nasıl test edildiğini yaz, onay bekle.
7. **Dört kapı** (`typecheck`, `lint`, `format:check`, `test`) temiz geçmeden "bitti" deme; sunucu deposunda aynı disiplin.
8. **Kararlar `kararlar.md`'ye:** yeni tablo/alan/mimari kararı, gerekçesiyle ve tarihle.

---

## 4. Görev sırası

| #            | Görev                                                              | Boyut   | Bağımlılık                           |
| ------------ | ------------------------------------------------------------------ | ------- | ------------------------------------ |
| **G0**       | Hazırlık: kurulum, okuma, erişimler                                | Küçük   | —                                    |
| **G1**       | Envanter: veri modeli, **Firebase bağımlılık haritası**, yetkilendirme matrisi | Küçük | G0                                   |
| **D** (= V1–V11) | **Bugünkü verilerle veri tabanı + kullanıcı dostu arayüz** — ayrı belge | Orta | G1 (G3/G4 ilerledikçe zenginleşir)   |
| **G2**       | **Hedef mimari önerisi** (spec) — ekip karar verir                 | Orta+   | G1 (D'den öğrendiklerini kullanır)   |
| **G3**       | Araç verisi — tasarım (spec, veri tabanından bağımsız)             | Orta    | G1 (G2 ile paralel)                  |
| **G4**       | Katalog: **tüm elektrikli araçları bul**, doğrula, tek CSV kaynağı | Büyük   | G3 onayı; her şeyle **paralel**      |
| **G5**       | Firestore'da **ince** araç değişikliği (şimdilik gerçek yol)       | Orta    | G3 + G4                              |
| *F1–F8*      | *Aşağıdakiler İLERDE: şimdi başlanmaz, G2 kararı ve ekip onayı beklenir* |  |                                      |
| **F1**       | Altyapı: veri tabanı, yedek + geri yükleme tatbikatı, ortamlar     | Büyük   | **G2 kararı**                        |
| **F2**       | Şema, göç aracı ve **ilk parça: araç kataloğu API'si**             | Büyük   | F1, G4                               |
| **F3**       | Kimlik köprüsü + kullanıcı verisi göçü (profil, araçlar, engeller) | Büyük   | F2 (Mirza ile eşli)                  |
| **F4**       | Rota üzerinde takip verisi (araç özellik alanları, örnek rotalar) — **yeni veri tabanında** | Büyük | F3, G3                |
| **F5**       | Topluluk verisi (puan, şikâyet) + operatör fiyatları               | Orta    | F3                                   |
| **F6**       | İstasyon verisi (coğrafi sorgular, tarama script'leri)             | Büyük   | F2 (Mirza ile eşli)                  |
| **F7**       | Kendi kimlik doğrulamamız                                          | Büyük   | F3 (Mirza ile eşli)                  |
| **F8**       | Firebase'i kapat                                                   | Orta    | F3–F7                                |
| **S**        | Süreklilik: yedek tatbikatı, tarife tazeleme, veri sağlığı         | Sürekli | F1'den sonra, boşta                  |

Gün sayısı yazmadım: "ilerde" bir tarih değil ve Esma'nın hızını bilmeden tahmin uydurmak yanlış olur. G0–G2'den sonra
ekip birlikte gerçekçi bir takvim çıkarsın. **Sıra gerekçesi:** katalog ilk taşınan parça, çünkü salt-okunur, kimlik gerektirmiyor,
Esma'nın ürettiği veriyle hemen değer üretiyor ve API/dağıtım/yedek hattının tamamını **düşük riskli bir parçada** deniyor.

---

## 5. Görevler

### G0 — Hazırlık

- `npm install`, `cp .env.example .env` (Firebase anahtarlarını Mirza ayrı kanaldan verir; `.env` asla commit'lenmez).
- `npm run typecheck && npm run lint && npm run format:check && npm test` — dördü de yeşil mi?
- Okuma listesi (yukarıdaki + `src/services/{vehicles,users,auth}.ts`, `tests/vehicles.test.ts`).
- Firebase Console'a **görüntüleyici** erişim (yazma yok). Console'da `users/…/vehicles` ve `vehicleCatalog` belgelerine bak.
- Yerelde Docker ve bir PostgreSQL kurup oynamak (kararı etkilemez, ısınma).

**Bitti:** dört kapı yerelde yeşil; Esma bir aracın uygulamada nasıl kaydedildiğini (ekran → hook → servis → Firestore → kural)
ağzıyla anlatabiliyor.

### G1 — Envanter, bağımlılık haritası, yetkilendirme matrisi

Yeni dosya: **`docs/veri-modeli.md`** (canlı belge; her şema değişikliğinde güncellenir).

- **Veri modeli:** her koleksiyon için yol, alanlar (tip, zorunlu/opsiyonel, sınırlar), kim yazar, kural, indeks, silme davranışı.
- **Firebase bağımlılık haritası:** §1 tablosunu doğrula/tamamla. Satır satır: hangi dosya, hangi Firebase özelliği, yeni dünyada karşılığı, risk.
- **Yetkilendirme matrisi** (en değerli çıktı): `firestore.rules`'tan çıkarılan "kim neyi okur/yazar/siler/listeler" tablosu
  (kullanıcı, başkası, misafir, Admin). Bu tablo yeni API'nin **test senaryolarının ilk hâli** olur — kurallar taşınmaz, niyet taşınır.
- **"Yeni tablo/koleksiyon eklerken" kontrol listesi:** tip + doğrulama → kural/kısıt → indeks → servis + test → **hesap silme
  kapsamı** → gizlilik belgeleri (`docs/play-veri-guvenligi-*.md`, `docs/app-store-connect-*.md`, gizlilik sözleşmesi) →
  yayın (+ Console kural kopyası, köprü döneminde) → `kararlar.md` + `docs/veri-modeli.md`.
- §2'deki bulguları doğrula (yanlış çıkan varsa düzelt).
- **Kullanıcı sayısı ve veri hacmi:** Mirza'dan Console'daki gerçek sayıları al (kullanıcı, misafir, araç, puan); göç boyutunu bu belirler.

**Bitti:** belge Mirza tarafından okunup onaylandı.

### D — Demo: bugün bizde olan verilerle veri tabanı

**Amaç.** Ekip, "kendi veri tabanımız" ilerde nasıl görünür/davranır somut görsün; Esma'nın çalışma biçimi görünsün; G2'deki mimari tartışma elle tutulur bir örneğe dayansın. **Esma yapar;** ona hazır kod verilmez.

**Ayrıntılı adım adım liste artık ayrı belgede:** [`esma-veritabani-gorev-listesi-2026-10-08.md`](esma-veritabani-gorev-listesi-2026-10-08.md) (görevler **V1–V11**: envanter → şema → kurulum → referans verisi → istasyonlar → sentetik kullanıcı verisi → yeni veri → testler → sorgu katmanı → kullanıcı dostu arayüz → teslim). Orada: hangi veri gerçek/sentetik (tablo), tuzaklar, bitti ölçütleri, Mirza'nın hazırlık listesi.

Bu belgede kalanlar yalnızca ilkelerdir:

- Uygulamaya **bağlanmaz**, Firebase'e ve üretime **yazmaz**; gerçek kullanıcı verisi **hiç** girmez (KVKK).
- **Arayüz Firebase'e benzemek zorunda değil, kullanıcı dostu olmalı** (Mirza, 2026-10-08).
- Ana uygulama deposunun **dışında** durması önerilir (`tsconfig` tüm `.ts` dosyalarını, ESLint/Prettier/`npm test` her şeyi kapsıyor).

### G2 — Hedef mimari önerisi (spec)

Çıktı: `docs/superpowers/specs/2026-10-XX-kendi-veri-tabanimiz-mimari-tasarim.md`. **Kod yok.** Esma seçenekleri kıyaslar,
önerisini gerekçeyle yazar; **ekip karar verir.** Aşağıdakiler başlangıç önerisi, kıyaslanacak sorular:

1. **Veri tabanı motoru.** Öneri: **PostgreSQL** (+ istasyonlar için **PostGIS**). Gerekçe: veri ilişkisel (kullanıcı → araç → şarj
   oturumu); bugün Firestore'da yaşadığımız sorunlar (1 MiB belge sınırı yüzünden `parts` bölme hilesi, okuma başına maliyet,
   toplama sorgusu yok, ilişkisel bütünlük yok) orada hazır çözümlü; "aylık toplam kWh" ve "koridor üzerindeki istasyonlar"
   birer SQL sorgusu. Kıyaslanacak alternatifler: belge tabanlı DB (MongoDB; Firestore'daki zayıflıkların çoğunu taşır),
   **yönetilen Postgres çözümleri** (ör. Supabase: veri tabanı + kimlik + API hazır, çıkış en hızlı yol, ama yine bir sağlayıcıya
   bağımlılık — "kendi veri tabanımız" hedefiyle uyumu ekipçe konuşulmalı).
2. **Erişim katmanı.** İstemci DB'ye doğrudan bağlanamaz → bir **API sunucusu**. Öneri: TypeScript (ekibin dili, tipler
   `src/types` ile paylaşılabilir), hafif bir HTTP çatısı, SQL göç aracı, tip güvenli sorgu katmanı. Kriter: ekibin öğrenebileceği,
   test edilebilir, Claude Code ile çalışmaya uygun. REST + OpenAPI sözleşmesi öneri.
3. **Depo düzeni.** Öneri: **ayrı depo** (dağıtım ve sır izolasyonu; Expo/RN lint-format-hook yapılandırması sunucuya uymaz).
   Ortak tipler OpenAPI'den üretilir veya elle senkron tutulur — hangisi?
4. **Barındırma.** Hangi makine, kim yönetir (Cihat?), bütçe? OSRM aralıklı asılı kalıyor (§1): aynı makine mi ayrı mı?
   Ayrı makine önerilir; neden ve maliyet yazılsın.
5. **Kimlik stratejisi (aşamalı).** (i) Önce API, **Firebase kimlik jetonunu doğrular** → kullanıcı kimliği (`uid`) aynı kalır,
   **parola göçü gerekmez** (F3). (ii) Sonra kendi kimlik sistemi (F7): kanıtlanmış bir kütüphane/ürün seç (elle yazma yok).
   Parola göçü seçenekleri: Firebase'in dışa aktardığı parola özetlerini içe almak (Firebase'in özel `scrypt` parametreleri —
   **doğrula**) ya da kullanıcı sayısı küçükse herkese "şifreni sıfırla" e-postası. Misafir (anonim) hesabın yeni dünyadaki karşılığı.
6. **Yedek ve felaket kurtarma.** Günlük dump + sunucu dışı kopya; sürekli arşivleme (belirli ana geri dönüş) gerekli mi;
   **aylık geri yükleme tatbikatı** (yazılı yordam, süre ölçülür).
7. **Ortamlar.** Yerel (Docker) / staging / üretim; ayrı sırlar; üretime erişim kimde.
8. **Göç ve eski sürümler.** Çift yazma (iki yere birden) karmaşıktır; küçük kullanıcı tabanında öneri: **kısa bakım penceresi +
   tek seferlik göç + "en düşük sürüm" kapısı**. Geri dönüş planı (rollback) yazılı olsun. Sürüm kapısı için Mirza'nın
   mağaza yayın düzeniyle uyum (eski sürümler haftalarca yaşar).
9. **Gerçek zamanlılık.** Hangi ekran gerçekten canlı dinleme ister? (Öneri: hiçbiri zorunlu değil; yenileme yeter.)
10. **Güvenlik ve uyum.** KVKK (verinin yeri, işleyen sözleşmesi), mağaza gizlilik formları, hız sınırlama, girdi doğrulama,
    sırların yönetimi, günlüklerde kişisel veri olmaması, parola/jeton politikası.
11. **Maliyet.** Sunucu, e-posta gönderimi (şifre sıfırlama), alan adı (ör. `api.eroute.tr`), izleme; aylık kaba toplam.

**Bitti:** ekip kararı `kararlar.md`'ye işlendi; F görevlerinin sırası ve **ilk parçanın (katalog) kapsamı** onaylı.

### G3 — Araç verisi: tasarım (spec)

Çıktı: `docs/superpowers/specs/2026-10-XX-arac-veri-modeli-tasarim.md`. Kod yok. **Alanlar veri tabanından bağımsız tanımlanır**
(anlam, tip, sınır, "yoksa ne olur"); SQL karşılığı F2'de çıkar. Aşağıdaki tablo başlangıç önerisi; Esma gerekçeyle değiştirebilir.

**Katalog — referans, Esma doldurur**

| Alan                                  | Öncelik | Neden                                                                                                      |
| ------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| `usableBatteryKwh` (net)              | P1      | SoC ↔ kWh dönüşümü net kapasiteyle yapılır                                                                 |
| `maxAcPowerKw` (yerleşik şarj cihazı) | P1      | AC şarj hızının tavanı                                                                                     |
| `consumptionKwhPer100km` (WLTP karma) | P1      | Tüketim modeli: rota üzerinde "varışta %X" hesabının temeli                                                |
| `wltpRangeKm`                         | P1      | Menzil gösterimi / makullük kontrolü                                                                       |
| `source`, `checkedAt`                 | P1      | `operatorPrices` ile aynı desen: eskiyen değer sessizce doğru görünmesin                                   |
| `dcChargeMinutes10to80`               | P1      | Üreticinin yayımladığı değer; şarj eğrisi yoksa şarj molasının süresi bununla tahmin edilir                |
| `consumptionByspeed` (örn. 90/110/120 km/s) | P2 | Rota takibinde hıza göre tüketim; yalnızca kaynaklı değer varsa, yoksa boş (WLTP'den hıza ekstrapolasyon YOK) |
| `modelYearFrom`/`To`, `variant`       | P3      | Varyantı model adından ayırmak; **mevcut `model` metni değişmez** (kullanıcı araçları buna eşleşiyor)      |
| `chargeCurve` `[{soc, kw}]`           | P1      | Şarj molasının gerçekçi süresi (şarj yüzdesine göre kW); kaynağı yoksa boş, `dcChargeMinutes10to80` yedeği |

`maxChargePowerKw` **adı değişmez**, "azami DC gücü" diye belgelenir (Firestore'da yeniden adlandırma = veri taşıma; yeni DB'de
kolon adı farklı olabilir, API alan adı aynı kalır).

**Kullanıcı aracı — yeni alanların hepsi opsiyonel**

| Alan                                                          | Öncelik | Neden                                                                                          |
| ------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------- |
| `catalogId`                                                   | P1      | Hangi katalog satırından geldiği; katalog düzeltilince/analizde köken bilinsin                 |
| `usableBatteryKwh`, `maxAcPowerKw`, `consumptionKwhPer100km`  | P1      | Katalogdan **ön dolgu**, kullanıcı düzeltebilir (mevcut "ön dolgu" ilkesiyle aynı)             |
| `nickname` (≤ 40)                                             | P2      | Aynı modelden iki aracı ayırmak                                                                |
| `modelYear`                                                   | P3      |                                                                                                |

**Katalog okuma yolu.** Bugün seçici açılınca Firestore'daki `vehicleCatalog` koleksiyonunun **tamamı** okunuyor (oturumda bir kez;
[`useVehicleCatalog`](../src/hooks/useVehicleCatalog.ts)); her belge bir okuma. Birkaç yüz varyantta bu maliyet sorunu olur.
Yeni DB'de katalog tek istek + sürüm/`ETag` ile önbelleğe alınır (maliyet sorunu kalkar). Spec iki durumu yazsın: köprüde
(Firestore, G5) ne yapılır, hedefte (API, F2) ne yapılır.

Spec'te cevaplanacak sorular: katalog değişince kullanıcı aracı güncellenir mi (öneri: **hayır**, kopya kalır, `catalogId` yalnız
köken)? Eski araçlara geriye dönük doldurma yapılır mı (öneri: kullanıcı aracı bir sonraki düzenleyişinde ön dolgu önerilir, toplu
yazma yok)? Her yeni alan için "yoksa ne olur" (hesap yapılmaz mı, varsayılan mı?) — **yanlış sayı göstermek hiç göstermemekten kötü**.

**Bitti:** spec Mirza tarafından onaylandı.

### G4 — Katalog: tüm elektrikli araçları bul ve doğrula

> **Karar (Mirza, 2026-10-08): bu işi de Esma yapar** (güncel görev listesinde **V12**, PDF'te G-22…G-28 ve KT-4/KT-8). Rota üzerinde takip bu veriye dayandığı için öncelik: ilk dilimde ODMD 2025 ilk 20 model; şarj eğrisi ve net batarya alanları **P1**.

Bu görev kod değil **veri araştırması**, ve planın en büyük işi. Bugün katalogda 40 model var; hedef **Türkiye'de bir E-Route
kullanıcısının elinde olabilecek her elektrikli araç**, her varyantıyla. G3'te alanlar kesinleşince başlar, **hiçbir koda bağlı
değildir** (tabloda toplanır) ve hangi veri tabanına geçersek geçelim aynen kullanılır. Yani bu görev Firebase'ten çıkıştan
bağımsız olarak değerlidir ve her şeyle paralel yürür.

**Kapsam tanımı** (karar: Mirza, 2026-10-08)

- **Dünyadaki her araba değil.** Türkiye'de satılmış/satılan tüm saf elektrikli (BEV) binek ve hafif ticari modeller.
- **Her donanım/batarya varyantı ayrı satır.** Aynı modelde batarya ve şarj gücü değişiyor.
- **Eski ve ikinci el dahil:** artık satılmayan ama yollarda olan modeller (Zoe, Leaf, i3, Model S/X, eski Kona…).
- **Yalnızca elektrikli.** PHEV (şarj edilebilir hibrit), menzil uzatıcılı (REEV) ve diğer tüm hibritler **kapsam dışı**. Aynı model
  adında hem elektrikli hem hibrit sürüm varsa (ör. BYD Seal U'nun PHEV ve elektrikli sürümleri) satıra **yalnızca elektrikli sürüm**
  girer; ODMD/basın listelerindeki adın da elektrikli sürümü kastettiğini doğrula. Şüphede satırı `şüpheli` işaretle, hibrit
  değerini elektrikli satıra karıştırma. Hibritler ileride istenirse ayrı karar ve ayrı alan seti gerekir.
- Listede olmayan araç için "Listede yok, elle gir" çıkışı zaten duruyor; katalog hiçbir zaman %100 olmayacak, hedef bu çıkışa
  ihtiyacı en aza indirmek (→ kapsama raporu).

**Hangi modellerin listede olması gerektiğini bulma**

- ODMD'nin (Otomotiv Distribütörleri ve Mobilite Derneği) aylık/yıllık satış raporlarındaki elektrikli model tablosu → "listede
  olması gereken" modellerin iskeleti. Basındaki rakamlar birbiriyle çelişebiliyor (aynı model için farklı adetler çıktı);
  ODMD'nin kendi yayınına bak, **adet değil model/varyant listesini** al.
- Bilinen eksikler (2025 sıralamasından, basında aktarıldığı hâliyle — doğrula): Togg T10F, MINI Countryman, KG Mobility Torres EVX,
  Kia EV3, Opel Frontera, BYD Seal U. Mevcut markaların güncel modelleri de büyük olasılıkla eksik.
- Marka sitelerinin Türkiye "elektrikli modeller" sayfaları ve distribütör fiyat listeleri.
- Artık satılmayan modeller için ikinci el ilan sitelerinde sık görülen elektrikli modeller.

**Değer için kaynak sırası** (`source` alanına yazılan her zaman 1. veya 2. sıradaki kaynak olur)

1. **Üreticinin / Türkiye distribütörünün resmî teknik özellik sayfası veya broşürü.** Türkiye sürümü esas: aynı modelin
   ABD/Çin/AB sürümlerinde batarya ve güç farklı olabilir.
2. Şarj sürelerini ve AC/DC gücü kontrol etmek için **üretici kılavuzu** (kullanım kılavuzu, şarj bölümü).
3. **Çapraz kontrol:** [Open EV Data](https://github.com/OpenChargingCloud/open-ev-data) — MIT lisanslı (repodaki `LICENSE`
   dosyasında doğrulandı); net batarya, AC faz/güç, DC güç ve şarj eğrisi alanları var. Ama küresel/Avrupa ağırlıklı, bakımı
   Chargeprice'ın ücretli API'sine geçmiş ve son kod değişikliği Eylül 2024 → **eski olabilir; tek başına kaynak yazılmaz.**
4. Ücretli veri tabanlarının (ör. EV veri siteleri) içeriğini **toplu kopyalama/kazıma yok** — kullanım şartlarına takılır.
   Pazarlama metni ve görsel de alınmaz; yalnızca sayısal teknik değerler.

**Yöntem**

- **Bir satır = bir varyant.** Sütunlar: `make`, `model`, `variant`, `modelYearFrom/To`, `batteryCapacityKwh` (brüt),
  `usableBatteryKwh`, `maxChargePowerKw` (DC), `maxAcPowerKw`, `connectorTypes`, `wltpRangeKm`, `consumptionKwhPer100km`,
  `dcChargeMinutes10to80`, `source`, `checkedAt`, `checkedBy`, `status` (`taslak` / `doğrulandı` / `şüpheli`), `notes`.
- **Tek kaynak dosya:** tablo repoda (öneri: `scripts/data/vehicleCatalog.csv`) durur. Firestore'a (G5), yeni veri tabanına (F2) ve
  uygulamadaki statik yedeğe (`src/data/vehicleCatalog.ts`) **buradan üretilir**; 300+ satırı elle TS yazıp senkron tutmak hata
  kaynağı. Hedef veri tabanına yalnızca `doğrulandı` satırlar girer (yanlış değer önerisi, hiç kayıt olmamasından kötü).
- **Kaynağı bulunamayan alan boş kalır**, tahminle doldurulmaz. Boş alan hesaplamada "bilinmiyor"dur (G3 ilkesi).
- **Mevcut `model` metinleri aynen kalır** (kullanıcıların kayıtlı araçları marka+model metnine eşleşiyor). Yeni varyantlar mevcut
  adlandırma kalıbına uyar. Mevcut 40 modelin değerleri de yeniden doğrulanır; önce `DOĞRULANMALI` işaretli **BYD Atto 2**.
- **Doğrulama script'i** (`npm run validate-vehicle-catalog`; script `package.json`'a girer → tek amaçlı ayrı commit):
  - **Hata:** zorunlu alan eksik, `VEHICLE_LIMITS` dışı değer, `source` boş, aynı `make+model+variant` iki kez,
    `usableBatteryKwh > batteryCapacityKwh`, DC gücü olup DC soketi (`CCS2`/`CHAdeMO`/`Tesla`) olmayan satır, `maxAcPowerKw > 22`.
  - **Uyarı ("şüpheli" işaretle):** `wltpRangeKm` ile `usableBatteryKwh ÷ consumptionKwhPer100km × 100` arasında ±%20'den fazla fark;
    `checkedAt` 12 aydan eski.
- **Dilimlerle teslim et:** (1) ODMD 2025 ilk 20 model → (2) Türkiye'de satılan geri kalan modeller → (3) eski/ikinci el modeller.
  Her dilimde Mirza rastgele 5 satırı kaynağıyla karşılaştırır, `şüpheli` listesine birlikte bakılır.
- **Kapsama raporu** (kapsamın gerçekten "tüm"e yaklaştığını ölçmek için): kullanıcıların "Listede yok, elle gir" ile girdiği
  marka+model metinlerini sayan küçük bir rapor — şimdilik Admin SDK script'i (`collectionGroup('vehicles')`), yeni DB'de tek bir
  `GROUP BY make, model`. Çıktı yalnızca **(marka, model) → adet**; uid/kimlik yazdırmaz. En çok girilen katalogda-olmayan modeller bir
  sonraki dilimin önceliği olur. Üretim erişimi gerektirdiği için **Mirza çalıştırır**.

**Bitti:** kapsam tanımındaki her model için en az bir varyant satırı var; her satırda `source` + `checkedAt`; doğrulama script'i
hatasız; `şüpheli` olanlar listelenmiş; Mirza örneklemesi geçti.

### G5 — Firestore'da ince araç değişikliği (şimdilik gerçek yol)

> **Karar (2026-10-08): veri tabanı geçişi şimdi yok, Firebase'te kalıyoruz;** yeni araç alanları ve genişletilmiş katalog
> kullanıcıya bu yoldan ulaşır. Yine de **ince** kalır: yalnız aşağıdakiler; Firestore'a özel akıllı çözüm yok, geçiş günü
> hepsi olduğu gibi taşınabilir olmalı.

1. **Tip + doğrulama** (`src/types/vehicle.ts`): yeni opsiyonel alanlar, `validateVehicle` genişler, `VEHICLE_LIMITS` eklenir.
2. **Kurallar** (`firestore.rules` → `isValidVehicle`): `hasOnly` listesi + **opsiyonel** alan sınırları. Eski biçimli belge hâlâ geçerli olmalı.
3. **Servis** (`vehicles.ts`, `vehicleCatalog.ts`): `fromDoc`/`normalize`/`gecerliModel` eksik alana dayanıklı.
4. **Kural testleri — yalnız araç kuralları için:** Firebase Emulator Suite + `@firebase/rules-unit-testing` + Vitest (`firebase-tools`
   ve Java gereksinimini kontrol et). Sahip/başkası/misafir, `hasOnly` dışı alan reddi, sayı sınırları, eski biçim hâlâ geçerli.
   **`npm test` emülatör istemesin** (dört kapı çevrimdışı yeşil kalmalı): ayrı komut `npm run test:rules`. Kayma testi:
   `firestore.rules`'taki araç sınırlarını okuyup `VEHICLE_LIMITS` ile karşılaştır. `package.json` → tek amaçlı commit.
   (Tüm kuralları test etmek **kapsam dışı**: kurallar zaten taşınmayacak; niyet G1'deki yetkilendirme matrisinde.)
5. **Seed:** `seedVehicleCatalog.ts` CSV'den okur; `--merge` kipi var olan belgeye **yalnız eksik alanları** ekler, elle düzeltilmiş
   değere dokunmaz. `--force` davranışı değişmez. Önce emülatör, sonra üretim **Mirza'yla**.
6. **Statik yedek** CSV'den üretilir. (`src/data/` Selim'in klasörü → tek dosyalık istisna olarak kayda geçir.)
7. **Selim'e sözleşme notu** (`kararlar.md`): yeni alanlar, zorunlu/opsiyonel, `catalogId`, **düzenleme modunda katalog eşleşmesi
   statik listeyle değil `catalogId` ile** (`VehicleFormScreen`, katalog büyüyünce şart), ondalık virgül girişi
   (`Number("11,5")` NaN verir — formda `replace(',', '.')` gerekir). Esma ekrana dokunmaz.
8. **Yayın sırası** (Mirza'ya): kural yayını → `docs/firebase-console-rules-<tarih>.txt` kopyası → seed → sonra uygulama sürümü.

**Bitti:** dört kapı + `test:rules` yeşil; eski biçimli araç belgesi hâlâ okunuyor/güncelleniyor; Mirza PR'ı onayladı.

### F1 — Altyapı: veri tabanı, yedek, ortamlar

*(G2 kararına göre netleşir; aşağısı önerilen motorla yazıldı.)*

- Veri tabanı + (gerekirse) coğrafi eklenti; **yerel** (Docker Compose), **staging**, **üretim**. Sırlar repoda değil.
- Kullanıcılar ve yetkiler **en az ayrıcalık**: uygulama kullanıcısı tablo silemez/şema değiştiremez; göç kullanıcısı ayrı.
- **Yedek:** otomatik, sunucu dışına kopya; **geri yükleme tatbikatı yapılır, süresi ölçülür, yordam `docs/altyapi.md`'ye yazılır.**
  Tatbikat yapılmadan bu görev bitmez.
- **İzleme ve uyarı:** servis ayakta mı, disk dolu mu, yedek çalıştı mı; ulaşılamazlıkta kime haber gider.
- Güvenlik temelleri: dışarıdan yalnız API'ye erişim (veri tabanı portu kapalı), TLS, otomatik güvenlik güncellemesi, SSH anahtarı.

**Bitti:** staging'de geri yükleme tatbikatı başarıyla yapıldı ve belgelendi; Mirza üretim hazırlığını onayladı.

### F2 — Şema, göç aracı ve ilk parça: araç kataloğu

- **Şema ve göç dosyaları** (sürümlü, geri alınabilir): `vehicle_catalog` tablosu (Ek'teki alanlar; `CHECK` kısıtları
  `VEHICLE_LIMITS` ile aynı sınırlar).
- **İçe aktarıcı:** `scripts/data/vehicleCatalog.csv` → tablo (idempotent; elle düzeltmeyi ezmeyen kip).
- **API:** `GET /v1/vehicle-catalog` (herkese açık okuma, `ETag`/sürüm numarası; yanıt küçük ve önbelleğe alınabilir) + sağlık ucu +
  `GET /v1/config` (en düşük desteklenen uygulama sürümü).
- **Uygulama yarısı (Mirza):** `src/services/vehicleCatalog.ts` API'den okur, **statik yedek aynen kalır** (ağ yoksa seçici çalışmaya devam eder).
  Firestore `vehicleCatalog` koleksiyonu emekliye ayrılır (silinmez, bir süre salt-okunur bekler).
- **Sözleşme önce:** OpenAPI dosyası PR'da, Mirza onaylamadan kod yazılmaz.

**Bitti:** staging'de seçici yeni API'den doluyor; API kapalıyken statik yedeğe düşüyor; üretime geçiş Mirza'yla yapıldı;
hata/yük izleme çalışıyor.

### F3 — Kimlik köprüsü ve kullanıcı verisi göçü

*(Mirza ile eşli: auth onun alanı.)*

- **Kimlik köprüsü:** API, uygulamanın gönderdiği **Firebase kimlik jetonunu doğrular**; `users.firebase_uid` ile eşleşir.
  Böylece kullanıcılar giriş yapmaya, parola değiştirmeye **gerek kalmadan** çalışmaya devam eder. Misafirler de aynı yoldan.
- **Tablolar:** `users`, `vehicles`, `blocked_users` (Ek). Yetkilendirme API'de; G1'deki matris **test senaryosu** olarak yazılır
  (sahip, başkası, misafir, yetkisiz). Hesap silme `ON DELETE CASCADE` ile; silme kapsamı testle kanıtlanır.
- **Göç script'i:** Firestore → tablolar. Dry-run kipi, sayı karşılaştırması (kaç belge okundu, kaç satır yazıldı), tekrar
  çalıştırılabilir. Önce staging'e, ayna veriyle.
- **Geçiş:** kısa bakım penceresi, ardından uygulama sürümü yeni API'yi kullanır; **en düşük sürüm kapısı** eski sürümleri
  "güncelle" ekranına yönlendirir. Geri dönüş planı yazılı (G2 §8).
- **Uygulama yarısı (Mirza):** `users.ts`, `vehicles.ts`, `vehicleStore.ts`, `authStore.ts` içindeki Firestore çağrıları API'ye.
  Gerçek zamanlı dinleyici yerine istek/yanıt + yenileme.

**Bitti:** staging'de uçtan uca (kayıt/giriş → araç ekle/düzenle/sil → hesap sil) yeni API ile geçiyor; göç sayıları tutuyor;
yetkilendirme testleri yeşil; Mirza üretim geçişini onayladı.

### F4 — Rota üzerinde takip verisi: yeni veri tabanında

Uygulama ileride aracın rota üzerinde giderken **tahmini kalan şarjını, varışta yüzdeyi ve şarj molasını** hesaplayacak (bugün eroute.tr'de
"Canlı Takip" ve varış bataryası hesabı olarak anlatılan özellik; uygulamada henüz yok, `kararlar.md` → sürüş ekranı notu). Bu görev o özelliğin
**veri tarafını** kurar. Önce spec, sonra sunucu, sonra Selim ve Mirza'yla sözleşme.

- **Araç özellik alanları** (G3 tablosu): net batarya, tüketim (+ varsa hıza göre), menzil, AC/DC güç, **şarj eğrisi** ya da 10→80 süresi. Kısıtlar
  veri tabanında; **boş alan "bilinmiyor"dur ve o araç için hesap yapılamaz**.
- **Örnek rotalar:** 3–5 rota (kodlanmış çizgi, mesafe, süre); gerçek rota hesabı OSRM'de, bu tabloda yalnızca örnek/test için. **Kullanıcının
  konumu ve rota geçmişi saklanmaz** (`kararlar.md`; eroute.tr de konumu yalnızca uygulama açıkken anlık işler).
- **Rotaya yakın istasyonlar:** koordinat sorgusu (bugün istemcide, il başına indirilen listeden yapılıyor); sunucuda kutu/koridor sorgusu.
- **Hesap modeli:** basit ve **varsayımları açık** (tüketim değeri, hız; eğim ve sıcaklık yok). Doğruluk iddiası yoktur: `kararlar.md`'deki ilke
  geçerli — yanlış bir "yetişirsin" hiç göstermemekten kötüdür. Her tahminin yanında varsayımlar yazılır; araç verisi eksikse "tahmin yapılamıyor".
- **Güvenli rezerv:** kullanıcının ayarı (araç verisi değil); eşiğin nerede tutulacağı spec'te karara bağlanır.
- **Gizlilik:** konum izi saklanmadığı için mağaza gizlilik formlarında yeni bir "konum" beyanı gerekmez; spec bunu doğrular.
- **Selim ve Mirza'ya sözleşme:** uç noktalar (araç özellikleri, koridor istasyonları, tahmin), hata davranışı. Hesabın uygulamadaki karşılığı
  `src/services/` (Mirza) ve arayüz (Selim) tarafında yapılır.

**Bitti:** spec onaylı; kısıt testleri yeşil; staging'de "araç + başlangıç % + örnek rota → varışta %, şarj molası" çalışıyor; araç verisi eksikse
"tahmin yapılamıyor" diyor; konum saklanmıyor (testle).

### F5 — Topluluk verisi ve operatör fiyatları

`station_ratings`, `content_reports`, `operator_prices`. Ortalama puan SQL `AVG` (bugün istemcide hesaplanıyor — doğrula).
Şikâyet inceleme akışı (`docs/content-moderation.md`) yeni dünyada nasıl işler: Admin arayüzü mü, SQL sorgusu mu? Moderasyon
kuralları (kendi yorumunu bildiremez, engellenen kullanıcının içeriği gizlenir) API testleriyle taşınır. Göç script'i + uygulama
yarısı (`ratings.ts`, `contentSafety.ts`, `operatorPrices.ts`).

**Bitti:** F3'teki ölçütlerin aynısı bu tablolar için.

### F6 — İstasyon verisi

*(Mirza'nın alanı; eşli yapılır.)* `provinceStations` → `stations` tablosu (coğrafi dizin). **Kazanım:** Firestore'un 1 MiB belge
sınırı yüzünden yapılan `parts/{n}` bölme hilesi ve "il bazında tüm istasyonları indirip istemcide süz" yaklaşımı kalkar; kutu
(bounding box) ve rota koridoru sorguları sunucuda yapılır. Tarama/dedup/EPDK script'leri (`scripts/`) veri tabanına yazar.
Dikkat: `stationRepository` → `stationStore` → hook zinciri (`CLAUDE.md` "İstasyon verisi DB öncelikli") yeni kaynağa taşınırken
`provinceForPoint` mantığı ve "taranmamış il yedeği" davranışı korunur. `meta/provinceStationCounts` bir görünüm olur.

**Bitti:** harita/liste/rota koridoru yeni kaynaktan, performans eskisinden kötü değil (ölçülmüş); script'ler yeni yere yazıyor.

### F7 — Kendi kimlik doğrulamamız

*(Mirza ile eşli.)* G2'de seçilen **kanıtlanmış** çözümle: e-posta+şifre kayıt/giriş, misafir, şifre sıfırlama e-postası, yeniden
doğrulama, hesap silme, jeton süresi/yenileme, hız sınırlama. **Parola göçü** G2 §5'e göre: parola özetlerini içe alma ya da toplu
"şifreni sıfırla". Misafir oturumlar için dönüşüm yolu. Güvenlik incelemesi: Mirza + (mümkünse) dışarıdan bir göz.

**Bitti:** Firebase Auth olmadan giriş/kayıt/sıfırlama/silme staging'de ve üretimde çalışıyor; eski kullanıcılar giriş yapabiliyor
ya da sıfırlama e-postası alıyor; uygulama sürüm kapısı eski sürümleri yönlendiriyor.

### F8 — Firebase'i kapat

- Son tam dışa aktarma ve doğrulama; Firestore verisi salt-okunura, bir süre bekleme penceresinden sonra kapatma.
- Uygulamadan `firebase` paketi, `src/services/firebase.ts`, `.env.example`/`src/config/env.ts` Firebase anahtarları, `app.config.ts`
  ilgili kısımlar (**ortak dosyalar → tek amaçlı commit**); `firestore.rules`/`firestore.indexes.json`/`firebase.json` arşive.
- **Gizlilik belgeleri:** `docs/play-veri-guvenligi-*.md`, App Store App Privacy, `eroute.tr` gizlilik sözleşmesi ve KVKK metni:
  "hizmet sağlayıcı Firebase" → kendi sunucumuz; verinin yeri ve silme yolu güncellenir. Formları Mirza doldurur.
- `CLAUDE.md` ve `kararlar.md` güncellenir (servis katmanı kuralındaki `firebase/*` ifadeleri).
- Firebase projesi ve Admin anahtarları iptal/silme; fatura/bütçe kayıtları kapanır.

**Bitti:** uygulama Firebase'siz derleniyor ve çalışıyor; dört kapı yeşil; belgeler güncel; eski sürümler için kapı açık ve süreli.

### S — Süreklilik: veri sağlığı

Bitmeyen, düşük riskli işler; F1'den sonra boşta yapılır.

- **Aylık geri yükleme tatbikatı** (F1 yordamı) ve yedek başarısı kontrolü.
- **`operatorPrices` tazeleme rutini:** tarifeler elle okunup giriliyor ve eskiyor (`checkedAt`). Aylık kontrol ve güncelleme
  yordamı yaz; ilk turu Esma yapsın. Aynı mantıkla araç kataloğunda `checkedAt` 12 aydan eski satır raporu.
- **Veri sağlığı raporu** (salt-okunur): yetim kayıt (aracı olmayan `defaultVehicleId`), tutarsızlıklar, kapsama raporu.
- **Güvenlik yamaları ve bağımlılık güncellemeleri** (sunucu), erişim gözden geçirmesi (kimde hangi anahtar var).

---

## 6. Bilinçli olarak YAPILMAYACAKLAR

- **Plaka ve şasi (VIN) numarası toplamak.** Rota üzerinde takip için gerekmiyor, kişisel veri; saklarsak silme/dışa aktarma ve mağaza
  gizlilik formu yükümlülüğü doğar. Aynı şekilde ev adresi ve konum geçmişi/izi.
- **Kimlik doğrulamayı sıfırdan elle yazmak.**
- **Büyük patlama göçü** ve **çift yazma** (iki veri tabanına birden yazan geçiş dönemi kodu) — bedeli yüksek, küçük kullanıcı tabanında gereksiz.
- **Veri tabanı geçişine şimdi başlamak** (F görevleri). Önce demo ve G2 kararı.
- **Demoyu uygulamaya bağlamak** ya da demoya gerçek kullanıcı verisi koymak. Demo yalnızca bizim referans verimizi ve sentetik kullanıcıları kullanır.
- **Demoda Firebase Console'u taklit etmeye çalışmak:** arayüz kullanıcı dostu olmalı, Firebase'e benzemesi hedef değil.
- **Veri tabanını OSRM makinesine nedenini anlamadan koymak.**
- Ekran/bileşen yazmak, harita-rota servislerine dokunmak.
- Üretime (Firestore ya da yeni sunucu) Esma tek başına yazmak/silmek.
- `npm install <paket>@latest` — uygulama sürümleri Expo SDK 57 matrisinden (`CLAUDE.md` tuzaklar).
- Firestore'da mevcut alanları yeniden adlandırmak/silmek.

## 7. Başlamadan önce ekibin karar vermesi gerekenler

### Esma'ya görev vermeden önce Mirza'nın hazırlayacakları (kontrol listesi)

1. [ ] **Belgeyi Esma'ya ver** ve §"Claude Code'a başlangıç mesajın"ı kopyalatın. İlk sıra: **G0 → G1 → D → G2**; G4 hemen paralel başlayabilir.
2. [ ] **Repo erişimi + `.env`:** Firebase anahtarlarını `.env` için ayrı kanaldan ver (commit'lenmez).
3. [ ] **Firebase Console'a görüntüleyici erişim** (yazma yetkisi yok). Admin SDK anahtarı verilmez.
4. [ ] **İstasyon dışa aktarması (D için):** `provinceStations` verisinin **salt-okunur** bir kopyası (tek dosya, yerel; repoya girmez).
   Esma D'ye başladıktan sonra, istasyon bölümüne gelmeden önce yeter; G0–G1 bunu beklemez.
5. [ ] **Gerçek sayılar:** Console'dan kullanıcı, misafir, araç, puan sayısı (G1'in göç boyutu hesabı için).
6. [ ] **Sahiplik devri** onayı (§3 tablosu) ve ardından `kararlar.md` → "Sahiplik" satırı.
7. [ ] **Selim'e haber:** demo gösterimine katılacak ve "kullanıcı dostu mu?" geri bildirimini verecek (D'nin bitti ölçütü).

### Ekibin karar vermesi gerekenler

1. **Sahiplik devri** (§3 tablosu, ayrı depo dahil) onaylı mı?
2. **"Kendi veri tabanımız" ne demek?** Tamamen kendi sunucumuz (Postgres kendimiz kurup yönetiriz) mi, yoksa yönetilen bir
   Postgres hizmeti (Supabase benzeri) kabul mü? Esma G2'de kıyaslar ama ilkeyi sen belirle.
3. **Barındırma:** hangi sunucu, kim yönetir (Cihat?), aylık bütçe?
4. **"İlerde" ne zaman?** Mağaza yayınından önce mi sonra mı? Kullanıcı sayısı küçükken göç ucuz; gerçek sayıyı Console'dan söyle.
5. ~~**Köprü (G5) yapılsın mı?**~~ **KARARLAŞTI (2026-10-08, Mirza):** şimdilik Firebase'te kalıyoruz, G5 yapılır (ince).
6. **Firebase erişimi:** Console'da görüntüleyici; Admin SDK anahtarı başta verilmesin (göç aşamasında Mirza'yla, süreli).
   Demo için istasyon verisi gerekiyorsa **Mirza salt-okunur bir dışa aktarma** verir, anahtar değil.
7. **Rota üzerinde takip başladığında Firebase hâlâ ana veri tabanıysa** yeni araç alanları nerede doğsun? Model veri tabanından bağımsız
   yazıldığı için iki yol da açık: Firestore'da başlayıp taşımak (basit, ama ilerde göç işi artar; G5 zaten bunu yapıyor) ya da geçişi bekleyip F4'te
   yeni veri tabanında başlamak. Takibe geçilirken karar verilir.
8. **Misafirler rota üzerinde takibi kullanabilir mi?** (Öneri: evet — hesap yazma gerektirmez; araç katalogdan seçilir, başlangıç şarjı elle girilir.)
9. **Başlangıç şarjı nasıl girilecek?** Kullanıcı elle yüzde mi yazacak? (Araçtan okunamaz; önerilen: elle, ekranda açıkça "tahmin" diye.)

**Kararlaştı (Mirza, 2026-10-08):**

- Katalog yalnızca saf elektrikli (PHEV ve hibritler dışarıda), ikinci el dahil.
- Veri tabanını şimdi yapmıyoruz, Firebase'te kalıyoruz; geçiş ilerde.
- Esma bir **demo** yapacak (D görevi), bizim verilerimizle; arayüz Firebase'e benzemek zorunda değil, **kullanıcı dostu** olacak.

---

## Ek — Hedef şema: veri tabanında neler olacak (PostgreSQL taslağı)

> **Taslak.** Motor G2'de kesinleşir; aşağısı önerilen PostgreSQL varsayımıyla yazıldı. Alan adları API'de `camelCase`, tabloda
> `snake_case`. Araç alanlarını G3, rota takibi alanlarını F4 spec'i kesinleştirir; `docs/veri-modeli.md` bu bölümün canlı hâli olur.

### İlişkiler

```mermaid
erDiagram
  users ||--o{ auth_identities : "kimlik"
  users ||--o{ vehicles : "sahip"
  vehicle_catalog ||--o{ vehicles : "köken (opsiyonel)"
  users ||--o{ blocked_users : "engeller"
  users ||--o{ station_ratings : "puanlar"
  users ||--o{ content_reports : "şikâyet eder"
  stations ||--o{ station_ratings : "puanlanır"
  sample_routes {
    text id
    text name
    text encoded_polyline
    real distance_km
    int duration_s
  }
```

`station_ratings.station_id` ve `content_reports.station_id` bilerek **FK değil**: tarama yenilenince istasyon satırı değişebilir; kopuk kayıtlar silinmez, kalite raporunda sayılır. `sample_routes` kimseye bağlı değildir (kullanıcı verisi değil).

### Firestore → tablo eşlemesi

| Bugün (Firestore)                      | Yarın (tablo)                | Not                                                                               |
| -------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------- |
| `users/{uid}`                          | `users` + `auth_identities`  | `auth_identities`: Firebase `uid` ↔ kullanıcı eşlemesi (F3), sonra kendi kimliğimiz |
| `users/{uid}/vehicles/{id}`            | `vehicles`                   | FK `users`, `ON DELETE CASCADE`                                                   |
| `users/{uid}/blockedUsers/{id}`        | `blocked_users`              | PK (`user_id`, `blocked_user_id`)                                                 |
| `stations/{id}/ratings/{uid}`          | `station_ratings`            | PK (`station_id`, `user_id`): "kişi başı istasyon başına tek puan" yapısal         |
| `contentReports/{id}`                  | `content_reports`            |                                                                                   |
| `vehicleCatalog/{modelId}`             | `vehicle_catalog`            | Salt-okunur API; CSV'den beslenir                                                 |
| `operatorPrices/{operatorId}`          | `operator_prices`            | `checked_at` korunur                                                              |
| `provinceStations/{il}` (+`parts/{n}`) | `stations`                   | Coğrafi dizin; `parts` bölme hilesi kalkar                                        |
| `meta/provinceStationCounts`           | görünüm (view)               | İl bazlı sayı sorgudan çıkar                                                      |
| — (yeni)                               | `sample_routes`              | Örnek rotalar; Firestore'a yazılmaz, kullanıcı verisi değil                       |

**Yeni dünyada hazır gelenler:** `ON DELETE CASCADE` (hesap silmede elle koleksiyon sayma riski biter), `CHECK` kısıtları
(sınırlar veri tabanında, kural dosyasıyla elle senkron değil), yabancı anahtar bütünlüğü, toplama sorguları, tek benzersiz
indeks sorgusu (rotaya yakın istasyonlar).

### `vehicle_catalog` — kendi araç veri tabanımız (yeni alanlar işaretli)

Bir satır = bir varyant. Kimlik `make+model(+variant)`ten türetilen yazı (mevcut `belgeKimligi`).

| Alan                                                       | Durum    | Açıklama                                                                          |
| ---------------------------------------------------------- | -------- | --------------------------------------------------------------------------------- |
| `make`, `model`                                            | mevcut   | Marka, model. Mevcut `model` metinleri değişmez                                   |
| `variant`, `modelYearFrom`, `modelYearTo`                  | yeni, P3 | Varyantı model adından ayırmak için; ilk sürümde boş olabilir                     |
| `batteryCapacityKwh`                                       | mevcut   | **Brüt** batarya, kWh                                                             |
| `usableBatteryKwh`                                         | **yeni** | **Net** batarya; şarj yüzdesi ↔ kWh dönüşümü bununla                              |
| `maxChargePowerKw`                                         | mevcut   | Azami **DC** gücü ("DC" diye belgelenir)                                          |
| `maxAcPowerKw`                                             | **yeni** | Yerleşik şarj cihazı; AC şarj hızının tavanı                                      |
| `connectorTypes`                                           | mevcut   | `Type 1`, `Type 2`, `CCS2`, `CHAdeMO`, `Tesla`                                    |
| `wltpRangeKm`, `consumptionKwhPer100km`                    | **yeni** | Menzil ve tüketim modeli (rota takibinin temeli)                                  |
| `dcChargeMinutes10to80`                                    | **yeni** | Üreticinin yayımladığı süre; şarj eğrisi yoksa şarj molası süresi bununla         |
| `chargeCurve` `[{soc, kw}]`                                | **yeni** | Şarj molasının gerçekçi süresi; kaynağı yoksa boş                                 |
| `consumptionByspeed`                                       | yeni, P2 | Hıza göre tüketim; yalnızca kaynaklıysa (yoksa boş)                               |
| `source`, `checkedAt`                                      | **yeni** | Değerin kaynağı (URL) ve doğrulama tarihi — eskiyen değer sessizce doğru görünmesin |

### `users`

Mevcut: `email`, `displayName`, `preferredSort`, `defaultVehicleId`, `createdAt`, `updatedAt`. Olası eklemeler (F4'te karar):
`reserveSocPercent` (güvenli rezerv eşiği). `auth_identities`: `userId`, `provider` (`firebase` → sonra kendi), `providerUid`.

### `vehicles` — kullanıcının aracı

Mevcut: `ownerId`, `make`, `model`, `batteryCapacityKwh`, `maxChargePowerKw`, `connectorTypes`, `createdAt`, `updatedAt`.
**Yeni, hepsi opsiyonel:** `catalogId`, `usableBatteryKwh`, `maxAcPowerKw`, `consumptionKwhPer100km`, `nickname` (≤ 40), `modelYear`.
Kataloğun **kopyası**: katalog sonradan değişince kullanıcının aracı otomatik değişmez (`catalogId` yalnız köken).

### `sample_routes` — örnek rotalar (yeni)

| Alan                                | Açıklama                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| `id`, `name`                        | Örn. "Serdivan → Kadıköy (~139 km)", "İstanbul → İzmir"                                            |
| `encodedPolyline`                   | Kodlanmış rota çizgisi (Mirza verir; OSRM'den). Kullanıcı konumu/geçmişi değildir                  |
| `distanceKm`, `durationSec`         | Mesafe ve süre                                                                                    |
| `source`, `createdAt`               | Rotanın kaynağı ve tarihi                                                                          |

Kullanıcıya ait rota geçmişi ya da konum izi **tutulmaz**. Takip bir örnek rota üzerinde oynatılan bir simülasyondur.

### Diğer tablolar

`blocked_users` (`userId`, `blockedUserId`, `createdAt`), `station_ratings` (`stationId`, `userId`, `score` 1–5 tam sayı, `comment`
≤ 500, `authorName`, `updatedAt`), `content_reports` (`reporterId`, `reportedUserId`, `stationId`, `ratingUserId`, `reason`, `status`,
`createdAt`), `operator_prices` (mevcut alanlar + `checkedAt`), `stations` (bugünkü `Station` alanları + coğrafi nokta + `scannedAt`).

### Bu veriyle hangi özellikler mümkün olacak

| Özellik                                       | Hangi alanlardan                                                                                     |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Aracıma uygun istasyon filtresi (**var**)     | `connectorTypes`, `maxChargePowerKw`                                                                 |
| Rota üzerinde "varışta %X" (ileride)          | `usableBatteryKwh`, `consumptionKwhPer100km`, rota mesafesi, kullanıcının girdiği başlangıç %        |
| Hıza göre daha doğru tüketim (ileride)        | `consumptionByspeed` (varsa); yoksa WLTP değeri ve ekranda uyarı                                     |
| Şarj molası süresi                            | `chargeCurve` ya da `dcChargeMinutes10to80`, istasyon gücü ile `maxChargePowerKw` (ikisinin küçüğü)  |
| Şarj molası için uygun istasyon               | rotaya yakınlık (koordinat sorgusu), `connectorTypes`, güç, operatör tarifesi (≈ ₺/kWh)             |
| Katalog güncel mi göstergesi                  | `checkedAt`                                                                                          |

Eksik alan = o araç için hesap yapılamaz ve ekran bunu söyler.

### Veri tabanında SAKLANMAYACAKLAR

- **Türetilenler** (hesaplanır, saklanırsa tutarsızlaşır): varışta tahmini %, şarj molası süresi, ≈ ₺/kWh.
- **Toplanmayacak kişisel veriler:** plaka, şasi (VIN) numarası, ev adresi, konum geçmişi/izi.

### Büyüklük kabaca

Katalog: birkaç yüz satır (tek istekle, önbellekli). Örnek rotalar: birkaç satır. İstasyon: ~12.800
satır ve tarama başına yenilenir.
