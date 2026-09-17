# V2 — Apple Haritalar arayüzü — tasarım

**Tarih:** 2026-09-17 · **Taban:** `main` @ `efb2da6` (v1 App Store'a gönderildi) ·
**Sahipler:** Selim (arayüz, Track B) + Mirza (servis/hook + sürüş/form ekranları, Track A)
**Onay:** Kullanıcı spec + plan + görev bölüşümünü önceden onayladı (2026-09-17, "hepsini onaylıyorum").

## Amaç

E-Route'un arayüzünü **Apple Haritalar'ın (iOS 26) neredeyse birebir
görünümüne ve akışına** taşımak — renkler ve işlevler bizim kalarak:

1. **Sekme çubuğu kalkıyor.** Tek ekran: tam ekran harita + yüzen kontroller +
   **tek bir kalıcı alt sayfa (sheet)**. Harita, İstasyonlar, Rota, Profil
   sekmelerinin bütün işlevi bu sayfanın ve modal sayfaların içine giriyor.
2. **Tek arama kutusu** hem istasyon hem gidilecek yer arıyor. Sonuç satırının
   ikonu hangisi olduğunu söylüyor: renkli şimşek dairesi = istasyon, gri yer
   dairesi + rota oku = gidilecek yer.
3. **İstasyon kalabalığı tek balonda:** uzaklaştırınca yakın istasyonlar içinde
   sayı yazan tek bir balona birleşiyor, yakınlaştıkça açılıyor.
4. **Dokunulan her şey geri bildirim veriyor:** ölçek/saydamlık animasyonu +
   dokunsal titreşim (haptic).

**Önceki tasarıma bağlı kalınmıyor** (kullanıcı: "önceki tasarımı boşver, her
şey Apple Maps'in görünümünde olsun"). Liquid Glass token'ları ve bileşenleri
yeniden kullanılabildiği yerde kullanılır, gerekmiyorsa değiştirilir/silinir.

## Referans — Apple Haritalar incelemesi (simülatör, iOS 26.5, 2026-09-17)

Simülatörde Apple Haritalar açık modda uçtan uca gezildi. Ölçüler iPhone 17 Pro
(402×874 pt) ekran görüntülerinden alındı.

| Durum                      | Apple'da ne var                                                                                                                                                                                                                                                                                                                  | Bizde karşılığı                                                                                                            |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **İlk açılış**             | Tam ekran harita, mavi konum noktası. Altta yüzen **kapsül** (yanlardan ~16 pt içeride, köşeleri tam yuvarlak cam): büyüteç + "Apple Harita" + mikrofon, sağında profil dairesi. Sağda sayfanın üstünde dikey cam kapsül: araba (harita modları) + konum oku. Sol üstte hava durumu çipi.                                        | Aynısı. Hava durumu yerine **durum çipi** (yükleniyor / yakınlaş / hata). Mikrofon yok.                                    |
| **Orta basamak** (~%45)    | Sayfa yanlardan ~8 pt içeride, cam. "Yerler ›" (Ev/İş/Ekle — 64 pt açık mavi daireler, altında etiket), "Son Arananlar ›" (beyaz kart içinde satırlar: yuvarlak ikon + başlık + gri alt satır + "…").                                                                                                                             | "Hızlı Bul" (DC / HPC / AC / Aracıma uygun daireleri), "Yakındaki İstasyonlar ›", "Son Arananlar ›".                       |
| **Büyük basamak**          | Sayfa ekran üstünden ~72 pt'de, kenardan kenara, **opak** açık gri zemin (`systemGroupedBackground`); arama kutusu beyaz + gölge.                                                                                                                                                                                              | Aynısı, zemin bizim `paper` tonumuzdan.                                                                                     |
| **Arama odağı**            | Sayfa büyük basamağa çıkıyor; profil dairesi **✕** cam daireye dönüşüyor. Boşken: "Son Arananlar" (kompakt satır) + "Yakında Bul" (emoji ikonlu kategori listesi).                                                                                                                                                             | Boşken: Son Arananlar + "Yakında Bul" (şarj kategorileri).                                                                 |
| **Sonuç listesi**          | Tek beyaz kart; her satırda **kategori renginde daire ikon** (restoran turuncu, şehir gri, üniversite kahve), eşleşen harfler kalın, alt satır "2,0 km · adres".                                                                                                                                                                | İki bölüm: **İstasyonlar** (DC turuncu / AC teal şimşek dairesi) ve **Yerler** (gri daire + yer glifi + sağda rota oku).     |
| **Yer kartı**              | Harita seçili yere gider; pin büyük daire + beyaz kenar + alt uç + altında ad. Sayfa: solda paylaş dairesi, ortada başlık + alt başlık, sağda ✕. Üç eşit **eylem karosu**: birincil mavi dolu ("🚗 8 dk."), ikinciller açık mavi ("Ara", "Web Sitesi"). Altında "Ayrıntılar" (etiket solda gri, değer sağda mavi). En altta yüzen araç çubuğu (+ ☆ …). | İstasyon kartı: karolar "Yol tarifi · 12 dk" (marka yeşili dolu), "Haritalarda aç", "Puan ver". Bölümler: Soketler, Fiyat, Doluluk, Puanlar, Ayrıntılar. |
| **Yol tarifi**             | "Yol Tarifi" büyük başlık + ✕. Ulaşım modu segmenti. Durak kartı: "Konumum" → hedef (tutamaçlı), "+ Durak Ekle". Seçenek hapları ("Şimdi ⌄", "Kullanma ⌄"). Rota kartı: "8 dk." iri, "TVZ 14:25 · 4,0 km", "En Hızlı", sağda buton. Haritada rota üstünde **süre balonu** ("8 dk. En Hızlı", seçili = mavi dolu).            | Ulaşım modu yok (yalnız araç). Seçenek hapı: "Araç: … ⌄". Rota kartında "Başlat" (yeşil). Altta "Rota üzerindeki istasyonlar". |
| **Profil dairesi**         | Karartılmış harita üstünde modal sayfa: büyük avatar, "Apple Hesabı", "Hesabınıza giriş yapın ›"; gruplu liste — renkli yuvarlak kare ikonlar: Yerler (0 ›), Raporlar, Çevrimdışı Haritalar (İndir ›), Tercihler (Sürüş ›).                                                                                                      | Hesap sayfası: Araçlarım, Tercihler, Hesap Ayarları, Destek, Yasal, Çıkış / misafir girişi.                                  |
| **Tercihler**              | Büyük başlık + ✕; gruplu listeler, gri bölüm başlıkları, onay işaretleri ve anahtarlar (toggle).                                                                                                                                                                                                                               | Aynı liste dili: harita, istasyon filtreleri, araç, rota tercihleri.                                                        |
| **Harita modları**         | Kompakt sayfa, dört küçük resimli karo (Keşfedin / Sürüş / Toplu Taşıma / Uydu), seçili mavi çerçeve, altta veri atfı.                                                                                                                                                                                                         | Standart / Uydu / Hibrit karoları + Trafik anahtarı + Google atfı.                                                          |
| **Kategori araması**       | Pinler kategori renginde daire. **Gruplama: daire içinde sayı ("3") + altında "Shell +2 tane daha"**; çok uzaklaşınca tek balon "Opet +24 tane daha". Haritayla oynanınca sayfa en küçük kapsüle iner. Sayfada filtre hapları satırı + sağda sürüş süresi karolu satırlar.                                                         | İstasyon kümeleri tam bu desende (bkz. "Gruplama").                                                                         |

## Kararlar (gerekçeleriyle)

### K1 — Harita zemini Google kalıyor

iOS'ta MapKit'e geçmek Apple görünümüne en kısa yoldu ama **kullanıcı kararı:
"harita zemini google kalsın"** (2026-09-17). Apple'ın soluk renk paleti
`customMapStyle` ile yaklaştırılır (arazi krem, yollar beyaz + gri kenar, su açık
mavi, park açık yeşil, POI gürültüsü kısık). `PROVIDER_GOOGLE`, Google atıfları
ve `LegalLinks`'teki Google şartları olduğu gibi kalır.

### K2 — Ana sayfa: `@gorhom/bottom-sheet` 5 + Reanimated 4 + Gesture Handler

Apple'ın sayfası üç basamaklı, hıza duyarlı yaylı, içerik kaydırmasıyla sürüklemeyi
devralan bir sayfa. Mevcut `BottomDrawer` (`Animated` + `PanResponder`) yalnız
tutamaçtan sürükleniyor ve liste kaydırmasını devralamıyor. Bunu elle çözmek
gorhom'un yıllardır çözdüğü sorunu yeniden yazmak olur.

- `react-native-reanimated` **4.5.1**, `react-native-worklets` **0.10.1**,
  `react-native-gesture-handler` **~2.32.0** — üçü de Expo SDK 57'nin
  `bundledNativeModules.json` matrisinde; `npx expo install` ile kurulur
  (elle sürüm yazılmaz).
- `@gorhom/bottom-sheet` **^5.2.14** — saf JS; peer'i `reanimated >=4` destekliyor
  (npm, 2026-05-09).
- Bedel: native bağımlılık → bir kez tam yeniden derleme (`npm run ios`).
  `kararlar.md`'deki "native paket eklemek 5-10 dk" gerekçesi o gün için
  doğruydu; v2'nin hedefi (Apple sadakati) bu bedeli karşılıyor.

**Neden native `formSheet` değil (ana sayfa için):** `react-native-screens`
`presentation: 'formSheet'` iOS 26'da gerçek Liquid Glass sayfası verir ama
(a) basamağı programatik değiştirme API'si yok (arama odağı → büyük, istasyon
seçimi → orta, harita sürükleme → küçük şart), (b) yalnız basamak değişince
olay veriyor, sürekli konum vermiyor → kontroller sayfayla birlikte akamaz.
**Modal sayfalar** (Hesap, Tercihler, Filtreler, Harita Modları, Araç formu,
Puan ver) bu iki şeye ihtiyaç duymadığı için **native `formSheet`** olur —
Apple'la birebir.

### K3 — Yerel Liquid Glass, SF Symbols, haptic

- `expo-glass-effect` **~57.0.3**: `GlassSurface` iOS 26+'da yerel
  `GlassView`'a geçer (`isLiquidGlassAvailable()`), değilse bugünkü
  `BlurView` + yıkama yoluna düşer. Çağrı yerleri değişmez.
- `expo-symbols` **~57.0.3**: Apple Haritalar'ın ikonları SF Symbols. Yeni
  `Icon` bileşeni iOS'ta `SymbolView`, Android'de `MaterialCommunityIcons`
  eşleniği çizer. **İstisna:** harita `Marker` içleri MCI kalır — Google iOS
  işaretçiyi bitmap'e çeviriyor, yerel `SymbolView`'ın bu anlık görüntüye
  girmesi doğrulanmadı; risk almıyoruz.
- `expo-haptics` **~57.0.3**: dokunsal geri bildirim.

### K4 — Tek ekran, panel yığını

`Tabs` kalkar. Kök yığın:

```
oturum yok → Login | Register                      (değişmez)
oturum var → Home          HomeScreen: harita + MapSheet + yüzen kontroller
             Navigation    NavScreen (tam ekran sürüş, fade)
             Account       formSheet — hesap/profil menüsü
             Settings      formSheet — ad, şifre, hesabı sil
             Vehicles      formSheet — araç listesi
             VehicleForm   formSheet — araç ekle/düzenle
             Preferences   formSheet — tercihler (harita + istasyon filtreleri)
             MapModes      formSheet (içeriğe göre) — Standart/Uydu/Hibrit + Trafik
             StationFilters formSheet — HPC/DC/AC, en düşük güç, özel istasyonlar
             RateStation   formSheet — puan/yorum yaz
             StationDetail formSheet — yalnız NavScreen'den (StationDetailContent'i paylaşır)
```

`MapSheet`'in içi bir **panel yığını** (Apple'da yer kartı → yol tarifi → ✕ →
yer kartına dönüş, incelemede görüldü):

| Panel                        | Açılış basamağı | İçerik                                                                                    |
| ---------------------------- | --------------- | ----------------------------------------------------------------------------------------- |
| `home`                       | küçük (açılış)  | Arama çubuğu + avatar; orta/büyükte Hızlı Bul, Yakındaki İstasyonlar, Son Arananlar        |
| `search` (`mode`)            | büyük           | Birleşik arama. `mode`: `explore` · `destination` · `origin` · `addStop`                   |
| `category`                   | orta            | "DC istasyonlar" gibi kategori sonucu: filtre hapları + liste; harita yalnız onları gösterir |
| `stationList`                | büyük           | Eski İstasyonlar sekmesi: il/ilçe, sıralama, filtre                                         |
| `station`                    | orta            | İstasyon kartı (Apple yer kartı deseni)                                                     |
| `place`                      | orta            | Gidilecek yer kartı                                                                         |
| `directions`                 | orta            | "Yol Tarifi": duraklar, araç, rota kartları, rota üstü istasyonlar                          |
| `routeStations`              | büyük           | Rota üzerindeki tüm istasyonlar (sıralama/filtre, "Durağa ekle")                            |

Yığın saf bir reducer'dır (`src/utils/sheetPanels.ts`, testli): `push`, `pop`,
`replaceTop`, `reset`, `setDetent`. Her panel kendi son basamağını hatırlar;
`pop` önceki paneli o basamakta geri getirir.

**Harita etkileşimi:** kullanıcı haritayı sürükleyince `home`/`search`
panellerinde sayfa **küçük** kapsüle iner (Apple); diğer panellerde büyükse
ortaya iner, küçülmez (kart görünür kalır).

### K5 — Sayfa ölçüleri ve katmanları

| Basamak | Görünür yükseklik                               | Yan boşluk | Köşe  | Zemin                      |
| ------- | ----------------------------------------------- | ---------- | ----- | -------------------------- |
| küçük   | 64 pt (yalnız arama satırı) + alt güvenli alan payı | 16 pt      | tam   | cam                        |
| orta    | ekranın %45'i                                    | 8 pt       | 32 pt | cam                        |
| büyük   | ekran − (üst güvenli alan + 10 pt)               | 0          | 32 pt (üst) | opak `colors.groupedBackground` |

Yan boşluk, köşe ve opaklık `animatedIndex` ile **sürekli** geçer (sıçramaz).
Küçük basamakta sayfa ekranın altından `max(altGüvenliAlan − 6, 12)` pt yukarıda
yüzer.

**Yay (spring):** `damping 28 · stiffness 260 · mass 0.9` — Apple sayfasına
yakın, hafif esneme; token `motion.sheetSpring`.

**Yüzen kontroller:** sağda 16 pt içeride, sayfanın üst kenarının 12 pt üstünde,
`animatedPosition`'a bağlı (sürükleme anında da birlikte akar). Dikey cam kapsül,
48 pt genişlik, iki tuş: **Harita modları** (`map`) ve **Konum** (`location` →
takipteyken `location.fill`, ikinci dokunuşta pusula yönü
`location.north.line.fill`). Orta basamağın üstüne çıkınca solar (opaklık 0,
dokunulmaz). **+/− tuşları kalkıyor** (Apple'da yok; kıstırma yakınlaştırması var).

**Sol üst:** durum çipi (cam kapsül, Apple'ın hava durumu yeri) — "İstasyonlar
yükleniyor", "İstasyonları görmek için yakınlaş", hata. Harita kuzeyden
döndürülmüşse altında pusula dairesi çıkar, dokununca kuzeye döner.

### K6 — Birleşik arama

Tek kutu, yer tutucu: **"İstasyon veya yer ara"**. Sağında avatar dairesi
(hesaplı: baş harfler marka zemininde; misafir: `person.crop.circle`); odakta
✕ cam daireye dönüşür.

- **Boş odak:** "Son Arananlar" (istasyon + yer karışık, en fazla 8, ikon
  türü söyler) ve "Yakında Bul" (Hızlı şarj (DC) · Ultra hızlı (HPC 150 kW+) ·
  AC şarj · Aracıma uygun (varsayılan araç varsa) · Tüm istasyonlar).
- **Yazınca** (istasyonlar ≥ 2 harf, yerler ≥ 3 harf, 350 ms gecikme):
  1. **İstasyonlar** bölümü — `IconCircle` şimşek, DC `colors.dc` / AC
     `colors.ac` / bilinmiyor `colors.inkSoft`; başlık (eşleşen kısım kalın),
     alt satır "2,1 km · Operatör · İlçe", sağda "150 kW" (`type.data`).
     Dokununca `station` paneli.
  2. **Yerler** bölümü — `IconCircle` **gri** zemin, türe göre glif (şehir
     `building.2`, ilçe `map`, adres `mappin`, POI `mappin.circle`, yemek
     `fork.knife`, akaryakıt `fuelpump`); alt satır "4,0 km · adres"; sağda
     marka yeşili **rota oku** düğmesi (`arrow.triangle.turn.up.right.diamond.fill`)
     → doğrudan `directions`. Satıra dokunmak `place` paneli.
  3. TomTom'un `charging` türündeki yer sonuçları **Yerler'de gösterilmez**
     (istasyonlar zaten bizim veriden geliyor; ikisi yan yana kafa karıştırır).
- **İstasyon arama kapsamı:** yüklü iller + kullanıcının bulunduğu il (arama
  açılınca `ensureProvince`). Türkiye çapı isim indeksi v2 kapsamı dışı.
- **`mode`**: `destination`/`origin`/`addStop` modunda seçim `directions`
  paneline geri yazılır; `origin` modunda en üstte "Konumum" satırı.
- Turuncu (`colors.dc`) yemek/akaryakıt için **kullanılmaz** — anlamı DC şarj.
  Yer ikonları bu yüzden hep gri.

### K7 — Gruplama (kümeleme)

**Kütüphane:** `supercluster` ^9.1.0 (saf JS, KD-ağacı; 15 bin nokta indeksi
~50 ms'nin altında kurulur, her çerçeve sorgusu milisaniye).

**"km sınırı" nasıl işliyor:** sabit bir km eşiği her yakınlıkta çalışmaz —
Türkiye görünümünde hiçbir şey birleşmez, sokak görünümünde her şey birleşir.
Bu yüzden eşik **ekranda 56 pt** olarak tanımlanır; iki istasyon ekranda
birbirine 56 pt'den yakınsa tek balona girer. Bu, haritanın yakınlığına göre
şu gerçek mesafelere denk gelir (40,7° enlem, Sakarya):

| Yakınlık (zoom) | Örnek görünüm        | Birleşme mesafesi |
| --------------- | -------------------- | ----------------- |
| 6               | Türkiye'nin yarısı   | ~105 km           |
| 8               | Marmara bölgesi      | ~26 km            |
| 10              | Sakarya ili          | ~6,5 km           |
| 12              | Adapazarı–Serdivan   | ~1,6 km           |
| 14              | mahalle              | ~410 m            |
| 15              | sokak                | ~200 m            |
| **≥ 16**        | yakın sokak          | **gruplama yok — her istasyon ayrı** |

Parametreler: `radius: 56`, `extent: 256`, `maxZoom: 15`, `minPoints: 2`.
Yakınlık çerçeveden hesaplanır: `z = log2(genişlikPt · 360 / (256 · boylamDeltası))`.

**Kapsam katmanları:**

1. **İl özeti** (çerçeve 12'den fazla ili kesiyorsa): her il için tek balon,
   il merkezinde, `provinceStationCounts` sayısıyla (Mirza A2). Dokununca ilin
   sınır kutusuna yakınlaşır. Sayılar gelmediyse yalnız yüklü iller kümelenir.
2. **Küme** (≤ 12 il): kesişen iller yüklenir (`ensureProvince`, oturum boyunca
   bellekte), filtreler uygulanır, supercluster çerçeve (+%15 pay) sorgusu.
   En fazla 250 öğe.
3. **Tek istasyon** (zoom ≥ 16 ya da kümede 1 nokta).

Eski `MAX_PINS = 150` ve `tooWide` (25 km) sınırı haritada kalkar — kümeler
zaten sayıyı düşürüyor. (`useAreaStations` başka tüketici kalırsa korunur.)

**Görünüm (Apple deseni, bizim renklerle):**

- **Küme balonu:** marka yeşili dolu daire, 2 pt beyaz kenar, gölge, içinde
  beyaz sayı (`type.data` kalın). Çap sayıya göre: 2–9 → 34 pt · 10–99 → 40 ·
  100–999 → 46 · 1000+ → 52 (1000+ "1,2 B" biçiminde). Renk bilinçli olarak
  DC/AC değil: karışık bir kümeyi turuncuya boyamak "hepsi DC" yalanı olur.
- **Tek istasyon pini:** 30 pt daire, DC turuncu / AC teal / bilinmiyor
  `inkSoft`, beyaz şimşek, 2 pt beyaz kenar. Zoom ≥ 15'te altında ad etiketi
  (en fazla 18 harf + "…").
- **Seçili pin:** 44 pt daire + alt uç (Apple balonu) + altında ad; `key`'e
  seçili durum katılır (Google bitmap önbelleği — `kararlar.md` →
  "marker bitmap tuzağı").
- **İl balonu:** küme balonuyla aynı, altında il adı.
- **Dokunma:** kümeye dokununca `getClusterExpansionZoom` yakınlığına, küme
  merkezine animasyonlu gider (400 ms). ≤ 50 yapraklı kümede yaprakların sınır
  kutusuna `fitToCoordinates`.
- Rota panelinde harita koridor istasyonlarını da aynı kümeleme ile çizer
  (`MAX_KORIDOR_PIN = 80` kalkar).

### K8 — Dokunma geri bildirimi ve hareket

**Kural:** uygulamada dokunulabilen **her** öğe `PressableScale`'den geçer.
`src/screens/**` ve `src/components/**` içinde `react-native`'den `Pressable`,
`TouchableOpacity`, `TouchableHighlight`, `TouchableWithoutFeedback` import'u
ESLint (`no-restricted-imports`) ile yasak — tek istisna `PressableScale.tsx`.

| Öğe                               | Basınca ölçek | Opaklık | Haptic                         |
| --------------------------------- | ------------- | ------- | ------------------------------ |
| Kart / liste satırı               | 0.98          | 0.9     | yok (kaydırmada titretme)       |
| Eylem karosu, buton               | 0.96          | 0.9     | `impactLight` (birincil eylemde) |
| Yuvarlak ikon tuşu, çip           | 0.90          | 0.85    | `selection`                    |
| Anahtar / seçim / sekme           | 0.94          | —       | `selection`                    |
| Başlat, Bitir, Sil (kritik)       | 0.96          | 0.9     | `impactMedium`                 |

- Basma: `withSpring(ölçek, { damping 20, stiffness 400 })`; bırakma aynı yayla
  1'e (`motion.pressSpring`).
- **Hareketi azalt** açıksa (`useReducedMotion`) ölçek yok, yalnız opaklık.
- **Panel geçişleri:** giren panel `FadeIn` 180 ms + 8 pt aşağıdan; çıkan
  `FadeOut` 120 ms. Liste ekleme/çıkarma `LinearTransition`.
- **Çip/anahtar renk geçişi:** `interpolateColor` 150 ms.
- **Harita:** kamera animasyonları 350–500 ms (mevcut); küme açılması 400 ms.
- **Sınır:** Google işaretçileri bitmap olduğu için pinlerin içinde animasyon
  yok; seçim anında pin anahtar değişimiyle büyür (animasyonsuz). Bilinçli.

### K9 — Tema v2 (`src/theme/index.ts`)

Mevcut anahtarlar silinmez (tüketiciler temizlenene kadar). Eklenenler:

- **Renk:** `groupedBackground` (büyük sayfa zemini), `fill` (arama kutusu
  dolgusu, `rgba(118,118,128,0.12)` Apple tertiary fill karşılığı),
  `fillSecondary`, `tintSoft` (marka tonlu karo zemini), `link` (= `brand`),
  `destructive` (= `danger`), `placeIcon` (gri yer dairesi zemini).
- **Tipografi:** `largeTitle` 34/41 bold, `title2` 22/28 bold (bölüm başlığı:
  "Son Arananlar ›"), `headline` 17/22 semibold (satır başlığı), `subheadline`
  15/20, `footnote` 13/18. Eskiler (`display`, `title`…) yaşar.
- **Hareket:** `motion = { pressSpring, sheetSpring, duration: { fast 150, base 220, slow 350 } }`.
- **Sayfa ölçüleri:** `sheet = { collapsedContentHeight 64, mediumRatio 0.45, largeTopGap 10, radius 32, inset: { collapsed 16, medium 8, large 0 } }`.
- `TAB_BAR_KAPLAMA` temizlik görevinde (B10) silinir.

### K10 — Yeni ortak bileşenler (`src/components/`)

| Bileşen            | Görev                                                                                   |
| ------------------ | --------------------------------------------------------------------------------------- |
| `PressableScale`   | K8'deki geri bildirim; `feedback: 'row' \| 'tile' \| 'icon' \| 'toggle' \| 'critical'` |
| `Icon`             | SF Symbol adı + Android MCI eşleniği; `size`, `color`, `weight`                         |
| `IconCircle`       | Renkli dairede ikon (sonuç satırı, liste satırı) — `tone: 'dc' \| 'ac' \| 'brand' \| 'place' \| 'neutral' \| 'danger'` |
| `SearchBar`        | Apple arama kutusu: büyüteç, metin, temizle ✕; `onFocus`, `autoFocus`, `returnKeyType` |
| `CircleButton`     | Cam/dolgu yuvarlak tuş (✕, avatar, paylaş) — 44 pt                                       |
| `SectionHeader`    | "Son Arananlar ›" — `title2`, isteğe bağlı chevron + sağ eylem ("Temizle")              |
| `ListSection` + `ListRow` | Apple inset gruplu liste: beyaz kart, 16 pt iç boşluk, girintili ayraç; satır: ikon, başlık, alt başlık, sağ değer, chevron, anahtar, onay |
| `ActionTile`       | Yer kartındaki üç eşit karo; `primary` (marka dolu) / `secondary` (tonlu)               |
| `SheetHeader`      | Panel başlığı: sol yuvarlak tuş (isteğe bağlı), ortalı başlık + alt başlık **ya da** solda büyük başlık, sağda ✕ |
| `Chip`             | Filtre hapı (seçili/seçisiz, isteğe bağlı ⌄)                                            |
| `QuickFindButton`  | 64 pt tonlu daire + altında etiket (Apple "Yerler" dairesi)                              |
| `ClusterMarker`, `StationMarker`, `RouteLabelMarker` | K7 ve yol tarifi balonları                                  |

`GlassSurface` K3'e göre yerel cama geçer. Kaldırılacaklar (tüketici kalmayınca,
B10): `BottomDrawer`, `RoutePlanSheet`, `DestinationBar`, `MapControls`,
`ScreenPlaceholder`, `Sheet`, `TabNavigator`, eski `StationPin`.

## Panellerin ayrıntısı

### `home`

- **Küçük:** yalnız arama satırı (`SearchBar` + avatar `CircleButton`).
- **Orta/büyük:**
  1. **Hızlı Bul** — dört `QuickFindButton`: "Hızlı" (DC, `dcSoft` zemin),
     "Ultra" (HPC, `brandSoft`), "AC" (`acSoft`), "Aracıma uygun" (varsayılan
     araç yoksa "Araç ekle" → `VehicleForm`). Dokununca `category` paneli.
  2. **Yakındaki İstasyonlar ›** — `ListSection`, en yakın 3 (`useLiveLocation`);
     satır: `IconCircle` + ad + "1,2 km · 150 kW · Operatör". Başlık chevron'u →
     `stationList`.
  3. **Son Arananlar ›** — en yeni 3; chevron → tümü (büyük basamakta `search`
     boş hâli).
  4. Dipnot: TomTom atfı (yalnız listede TomTom kaynaklı istasyon varsa — Madde 17.3).
- **Konum izni yoksa:** Hızlı Bul yerine "Konum izni gerekli" kartı + "İzin
  ver" / "Ayarları aç". Harita Türkiye çerçevesinde açılır (mevcut davranış).
- **Google anahtarı yoksa:** bugünkü "Harita yapılandırılmamış" ekranı korunur.

### `station`

- `SheetHeader`: ortalı ad + "DC · 180 kW · Operatör"; sol yok; sağ ✕.
- `ActionTile` ×3: **Yol tarifi** (birincil, `car.fill`, etiket sürüş süresi
  hesaplanana kadar düz mesafe "4,2 km") · **Haritalarda aç** (`map`, Apple/
  Google seçimi `ActionSheetIOS`) · **Puan ver** (`star`, misafirde "Giriş yap"
  uyarısı).
- **Soketler** (`ListSection`): her soket bir satır — tür, güç, adet; canlı
  doluluk varsa "3/4 müsait" (yeşil) / "dolu" (`danger`).
- **Fiyat:** "≈ 7,49 ₺/kWh (DC)" + `footnote` "Operatörün ilan ettiği tarife;
  istasyonda değişebilir."
- **Puanlar:** ortalama yıldız + adet; son yorumlar; her yorumun "…" menüsü
  (`ActionSheetIOS`): Şikâyet et / Kullanıcıyı engelle (mevcut akışlar aynen).
  Kendi puanın varsa üstte "Senin puanın" satırı → `RateStation`.
- **Ayrıntılar:** Adres, Operatör, Erişim (Halka açık / Özel), Kaynak + atıf.
- **Dip:** "Sorun bildir" (destek e-postası).
- Harita: istasyona ortalanır, seçili pin.
- İçerik `StationDetailContent` bileşeninde; `StationDetail` formSheet'i
  (NavScreen) aynı bileşeni kullanır.

### `place`

- `SheetHeader`: ortalı ad + adres; sağ ✕.
- `ActionTile` ×3: **Yol tarifi** (birincil) · **Yakındaki istasyonlar** →
  `category` (merkez = bu yer) · **Haritalarda aç**.
- **Ayrıntılar:** Adres, mesafe. Harita: büyük gri yer pini.

### `directions` ("Yol Tarifi")

- `SheetHeader` büyük başlık solda + ✕.
- **Durak kartı** (`ListSection`): Başlangıç (`location.fill` marka; "Konumum")
  → [ara duraklar, her birinde kırmızı `minus.circle.fill` kaldır] → Varış;
  sağda **takas** tuşu; "**+ Durak Ekle**" satırı → `search(mode: addStop)`
  (istasyon ya da yer seçilebilir). Satıra dokunmak o durağı `search` ile
  değiştirir. Sürükleyerek yeniden sıralama v2 kapsamı dışı.
- **Seçenek hapları:** "Araç: Model Y ⌄" (araç listesi menüsü; hesap yoksa
  gizli) · "Rota üstü istasyonlar" (haritada göster/gizle anahtarı).
- **Rota kartları** (1–3 alternatif): "1 sa 42 dk" (`title2`), "Varış 16:25 ·
  142 km" (`subheadline` gri), etiket "En hızlı"/"Alternatif"; seçili kart
  marka çerçeveli; sağda **Başlat** (marka yeşili kapsül, `impactMedium`) →
  güvenlik uyarısı (mevcut `Alert`) → `Navigation`.
- **Rota üzerindeki istasyonlar ›** — ilk 3 satır, "+3 dk sapma" etiketi,
  "Aracına uygun" rozeti, sağda `plus.circle` "Durağa ekle"; chevron →
  `routeStations`.
- **Dip:** "Rota ve sapmalar: © OpenStreetMap katkıcıları · OSRM" (ODbL,
  zorunlu).
- **Harita:** seçili rota 7 pt `brand` (altında 10 pt `brandPressed` kontur),
  alternatifler 6 pt `inkMuted` (dokununca seçilir), geçilen kısım
  `routeTraveled`; her rotada ~%40 noktasında **süre balonu**
  (`RouteLabelMarker`: seçili = marka dolu + beyaz yazı, alternatif = beyaz +
  koyu yazı); başlangıç noktası (`RouteStartDot`), varış pini. Rota değişince
  `fitToCoordinates` (mevcut `HARITA_KENARI` + `mapPadding` kuralı).
- **Korunan davranışlar** (RouteScreen'den, `kararlar.md`'de gerekçeli):
  haritaya uzun basınca hedef + geç dönen ters-geocode yarış koruması
  (`varisIdRef`), canlı takip + `onPanDrag` ile durma, "konumuma dön"
  animasyonu sırasında `setCamera` çağırmama (`ortalaniyorRef`), rota
  değiştiği geçişte takibin sığdırmayı ezmemesi (`rotaDegistiRef`), ilk konuma
  iki kilitli odaklanma.

### `stationList`, `category`, `routeStations`

- Başlık + ✕; **çip satırı:** [filtre ikonu → `StationFilters`] [Konum:
  "Yakınımda ⌄" / "Sakarya · Serdivan ⌄" → mevcut `ProvincePicker` modalı] [Sırala:
  "Mesafe ⌄" → `ActionSheetIOS`].
- Liste satırı `ListRow`; dokununca `station` paneli (harita ortalanır).
- `category`: harita yalnız o kategoriye uyan istasyonları kümeler.
- Mevcut sıralama/filtre mantığı (fiyat ayrıştırma, en düşük kW, AC/DC, özel
  istasyonlar) korunur; filtre durumu ekran state'inden **ortak mağazaya**
  taşınır (Mirza A4) — harita, listeler ve `StationFilters` aynı kaynağı okur.

### Modal sayfalar (native `formSheet`)

- **Account:** büyük avatar (baş harfler), ad, e-posta; misafirde "Misafir" +
  "Giriş yap veya hesap oluştur ›". Gruplu liste, renkli yuvarlak kare ikonlar:
  Araçlarım (sayı ›) · Tercihler (›) · Hesap Ayarları (›, misafirde yok) ·
  Destek (e-posta) · Yasal (KVKK / Gizlilik / Koşullar / Google şartları) ·
  Çıkış yap (kırmızı) / misafirde "Misafir hesabını sil". Basamaklar
  `[0.6, 1.0]`, tutamaç görünür.
- **Preferences:** Harita (harita tipi, trafik), İstasyonlar (özel istasyonları
  göster, en düşük güç varsayılanı), Araç (varsayılan araç).
- **MapModes:** "Harita Modları" başlık + ✕; üç resimli karo (tema renkleriyle
  çizilmiş basit önizleme görselleri, `assets/map-modes/`), seçili marka
  çerçeve; "Trafik" anahtarı; dipte "Harita verileri © Google".
- **StationFilters:** Şarj tipi (HPC/DC/AC çoklu onay), En düşük güç (çipler),
  Erişim (özel istasyonlar anahtarı), Aracıma uygun (anahtar), "Sıfırla".
- **Settings, Vehicles, VehicleForm, RateStation:** mevcut form mantığı aynen,
  Apple gruplu liste diliyle. **Asenkron veri deseni korunur:** form ayrı
  bileşen + `key={veri?.id ?? 'yeni'}` (projede iki kez yaşanan hata).
- **Login/Register:** Apple düzeni (ortalı logo, gruplu alanlar, marka birincil
  buton); KVKK kutusu ve bağlantılar aynen.

### `Navigation` (sürüş)

- Üstte **koyu manevra kartı** (Apple sürüş kartı: `colors.ink` zemin, 32 pt
  beyaz ok, mesafe `largeTitle`, sokak adı `headline`) — cam değil (mevcut
  gerekçe: direksiyonda okunabilirlik).
- Altta **cam sayfa** (gorhom, iki basamak): küçükte "Varış 16:25 · 23 dk ·
  18 km" + kırmızı "Bitir" kapsülü; büyükte rota üstü istasyonlar listesi
  ("Durağa ekle").
- Sağda aynı yüzen kontrol kapsülü (konum/pusula). Mevcut pusula/GPS yön
  seçimi, 2° eşik, `useKeepAwake`, "Rotadan çıktın" bandı korunur.

## Veri ve servis sözleşmeleri (Phase 0 — ikisi de buradan dallanır)

Mirza'nın katmanında yeni imzalar; Phase 0'da **tipler + çalışan basit
gövdeler** (stub değil, basit sürüm) `main`'e girer. Selim arayüzü bunlara
bağlar; Mirza gövdeleri gerçek sürümle değiştirir, **imza değişmez**.

```ts
// src/types/map.ts
export type MapItem =
  | { kind: 'station'; id: string; coords: Coords; station: Station }
  | { kind: 'cluster'; id: string; coords: Coords; count: number; expansionZoom: number;
      bounds: { north: number; south: number; east: number; west: number } | null }
  | { kind: 'province'; id: string; coords: Coords; count: number; province: string;
      bounds: { north: number; south: number; east: number; west: number } };

export interface MapViewport {
  region: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
  /** Harita görünümünün genişliği (pt) — zoom hesabı için. */
  widthPt: number;
}

export type StationCategory = 'dc' | 'hpc' | 'ac' | 'compatible' | 'all';

export type MapType = 'standard' | 'satellite' | 'hybrid';

// src/types/search.ts
export type SearchResult =
  | { kind: 'station'; id: string; station: Station; distanceM: number | null }
  | { kind: 'place'; id: string; place: PlaceResult; distanceM: number | null };

export interface SearchSections {
  stations: SearchResult[]; // kind === 'station'
  places: SearchResult[];   // kind === 'place'
}
```

```ts
// src/hooks/useMapStations.ts
export function useMapStations(
  viewport: MapViewport | null,
  options?: {
    category?: StationCategory;                     // varsayılan 'all'
    vehicleConnectors?: readonly ConnectorType[];   // 'compatible' için, referansı stabil
    source?: readonly Station[];                    // verilirse il yerine bu liste (rota koridoru)
  },
): { items: MapItem[]; loading: boolean; error: string | null; zoom: number;
     scope: 'provinces' | 'stations' };

// src/hooks/useUnifiedSearch.ts
export function useUnifiedSearch(query: string, near: Coords | null): {
  sections: SearchSections; loading: boolean; error: string | null;
};

// src/store/mapPreferences.ts  (AsyncStorage'da kalıcı)
export const useMapPreferences: UseBoundStore<{
  mapType: MapType; showsTraffic: boolean;
  setMapType(t: MapType): void; setShowsTraffic(v: boolean): void;
}>;

// src/store/stationFilters.ts  (genişler — mevcut showRestricted korunur)
//   + tiers: ReadonlySet<'hpc' | 'dc' | 'ac'>, minPowerKw: number | null,
//   + onlyCompatible: boolean, toggleTier, setMinPowerKw, setOnlyCompatible, reset
//   + passesStationFilters(station, values, vehicleConnectors?), stationMatchesTier,
//     isCompatible, categoryPredicate
```

Phase 0 basit gövdeleri: `useMapStations` kümelemeden `useAreaStations`'ı
`MapItem[]`'e çevirir; `useUnifiedSearch` yüklü istasyonlarda ada göre süzme +
`usePlaceSearch`; `mapPreferences` bellek içi. Mirza bunları A1–A4'te gerçekler.

**Firestore (Mirza A2):** `meta/provinceStationCounts` belgesi
`{ counts: Record<il, number>, updatedAt }` — tarama/dedupe script'lerinin
sonunda yazılır, ayrı `npm run province-counts` komutu da olur.
`firestore.rules`: `allow read: if true; allow write: if false;` + Console'a
yapıştırma.

## Hata ve boş durumlar

- İstasyon yükleme hatası → sol üst durum çipi kırmızı + sayfadaki listelerde
  "İstasyonlar alınamadı · Tekrar dene".
- Arama hatası → sonuç kartında tek satır "Arama yapılamadı. İnternet
  bağlantını kontrol et."
- Rota hatası → `directions` panelinde rota kartları yerine hata kartı +
  "Tekrar dene".
- İnternet yok + il yüklenmemiş → çip "Çevrimdışı — yüklü iller gösteriliyor".
- Konum yok → "Konumum" başlangıcı devre dışı; başlangıç araması istenir.

## Test ve doğrulama

- **Saf birim testleri (Vitest):** `sheetPanels` reducer; zoom hesabı ve
  kümeleme sorgusu (`queryMapItems`); birleşik arama sıralama/süzme
  (`mergeSearchResults`); `passesStationFilters`; son arananlar birleşik liste
  göçü (eski iki anahtar → tek liste).
- **Dört kapı** her görevde: `typecheck`, `lint`, `format:check`, `test`.
- **React Compiler kuralları:** reanimated shared value'lar render'da
  `.value` ile okunmaz (`useAnimatedStyle`/`useDerivedValue` içinde);
  `react-compiler-purity-reviewer` her hook/bileşen görevinde koşar.
- **Simülatör kabul turu** (`docs/sim-kabul-testleri.md`'ye v2 bölümü): ilk
  açılış kapsülü, üç basamak sürükleme + hız, arama (istasyon + yer ikonları),
  istasyon kartı, yol tarifi + durak ekle + başlat, kümeler (Türkiye → il →
  mahalle → tek pin), hesap sayfası, filtreler, harita modları, misafir akışı,
  sürüş ekranı. Her senaryonun ekran görüntüsü.
- **Gerçek cihaz:** Release derlemesi en güncel iOS'lu iPhone'da açılır
  (iOS 27 kuralı) — native bağımlılıklar eklendiği için zorunlu.

## Kapsam dışı (v2)

Koyu mod · yürüme/toplu taşıma/bisiklet · favori yerler (Ev/İş) · durak
sürükleyerek sıralama · Türkiye çapı istasyon isim indeksi · sesli arama ·
çevrimdışı haritalar · iPad · Android'e özel cila (Android derlenir ve çalışır,
ama görsel sadakat hedefi iOS).

## Görev bölüşümü (özet — ayrıntı plan dosyasında)

- **Phase 0 (Selim, önce `main`'e):** bağımlılıklar + `GestureHandlerRootView`
  + sözleşme tipleri + basit hook/store gövdeleri + tema v2 token'ları.
- **Track A (Mirza):** A1 kümeleme hook'u · A2 il sayıları (script + Firestore
  + kural) · A3 birleşik arama · A4 filtre + harita tercihi mağazaları ·
  A5 NavScreen Apple sürüş görünümü · A6 Login/Register/Settings/Vehicles/
  VehicleForm formSheet içerikleri.
- **Track B (Selim):** B1 tasarım sistemi bileşenleri · B2 navigasyon + Home
  iskeleti · B3 MapSheet + panel yığını + yüzen kontroller · B4 home + arama ·
  B5 istasyon + yer kartları + puan verme sayfası · B6 yol tarifi · B7 harita katmanı (kümeler,
  pinler, rota balonları, harita stili) · B8 hesap + tercihler + filtreler +
  harita modları + liste panelleri · B9 PressableScale ESLint kuralı + geri
  bildirim taraması · B10 eski ekran/bileşen temizliği + kabul turu + `main`.
