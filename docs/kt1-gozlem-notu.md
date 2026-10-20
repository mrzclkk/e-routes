# KT-1 — Veriyi tanıma: alan sözlüğü ve gözlem notu

Esma · 8 Ekim 2026 · dal: `esma/kt1-veriyi-tanima`

Bu not, KT-1 kilometre taşının çıktısıdır: her veri grubunun şekli, beklenen
sayısı ve belgelerle uyuşmayan noktalar. 10 Ekim'de Firebase Console'da
(görüntüleyici erişimiyle) elle kontrol edildi. Her iddianın yanında dayanağı
yazılı:

- **[kod]** repodaki dosyada okundu
- **[sayıldı]** repodaki statik veri betikle sayıldı
- **[kararlar]** `kararlar.md`'de yazıyor, ben ölçmedim
- **[Console ✓]** 10 Ekim'de Firebase Console'da kendi gözümle doğrulandı
- **[Console]** Console'da henüz doğrulanmadı

Hedef şema taslağı (`docs/esma-gorevleri-2026-10-08.md`) bu not yazılırken
elimde değildi.

---

## 1. Hacimler: belge ne diyor, kaynak ne diyor

| Veri grubu    | Görev belgesi | Bulunan                                                        | Dayanak            |
| ------------- | ------------- | -------------------------------------------------------------- | ------------------ |
| Araç kataloğu | 40            | **40**; 40 belge kimliğinin tamamı statik dosyadan türetilenle aynı. Togg T10X V1 Standart'ın 5 alanı birebir aynı | [Console ✓] |
| Tarifeler     | 3             | **3** (`oncharge`, `trugo`, `zes`). `zes`'in bütün alanları betikteki değerlerle aynı. Console'dan eklenen yok | [Console ✓] |
| İl / ilçe     | 81 / 973      | 81 / 973, Türkçe alfabe sırası doğru. `provinceStations`'ta da 81 il belgesi var | [sayıldı], [Console ✓] |
| İstasyon      | ~12.800       | **14.377** (17 Eylül, `meta/provinceStationCounts` ile üretimde doğrulanmış). Bugünkü toplam dışa aktarmayla yeniden ölçülecek | [kararlar] |
| İstanbul      | ~2.700        | **3.316** (5 parça: 4 × 800 + 116); `meta`'da `all: 3316`, `public: 2391` | [Console ✓] |

**"~12.800" nereden geliyor:** 7 Eylül'de 12.824 sayılmış. 8 Eylül'deki
özyinelemeli tarama sonrası 15.098 olmuş (14.377 TomTom + 721 Google). 15
Eylül'de 721 Google kaydı silinmiş. İstanbul 8 Eylül'den beri yeniden
taranmamış (`fetchedAt` 8 Eylül) **[Console ✓]**. 17 Eylül'de
`meta/provinceStationCounts` yazılırken üretimde 81 il / **14.377** istasyon
doğrulanmış; bu, 15.098 − 721 Google kaydına birebir eşit **[kararlar]**
("Track A teslim"). Bugünkü kesin sayı dışa aktarmadan çıkacak.

**"İstanbul ~2.700" nereden geliyor:** `scripts/provinceStore.ts`'in başındaki
yorumdan (parçalama yazılırkenki sayı). Kod yorumu eskimiş **[kod]**. Gerçek
sayı 3.316 **[Console ✓]**.

**İstanbul'da 3.334 → 3.316 (−18) farkı:** Kayıtlara göre İstanbul'un 3'ü
Google kaydıydı (3.334 − 3.331 TomTom), bunlar 15 Eylül'de silindi. Kalan 15
için Mirza'nın cevabı (sözlü, 16 Ekim): "aynı olanlar silindi, düzeltilmiş
olabilir". Yani yakın-kopya temizliği. Belgedeki `dedupedAt` alanının
taramadan 2 dakika sonrasını göstermesi bununla uyumlu. Kesin sayım
yapılmadı; dışa aktarmada yinelenen kayıt kontrolü bunu teyit edecek.

---

## 2. Alan sözlüğü

### 2.1 Gerçek veri (referans)

**`provinceStations/{il}`**, belge kimliği Türkçe il adıdır ("İstanbul"). **[kod]**

| Alan                                                     | Tip             | Not                                                              |
| -------------------------------------------------------- | --------------- | ---------------------------------------------------------------- |
| `province`                                               | string          | Belge kimliğiyle aynı                                            |
| `stations`                                               | Station[]       | **Yalnız küçük illerde** (≤ 800 istasyon)                        |
| `partCount`                                              | number          | **Yalnız büyük illerde**; o zaman `stations` yok                 |
| `fetchedAt`, `filteredAt`, `dedupedAt`, `accessTaggedAt` | Firestore Timestamp | Bakım betiklerinin işaretleri. İstanbul'da dördü de 8 Eylül **[Console ✓]**. `googleEnrichedAt` İstanbul'da **yok** |

İstanbul: `partCount: 5`, `stations` alanı yok, `parts` alt koleksiyonu var.
Bartın: `stations` dizisi belgenin içinde **[Console ✓]**. İki biçim de
gerçek veride bulunuyor.

**`provinceStations/{il}/parts/{n}`**: `n` = `"0"` … `partCount-1`, her biri
`stations: Station[]` (≤ 800). İstanbul'da 0–3 parçaları tam 800'er (son
indeks 799), 4. parça 116 kayıt **[Console ✓]**. Ankara ve Antalya'nın parça
sayıları **[Console]**.

**Station** (dizi elemanı, ayrı belge değil). Kaynak: `src/types/station.ts` **[kod]**

| Alan             | Tip                                  | Not                                                                 |
| ---------------- | ------------------------------------ | ------------------------------------------------------------------- |
| `id`             | string                               | Bizim kimliğimiz: `"tomtom:…"`, `"ocm:…"`. Puanlar buna bağlı       |
| `source`         | `'tomtom' \| 'ocm' \| 'google'`      | `google` politika gereği dışlanır                                   |
| `sourceId`       | string                               | Sağlayıcının ham kimliği                                            |
| `attribution?`   | `{provider, providerUrl, license}`   | OCM kayıtlarında; eski kayıtlarda yok                               |
| `name`           | string                               | Ad yoksa betik "Şarj istasyonu" yazıyor                             |
| `coords`         | `{latitude, longitude}`              |                                                                     |
| `connectors`     | `{type, powerKw \| null, count}[]`   | `type`: 5 soket ya da `other`                                       |
| `connectorCount` | number                               |                                                                     |
| `maxPowerKw`     | number \| null                       |                                                                     |
| `currentType`    | `'ac' \| 'dc' \| 'unknown'`          |                                                                     |
| `operator`       | string \| null                       | ~%30 null **[kararlar]**; 115 farklı değer                          |
| `price`          | string \| null                       | TomTom'da hep null. Gerçek fiyat tarifeden türetiliyor              |
| `access?`        | `'public' \| 'restricted' \| 'unknown'` | EPDK eşleştirmesi; alan yoksa `unknown` sayılır                  |
| `address`, `town`, `province` | string \| null          | `province` alanı belge iliyle farklı olabilir (aşağıya bakın)       |
| `availability`   | string                               | Saklanan değer anlamsız, canlı sorguyla doluyor                     |
| `availabilityId` | string \| null                       |                                                                     |

**`meta/provinceStationCounts`**: il başına iki sayı, `{ all, public }`
**[Console ✓]**. İstanbul için `all` (3.316), parçalardaki gerçek kayıt
sayısıyla **birebir aynı** **[Console ✓]**. `public` (2.391) `restricted`
olanları dışarıda bırakıyor; 925 fark bu yüzden. Google kayıtları ikisinde de
sayılmıyor **[kararlar]**. Bu belge G-2 kontrolünde hazır bir karşılaştırma
ölçüsü.

**`vehicleCatalog/{slug}`**, kimlik marka+modelden türetiliyor
(`"byd-atto-3"`). Alanlar: `make`, `model`, `batteryCapacityKwh`,
`maxChargePowerKw`, `connectorTypes`. **Başka alan yok**: ne tarih, ne kaynak,
ne doğrulama notu **[Console ✓]**.

**`operatorPrices/{id}`**: `operator`, `aliases[]`, `acPricePerKwh`,
`dcPricePerKwh`, `hpcPricePerKwh` (number \| null), `currency` (`"TRY"`),
`sourceUrl`, `checkedAt` **[Console ✓]**. Dikkat: `checkedAt` bir **metin**
(`"2026-09-07"`). İl belgelerindeki tarihler ise Firestore Timestamp. Aynı
veri tabanında tarih iki farklı tipte tutuluyor.

**İl/ilçe (`src/data/turkeyProvinces.ts`, statik)**: `name`, `coords`,
`boundingBox`, `districts[]` **[kod]**.

### 2.2 Kullanıcı verisi (bizde sentetik olacak, şekli buradan)

| Yol                                    | Alanlar                                                                                     | Kural özeti                                              |
| -------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `users/{uid}`                          | `email`, `displayName` ≤80, `preferredSort` (distance/price/power), `defaultVehicleId`, `createdAt`, `updatedAt` | Yalnız sahibi okur/yazar; misafir yazamaz; liste kapalı  |
| `users/{uid}/vehicles/{otoId}`         | `ownerId`, `make` ≤60, `model` ≤60, `batteryCapacityKwh` 5–250, `maxChargePowerKw` 1–400, `connectorTypes` 1–5, zamanlar | Yalnız sahibi; misafir yazamaz                           |
| `users/{uid}/blockedUsers/{engellenenUid}` | `blockedUserId`, `createdAt`                                                            | Sahibi yazar, **misafir de yazabilir**                   |
| `stations/{stationId}/ratings/{uid}`   | `stationId`, `userId`, `score` (tam sayı 1–5), `comment` ≤500 \| null, `authorName` ≤80 \| null, `updatedAt` | Herkes (giriş yapmış) okur; misafir yazamaz              |
| `contentReports/{otoId}`               | `reporterId`, `reportedUserId`, `stationId` ≤300, `ratingId` (= `reportedUserId`), `reason` (yalnız `inappropriate`), `status` (`open`), `createdAt` | **Misafir de oluşturabilir**; güncellenemez              |

Dayanak: `firestore.rules`, `src/types/*.ts`, `src/services/users.ts` **[kod]**.

---

## 3. Gözlem notu: şaşırtanlar ve belgeyle uyuşmayanlar

**G1. Google kayıtları üretimde zaten yok.** 15 Eylül'de `remove-google-stations
--apply` ile 721 kayıt silinmiş, sonra 0 kaldığı doğrulanmış **[kararlar]**.
"Atlanan Google kayıtları" raporu büyük ihtimalle **0** çıkacak. Filtre yine
de yükleyicide kalacak; 0'ı 0 olarak raporlayacağım.

**G2. Belgede geçmeyen ikinci bir dışlama var: `access: 'restricted'`.**
İstanbul'da 3.316 istasyonun 925'i (%28) `restricted`. Bunlar uygulamada
varsayılan olarak gizli **[Console ✓]**. Bu bir politika silmesi değil, bir
görünüm süzgeci. Bu yüzden "il başına istasyon sayısı" iki farklı anlama
gelebiliyor. `meta/provinceStationCounts` ikisini de ayrı tutuyor (`all` ve
`public`). G-2 karşılaştırması `all` ile yapılmalı, `public` ile
karşılaştırılırsa her ilde fark çıkar.

**G3. Parçalı okuma sessizce eksik dönebiliyor.** `provinceStore.readProvince`
**[kod]**:

- Belgede `stations` dizisi varsa `partCount`'a hiç bakmıyor. İkisi birden
  varsa parçalar yok sayılır.
- `partCount` yoksa ya da 0 ise **boş liste döndürüyor, hata vermiyor**.
  Belgedeki YANLIŞ örneğinin ta kendisi.
- Eksik bir parça (`parts/2` yok) sessizce atlanıyor.
- `writeProvince` önce eski parçaları siliyor, sonra yeniden yazıyor. Bu iki
  adım atomik değil. Bir tarama sırasında alınan dışa aktarma yarım veri
  görebilir.

Dışa aktarma betiği bu dört durumu **hata olarak** raporlamalı.

**G4. Kopuk bağların somut kaynakları var.** `stations/{id}` üst belgesi hiç
yok. Puanlar istasyona yalnızca `stationId` metniyle bağlı **[kod]**. Bağ üç
yoldan kopuyor:

1. Yakın-kopya birleştirmesi (`mergeNearDuplicates`) ilk görülen kaydın
   kimliğini tutuyor, elenenin kimliği yok oluyor **[kod]**.
2. Google silmesi, Google istasyonlarına verilmiş puanları sahipsiz bıraktı.
3. `--force` yeniden tarama TomTom kimliklerini değiştirebilir.

**G5. Misafir yazabiliyor ve bu bilinçli.** `firestore.rules`'ta
`blockedUsers` ve `contentReports` için `!isGuest()` yok.
`deleteGuestUserData` de misafirin engel ve şikâyet oluşturabildiğini
açıkça yazıyor **[kod]**. Bu, G-7'deki "misafir yazamaz" kuralıyla çelişiyor.

**G6. Hesap silme yalnız kişinin kendi verisini siliyor.** `deleteUserData`
**[kod]** profil, araçlar, engel listesi, puanlar (collection-group) ve
**gönderdiği** şikâyetleri siliyor. Kalanlar:

- Başkalarının bu kişiyi engellediği kayıtlar (`users/{başkası}/blockedUsers/{silinen}`)
- Bu kişi hakkındaki şikâyetler (`reportedUserId` = silinen)

G-6 başkasının verisine dokunmayı yasakladığı için bunlar bizde de kalacak,
yumuşak ve kopuk referanslar olarak. Sayılıp raporlanmalı.

Ayrıca: silme işlemi Auth ile Firestore arasında atomik değil. Yarım silinen
hesapta `ensureUserProfile` profili varsayılanlarla yeniden oluşturuyor
**[kararlar]**. Bizde Auth olmadığı için bu sorun doğmaz; Firestore'dan bir
fark olarak T-6'ya girer.

**G7. Araç verisinde net/brüt ayrımı, tüketim ve kaynak yok.** Katalogda da
kullanıcı aracında da tek bir `batteryCapacityKwh` alanı var; brüt mü net mi
yazılmamış. Tüketim alanı hiç yok. Katalog belgelerinde değerin nereden ve ne
zaman alındığını gösteren bir alan da yok **[Console ✓]**. G-11'deki rota
takibi bugünkü veriyle hesaplanamaz: yeni alanlar şart. Görevin 2. kısmı
(kaynaklı araç verisi) mevcut kataloğu **kaynak sayamaz**; değerler yeniden,
kaynağıyla toplanmalı.

**G8. Marka+model eşleşme anahtarı metin ve tutarsız olabilir.** Katalogda
"Mini", görev belgesinde "MINI". Kullanıcı aracı serbest metin (`make` ≤60).
Eşleştirmede büyük/küçük harf ve Türkçe karakter (I/İ) normalize edilmeli.
Normalize edilmemiş eşleşme sayısı da ayrıca raporlanmalı.

**G9. İlçe adı tek başına anahtar olamaz.** 51 ilde "Merkez" ilçesi var. 25
ilçe adı birden fazla ilde geçiyor (Yenişehir üç ilde) **[sayıldı]**. Anahtar
**(il, ilçe)** olmalı.

**G10. İstasyonun `province` alanı belge iliyle aynı olmayabilir.** İl ataması
`provinceForPoint` ile yapılıyor (koordinat + il merkezine uzaklık).
`province` alanı ise TomTom'dan geliyor. Dedup öncesi 11.347 kayıtta fark
varmış **[kararlar]**. Bugünkü durum **[Console]**. Hangisi "doğru il"
sayılacak, şemada karar gerekiyor. Öneri: belge ili esas, alan ayrı bir
sütunda tutulup farklar raporlanır.

**G11. Tarifenin kontrol tarihi arayüzde gösterilmiyor.** 7 Ekim kaydı
böyle diyor **[kararlar]**. Bu, eski "`checkedAt` kullanıcıya gösteriliyor"
kaydıyla çelişiyor. Bizim arayüzde gösterilecek (G-15). Ayrıca Charge Mahal ve
Eşarj gibi görünür operatörlerin tarifesi yok.

**G12. "Varış bataryası hesabı" kodda yok.** Görev belgesi "bugün
eroute.tr'deki Canlı Takip ve varış bataryası hesabı"ndan bahsediyor. 21 Eylül
kaydı ise "kod tabanında hiçbir menzil/şarj hesabı yok" diyor **[kararlar]**.
Mirza'nın cevabı (sözlü, 16 Ekim): "arabaların özellik verilerinin toplanması
lazım". Yani hesap için önce araç verisi gerekiyor. G7 ile birlikte, görevin
2. kısmının (kaynaklı araç verisi) G-11'den önce gelmesi zorunlu.

**G13. `authorName` gerçek görünen adı puan belgesine kopyalıyor.** Dışa
aktarma `ratings`'e hiç dokunmamalı. Sentetik veride ad üretici ayrı olmalı.

**G14. Firestore Rules emülatörü kurulu değil.** `firebase.json` yalnız
`rules` + `indexes` içeriyor **[kod]**. Mevcut kuralları biz test edemiyoruz;
G-7 yetki testleri bizim sorgu katmanımız üzerinde yazılacak.

---

## 4. Mirza'ya sorular (KT-2 öncesi)

**Cevap durumu (16 Ekim, Mirza, sözlü):**

| #   | Konu                 | Cevap                                                                                   |
| --- | -------------------- | --------------------------------------------------------------------------------------- |
| 1   | İstasyon sayısı      | **Bugünkü sayı neyse o.** Belgedeki ~12.800 / ~2.700 hedef değil; dışa aktarmanın ölçtüğü sayı esas |
| 2   | `restricted`         | **İçe alınsın, `access` alanıyla işaretlensin** (silinmesin)                            |
| 3   | Misafir yazması      | **Misafir engelleme ve şikâyet yazamaz.** Bizim veri tabanında kural bu (G-7). Uygulamanın bugünkü `firestore.rules`'ı buna izin veriyor; o fark T-6'ya not edilecek, uygulamaya dokunulmuyor |
| 4   | Kopuk bağ istatistiği | **Evet**: `stationId → puan sayısı` toplu sayımı verilecek (uid ve yorum olmadan)     |
| 5   | İstanbul −15         | **Aynı olanlar silindi** (yakın-kopya temizliği), "düzeltilmiş olabilir"                |
| 6   | Varış bataryası      | **Önce araçların özellik verisi toplanmalı** (hesap henüz yok, G12)                     |
| 7   | Hedef şema taslağı   | Mirza repoya yükleyecek                                                                 |

Sorular:

1. **İstasyon sayısı:** Görev belgesindeki "~12.800" ve "İstanbul ~2.700"
   eski sayılar (İstanbul bugün 3.316). Belgedeki hedef sayıları
   güncelleyelim mi, yoksa "bugünkü sayı neyse o" mu diyelim?
2. **`restricted`:** İçe alıp `access` alanıyla işaretleyelim mi (önerim bu),
   yoksa hiç almayalım mı?
3. **Misafir yazması (G5):** Kural mı doğru, görev belgesi mi? Bizim veri
   tabanında hangisini uygulayalım?
4. **Kopuk bağ istatistiği:** Gerçek puanlar bize gelmeyecek. Ama bir toplu
   sayım verilebilir mi: `stationId → puan sayısı`, uid ve yorum olmadan
   (G-28'deki marka/model sayımı gibi)? Böylece gerçek kopuk bağ oranı
   ölçülür, kişisel veri sızmaz.
5. **İstanbul −15 (1. bölüm):** 8 Eylül'deki 3.331 TomTom kaydı neden
   3.316'ya indi? Yakın-kopya temizliği mi?
6. **eroute.tr (G12):** Varış bataryası hesabı nerede, hangi tüketim
   varsayımını kullanıyor?
7. **Hedef şema taslağı:** `docs/esma-gorevleri-2026-10-08.md` repoda yok.
   Paylaşır mısın?

---

## 5. Dışa aktarma betiği için çıkarımlar (KT-5'e not)

- `provinceStore.readProvince` yeniden kullanılabilir, salt-okurdur.
  `writeProvince` **içe aktarılmamalı**; bir test bunu korumalı.
- Kapsam: `provinceStations` (+ `parts`), `meta/provinceStationCounts`,
  `vehicleCatalog`, `operatorPrices`. **`users`, `ratings`,
  `contentReports`, `blockedUsers` asla.**
- Her il için ilk denetim: okunan kayıt sayısı = `meta/provinceStationCounts`
  → `all` mı? İstanbul'da bu eşitlik elle doğrulandı (3.316 = 3.316); betik
  aynı kontrolü 81 il için yapmalı.
- Her il için kaydedilecekler:
  - belge biçimi (inline / parçalı)
  - `partCount` ve bulunan parça sayısı
  - kaynak dağılımı (tomtom/ocm/google)
  - `access` dağılımı
  - `province` alanı ≠ belge ili olan kayıt sayısı
  - yinelenen `id` sayısı
- Çıktı repo dışına, `.gitignore`'daki bir klasöre yazılmalı. Çıktının yanına
  dışa aktarma zamanı ve kayıt sayıları da eklenmeli, böylece "ölçtüm" ile
  "hesapladım" ayrımı baştan kurulmuş olur.
