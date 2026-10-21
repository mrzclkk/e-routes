# Araç verisi — kaynak araştırması

Esma · 16 Ekim 2026 · dal: `esma/arac-verisi-kaynaklari`

Görev belgesinin 5.4 bölümü (G-22 – G-28) için ön araştırma. Soru: ODMD'nin
model bazındaki 2025 listesine erişimimiz yoksa, (1) **hangi modelleri**
toplayacağımızı ve (2) **değerlerini** nereden alacağımızı nasıl buluruz?

Her bulgunun yanında kaynak var. "Okundu" = sayfa ya da belge bu araştırmada
açılıp okundu.

---

## 1. Özet

| Soru                                | Bulgu                                                                                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ODMD'nin model bazında listesi açık mı? | **Hayır.** ODMD basın bültenleri elektrikliler için yalnızca toplam veriyor (ör. Ocak–Kasım 2025: 166.665 adet). Model sıralaması yok (okundu)                        |
| Model listesi başka nereden?        | Basın ODMD + EBS Danışmanlık verisine dayanarak yıllık **ilk 15**'i ve her ay **ilk 10**'u yayımlıyor. Tam ilk 20 açık kaynakta yok                                     |
| Değerler için en iyi kaynak?        | Üreticinin/distribütörün **Türkiye teknik kataloğu (PDF)**. Togg örneğinde WLTP tüketim, menzil, DC/AC güç, 20→80 süresi ve "brüt" notu tek belgede (okundu)              |
| Tüketim için resmî ikinci kaynak?   | Yönetmelik gereği distribütörlerin yayımladığı **"Yakıt Ekonomisi ve CO2 Emisyonu" etiketi**: elektrikliler için Wh/km ve WLTP elektrikli menzil (BYD örneği okundu)      |
| Çapraz kontrol?                     | Open EV Data (orijinali Mayıs 2025'te arşivlendi, güncel bir çatalı var) ve AB'nin EEA tip onay verisi (Türkiye'yi kapsamıyor)                                            |
| Şarj eğrisi?                        | Resmî kaynak yok. Üreticiler yalnızca %10/20→80 süresini veriyor. G-23 zaten "eğri **ya da** %10→80 süresi" diyor; süre yeterli                                         |

---

## 2. Model listesi (hangi araçlar?)

### 2.1 Bulunanlar

**ODMD basın bültenleri** — model yok, yalnızca toplam. Örnek: 2 Aralık 2025
bülteni: "Elektrikli otomobil satışları 166.665 adetle %17,8 pay"
(Ocak–Kasım 2025). Saf elektrikli: 164.665.
[Kaynak](https://www.odmd.org.tr/folders/2837/categorial1docs/5998/ODMD%20Bas%C4%B1n%20Bulteni%202%20Aral%C4%B1k%202025.pdf)

**Basında yıllık liste (2025, ilk 15).** Karar gazetesi veriyi "ODMD ve EBS
Danışmanlık" olarak gösteriyor; ilk 7'nin adetleri DonanımHaber'in 15'lik
listesiyle birebir aynı.

| #   | Model                 | 2025 adet |
| --- | --------------------- | --------- |
| 1   | Tesla Model Y         | 31.509    |
| 2   | Togg T10X             | 27.583    |
| 3   | Togg T10F             | 11.437    |
| 4   | MINI Countryman       | 9.418     |
| 5   | KGM Torres EVX        | 8.416     |
| 6   | Kia EV3               | 7.654     |
| 7   | BYD Atto 3            | 6.346     |
| 8   | Opel Frontera         | 5.765     |
| 9   | BYD Seal U            | 4.522     |
| 10  | Hyundai Ioniq 5       | 4.186     |
| 11  | BYD Dolphin           | 4.158     |
| 12  | Citroën ë-C3          | 4.124     |
| 13  | Citroën ë-C3 Aircross | 3.869     |
| 14  | Volvo EX40            | 3.848     |
| 15  | Volvo EX30            | 3.727     |

Karar'a göre ilk 20'de ayrıca **VW ID.4** ve **Mercedes EQB** var (adet yok).
Kalan 3 model belli değil.
Kaynaklar: [DonanımHaber](https://www.donanimhaber.com/2025-te-en-cok-satilan-elektrikli-otomobiller--200558),
[Karar](https://www.karar.com/ekonomi-haberleri/en-cok-satan-elektrikli-otomobil-hangisi-iste-sasirtan-2025-yili-2019600)

**Aylık listeler.** Basında her ay ODMD'ye dayanan ilk 10 yayımlanıyor (ör.
Kasım 2025'te BYD Sealion 7: 620). 12 ayın listeleri birleştirilirse ilk
15'in dışında kalan modeller de görünür. Yıllık sıralama vermez, ama "hangi
modeller satıldı" sorusuna cevap verir.
[Webtekno, Kasım 2025](https://www.webtekno.com/aralik-2025-turkiye-en-cok-satan-elektrikli-otomobiller-h208239.html)

**TEHAD** (Türkiye Elektrikli ve Hibrit Araçlar Derneği) aylık ilk 5
yayımlıyor; ek bilgi vermiyor.
[Temmuz 2025](https://tehad.org/2025/08/04/temmuz-ayi-elektrikli-otomobil-satis-rakamlari/)

### 2.2 Öneri: ilk dilimin tanımı

"ODMD 2025 ilk 20"yi birebir kuramıyoruz. Önerim, Mirza'nın onayıyla:

> **İlk dilim** = basında ODMD verisine dayanılarak yayımlanan 2025 yıllık
> ilk 15 + VW ID.4 ve Mercedes EQB + 2025'in aylık ilk 10 listelerinde en çok
> görünen 3 model (ör. BYD Sealion 7). Listedeki her modelin yanında hangi
> haberden geldiği yazılır.

Bu, "20/20" ölçütünü korur ama listenin **kesin ODMD sıralaması olmadığını**
açıkça söyler.

### 2.3 İkinci ve üçüncü dilim

- **Dilim 2 (satılan diğerleri):** ODMD'ye üye markaların Türkiye
  sitelerindeki elektrikli model sayfaları ve fiyat listeleri. Fiyat listeleri
  her varyantı (batarya/donanım) ayrı satır olarak veriyor; G-22'nin "her
  varyant ayrı satır" kuralına en uygun kaynak.
- **Dilim 3 (eski/ikinci el):** Uygulamadaki mevcut 40 modelin bir kısmı
  (Renault Zoe, Nissan Leaf, Jaguar I-PACE…). Değerler için
  distribütörlerin eski broşürleri. Model adayı listesi için Open EV Data
  (çapraz kontrol rolüyle sınırlı). Öncelik G-28'deki "Listede yok, elle gir"
  sayımından gelir.

---

## 3. Değerler (hangi kaynaktan?)

### 3.1 Birincil: üreticinin Türkiye teknik kataloğu

**Togg T10X örneği** — `ToggT10XKatalog.pdf`, "15.06.2026 tarihinde
güncellenmiştir" (okundu):

| Versiyon             | Batarya  | WLTP menzil | WLTP tüketim     | DC    | AC    | 20→80   |
| -------------------- | -------- | ----------- | ---------------- | ----- | ----- | ------- |
| V1 RWD Standart Menzil | 52,4 kWh | 314 km    | 19,5 kWh/100 km  | 180 kW* | 11 kW | 26,5 dk |
| V1 RWD Uzun Menzil   | 89,6 kWh | 523 km      | 19,7 kWh/100 km  | 180 kW* | 11 kW | 26,5 dk |
| V2 RWD Uzun Menzil   | 89,6 kWh | 523 km      | 19,7 kWh/100 km  | 180 kW* | 11 kW | 26,5 dk |
| V2 4More             | 89,6 kWh | 468 km      | 22,3 kWh/100 km  | 180 kW* | 11 kW | 26,5 dk |

\* Katalog DC gücünü versiyon başına değil, genel olarak ("maksimum
seviyelerdir") veriyor. Batarya satırında "Brüt değerdir" notu var.
[Kaynak](https://trumore-cdn.togg.cloud/ToggT10XKatalog.pdf)

**Bu tek örnek, mevcut kataloğun neden kaynak sayılamayacağını gösteriyor:**

- Uygulamadaki katalog Uzun Menzil için **88,5 kWh** diyor, resmî katalog
  **89,6 kWh (brüt)**. 88,5 net değer mi, eski bir model yılı mı?
  Bilinmiyor. Görev belgesinin uyardığı brüt/net karışıklığının ta kendisi.
- Uygulama Standart Menzil'in DC gücünü **88 kW** veriyor. Katalog tüm
  versiyonlar için 180 kW "maksimum" diyor ama versiyon başına ayırmıyor.
  Hangisinin doğru olduğu ancak Togg'un versiyon bazındaki teknik verisiyle
  (fiyat listesi ya da kullanım kılavuzu) netleşir. O zamana kadar satır
  **"şüpheli"**.
- Net batarya ve soket tipleri katalogda yok. Bu alanlar kullanım
  kılavuzundan ya da başka resmî bir kaynaktan gelmeli, bulunamazsa **boş**.
- Togg'un web sayfası 20→80 süresini Türkçe sayfada 26,5, İngilizce sayfada
  28 dakika veriyor. Kaynak sırası: Türkiye sürümü (26,5).

### 3.2 İkinci resmî kaynak: "Yakıt Ekonomisi ve CO2 Emisyonu" etiketi

"Yeni Binek Otomobillerin Yakıt Ekonomisi ve CO2 Emisyonu Konusunda
Tüketicilerin Bilgilendirilmesine İlişkin Yönetmelik" (RG 28.12.2003; 2023
değişikliği 1 Haziran 2023'te yürürlüğe girdi). Değişiklikle elektrikli ve
hibritler için ayrı etiket biçimi geldi.
[AA haberi](https://www.aa.com.tr/tr/ekonomi/yakit-ekonomisi-ve-karbondioksit-emisyonu-etiketi-elektrikli-ve-hibrit-araclar-icin-de-hazirlandi/2842819),
[Yönetmelik metni](https://faolex.fao.org/docs/pdf/tur224289.pdf)

Distribütörler bu etiketleri sitelerinde PDF olarak yayımlıyor. **BYD HAN**
etiketi (okundu): enerji tüketimi **185 Wh/km**, WLTP elektrikli menzil
(birleşik) **521 km**.
[Kaynak](https://bydauto.mncdn.com/storage/yakit-ekonomisi-ve-co2-emisyonu-han.pdf)

- **Artısı:** Türkiye'ye özgü, yasal zorunluluktan doğan, WLTP'ye dayalı.
  Tüketim ve menzil için güçlü bir ikinci kaynak.
- **Eksiği:** Batarya, şarj gücü ve süre yok. Varyant her zaman yazmıyor
  (BYD HAN etiketinde yok). Toyota'nın toplu PDF'inde ise elektrikli model
  hiç yok. Her markada ayrıca kontrol gerekiyor.
- Yönetmelik Bakanlığın yılda en az bir kez bir **kılavuz** hazırlamasını
  istiyor (Madde 10), ama kılavuzun internette yayımlandığına dair bir kaynak
  bulamadım. Bulunursa bütün modeller için tek resmî tablo olur.

### 3.3 Çapraz kontrol

| Kaynak | Durum | Not |
| --- | --- | --- |
| [Open EV Data (KilowattApp)](https://github.com/KilowattApp/open-ev-data) | **4 Mayıs 2025'te arşivlendi**, salt okunur | MIT + atıf şartı. Görev belgesinin "eski olabilir" uyarısı doğru |
| [Open EV Data (OpenChargingCloud çatalı)](https://github.com/OpenChargingCloud/open-ev-data) | Arşivlenmemiş | Kullanılabilir (net) batarya, tüketim, AC/DC güç ve **şarj eğrisi** var. Eğriler Fastned grafiklerine dayanıyor; ölçülmemiş eğriler "varsayılan" diye işaretli. **Lisansı sayfada okunamadı, kullanmadan önce LICENSE dosyası kontrol edilmeli** |
| [EEA tip onay verisi](https://sdi.eea.europa.eu/catalogue/api/records/b4044b06-2e6b-4f8e-a6e6-66e0e98bb0dd/attachments/CO2%20from%20cars%20and%20vans_Stastical%20metadata_2025P.pdf) | Güncel | Wh/km ve elektrikli menzil, varyant bazında. **Yalnızca AB-27 + Norveç + İzlanda**, Türkiye yok. Lisans metadata belgesinde yazmıyor |

Görev belgesine göre bu kaynaklar yalnızca **çapraz kontrol** içindir (G-24).
Bir değer yalnızca buradan geliyorsa satır "şüpheli" kalır.

### 3.4 Kullanılmayacaklar

- ev-database.org ve benzeri ticari veri tabanları: G-24 toplu kopyalama ve
  kazımayı yasaklıyor.
- Haber ve inceleme siteleri (değerler için): ikincil kaynak, model yılı ve
  pazar belirsiz.

---

## 4. Önerilen yöntem

1. **CSV şablonu ve doğrulama betiği** (G-25, G-26): önce bunlar. Her değer
   alanının yanında kaynak adresi ve kontrol tarihi.
2. **Her model için sırayla:** (a) Türkiye teknik kataloğu ya da fiyat
   listesi, (b) yakıt ekonomisi etiketi, (c) kullanım kılavuzu (net batarya,
   soket). Bulunamayan alan boş.
3. **Çapraz kontrol:** Open EV Data çatalıyla fark %10'dan büyükse satır
   "şüpheli".
4. **Togg T10X ile başla:** resmî katalog elimizde ve uygulamadaki iki değerle
   çelişiyor. İlk örnek olarak doğrulama akışını sınar.

## 5. CSV şablonu ve doğrulama (G-25, G-26)

Dosya: `scripts/data/vehicleCatalog.csv`. Kurallar: `scripts/vehicleCatalogCsv.ts`.
Testler: `tests/vehicleCatalogCsv.test.ts`. Adlar ve sütunlar
`docs/esma-gorevleri-2026-10-08.md` → G3/G4 ve hedef şemadaki `vehicle_catalog`
ile aynı (20 Ekim'de bu belgeye uyduruldu; önceki Türkçe sütunlu
`data/arac-ozellikleri.csv` taşındı).

```bash
npm run validate-vehicle-catalog                      # scripts/data/vehicleCatalog.csv
npm run validate-vehicle-catalog -- baska/dosya.csv   # başka bir dosya
```

Hata varsa çıkış kodu 1. Uyarılar çıkış kodunu değiştirmez. Şüpheli ve taslak
satırlar ayrıca listelenir, veri tabanına girmez.

**Sütunlar.**

| Sütun | Açıklama |
| --- | --- |
| `id` | `make` + `model`'den türetilir; Firestore `vehicleCatalog` belge kimliğiyle **aynı kural** (`seedVehicleCatalog.ts` → `belgeKimligi`). Betik denetler |
| `make`, `model` | **Uygulamada karşılığı olan araçta model metni uygulamadakiyle birebir aynı** (kullanıcıların kayıtlı araçları marka + model metnine eşleşiyor). Yeni araçlar mevcut kalıba uyar: model metni varyantı da içerir ("T10X V1 RWD Uzun Menzil") |
| `variant` | Varyant ayrıca ("V1 RWD Uzun Menzil"). Jant boyutu gibi değerleri değiştiren her donanım farkı ayrı satır |
| `vehicleType` | `binek` ya da `hafif_ticari` |
| `modelYearFrom`, `modelYearTo` | İsteğe bağlı |
| `batteryCapacityKwh` | **Brüt** batarya |
| `usableBatteryKwh` | **Net** batarya. Kaynak brüt/net demiyorsa değeri yazma, `notes`'a yaz |
| `consumptionKwhPer100km` | WLTP karma. Wh/km verilmişse 10'a böl (185 Wh/km = 18.5) |
| `wltpRangeKm` | WLTP karma |
| `maxChargePowerKw` | Azami **DC** gücü (uygulamadaki ad korunuyor) |
| `maxAcPowerKw` | Yerleşik şarj cihazı (OBC). En fazla 22 |
| `connectorTypes` | `;` ile: `Type 2;CCS2`. Adlar uygulamanınkiyle aynı |
| `dcChargeMinutes` + `dcChargeFromPercent` + `dcChargeToPercent` | Üretici hangi aralığı veriyorsa o (Togg: 20→80). Başka aralığa **çevrilmez** |
| `chargeCurve` | `yüzde:kW;yüzde:kW`, artan sırada. Resmî kaynak yoksa boş |
| `…Source` | Her değerin yanında, değerin alındığı belgenin adresi (https://…) |
| `checkedAt` | Satırın kaynaklarla son karşılaştırıldığı gün (YYYY-AA-GG) |
| `checkedBy` | Kontrol eden. Claude'un Esma adına okuduğu satırlarda "Esma (Claude ile)" |
| `status` | `taslak` / `doğrulandı` / `şüpheli`. Veri tabanına yalnızca `doğrulandı` girer |
| `notes` | Şüpheli satırda zorunlu: neden şüpheli. Kararlar ve çelişkiler de buraya |

Sayılarda ondalık ayracı **nokta** (52.4). Değerin içinde virgül varsa alan
çift tırnağa alınır.

**G4'teki öneriden bilinçli sapmalar:**

- **Kaynak her değerin yanında** (`…Source`), satır başına tek `source` değil:
  bir satırın değerleri farklı belgelerden gelebiliyor (Tesla Model Y'de menzil
  sipariş ekranından, tüketim güç tüketimi sayfasından, DC gücü model
  sayfasından). T-4: "her dolu alanın nereden alındığı görülebilmeli".
- **`dcChargeMinutes10to80` yerine süre + aralık:** Togg 20→80 veriyor; 10→80'e
  çevirmek tahmin olur.
- **`consumptionBySpeed` (P2) şimdilik yok:** hiçbir kaynakta görülmedi; kaynak
  çıkınca eklenir.

**Görev belgesinin kurallarına eklediklerim** (Mirza'nın onayına):

- `id` Firestore belge kimliği kuralıyla aynı olmalı (CSV'den katalog
  üretildiğinde mevcut belgelerle eşleşsin).
- Şüpheli satırda not zorunlu, yoksa "neden şüpheli" bilgisi kaybolur.
- Makul aralıklar birim hatasını yakalamak için geniş tutuldu: tüketim 8–50
  kWh/100 km, menzil 50–1200 km, DC 1–400 kW, batarya 5–250 kWh (uygulamanın
  `VEHICLE_LIMITS`'iyle aynı), şarj süresi 1–240 dk, model yılı 2010–gelecek yıl.
- Aynı id ya da aynı make + model + variant + modelYearFrom = yinelenen satır
  (büyük/küçük harf ve fazla boşluk farkı yok sayılır).

## 6. Mirza'ya sorular

1. İlk dilimin tanımı (2.2) kabul mü?
2. Open EV Data çatalının lisansı uygunsa çapraz kontrolde kullanalım mı?
3. Togg T10X'te uygulamadaki 88,5 kWh / 88 kW değerleri nereden geldi?
   (Kayıtlarda "üreticilerin genel teknik verilerinden derlendi" yazıyor,
   adres yok.)

**Cevaplar (16 Ekim, Mirza, sözlü):**

| #   | Cevap                                                                                                                                                       |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Liste tanımı kabul; model listesinde haber kaynağı yazılmayacak.** Model listesi yalnızca hangi araçların toplanacağını söyler; CSV'deki değer kaynakları (resmî belgeler) bundan ayrı ve zorunlu kalır |
| 2   | **Evet**, değerleri karşılaştırmak için kullanılabilir (lisans kontrolünden sonra). Değerin kendisi yine resmî kaynaktan gelir                              |
| 3   | **Kaynak hatırlanmıyor.** Uygulamadaki katalog değerleri kaynaksız sayılır; resmî katalog esas alınır                                                       |

## 7. Açık sorular (Mirza'ya, 20 Ekim)

1. **Net batarya** resmî Türkiye kaynaklarında neredeyse hiç yok (Togg brüt
   veriyor, Tesla hiç vermiyor). Rota takibi net bataryaya dayanıyor. İkinci bir
   kaynak (ör. AB tip onay verisi) kabul edilecek mi, yoksa hesap brüt
   bataryayla, varsayım ekranda yazılarak mı yapılsın?
2. **Togg T10X Standart Menzil DC gücü:** Togg versiyon bazında vermiyor
   (180 kW model geneli); uygulamadaki eski değer 88 kW. Satır `şüpheli`.
3. **Togg tüketimi WLTP mi?** Katalogda tüketim satırında "WLTP" ibaresi yok
   (menzil satırında var). WLTP kabul edildi; uygun mu?
4. **Model eşleştirme:** uygulamadaki "T10X V2 AWD Uzun Menzil" = Togg'un bugünkü
   "V2 4More Obsidiyen" mi? Eşleşirse CSV'de model metni uygulamadaki gibi yazılır.
5. **Tesla Model Y eski adlar:** uygulamadaki "Model Y RWD" ve "Model Y Long Range"
   2020-2024 sürümlerine ait görünüyor (60 / 75 kWh). Yeni Model Y (2025+) ayrı
   satırlarda. Eski sürümler 3. dilimde, uygulamadaki metinle girecek.
6. **BYD Seal adlandırması (21 Ekim, bekliyor):** Uygulamanın eski kataloğunda
   tek bir "Seal" var (82,5 kWh / 150 kW = bugünkü AWD Excellence). CSV'de şimdilik
   "Seal" = AWD Excellence, ucuz sürüm ayrı "Seal Design" satırı. Açık nokta: eski
   katalog tek seçenekli olduğu için Design sahipleri de "Seal" seçmiş olabilir.
   Görünen ad / eski kimlik / kullanıcıya sürüm düzeltme izni nasıl çözülsün?
   (Esma Mirza'ya soracak; o zamana kadar satırlar olduğu gibi.)
