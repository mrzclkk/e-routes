# Esma — Veri tabanı görev listesi (2026-10-08)

**Esma'ya verilecek görevlerin güncel listesi bu belgedir.** Arka plan, ileride Firebase'ten çıkış planı (F görevleri), sahiplik
tablosu ve ayrıntılı hedef şema için: [`esma-gorevleri-2026-10-08.md`](esma-gorevleri-2026-10-08.md). İki belge çelişirse **bu belge geçerli.**

> **Esma'ya verilecek resmî görev tanımı PDF'tir:** [`ERoute_Esma_Gorev_Veri_Tabani.pdf`](ERoute_Esma_Gorev_Veri_Tabani.pdf) (problem, veri grupları ve tuzakları, gereksinimler G-1…G-28, kabul kriterleri, teslimler T-1…T-7, kilometre taşları KT-1…KT-9, kurallar, değerlendirme). Bu liste teknik ayrıntıdır: **KT-1** = V1, **KT-2** = V2, **KT-3** = V3+V4, **KT-4** = V12 (ilk dilim), **KT-5** = V5, **KT-6** = V6–V8, **KT-7** = V9–V10, **KT-8** = V12 (kalan dilimler), **KT-9** = V11.

> **Terim düzeltmesi (Mirza, 2026-10-08):** "Şarj takibi" = aracın **rota üzerinde giderken takibi** (tahmini kalan şarj, varışta yüzde, güvenli rezerv, şarj molası önerisi, sonraki durağa kalan mesafe — eroute.tr'deki "Canlı Takip" ve varış bataryası hesabı). **Şarj seansı geçmişi (ne kadar şarj ettin, ne ödedin) bu işin parçası değildir.** Araç özellikleri verisi tam bunun için istenir: net batarya, tüketim, şarj gücü ve şarj eğrisi.

## Amaç

Esma, **bugün bizde olan verilerle** bir veri tabanı kurar ve çalışan, **kullanıcı dostu** bir arayüzle gösterir.

- **Firebase'te kalıyoruz.** Bu veri tabanı uygulamaya **bağlanmaz**, Firebase'in yerini almaz, Firebase'e **yazmaz**.
- Ama atılacak bir oyuncak da değil: şeması, ileride kendi veri tabanımıza geçerken ilk taslak olabilecek kalitede kurulur
  (sürümlü şema dosyaları, kısıtlar, testler).
- Karar (Mirza, 2026-10-08): arayüz Firebase'e benzemek zorunda değil, **kullanıcı dostu** olmalı. Veri yapısı Firebase'e benzer
  (koleksiyon/belge adları, filtre/sıralama); bunun dışında serbest.
- **Gerçek kullanıcı verisi hiçbir koşulda veri tabanına girmez** (KVKK). Kullanıcıların ürettiği her şey sentetiktir.
- **Araç özellik verisini de Esma bulur** (Mirza, 2026-10-08; **V12**): rota üzerinde takip bu veriye dayanır.

## Esma'ya verilecek dört iş (Mirza, 2026-10-08)

| # | İş                                                                 | Hangi görevler                                         |
| - | ------------------------------------------------------------------ | ------------------------------------------------------ |
| 1 | **Firebase'e benzer, kullanıcı dostu** bir veri tabanı oluşturmak   | V1–V3 (şema, kurulum), V8–V11 (test, sorgu katmanı, arayüz, teslim) |
| 2 | **Araç verilerini bulup** veri tabanına kaydetmek                   | **V12** (araştırma), V7 (alanlar)                      |
| 3 | Veri tabanında **bugün kullandığımız verilerin** bulunması          | V4 (katalog, tarife, il/ilçe), V5 (istasyonlar), V6 (sentetik kullanıcı verisi) |
| 4 | Bu verilerle **rota üzerinde takibi** göstermek                     | V7 (araç alanları, örnek rotalar), V9 (hesap), V10 (ekran) |

## 1. İçine girecek veriler

| Veri (bugünkü Firestore karşılığı)                          | Hacim                          | Demoda       | Kaynak                                                                 | Dikkat                                                                                              |
| ----------------------------------------------------------- | ------------------------------ | ------------ | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Araç kataloğu `vehicleCatalog`                              | 40 model                       | **Gerçek**   | `src/data/vehicleCatalog.ts`; G4 bitince CSV'den                       | Alanlar: `make`, `model`, `batteryCapacityKwh`, `maxChargePowerKw` (DC), `connectorTypes`. Değerler henüz doğrulanmamış |
| Operatör tarifeleri `operatorPrices`                        | 3 operatör                     | **Gerçek**   | `scripts/seedOperatorPrices.ts` (veri dosyanın içinde)                 | `aliases` (yazım varyantları), AC/DC/HPC fiyatı (boş olabilir), `currency`, `sourceUrl`, `checkedAt` |
| İl ve ilçeler                                               | 81 il, 973 ilçe                | **Gerçek**   | `src/data/turkeyProvinces.ts`                                          | İl merkezi koordinatı + sınır kutusu. Uygulamada Firestore'da değil, kodda gömülü                   |
| İstasyonlar `provinceStations/{il}` (+ `parts/{n}`)         | ~12.800 istasyon, 81 il        | **Gerçek**   | Esma export betiğini yazar, **Mirza çalıştırır** (V5)                  | Tuzaklar V5'te: parçaları birleştir, Google kaynaklılar atlanır, kimlikler uzun, TomTom atfı korunur |
| İl balonu sayıları `meta/provinceStationCounts`             | 81 satır                       | **Hesaplanır** | İstasyonlardan; Firestore'daki ile karşılaştır (doğrulama)           | Alanlar: il → `all`, `public`                                                                       |
| Profil `users/{uid}`                                        | —                              | Sentetik     | Esma'nın üreteci                                                       | `email`, `displayName`, `preferredSort` (`distance`\|`price`\|`power`), `defaultVehicleId`          |
| Araçlar `users/{uid}/vehicles/{id}`                         | —                              | Sentetik     | "                                                                      | Bugünkü 8 alan. Doğrulama: uygulamadaki `validateVehicle` (`src/types/vehicle.ts`)                  |
| Engeller `users/{uid}/blockedUsers/{id}`                    | —                              | Sentetik     | "                                                                      | `blockedUserId`, zaman                                                                              |
| Puan/yorum `stations/{id}/ratings/{uid}`                    | —                              | Sentetik     | "                                                                      | `score` tam sayı 1–5, `comment` ≤ 500, `authorName`. Kişi başı istasyon başına tek kayıt. Yorumlar `src/utils/contentModeration` filtresinden geçmeli |
| Şikâyetler `contentReports/{id}`                            | —                              | Sentetik     | "                                                                      | `reporterId`, `reportedUserId`, `stationId`, `ratingId` (= `reportedUserId`), `reason: 'inappropriate'`, `status: 'open'` |
| **Yeni:** araç özellik alanları + örnek rotalar               | 3–5 rota                       | Yeni, "yeni" diye işaretli | Alan listesi G3; rotaları Mirza verir | Bugün yok; rota üzerinde takip bunlara dayanır. Boş alan = "bilinmiyor", tahmin yok |

Sentetik veri ilkeleri: uydurma adlar ("Örnek Kullanıcı 3"), `example.com` e-postaları, **tekrarlanabilir** üretim (aynı tohum, aynı
veri), ekranda her kayıt "örnek veri" diye işaretli. Gerçek veriden hiçbir şey kopyalanmaz, "biraz değiştirilmiş" gerçek veri de yok.

## 2. Görev sırası

| #       | Görev                                                         | Boyut   | Bağımlılık                               |
| ------- | ------------------------------------------------------------- | ------- | ---------------------------------------- |
| **V1**  | Hazırlık + veri envanteri (alan sözlüğü, gerçek sayılar)      | Küçük   | —                                        |
| **V2**  | Şema tasarımı (tablolar, anahtarlar, kısıtlar, indeksler)     | Orta    | V1                                       |
| **V3**  | Kurulum: boş veri tabanı + sürümlü şema dosyaları + tek komut | Küçük   | **V2 onayı**                             |
| **V4**  | Referans verisini yükle (katalog, tarife, il/ilçe)            | Küçük   | V3                                       |
| **V5**  | İstasyon verisini yükle + veri kalite raporu                  | Büyük   | V3 + Mirza'nın export çalıştırması       |
| **V6**  | Sentetik kullanıcı verisi (profil, araç, engel, puan, şikâyet)| Orta    | V3                                       |
| **V7**  | Yeni veri: araç özellik alanları + örnek rotalar              | Orta    | V6 (+ G3 spec'i hazırsa ona göre)        |
| **V8**  | Doğrulama testleri (bütünlük, kısıt, yetki, tekrar yükleme)   | Orta    | V4–V7                                    |
| **V9**  | Sorgu katmanı (sunucu): okuma, yazma, toplama, silme, yetki   | Orta+   | V8 ile iç içe                            |
| **V10** | Kullanıcı dostu arayüz                                        | Büyük   | V9                                       |
| **V11** | Teslim: README, gösterim, Firestore ile karşılaştırma notu    | Küçük   | V10                                      |
| **V12** | **Araç özellik verisini bul ve doğrula** (dilimlerle, CSV)    | Büyük   | V2 (alanlar belli olsun); **paralel**    |

Paralel yürüyenler: **V12** (araç verisini bulmak; ilk dilim bitince V4/V7'nin kaynağı CSV olur), **G3** araç alanları spec'i,
**G2** mimari önerisi (V11'in karşılaştırma notu ona girdi olur). Gün sayısı yazmadım; V1–V2'den sonra ikiniz gerçekçi bir takvim çıkarın.

## 3. Görevler

### V1 — Hazırlık ve veri envanteri

- `npm install`, `.env` (anahtarları Mirza ayrı kanaldan verir; commit'lenmez), `npm run typecheck && npm run lint && npm run format:check && npm test` yeşil mi?
- Okuma: `CLAUDE.md`, `kararlar.md` → "Faz 2 (servis)", "Firestore referans koleksiyonları", "DB öncelikli istasyon verisi"; `firestore.rules`;
  `src/types/{station,vehicle,rating,user}.ts`; `src/services/{vehicles,ratings,contentSafety,stationRepository,provinceStationsCache}.ts`.
- Firebase Console'a **görüntüleyici** erişimle her koleksiyonun gerçek sayısını ve birkaç örnek belgenin **alan şeklini** yaz
  (kullanıcı kaynaklı belgelerin içeriğini kopyalama; yalnız alan adı ve tip).
- Çıktı: **alan sözlüğü** — her alan için tip, boş olabilir mi, sınır, örnek (gerçek veriden değil, uydurma örnek). Yeni dosya `docs/veri-modeli.md`.
- Bu belgedeki §1 tablosunu doğrula; yanlış çıkan varsa düzelt.

**Bitti:** alan sözlüğü Mirza tarafından okundu; Esma, "araç eklenince hangi belge yazılıyor, istasyon uygulamaya hangi yoldan geliyor" sorularını
ağzıyla anlatabiliyor.

### V2 — Şema tasarımı

Çıktı: `docs/veri-modeli.md` içinde şema bölümü + şema dosyası (DDL) + ilişki diyagramı (`mermaid`). **Kod yok.** Mirza onaylamadan V3'e geçilmez.
Esma aşağıdaki kararları gerekçesiyle verir (başlangıç önerisi parantezde; hedef şema taslağı için `esma-gorevleri-2026-10-08.md` → Ek):

1. **Motor.** (Öneri: bir SQL motoru; yerelde kurulumsuz çalışan SQLite, ama tür ve kısıt seçimleri **PostgreSQL'e taşınabilir** olsun.)
2. **Koleksiyon → tablo eşlemesi** ve adlandırma (Firebase'e benzer, okunur).
3. **Kimlikler.** İstasyon kimliği olduğu gibi **metin anahtar** (kurallar 300 karaktere kadar izin veriyor, özel karakter içerebilir — gerçek veride doğrula; "temizlenip kısaltılmaz").
4. **Zaman.** Uygulamanın kuralı: sayı (epoch ms), `toMillis` (`src/services/timestamps.ts`). Aynı kalsın mı, ISO metin mi? Gerekçe yaz.
5. **Diziler/iç içe nesneler.** `Station.connectors` (liste) ayrı tablo mu, JSON mu? Süzme ("CCS2 ve ≥ 100 kW") hızını ve sorgu karmaşıklığını nasıl etkiliyor? Aracın `connectorTypes` listesi için de aynı soru.
6. **Yumuşak referans.** Puan ve şikâyet `stationId` metniyle istasyona bağlı; istasyon tarama yenilenince kaybolabilir → bunlar için yabancı anahtar **konmaz**, yetim kayıtlar V5'in kalite raporunda sayılır.
7. **Kişisel veri işaretlemesi.** Hangi kolonlar kişisel (e-posta, görünen ad, yazar adı, yorum, kullanıcı kimliği)? **Hesap silme** şemanın içinde: kullanıcı silinince araçları, engelleri, puan/yorumları ve gönderdiği şikâyetler tek işlemle gider (bugün `deleteUserData` bunu koleksiyon koleksiyon sayarak yapıyor).
8. **Kısıtlar** veri tabanında: puan 1–5 tam sayı, yorum ≤ 500, araç sınırları (`VEHICLE_LIMITS`), enum alanlar (`preferredSort`, `reason`, `status`), kişi başı istasyon başına tek puan.
9. **İndeksler.** İstasyon aramaları: il, ilçe, AC/DC, güç, operatör, soket, koordinat (kutu sorgusu). 12.800 satırda neye gerçekten ihtiyaç var, ölçerek karar ver.

**Bitti:** şema onaylandı; "Firestore'dan farkları" listesi yazılı (ör. alt koleksiyon yerine tablo, 1 MiB `parts` bölmesi yok).

### V3 — Kurulum

- Veri tabanı **yerelde, tek komutla** kurulur ve sıfırlanır; şema **sürümlü dosyalarla** (geri alınabilir) uygulanır, elle SQL yapıştırmayla değil.
- **Nerede durur:** ana uygulama deposunun **dışında** ayrı klasör/depo önerilir — bu depoda `tsconfig` tüm `.ts` dosyalarını kapsıyor, ESLint/Prettier ve `npm test` her şeye bakıyor (demo kodu dört kapıyı etkiler). Depo içinde kalacaksa dört kapıdan temiz geçmeli.
- Yalnızca `127.0.0.1`'e bağlanır (kimlik demoda sahte olacak, ağa açılmaz).

**Bitti:** temiz bir bilgisayarda README'deki tek komutla boş şema açılıyor; sıfırlama komutu çalışıyor.

### V4 — Referans verisini yükle

Katalog (40), tarifeler (3), il ve ilçeler (81 / 973). **Tekrar çalıştırılabilir** yükleyici (ikinci çalıştırma kopya üretmez). Katalog kaynağı değişince
(G4'ün CSV'si) aynı yükleyici onu okur. Sayılar kaynakla birebir tutmalı (testle).

**Bitti:** sayılar tutuyor; yükleyici iki kez çalıştırılınca sonuç aynı.

### V5 — İstasyon verisini yükle ve veri kalite raporu

1. **Dışa aktarma betiğini Esma yazar, Mirza çalıştırır.** Esma'ya Admin anahtarı verilmez (`esma-gorevleri-2026-10-08.md` §3 kural 3). Betik salt-okunur, tek çıktı dosyası üretir;
   hazır okuma mantığı `scripts/provinceStore.ts` → `readProvince` (satır içi/parçalı il belgelerini birleştirir). Çıktı yerelde kalır, **repoya girmez, paylaşılmaz** (TomTom saklama şartları, `kararlar.md` S7).
2. **İçe aktarıcı** (tekrar çalıştırılabilir). Tuzaklar:
   - **Büyük iller parçalı** (`parts/{n}`); birleştirilmeden okunursa istasyonların büyük kısmı kaybolur.
   - **`source: 'google'` olan eski kayıtlar atlanır** (politika gereği yayın veri yolundan çıkarılıyor, `kararlar.md`). Kaç tane atlandığı raporlanır.
   - **Kimlikler uzun/özel karakterli**; V2'deki karara göre aynen korunur.
   - **Atıf alanı (`attribution`: sağlayıcı, bağlantı, lisans) korunur** ve arayüzde istasyon verisinin yanında görünür (TomTom/OCM atfı).
   - Alanlar boş olabilir (`maxPowerKw`, `operator`, `address`, `province`…): boş = `null`, uydurma değer yok.
3. **Veri kalite raporu** (Mirza için gerçekten değerli çıktı): il başına sayı ve `meta/provinceStationCounts` ile fark; yinelenen kimlik; Türkiye sınırı dışında koordinat;
   soketsiz istasyon; operatörü bilinmeyen oranı (beklenen ~%30); ili boş olan; aynı yerde şüpheli kopyalar; yetim puan/şikâyet (V6'dan sonra).
4. **Hız ölçümü:** "bir ilde DC ve ≥ 100 kW", "Türkiye genelinde operatöre göre sayı", "bir koordinat kutusundaki istasyonlar" — süreleri README'ye yaz.

**Bitti:** il sayıları Firestore'daki `provinceStationCounts` ile açıklanabilir farkla tutuyor; kalite raporu Mirza'ya teslim edildi; hız ölçümleri yazılı.

### V6 — Sentetik kullanıcı verisi

Bugünkü yapıyla aynı alanlar; öneri hacim: ~20 kullanıcı (2 misafir), ~25 araç, ~150 puan/yorum, ~10 engel, ~8 şikâyet — Esma ayarlar.
Üretim **tekrarlanabilir** (tohumlu). Kurallar:

- Araçlar katalogdan ve `validateVehicle`'dan geçer; puanlar gerçek istasyon kimliklerine bağlanır (V5'ten sonra); yorumlar içerik filtresinden geçer.
- Şikâyetlerde `ratingId == reportedUserId` kuralı korunur; kullanıcı kendini şikâyet edemez.
- Çeşitlilik: yorumsuz puan, uzun yorum, aracı olmayan kullanıcı, birden fazla aracı olan kullanıcı, engellenmiş kullanıcının yorumu — arayüzün uç durumları görebilmesi için.

**Bitti:** üreteç iki kez çalışınca aynı veriyi veriyor; tüm kayıtlar şema kısıtlarından ve uygulamadaki doğrulamalardan geçiyor.

### V7 — Yeni veri: araç özellik alanları ve örnek rotalar

**Neden:** uygulama ileride aracın rota üzerinde giderken kalan şarjını hesaplayacak (varışta %X, şarj molası, sonraki durak). Bunun için araç verisi gerekir; bu görev o verinin şeklini ve örnek rotaları kurar. **Bugün olmayan** veri olduğu için her yerde "yeni" etiketi.

**Araç özellik alanları** (G3'ün alan listesine göre; hazır değilse `esma-gorevleri-2026-10-08.md` → G3 tablosundaki öneriyle, "taslak" diye işaretleyerek):

- **Net batarya** (kWh): şarj yüzdesi ↔ kWh dönüşümü bununla yapılır.
- **Tüketim** (kWh/100 km, WLTP karma); varsa hıza göre değerler (kaynaklı).
- **Menzil** (WLTP, km): makullük kontrolü.
- **DC azami güç** ve **AC azami güç** (yerleşik şarj cihazı).
- **Şarj eğrisi** (şarj yüzdesine göre kW) ya da en azından 10→80 % süresi: şarj molasının süresi bununla hesaplanır.
- Kaynak ve kontrol tarihi.

Hepsi opsiyoneldir; **boş alan "bilinmiyor" demektir:** o aracın rota takibi hesabı yapılamaz ve ekran bunu söyler. Katalogdaki 40 modelin çoğunda bu alanlar başta boş olacak (doldurmak G4'ün işi); demo "bazı araçlarda hesap var, bazılarında yok" durumunu göstermeli.

**Örnek rotalar:** Mirza 3–5 örnek rota verir (kodlanmış rota çizgisi, mesafe, süre); örn. Serdivan–Kadıköy (~139 km), İstanbul–İzmir. Veri tabanında "örnek rota" olarak durur; kullanıcının konumu ya da rota geçmişi **değildir** (konum hiçbir yerde saklanmaz). Rotaya yakın istasyonlar V5'teki istasyonlardan koordinat sorgusuyla bulunur.

Planın ilkeleri: kısıtlar veri tabanında (batarya, tüketim ve güç makul aralıkta; şarj eğrisi noktaları 0–100 %, artan sırada); türetilen değerler saklanmaz; **veri eksikse `null`/"veri yok" döner, tahmin üretilmez**.

**Bitti:** kısıt ihlalleri reddediliyor (testle); araç verisi eksikse takip hesabı "yapılamıyor" diyor; yeni alanlar eski biçimli araçları bozmuyor; örnek rotalar yüklü.

### V8 — Doğrulama testleri

Otomatik testler (tek komutla koşar): sayı kontrolleri; yabancı anahtar ve kısıt ihlalleri reddi; hesap silme tam siliyor (başkasının verisine dokunmuyor); yükleyiciler tekrar çalıştırılabilir; sıfırlama;
**yetki matrisi** (kendi verisi / başkasının / misafir / yönetici — `firestore.rules`'tan çıkarılan niyet; `esma-gorevleri-2026-10-08.md` G1'deki matris); sorgu sonuçlarının elle hesaplanan beklentilerle uyumu (küçük sabit veriyle).

**Bitti:** testler temiz bir kurulumda yeşil; kasıtlı bozulan bir kısıtta ilgili test kırmızıya dönüyor (testin gerçekten koruduğu gösterildi).

### V9 — Sorgu katmanı

Arayüz veri tabanına doğrudan bağlanmaz; her okuma/yazma **bir sunucu katmanından** geçer ve yetki orada denetlenir (kimlik demoda sahte: kullanıcı seçici). Gerekenler:

- Koleksiyon listeleme ve tek belge getirme; filtre, sıralama, sayfa (Firebase benzeri yetenek).
- Toplama: istasyon sayısı (il/operatör/AC-DC), ortalama puan — tek sorguda.
- **Rota üzerinde takip hesabı:** araç + başlangıç şarjı + örnek rota → varışta tahmini %, güvenli rezerv payı, rotaya X km yakın istasyonlar (koordinat sorgusu), önerilen şarj molası (süre: istasyon gücü ile aracın DC gücünün küçüğü; şarj eğrisi varsa o). **Basit ve varsayımları açık bir model:** uygulamanın gerçek algoritması değil, ileride yapılacak "Varışta %X" için bir ön deneme (`kararlar.md`: yanlış bir "yetişirsin" hiç göstermemekten kötüdür). Eğim ve sıcaklık hesaba katılmaz ve ekran bunu yazar; araç verisi eksikse "tahmin yapılamıyor" der.
- Silme: hesap silme; yönetici işlemleri (referans veri yazma).
- Yazmada doğrulama (V8 ile aynı kurallar), anlaşılır Türkçe hata mesajı (alan adı + ne yapılmalı).
- Fiyat hesabı: operatör + güç tipi → "≈ ₺/kWh" (HPC eşiği 150 kW; kural `kararlar.md` → "İstasyon fiyatı — neden operatör + tip ve neden yaklaşık"); operatör bilinmiyorsa "Bilinmiyor", tarifenin `checkedAt` tarihi görünür.

**Bitti:** V10'un ihtiyaç duyduğu her işlem çalışıyor; yetkisiz istekler anlaşılır mesajla reddediliyor.

### V10 — Kullanıcı dostu arayüz

**Kural (Mirza, 2026-10-08): Firebase Console'a benzemek zorunda değil; önemli olan kullanıcı dostu olması.**

- **Teknik olmayan biri de anlamalı:** sade Türkçe; "koleksiyon/belge" yerine "Araçlar", "İstasyonlar", "Puanlar", "Şarj kayıtları". Ham JSON yalnız isteyene açılan "ayrıntı" görünümünde.
- **Sorgu yazdırma, seçtir:** il/ilçe seç, soket işaretle, güç için kaydırıcı, operatör listesi. Yazılı sorgu sözdizimi yok.
- **Önce özet, sonra ayrıntı:** kartlar ve basit grafikler önde, tablo ve ham veri sonra.
- **Hata ve boş durum anlaşılır:** Türkçe, neyi düzelteceğini söyleyen mesaj ("Şarj yüzdesi 0–100 arası olmalı"); eksik veri "Veri yok", uydurma sayı yok.
- **Gerçek/sentetik ayrımı ekranda yazılı;** istasyon verisinin yanında kaynak atfı.
- Dar ekranda bozulmaz. Geliştirici bakışı ("ham veri", yetki denemeleri) varsa **ayrı ve ikincil**.

Ekranlar (en az bunlar; gerisi Esma'nın önerisi):

1. **Araç kataloğu:** marka/model ara, soket ve güce göre süz, bir aracın ayrıntısı.
2. **İstasyonlar:** il/ilçe, soket, güç, AC/DC, operatör ile süz; liste + kutu içi sayı; istasyon kartında fiyat (≈), puan ortalaması, atıf.
3. **Puan ve yorum:** bir istasyonun puanları; yorumu şikâyet et, kullanıcıyı engelle (engellenenin yorumu gizlenir).
4. **Rota üzerinde takip (yeni):** araç, başlangıç şarjı ve örnek rota seç; varışta tahmini %, güvenli rezerv uyarısı, önerilen şarj molası, toplam süre. Bir oynatma düğmesiyle sürüşü simüle et (kalan mesafe, sonraki durak, tahmini şarj değişir). Her tahminin yanında varsayımlar; araç verisi eksikse "tahmin yapılamıyor". Konum saklanmaz.
5. **Hesap:** kullanıcı seç, araçlarım, **hesabı sil** (neyin gideceği onaydan önce gösterilir).
6. **Veri durumu:** hangi veri gerçek, hangisi sentetik; kayıt sayıları; kalite raporu özeti.

**Bitti:** Selim ve Mirza gösterimi izledi, "kullanıcı dostu mu?" sorusuna cevap verdi (Selim arayüz sahibi olarak); yukarıdaki altı ekran çalışıyor.

### V11 — Teslim

- **README:** nasıl kurulur ve çalışır (tek komut), hangi veri gerçek/sentetik, 5 dakikalık gösteri senaryosu, bilinen sınırlar.
- **Canlı gösterim** (5–10 dk) ekibe.
- **Firestore ile karşılaştırma notu** (ölçülmüş): aynı işlem için süre; aynı işin Firestore'da kaç belge okuması tuttuğu (ör. bir ili yüklemek, katalog seçicisi); toplama, hesap silme, koordinat (rota koridoru) sorgusu;
  neyi kaybettik (yedek, ölçek, kimlik, izleme — Firebase'in yaptığı işler). Bu not `esma-gorevleri-2026-10-08.md` → G2 (mimari önerisi) için girdi olur.

**Bitti:** README'yi başka biri izleyerek demoyu açabiliyor; karşılaştırma notu Mirza tarafından okundu.

### V12 — Araç özellik verisini bul ve doğrula

**Bu görevi de Esma yapar.** Amaç: **Türkiye'de bir E-Route kullanıcısının elinde olabilecek her saf elektrikli aracın**, rota üzerinde takibin dayanacağı özelliklerini kaynaklarıyla birlikte derlemek. Bugün katalogda 40 model var ve çoğunda net batarya, tüketim, şarj eğrisi yok. Kod değil **veri araştırması**dır; hiçbir koda bağlı değildir (tabloda toplanır) ve diğer görevlerle paralel yürür. Ayrıntılı yöntem, kaynak sırası ve tuzaklar için `esma-gorevleri-2026-10-08.md` → **G4**.

**Kapsam** (Mirza, 2026-10-08)

- Türkiye'de satılmış/satılan tüm **saf elektrikli** (BEV) binek ve hafif ticari modeller, **her donanım/batarya varyantı ayrı satır**; artık satılmayan ama yollardaki (**ikinci el**) modeller dahil.
- **PHEV, menzil uzatıcılı (REEV) ve diğer hibritler yok.** Aynı model adında hem elektrikli hem hibrit sürüm varsa yalnızca elektrikli sürüm girer (örn. BYD Seal U).
- Listede olmayan araç için "Listede yok, elle gir" çıkışı zaten duruyor; katalog hiçbir zaman %100 olmayacak.

**Her satırda:** marka, model, varyant, brüt ve net batarya (kWh), tüketim (kWh/100 km, WLTP karma), menzil (km), DC ve AC azami güç (kW), soket tipleri, **şarj eğrisi** ya da %10→%80 süresi, `source` (adres), `checkedAt`. **Kaynağı bulunamayan alan boş kalır; tahminle doldurulmaz.**

**Hangi modellerin listede olması gerektiği:** ODMD aylık/yıllık satış raporlarındaki elektrikli model tablosu (adet değil, model/varyant listesini al; basındaki rakamlar çelişebiliyor). 2025 sıralamasında ilk 10'da olup katalogda olmayanlar (basında aktarıldığı hâliyle, doğrula): Togg T10F, MINI Countryman, KG Mobility Torres EVX, Kia EV3, Opel Frontera, BYD Seal U.

**Kaynak sırası:** (1) üreticinin/Türkiye distribütörünün teknik sayfası (Türkiye sürümü esas); (2) kullanım kılavuzu (şarj bölümü); (3) çapraz kontrol: Open EV Data (MIT lisanslı, küresel ve eski olabilir, **tek başına kaynak yazılmaz**); (4) ücretli veri tabanlarından toplu kopyalama/kazıma **yok**, pazarlama metni ve görsel alınmaz.

**Çıktılar ve yöntem**

- **Tek kaynak dosya (CSV)** repoda durur; veri tabanına yalnızca `doğrulandı` satırlar girer, `şüpheli` olanlar ayrıca listelenir.
- **Doğrulama betiği** (tek komut): zorunlu alan, aralık, boş kaynak, yinelenen satır, net > brüt batarya, DC güç var ama DC soket yok, AC güç > 22 kW **hata**; menzil ile "net batarya ÷ tüketim × 100" arasında ±%20'den fazla fark ve 12 aydan eski `checkedAt` **uyarı**.
- **Dilimlerle teslim:** (1) ODMD 2025 ilk 20 model → (2) Türkiye'de satılan geri kalan modeller → (3) eski/ikinci el modeller. Her dilimde Mirza rastgele 5 satırı kaynağıyla karşılaştırır.
- **Kapsama raporu:** kullanıcıların "Listede yok, elle gir" ile yazdığı marka+model metinlerinin sayımı (yalnızca marka, model, adet; kimlik yok). Mirza çalıştırır; en çok yazılan eksik modeller sonraki dilimin önceliğidir.
- Mevcut 40 modelin değerleri de yeniden doğrulanır; önce `DOĞRULANMALI` işaretli **BYD Atto 2**. Mevcut `model` metinleri aynen kalır (kullanıcı araçları bunlara eşleşiyor).

**Bitti:** ilk dilimde 20/20 model içeride; dolu her alanda kaynak ve tarih var; doğrulama betiği hatasız; Mirza'nın örneklemesi 5/5; kalan dilimler planlanan tarihte.

## 4. Kurallar (kısa)

1. **Dal:** `esma/<konu>`; direkt `main` yok. `firestore.rules`/üretime dokunan her şeyde **PR + Mirza incelemesi**.
2. **Üretim Firestore'una yazma yok;** Admin SDK anahtarı verilmez. Üretimden okuma yalnızca Mirza'nın çalıştırdığı salt-okunur dışa aktarma ile (V5).
3. **Uygulama koduna dokunma** (`src/screens/`, `src/components/`, harita/rota). Ortak dosyalar (`package.json`, `app.config.ts`, `kararlar.md`): küçük, tek amaçlı commit — demo ayrı klasördeyse buna gerek kalmaz.
4. **Her görev bitince dur:** ne yaptığını, nasıl test ettiğini özetle, onay bekle.
5. **Karar `kararlar.md`'ye:** şema kararları (V2) gerekçesiyle ve tarihle.
6. **Kişisel veri:** gerçek kullanıcı verisini hiçbir dosyaya, log'a, ekran görüntüsüne alma.

## 5. Esma'ya görev vermeden önce Mirza'nın hazırlayacakları

1. [ ] Bu belgeyi ve `esma-gorevleri-2026-10-08.md`'yi Esma'ya ver; aşağıdaki başlangıç mesajını kopyalat.
2. [ ] Repo erişimi ve `.env` anahtarları (ayrı kanaldan).
3. [ ] Firebase Console'a **görüntüleyici** erişim (V1: gerçek sayılar ve alan şekilleri için).
4. [ ] **V5 için:** Esma export betiğini yazınca incelemek ve **sen çalıştırmak**; çıktı dosyasını yerel bir yolla vermek (repoya girmez).
5. [ ] V2'nin onayı için zaman ayır (şema kararı sonraki her şeyi belirliyor).
6. [ ] Selim'e haber: V10'un gösteriminde "kullanıcı dostu mu?" geri bildirimini o verecek.
7. [ ] Sahiplik satırı: Esma'nın dokunduğu alanların `kararlar.md` → "Sahiplik" tablosuna işlenmesi.

## 6. Claude Code'a başlangıç mesajın (kopyala)

> Ben Esma. `docs/esma-veritabani-gorev-listesi-2026-10-08.md` dosyasını, ardından `docs/esma-gorevleri-2026-10-08.md`, `CLAUDE.md` ve
> `kararlar.md`'yi oku. Ben bu projenin veri tabanı sorumlusuyum. Görevim: bugün bizde olan verilerle bir veri tabanı kurmak ve
> kullanıcı dostu bir arayüzle göstermek (V1 → V11). Firebase'te kalıyoruz: bu veri tabanı uygulamaya bağlanmaz, Firebase'e ve
> üretime yazmaz. **Gerçek kullanıcı verisi hiçbir şekilde girmez; kullanıcı kaynaklı her şey sentetik.** Görevleri sırayla yap;
> V2 (şema) Mirza onaylamadan V3'e geçme. Her görev bitince dur, ne yaptığını ve nasıl test ettiğini özetle, onayımı bekle.
> Ekran dosyalarına, harita/rota servislerine dokunma. Dalım `esma/<konu>`. Karmaşık kısımları (şema, kısıt, toplama sorgusu,
> yetki) kod dışında kısaca açıkla, veri tabanına yeniyim.
