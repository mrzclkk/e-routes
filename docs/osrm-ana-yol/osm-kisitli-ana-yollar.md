# OSM'de kısıtlı ana yollar — rotanın ara sokaklara sapmasının asıl nedeni (2026-10-16)

Mirza · kullanıcı bildirdi: "ortada dümdüz yol varken ara sokaklara sokuyor; sadece Sakarya değil her yer için kontrol et."

## Sonuç (kısa)

**Sorun uygulamada da OSRM ağırlığında da değil, harita VERİSİNDE (OpenStreetMap).** Bir ana yol OSM'de
`vehicle=destination` / `access=private` / `access=no` / `highway=construction` gibi etiketlenmişse OSRM o yoldan
**geçiş trafiğini hiç geçirmez** — en hızlı yol ne kadar belirgin olursa olsun rota ara sokaklardan dolanır.
Konut yollarına ağırlık cezası (`README.md`'deki taslak) bu durumu ÇÖZMEZ: kısıtlı yol yine yasaktır.

## Örnek: Loca → Oncharge (Serdivan)

- Telefonda: 2,6 km / 6,5 dk, `180 → 223 → 182 → 190 → Cihat → 233 → 198 → 237 → 4. Sokak`.
- Kullanıcının gösterdiği düz yol **Üniversite Caddesi** (`highway=tertiary`, iki yönü ayrı `oneway=yes`, 2 şerit) —
  OSM'de **`vehicle=destination`** ("yalnız hedefi burası olanlar"). Etiket 2013'teki ilk çizimden (v1) beri duruyor,
  11 sürümdür değişmemiş.
- Kampüs kontrolü (`amenity=university` "Sakarya Üniversitesi" poligonu): **Kampüs İçi Yolu** ve adsız yollar tamamen
  kampüs İÇİNDE → oradaki kısıt doğru. **Üniversite Caddesi'nin ana parçaları tamamen kampüs DIŞINDA**
  ([215584327](https://www.openstreetmap.org/way/215584327) 0/22 nokta, [215586082](https://www.openstreetmap.org/way/215586082) 0/21;
  kısa parçalar [1485707783](https://www.openstreetmap.org/way/1485707783), [1485707784](https://www.openstreetmap.org/way/1485707784) çoğunlukla dışında)
  → **büyük olasılıkla etiket hatası.**
- Aynı OSM verisinde OSRM hızlarıyla mini yönlendirici (`mini_router.py`):

| | Mesafe | Süre | Ana yol | Güzergâh |
|---|---|---|---|---|
| Kısıtlara uyarak (OSRM'in bulduğu rotanın aynısı) | 2570 m | 6,0 dk | %5 | 180 → 223 → 182 → 190 → Cihat → 233 → 198 → 237 → 4. Sokak |
| `destination` yok sayılırsa | **2032 m** | **3,8 dk** | **%57** | 180 → 223 → 182 → **Üniversite Caddesi** |

### Düzeltme (yerinde doğrulandıktan sonra)

1. Yerinde bak: Üniversite Caddesi'nin bu kısmında "Yalnız … gidenler" / "Yetkili araç" levhası var mı? Yoksa:
2. [openstreetmap.org](https://www.openstreetmap.org) → hesapla giriş → yolu seç → **Düzenle (iD)** → etiketlerden
   `vehicle=destination`'ı sil → değişiklik notu: "Kampüs dışındaki Üniversite Caddesi genel trafiğe açık; destination
   kısıtı kampüs içi yollara ait." (Bu herkese açık bir düzenleme — hesap sahibinin kendisi yapmalı.)
3. **Cihat:** OSRM sunucusunun OSM verisini güncelle (Türkiye çıkarımını yeniden indir + `osrm-extract/partition/customize`).
   Sunucudaki verinin tarihi bilinmiyor; güncellenmezse OSM düzeltmesi rotaya HİÇ yansımaz. Düzenli (ör. haftalık)
   güncelleme, aşağıdaki "yapım hâlinde" yolların açılmasını da kendiliğinden yansıtır.

## Türkiye geneli tarama

Overpass (OSM 2026-10-16): ana sınıf (`motorway|trunk|primary|secondary|tertiary` + `_link`) yollardan erişimi kısıtlı
(`access|vehicle|motor_vehicle|motorcar` ∈ destination/private/delivery/customers/no) ya da `highway=construction` olanlar.

- **3.765 parça, 4.305 km.** Türüne göre: yapım hâlinde 3.285 · `access=no` 300 · `access=private` 66 ·
  `access=destination` 47 · `motor_vehicle=no` 33 · `vehicle=destination` 14 · `vehicle=no` 8 · `motor_vehicle=private` 6.
- **OSRM etkisi** (kendi sunucumuz): her parça için rota soruldu.
  - `destination`/`private` (70 parça): uçları yolun 120 m dışına taşınınca (geçiş trafiği) **39'unda OSRM yoldan kaçıyor**
    — Ankara 12, Sakarya 6, İzmir 5, İstanbul 4, Ordu 3…
  - `access=no` vb.: 111 parçada kaçıyor (bunlar uçlar yolun üstündeyken bile yasak).
  - Yapım hâlinde: en uzun 400 parçadan 185'inde. Bir kısmı gerçekten yapımda; bir kısmı açılmış ama OSM'de güncellenmemiş
    olabilir (tüneller, çevre yolları, otoyollar) — **yerinde/güncel kaynakla doğrulanmadan dokunulmamalı.**
- Her kayıt doğru değil: Cumhurbaşkanlığı Bulvarı (`access=private`), otoyol servis bağlantıları, kampüs/askerî alanlar
  gerçek kısıtlar. Liste **gözden geçirme listesi**dir, otomatik düzeltme değil.

Tümü: [`osm-kisitli-ana-yollar-2026-10-16.csv`](osm-kisitli-ana-yollar-2026-10-16.csv) (osm_way, il, ad, sınıf, etiket,
uzunluk, OSRM baştan sona, OSRM geçiş, bağlantı).

### A. `destination` / `private` — geçiş trafiği kaçınıyor (39 parça)

| İl | Yol | Sınıf | Etiket | Yol | OSRM rotası | OSM |
|---|---|---|---|---|---|---|
| Aydın | (adsız) | motorway_link | `access=private` | 157 m | 38144 m | [1525917345](https://www.openstreetmap.org/way/1525917345) |
| Ordu | Ordu Çevre yolu | trunk | `access=private` | 260 m | 24259 m | [992413495](https://www.openstreetmap.org/way/992413495) |
| Ordu | Çelebioğlu Caddesi | trunk_link | `access=private` | 245 m | 23934 m | [1119819193](https://www.openstreetmap.org/way/1119819193) |
| Antalya | (adsız) | tertiary | `access=private` | 785 m | 10990 m | [657882179](https://www.openstreetmap.org/way/657882179) |
| Ankara | Cumhurbaşkanlığı Bulvarı | primary | `access=private` | 390 m | 5888 m | [707017632](https://www.openstreetmap.org/way/707017632) |
| Ankara | (adsız) | tertiary | `access=private` | 225 m | 5530 m | [842445526](https://www.openstreetmap.org/way/842445526) |
| Aydın | (adsız) | motorway_link | `access=private` | 216 m | 5478 m | [1525917342](https://www.openstreetmap.org/way/1525917342) |
| İzmir | (adsız) | tertiary | `access=private` | 189 m | 5377 m | [1456913175](https://www.openstreetmap.org/way/1456913175) |
| Ankara | (adsız) | primary_link | `access=private` | 362 m | 5421 m | [226846995](https://www.openstreetmap.org/way/226846995) |
| Ankara | (adsız) | primary_link | `access=private` | 298 m | 5034 m | [226846999](https://www.openstreetmap.org/way/226846999) |
| Sinop | Sinop-Erfelek Yolu | primary | `motor_vehicle=destination` | 2220 m | 6908 m | [893610288](https://www.openstreetmap.org/way/893610288) |
| Ankara | (adsız) | tertiary | `access=private` | 278 m | 4904 m | [914151961](https://www.openstreetmap.org/way/914151961) |
| Ankara | (adsız) | primary_link | `access=private` | 246 m | 4090 m | [418607187](https://www.openstreetmap.org/way/418607187) |
| Ankara | (adsız) | tertiary | `access=private` | 271 m | 3410 m | [842445525](https://www.openstreetmap.org/way/842445525) |
| İstanbul | (adsız) | tertiary | `access=private` | 189 m | 3253 m | [1300723576](https://www.openstreetmap.org/way/1300723576) |
| Sakarya | Kampüs İçi Yolu | tertiary | `vehicle=destination` | 230 m | 3150 m | [981018409](https://www.openstreetmap.org/way/981018409) |
| İstanbul | (adsız) | tertiary | `access=private` | 178 m | 3040 m | [1476438805](https://www.openstreetmap.org/way/1476438805) |
| İzmir | (adsız) | tertiary | `access=private` | 875 m | 3713 m | [77383014](https://www.openstreetmap.org/way/77383014) |
| Ankara | Cumhurbaşkanlığı Bulvarı | primary | `access=private` | 259 m | 3053 m | [451568008](https://www.openstreetmap.org/way/451568008) |
| Adıyaman | (adsız) | tertiary | `access=private` | 242 m | 2870 m | [1235800350](https://www.openstreetmap.org/way/1235800350) |
| Ordu | (adsız) | trunk_link | `access=private` | 247 m | 2867 m | [676382765](https://www.openstreetmap.org/way/676382765) |
| Tekirdağ | (adsız) | secondary | `access=private` | 1227 m | 3772 m | [172152444](https://www.openstreetmap.org/way/172152444) |
| İstanbul | (adsız) | tertiary | `access=private` | 183 m | 2712 m | [1300723575](https://www.openstreetmap.org/way/1300723575) |
| Ankara | (adsız) | primary_link | `access=private` | 154 m | 2429 m | [467152066](https://www.openstreetmap.org/way/467152066) |
| Ankara | Altınsoy Caddesi | tertiary | `motor_vehicle=private` | 562 m | 2833 m | [646584818](https://www.openstreetmap.org/way/646584818) |
| Hatay | (adsız) | tertiary | `access=private` | 236 m | 2455 m | [1109906177](https://www.openstreetmap.org/way/1109906177) |
| Ankara | Altınsoy Caddesi | tertiary | `motor_vehicle=private` | 571 m | 2517 m | [640971548](https://www.openstreetmap.org/way/640971548) |
| İzmir | (adsız) | tertiary | `access=destination` | 685 m | 2469 m | [420189976](https://www.openstreetmap.org/way/420189976) |
| Sakarya | (adsız) | tertiary | `vehicle=destination` | 1792 m | 3338 m | [215586576](https://www.openstreetmap.org/way/215586576) |
| Ankara | Cumhurbaşkanlığı Bulvarı | primary | `access=private` | 801 m | 2084 m | [444109794](https://www.openstreetmap.org/way/444109794) |
| Sakarya | Üniversite Caddesi | tertiary | `vehicle=destination` | 613 m | 1878 m | [215586082](https://www.openstreetmap.org/way/215586082) |
| Kastamonu | (adsız) | tertiary | `access=destination` | 399 m | 1536 m | [1314838666](https://www.openstreetmap.org/way/1314838666) |
| Sakarya | Üniversite Caddesi | tertiary | `vehicle=destination` | 613 m | 1702 m | [215584327](https://www.openstreetmap.org/way/215584327) |
| Afyonkarahisar | 34102. Sokak | tertiary | `motor_vehicle=private` | 554 m | 1633 m | [492213817](https://www.openstreetmap.org/way/492213817) |
| Sakarya | Kampüs İçi Yolu | tertiary | `vehicle=destination` | 257 m | 1251 m | [215584757](https://www.openstreetmap.org/way/215584757) |
| Sakarya | Üniversite Caddesi | tertiary | `vehicle=destination` | 480 m | 1428 m | [1485707784](https://www.openstreetmap.org/way/1485707784) |
| İzmir | (adsız) | tertiary | `access=destination` | 689 m | 1614 m | [420189977](https://www.openstreetmap.org/way/420189977) |
| İzmir | (adsız) | tertiary | `access=destination` | 460 m | 1370 m | [522073746](https://www.openstreetmap.org/way/522073746) |
| İstanbul | Eski Tayakadın-İhsaniye Yolu (Eski D020) | tertiary | `access=private` | 385 m | 1278 m | [1537639366](https://www.openstreetmap.org/way/1537639366) |

### B. `access=no` / `motor_vehicle=no` — OSRM tamamen kaçınıyor (ilk 30 / 111)

| İl | Yol | Sınıf | Etiket | Yol | OSRM rotası | OSM |
|---|---|---|---|---|---|---|
| Muğla | (adsız) | tertiary | `access=no` | 9453 m | 101678 m | [117881847](https://www.openstreetmap.org/way/117881847) |
| Tekirdağ | Kınalı - Çanakkale Otoyolu | motorway | `motor_vehicle=no` | 784 m | 84322 m | [998246581](https://www.openstreetmap.org/way/998246581) |
| Tekirdağ | (adsız) | motorway_link | `access=no` | 691 m | 83993 m | [776920374](https://www.openstreetmap.org/way/776920374) |
| Tekirdağ | (adsız) | motorway_link | `access=no` | 296 m | 78944 m | [1039386531](https://www.openstreetmap.org/way/1039386531) |
| İstanbul | Odayeri Kavşağı | motorway_link | `access=no` | 505 m | 53221 m | [1295083220](https://www.openstreetmap.org/way/1295083220) |
| İstanbul | Odayeri Kavşağı | motorway_link | `access=no` | 334 m | 46355 m | [1295083217](https://www.openstreetmap.org/way/1295083217) |
| Manisa | Yiğitler-Bayındır yolu | tertiary | `access=no` | 3476 m | 42159 m | [157040722](https://www.openstreetmap.org/way/157040722) |
| İstanbul | (adsız) | motorway_link | `access=no` | 984 m | 37662 m | [1295083219](https://www.openstreetmap.org/way/1295083219) |
| İstanbul | Kuzey Marmara Otoyolu | motorway | `access=no` | 208 m | 33066 m | [696664232](https://www.openstreetmap.org/way/696664232) |
| Hatay | Belen Kavşağı | motorway_link | `access=no` | 485 m | 27052 m | [115677770](https://www.openstreetmap.org/way/115677770) |
| Hatay | Belen Kavşağı | motorway_link | `access=no` | 659 m | 25859 m | [115677766](https://www.openstreetmap.org/way/115677766) |
| İzmir | Liman Kavşağı | motorway_link | `access=no` | 624 m | 25820 m | [685941737](https://www.openstreetmap.org/way/685941737) |
| Kırklareli | Şehit Murat Koç Caddesi | tertiary | `access=no` | 1373 m | 26458 m | [230784330](https://www.openstreetmap.org/way/230784330) |
| İzmir | Kuzey Ege Otoyolu | motorway | `access=no` | 506 m | 25570 m | [685926740](https://www.openstreetmap.org/way/685926740) |
| Bursa | Bursa Batı Kavşağı | motorway_link | `access=no` | 1505 m | 26130 m | [192994382](https://www.openstreetmap.org/way/192994382) |
| Ankara | Karagedik Kavşağı | motorway_link | `access=no` | 1056 m | 24796 m | [755814948](https://www.openstreetmap.org/way/755814948) |
| İstanbul | Kuzey Marmara Otoyolu | motorway | `access=no` | 635 m | 23389 m | [696664230](https://www.openstreetmap.org/way/696664230) |
| Bursa | Bursa Batı Kavşağı | motorway_link | `access=no` | 1009 m | 23018 m | [192994346](https://www.openstreetmap.org/way/192994346) |
| İstanbul | Odayeri Kavşağı | motorway_link | `access=no` | 459 m | 22052 m | [1295083223](https://www.openstreetmap.org/way/1295083223) |
| Bursa | Bursa Çevre Yolu Batı Kavşağı | motorway | `access=no` | 497 m | 21901 m | [32486196](https://www.openstreetmap.org/way/32486196) |
| Osmaniye | (adsız) | tertiary | `access=no` | 326 m | 21728 m | [1141845251](https://www.openstreetmap.org/way/1141845251) |
| Kocaeli | Balçık 1 Kavşağı | motorway_link | `access=no` | 1467 m | 21504 m | [683233547](https://www.openstreetmap.org/way/683233547) |
| Ankara | Ankara Çevre Yolu Güney Kavşağı | motorway_link | `access=no` | 413 m | 20348 m | [1201701157](https://www.openstreetmap.org/way/1201701157) |
| Ankara | Ankara Çevre Yolu Güney Kavşağı | motorway_link | `access=no` | 405 m | 20262 m | [1201701156](https://www.openstreetmap.org/way/1201701156) |
| İstanbul | Kuzey Marmara Otoyolu | motorway | `access=no` | 3037 m | 22443 m | [696664237](https://www.openstreetmap.org/way/696664237) |
| İstanbul | Kuzey Marmara Otoyolu | motorway | `access=no` | 2992 m | 20912 m | [696664238](https://www.openstreetmap.org/way/696664238) |
| İstanbul | Odayeri Kavşağı | motorway_link | `access=no` | 982 m | 18535 m | [1295083216](https://www.openstreetmap.org/way/1295083216) |
| İstanbul | Odayeri Kavşağı | motorway_link | `access=no` | 392 m | 17046 m | [1295083218](https://www.openstreetmap.org/way/1295083218) |
| İstanbul | (adsız) | motorway_link | `access=no` | 201 m | 15758 m | [1295083244](https://www.openstreetmap.org/way/1295083244) |
| Ankara | Karagedik Kavşağı | motorway_link | `access=no` | 921 m | 15806 m | [755814947](https://www.openstreetmap.org/way/755814947) |

### C. `highway=construction` — yapım hâlinde etiketli ana yollar (ilk 30 / ölçülen 185; toplam yapım hâlinde 3285)

| İl | Yol | Sınıf | Etiket | Yol | OSRM rotası | OSM |
|---|---|---|---|---|---|---|
| Artvin | Ardanuç - Olur Yolu | secondary | `yapım hâlinde` | 2678 m | 194398 m | [991962509](https://www.openstreetmap.org/way/991962509) |
| Tekirdağ | Kınalı - Çanakkale Otoyolu | motorway | `yapım hâlinde` | 104209 m | 192774 m | [727326357](https://www.openstreetmap.org/way/727326357) |
| Kars | (adsız) | secondary | `yapım hâlinde` | 14994 m | 80864 m | [1161049012](https://www.openstreetmap.org/way/1161049012) |
| Kars | (adsız) | secondary | `yapım hâlinde` | 14996 m | 80592 m | [1161049045](https://www.openstreetmap.org/way/1161049045) |
| Erzurum | Kırık Tüneli | trunk | `yapım hâlinde` | 7014 m | 55139 m | [1284911122](https://www.openstreetmap.org/way/1284911122) |
| Erzurum | Kırık Tüneli | trunk | `yapım hâlinde` | 7031 m | 55111 m | [1160858228](https://www.openstreetmap.org/way/1160858228) |
| Manisa | Kuzey Ege Otoyolu | motorway | `yapım hâlinde` | 60326 m | 103877 m | [780314168](https://www.openstreetmap.org/way/780314168) |
| Mersin | Adana-Silifke Otoyolu | motorway | `yapım hâlinde` | 2587 m | 39010 m | [1368791758](https://www.openstreetmap.org/way/1368791758) |
| Kastamonu | Ilgaz 2 Tüneli | trunk | `yapım hâlinde` | 5310 m | 41112 m | [1363020255](https://www.openstreetmap.org/way/1363020255) |
| Konya | Alacabel Tüneli | trunk | `yapım hâlinde` | 7364 m | 37586 m | [739733653](https://www.openstreetmap.org/way/739733653) |
| Osmaniye | (adsız) | tertiary | `yapım hâlinde` | 3897 m | 33281 m | [1250762989](https://www.openstreetmap.org/way/1250762989) |
| Konya | Alacabel Tüneli | trunk | `yapım hâlinde` | 7376 m | 35799 m | [739733652](https://www.openstreetmap.org/way/739733652) |
| Kastamonu | Kırık Baraj Varyantı Yolu | trunk | `yapım hâlinde` | 13492 m | 41010 m | [1363019623](https://www.openstreetmap.org/way/1363019623) |
| Konya | Konya Çevre Yolu | trunk | `yapım hâlinde` | 15251 m | 42082 m | [1198221373](https://www.openstreetmap.org/way/1198221373) |
| Hatay | Belen - Topboğazı Tüneli | motorway | `yapım hâlinde` | 8046 m | 34055 m | [1346200334](https://www.openstreetmap.org/way/1346200334) |
| Ankara | Karagedik Bağlantı Yolu | secondary | `yapım hâlinde` | 5053 m | 29876 m | [755814935](https://www.openstreetmap.org/way/755814935) |
| Ankara | Karagedik Bağlantı Yolu | secondary | `yapım hâlinde` | 4901 m | 29231 m | [755814936](https://www.openstreetmap.org/way/755814936) |
| Kırşehir | Kırşehir Çevre Yolu | secondary | `yapım hâlinde` | 2883 m | 25634 m | [1376978399](https://www.openstreetmap.org/way/1376978399) |
| Sivas | (adsız) | secondary | `yapım hâlinde` | 18966 m | 41243 m | [1373760303](https://www.openstreetmap.org/way/1373760303) |
| Hatay | Belen - Topboğazı Tüneli | motorway | `yapım hâlinde` | 8051 m | 30328 m | [1346200335](https://www.openstreetmap.org/way/1346200335) |
| Konya | Konya Çevre Yolu | trunk | `yapım hâlinde` | 15085 m | 37225 m | [1198221372](https://www.openstreetmap.org/way/1198221372) |
| İstanbul | Kuzey Marmara Otoyolu | motorway | `yapım hâlinde` | 2597 m | 21736 m | [1491480343](https://www.openstreetmap.org/way/1491480343) |
| Kastamonu | Ilgaz 2 Tüneli | trunk | `yapım hâlinde` | 5310 m | 23111 m | [1363020256](https://www.openstreetmap.org/way/1363020256) |
| Antalya | Antalya - Alanya Otoyolu | motorway | `yapım hâlinde` | 15511 m | 32122 m | [1544647672](https://www.openstreetmap.org/way/1544647672) |
| Tokat | Çamlıbel Tüneli | trunk | `yapım hâlinde` | 4065 m | 20592 m | [1535639823](https://www.openstreetmap.org/way/1535639823) |
| Konya | Konya Çevre Yolu | trunk | `yapım hâlinde` | 14732 m | 31001 m | [479790523](https://www.openstreetmap.org/way/479790523) |
| Zonguldak | Karadeniz Ereğli Çevre Yolu Projesi | trunk | `yapım hâlinde` | 3056 m | 19033 m | [1340564451](https://www.openstreetmap.org/way/1340564451) |
| Kastamonu | (adsız) | secondary | `yapım hâlinde` | 12240 m | 28008 m | [1136698057](https://www.openstreetmap.org/way/1136698057) |
| Konya | Konya Çevre Yolu | trunk | `yapım hâlinde` | 4295 m | 19712 m | [1460317862](https://www.openstreetmap.org/way/1460317862) |
| Antalya | Antalya Kuzey Çevre Yolu | trunk | `yapım hâlinde` | 12479 m | 27589 m | [673602328](https://www.openstreetmap.org/way/673602328) |

### İllere göre toplam (km, ilk 20)

| İl | km | parça |
|---|---|---|
| Antalya | 485.2 | 310 |
| Mersin | 280.9 | 356 |
| Konya | 260.1 | 257 |
| Tekirdağ | 217.1 | 28 |
| Kırıkkale | 198.8 | 89 |
| İstanbul | 190.8 | 418 |
| Ankara | 185.5 | 221 |
| Manisa | 184.4 | 105 |
| Kastamonu | 142.5 | 74 |
| Trabzon | 139.0 | 176 |
| Zonguldak | 124.9 | 180 |
| Malatya | 118.6 | 57 |
| Karaman | 99.1 | 48 |
| Bursa | 84.7 | 105 |
| Sivas | 82.0 | 36 |
| Sinop | 64.1 | 18 |
| Kars | 62.7 | 12 |
| Hatay | 57.8 | 69 |
| Van | 56.3 | 35 |
| Sakarya | 55.9 | 86 |


## Şehir karşılaştırması: en hızlı rota ne kadar ara sokaktan geçiyor?

`olc.py` (rastgele 1,5–6 km kent içi rotalar, kendi OSRM sunucumuz, 2026-10-16). "Ağır" = en hızlı rotanın ≥ %40'ı
konut/servis sınıfı (≤ 30 km/s) yol.

| Bölge | Rota | Arayol payı (ort. / medyan) | Ağır (≥ %40) |
|---|---|---|---|
| Serdivan–Adapazarı | 150 | %23,1 / %14,2 | **28 (%19)** |
| Ankara (Çankaya) | 60 | %17,7 / %14,5 | 6 (%10) |
| İstanbul (Kadıköy–Üsküdar) | 60 | %12,5 / %9,7 | 1 (%2) |
| İzmir (Konak–Bornova) | 60 | %11,9 / %9,8 | 0 |

Serdivan belirgin biçimde kötü: yoğun konut dokusu + bölgedeki ana yolların bir kısmının OSM'de kısıtlı olması
(Üniversite Caddesi gibi). Büyük şehirlerde sorun seyrek; çoğu "ağır" rota iki ucu da sokak içinde olan kısa yolculuk.

## Neden sunucu profiliyle "toptan" çözülmüyor

`destination`'ı ana yollarda yok sayan bir profil Üniversite Caddesi'ni açardı ama **kampüs içi yolları, askerî/özel
alanları da** geçişe açar (aynı etiketler, doğru kullanılmış). Doğru yer veri: hatalı etiket OSM'de düzeltilir, sunucu
verisi güncellenir. Uygulama (istemci) bir yolu açamaz; rotayı OSRM üretir.

## Yeniden üretmek

```bash
# 1) Overpass sorgusu (bu belgedeki tarama) → tr_kisitli.json  (sunucu yoğunsa 502/504 → tekrar dene)
# 2) python3 docs/osrm-ana-yol/ulke_analiz.py tr_kisitli.json <OSRM_URL> cikti.json . docs/osrm-ana-yol/il_ata.mjs
# 3) Tek rota için: Overpass ile bölge grafı (way[highway](bbox);(._;>;);out body;) →
#    python3 docs/osrm-ana-yol/mini_router.py graf.json <enlem,boylam> <enlem,boylam>
```
