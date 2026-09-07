# Tasarım — DB öncelikli istasyon verisi (harita + il/ilçe + her yer)

Tarih: 2026-09-07
Durum: **onaylandı (2026-09-07)** — yazma planı çıkarılıyor
İlgili: `kararlar.md` → "İl/ilçe bölge araması", "Google — il önbelleği
zenginleştirme", "İl-atama ve dedup — tarama şişmesi düzeltmesi"

> **Bu spec, tarama şişmesi düzeltmesinden (2026-09-07) sonra güncellendi.**
> O düzeltme ile: (a) `provinceForPoint(coords)` yardımcısı zaten
> `src/data/turkeyProvinces.ts` içinde var, (b) `provinceStations/{il}`
> belgeleri artık yalnızca o ile ait istasyonları tutuyor (iller-arası
> kopya yok), (c) en kalabalık il İstanbul ~1.400 istasyon — hiçbir belge
> 1 MiB sınırına yaklaşmıyor, yani **parçalama gereksiz**.

## Amaç

İstasyon verisini uygulamanın **her yerinde** (harita, İstasyonlar listesi,
en yakın çekmecesi, rota koridoru) canlı TomTom/OCM aramasından değil,
önceden taranıp Firestore'a yazılmış **il bazlı önbellekten** okumak.

Bunun getirdikleri:

1. **Harita hızlı kaydırılır.** Şu an her kaydırma bitişinde (`onRegionChangeComplete`)
   yeni merkez/yarıçap → 600 ms debounce → TomTom `nearbySearch` (gerekirse
   1 + 4 çeyrek isteği) → pin'ler yeniden çiziliyor. Ölçülen gecikme ~3 sn.
   DB öncelikli akışta: ilin istasyonları bir kez okunuyor, sonraki her
   kaydırma yalnızca bellekteki listeyi görünen çerçeveye göre **istemcide
   süzüyor** — ağ yok, anlık.
2. **İl/ilçe listesi Türkiye'nin tamamını kapsar.** 81 il TomTom ile
   taranıp (`scanProvinceStations.ts`), TomTom'da olmayanlar Google Places
   ile tamamlanıp (`scanGoogleStations.ts`) DB'ye yazıldığında, herhangi bir
   il/ilçe için "resmi olarak listelenmiş ve ulaşabildiğimiz" istasyonların
   tümü gösterilir.
3. **Tek veri yolu.** Bugün dört ayrı canlı arama yolu var; hepsi tek bir
   depo katmanından (`stationRepository`) geçer hâle gelir.

Google verisi için bilinen kısıt: TomTom'da olmayan istasyonları Google'dan
yalnızca **konum + isim** olarak alıyoruz ve **30 günde bir** kendimiz
yeniden çekiyoruz (script elle çalıştırılıyor, arkada sunucu yok).

## Mevcut durum (as-is)

Tüm istasyon aramaları `src/services/chargingStations.ts` →
`searchStations(center, radiusMeters)` üzerinden geçiyor: TomTom birincil,
OCM yedek, bellekte 10 dk önbellek (anahtar: tam `lat,lng,radius`), günlük
bütçe sayacı.

| Yol | Nerede | Nasıl |
| --- | --- | --- |
| Harita pin'leri | `MapScreen` → `useStations(çerçeveMerkezi, çerçeveYarıçapı)` | Her kaydırmada canlı arama, 600 ms debounce |
| En yakın (çekmece) | `MapScreen` → `useLiveLocation(gpsKonum)` | 300 m hareket / 2 dk'da bir `searchStations(gps, 5km)` |
| İstasyonlar listesi | `StationsScreen` | İl seçili değil → `useStations(gps, 25km)` canlı; il seçili → `useProvinceStations` → `regionSearch.searchProvince` |
| Rota koridoru | `RouteScreen` → `useRouteStations` | Polyline boyunca örnek noktalarda `searchStations` |

**DB önbelleği (`provinceStations/{il}`) zaten var ve dolu.** 2026-09-07
itibarıyla 76/81 il temiz taranmış (kalan 5 il TomTom günlük kotası
dolduğu için ertesi güne kaldı), ~12.571 benzersiz istasyon (11.874 TomTom
+ 697 Google). Belge şekli: `{ province, stations: Station[], fetchedAt,
filteredAt, googleEnrichedAt? }`. `filteredAt` = il-atamalı (temiz)
taramadan geçtiğinin işareti. `firestore.rules` Console'a publish edildi;
anonim/girişli okuma çalışıyor.

Ama bu önbelleği yalnızca dördüncü yolun "il seçili" dalı kullanıyor:
`regionSearch.searchProvince` önce `getCachedProvinceStations(il)` okuyor,
yoksa canlı 3×3 ızgaraya düşüyor. **Harita, en yakın ve rota bu önbelleği
hiç görmüyor** — bu spec'in çözdüğü boşluk.

## Yaklaşımlar

### A — İl kapsamlı bellek deposu, gerektikçe yükleniyor (ÖNERİLEN)

- Yeni `src/store/stationStore.ts` (Zustand): `Map<ilAdı, Station[]>` +
  il başına yükleme durumu.
- Yeni `src/services/stationRepository.ts`: "istasyonları getir" için tek
  kapı. `ensureProvince(ilAdı)` → `provinceStations/{ilAdı}` bir kez okunur,
  depoya konur. Taranmamış il için canlı ızgaraya (`regionSearch`) düşer —
  mevcut davranış korunur.
- Harita: görünen çerçevenin sınır kutusuyla kesişen il(ler)
  `turkeyProvinces` boundingBox'larından bulunur (nokta-kutu testi, veri
  zaten elde), depoya yüklenir; pin'ler depodaki istasyonların çerçeveye
  düşenleri **istemcide** süzülerek çizilir. Aynı il içinde kaydırma = ağ
  yok.
- İstasyonlar listesi / en yakın çekmecesi / rota koridoru: aynı depo;
  ilgili il(ler) yüklenir, sonra istemcide (il/ilçe filtresi, 5 km,
  koridor mesafesi) süzülür.
- Detay ekranı: `Station` nesnesini zaten navigasyon parametresiyle alıyor
  — değişiklik yok.
- Canlı TomTom/OCM: taranmamış il yedeği olarak **ve** `fetchAvailability`
  (canlı doluluk hâlâ canlı) için kalır.

**Neden A:** il başına tek Firestore okuması (oturum boyunca önbellekli);
il içinde kaydırmada sıfır ağ; il belgeleri tarama script'lerinin zaten
ürettiği şey; yeni yüzey az; yedek yol zaten var.

### B — Tek "tüm Türkiye" bloğu

Tüm istasyonlar tek belge/koleksiyonda, açılışta bir kez yüklenir.
Reddedildi: ~12,5 bin istasyon × ~0,5 KB ≈ 6 MB — tek belgeye (1 MiB)
sığmaz; koleksiyon olarak okumak 12,5 bin Firestore okuması (ücret +
yavaş açılış). İl bazlı bölme zaten var, onu kullanmak bedava.

### C — Harita için canlı arama + daha iyi önbellek/indeks

"Her şeyi DB'den oku" hedefini karşılamıyor ve kaydırma gecikmesini
kökten çözmüyor. Reddedildi.

### D — Cihaz içi SQLite (expo-sqlite), Firestore'dan senkron

İl belgeleri 30 günde bir SQLite'a indirilir, harita yerelde bounding
box ile sorgular. En hızlısı, çevrimdışı çalışır — ama yeni bağımlılık +
senkron katmanı; "kaydırmayı hızlandır" için A zaten yeterli. İleride bir
adım olabilir. Şimdilik YAGNI — reddedildi.

## Seçilen tasarım (A)

### 1. Veri modeli — `provinceStations/{il}` (DEĞİŞMİYOR)

Belge şu an ne ise o kalıyor — tarama script'leri zaten bu şekli yazıyor:

```
provinceStations/{il}
  province: string            // kanonik il adı (turkeyProvinces.ts)
  stations: Station[]         // yalnızca bu ile ait (provinceForPoint filtreli)
  fetchedAt: Timestamp        // TomTom taraması
  filteredAt: Timestamp       // il-atamalı taramadan geçti
  googleEnrichedAt?: Timestamp
```

**Parçalama yok.** Firestore belge sınırı 1 MiB; en kalabalık il İstanbul
~1.400 istasyon, kayıt başına ~0,5 KB → ~0,7 MB. Sınırın altında. Bir il
ileride ~4.000 istasyonu aşarsa (Türkiye'nin toplam EV altyapısı katlanırsa)
yeniden bakılır — şimdi kurmak YAGNI.

`Station` alanları stored şekille birebir aynı (scanner'ın `StoredStation`
interface'i `src/types/station.ts`'i yansıtıyor) — okumada dönüşüm yok.
`getDoc(provinceStations/{il})` → `data.stations as Station[]`.

### 2. `stationStore` (Zustand) — `src/store/stationStore.ts`

```
type ProvinceEntry =
  | { status: 'loading' }
  | { status: 'ready'; stations: Station[]; loadedAt: number; source: 'cache' | 'live' }
  | { status: 'error'; message: string };

stationStore:
  provinces: Record<string, ProvinceEntry>
  ensureProvince(name): Promise<void>   // repo'ya delege, sonuç store'a
  getStations(names: string[]): Station[]   // ready olanların birleşimi, id ile tekilleştirilmiş
  invalidate(name?)   // manuel/30-gün tazeleme kancası
```

Zustand seçimi projedeki mevcut desen (`authStore`, `vehicleStore`);
dinleyici oturumla başlıyor, hook'lar kendi aboneliğini açmıyor.

### 3. `stationRepository` — `src/services/stationRepository.ts`

Tek dışa açık işlev grubu:

```
loadProvince(name: string): Promise<{ stations: Station[]; source: 'cache' | 'live' }>
  1. provinceStations/{name} oku (getDoc).
  2. Belge var → { stations: data.stations, source: 'cache' }
  3. Belge yok → regionSearch.searchProvince(province) (canlı 3×3 ızgara)
     → { stations, source: 'live' }   // 5 il taranınca bu dal tamamen ölür
  4. Firestore okuması hata verirse (ağ) → canlı ızgaraya düş.
```

Mevcut `provinceStationsCache.ts` (`getCachedProvinceStations`) bu dosyaya
taşınır/katılır — tek "önbellek okuması" yeri. `regionSearch.ts` yalnızca
canlı ızgara yardımcısı olarak kalır; `useProvinceStations` artık repo'yu
çağırır.

### 4. İl çözümleme

`provinceForPoint(coords): string | null` **zaten var** —
`src/data/turkeyProvinces.ts` içinde, tarama şişmesi düzeltmesiyle eklendi
(noktayı içeren boundingBox'lar arasından merkezi en yakın il; hiçbirine
düşmezse `null`). Saf, ağ yok.

Bu spec iki tane daha ekliyor, **aynı dosyaya** (`src/data/turkeyProvinces.ts`
— `provinceForPoint` zaten orada, script'ler `@/` almadan import ediyor):

```
provincesForBounds(bounds): string[]
  boundingBox'ı görünen harita çerçevesiyle kesişen tüm illerin adı
  (sınırda 2–4 olabilir)

provincesForPolyline(points): string[]
  polyline'ın sınır kutusuyla kesişen iller (rota koridoru için)
```

### 5. Ekran bağlantıları

| Ekran | Değişiklik |
| --- | --- |
| `MapScreen` | `useStations(merkez, yarıçap)` → yeni `useAreaStations(çerçeve)`: `provincesForBounds` → `ensureProvince` her biri için → depodan çerçeveye süzülmüş + merkeze uzaklığa göre sıralı + **en fazla N** (ör. 150) istasyon. `onRegionChangeComplete` sonrası yeni il yoksa yalnızca yeniden süzme (anlık). Çok geniş çerçevede (mevcut `tooWide`) yükleme yok, "yakınlaş" ipucu kalıyor. |
| `StationsScreen` | İl seçili → `useProvinceStations` repo'ya bağlanır (zaten önbelleğe bakıyordu, artık tek kapıdan + canlı yedekle). İl seçili değil ("yakınım") → `provinceForPoint(gps)` → o ili yükle → 25 km'ye istemcide süz. İl/ilçe filtresi ve sıralama bugünkü gibi istemcide. Belge zaten il-atamalı olduğu için `province` alanına dayanan filtre gereksizleşiyor (ilçe filtresi `town` üzerinden kalıyor). |
| `MapScreen` en yakın çekmecesi | `useLiveLocation` → `provinceForPoint(gps)` ilini yükle → 5 km'ye süz, mesafeye göre sırala. Canlı `searchStations` yerine depo. |
| `RouteScreen` rota koridoru | `useRouteStations` → `provincesForPolyline` → hepsini yükle → koridor mesafesine istemcide süz. 20–30 canlı örnek arama yerine birkaç il okuması. |
| `StationDetailScreen` | Değişiklik yok (Station'ı parametreyle alıyor). Canlı doluluk (`useStationAvailability`) canlı kalıyor. |

### 6. Canlı kalan yollar

- **Doluluk** (`fetchAvailability` / `useStationAvailability`): DB'de
  `availability: 'unknown'`. Detay ekranı bugünkü gibi TomTom'a canlı
  soruyor (`availabilityId` DB'den geliyor).
- **Taranmamış il**: repo canlı 3×3 ızgaraya düşer — 5 il bitene kadar
  kalıcı yedek, tamamlanınca kendiliğinden devre dışı.
- **`chargingStations.searchStations` + `useStations`**: artık ekranlar
  doğrudan çağırmıyor; yalnızca `regionSearch`'ün canlı yedek yolunda
  kullanılıyor. Silinmiyor (yedek + doluluk bütçe sayacı orada), ama
  "ekranın ana veri kaynağı" olmaktan çıkıyor.

### 7. Firestore kuralları — DEĞİŞİKLİK YOK

`provinceStations/{il}` kuralı (`allow read: if request.auth != null; allow
write: if false`) yeterli ve **2026-09-07'de Console'a publish edildi**.
Parçalama olmadığı için alt koleksiyon kuralı da gerekmiyor.

### 8. Tarama operasyonu — büyük ölçüde tamam

Kimlik + anahtarlar hazır, script'ler il-atamalı sürümde çalıştı.
Kalan:

1. **5 il** (Uşak, Van, Yalova, Yozgat, Zonguldak) — TomTom günlük kotası
   dolduğu için 403 aldılar. Kota sıfırlanınca `npm run scan-provinces --
   --force` (76'yı `filteredAt` ile atlar, 5'ini yapar).
2. **~40 il** henüz Google ile zenginleştirilmedi — `npm run
   scan-google-stations` (tur başına ~$16, 2–3 tur).
3. **30 günde bir** ikisini de `--force` ile tekrar (Google saklama sınırı).

Bu spec'in **kod tarafı bu operasyondan bağımsız** ilerleyebilir:
taranmamış/eksik il canlı ızgaraya düşüyor.

### 9. Testler

- `provincesForBounds` / `provincesForPolyline` — saf: kutu kesişimi,
  sınır çerçevesinde çoklu sonuç, tek il, polyline kutusu.
  (`provinceForPoint` zaten var; onun için de birkaç vaka eklenebilir.)
- `stationRepository` — Firestore mock: belge var → cache, belge yok →
  canlı yedek, okuma hatası → canlı yedek.
- `stationStore.getStations` — birleşim + id ile tekilleştirme.
- Viewport süzme + `N = 150` sınırı (saf yardımcı).

### 10. Aşamalı devreye alma

Kod her il taranmadan da güvenli: taranmamış il canlı ızgaraya düşüyor,
"veri yok" demiyor. Böylece kod merge edilebilir, tarama arkada ilerler.

## Kapsam dışı / riskler

- **Belge boyutu — şu an sorun değil.** En kalabalık il İstanbul ~1.400
  istasyon (~0,7 MB), 1 MiB sınırının altında. Bir il ~4.000'i aşarsa
  yeniden bakılır.
- **Pin yoğunluğu.** İstanbul 1.400 istasyon; harita yalnızca çerçeveye
  düşenleri + merkeze en yakın `N = 150` tanesini çiziyor. Kümeleme
  (clustering) bu tasarımda yok — gerekirse ayrı iş (yeni bağımlılık).
- **Yakın-kopya istasyonlar.** DB'de ~1.100 çift `<60 m` farklı-id
  istasyon var (TomTom'un saha/cihaz granülerliği). Bu spec bunları
  birleştirmiyor — veri kalitesi işi, ayrı ele alınacak. Haritada yan yana
  iki pin olarak görünebilirler.
- **Firestore okuma ücreti.** İl başına 1 okuma, oturum boyunca önbellekli.
  Ücretsiz katman 50k okuma/gün — rahat. Gerçek kullanımda ölçülmeli.
- **Google 30 gün saklama.** Otomatik tazeleme yok; takvim hatırlatması +
  `--force` ile elle. TomTom saklama şartı (S7) hâlâ kısmen cevapsız.
- **Sahiplik.** Ağırlık `src/services/`, `src/hooks/`, `src/store/`
  (Mirza) ama `MapScreen.tsx`, `StationsScreen.tsx`, `RouteScreen.tsx`
  (Selim) da değişiyor. Selim yönlendirdi; kararlar.md'ye işlenecek,
  Mirza'ya haber verilecek.
- **`src/data/` sahiplik satırı** ve **"Durum" tablosu** bu işle birlikte
  güncellenecek (zaten bayat).

## Doğrulama (tasarım sonrası)

- `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`
  temiz.
- Simülatörde: harita kaydırma gecikmesiz pin gösteriyor; il seçince liste
  DB'den doluyor; taranmamış il canlı yedeğe düşüyor; rota koridoru
  çalışıyor.
- Gerçek cihaz + tam tarama sonrası kabul turu ayrı (kararlar.md).
