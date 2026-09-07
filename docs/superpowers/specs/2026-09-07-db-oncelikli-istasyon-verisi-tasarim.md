# Tasarım — DB öncelikli istasyon verisi (harita + il/ilçe + her yer)

Tarih: 2026-09-07
Durum: onay bekliyor
İlgili: `kararlar.md` → "İl/ilçe bölge araması", "Google — il önbelleği zenginleştirme"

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

**DB önbelleği (`provinceStations/{il}`) zaten var** ama yalnızca dördüncü
yolun "il seçili" dalında kullanılıyor. `regionSearch.searchProvince` önce
`getCachedProvinceStations(il)` okuyor, yoksa canlı 3×3 ızgaraya düşüyor.
Harita, en yakın ve rota bu önbelleği hiç görmüyor.

**Tarama script'leri hazır** (`scripts/scanProvinceStations.ts` TomTom yoğun
32 km ızgara; `scripts/scanGoogleStations.ts` Google Places tamamlama) ama
Bartın dışında çalıştırılmadı. `provinceStations/{il}` belge şekli:
`{ province: string, stations: Station[], fetchedAt: Timestamp }`.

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
Reddedildi: Türkiye toplamı ~15–25 bin istasyon, birkaç MB — tek belgeye
sığmaz; koleksiyon olarak okumak on binlerce Firestore okuması (ücret +
yavaş).

### C — Harita için canlı arama + daha iyi önbellek/indeks

"Her şeyi DB'den oku" hedefini karşılamıyor ve kaydırma gecikmesini
kökten çözmüyor. Reddedildi.

### D — Cihaz içi SQLite (expo-sqlite), Firestore'dan senkron

İl belgeleri 30 günde bir SQLite'a indirilir, harita yerelde bounding
box ile sorgular. En hızlısı, çevrimdışı çalışır — ama yeni bağımlılık +
senkron katmanı; "kaydırmayı hızlandır" için A zaten yeterli. İleride bir
adım olabilir. Şimdilik YAGNI — reddedildi.

## Seçilen tasarım (A)

### 1. Veri modeli — `provinceStations/{il}`

Belge şekli genişletiliyor:

```
provinceStations/{il}
  province: string            // kanonik il adı (turkeyProvinces.ts)
  stationCount: number
  partCount: number           // 0 = istasyonlar bu belgede; >0 = parçalarda
  stations?: Station[]        // partCount === 0 iken
  sources: string[]           // ['tomtom'] veya ['tomtom','google']
  fetchedAt: Timestamp        // TomTom taraması
  googleEnrichedAt?: Timestamp

provinceStations/{il}/parts/{n}   // yalnızca büyük iller
  stations: Station[]
```

**Neden parçalama:** Firestore belge sınırı 1 MiB. Bir `Station` kaydı JSON
olarak ~0,4–0,8 KB; İstanbul/Ankara/İzmir gibi illerde 2000–4000 istasyon
sınırı aşabilir. Tarama script'i: serileştirilmiş boyut ~900 KB'ı aşarsa
istasyonları ~500'lük `parts/{n}` belgelerine böler, kök belgeye
`partCount` yazar. Küçük/orta iller (Türkiye'nin çoğu) tek belge, tek
okuma. Büyük iller kök + birkaç parça (istasyon sayısı kadar değil, parça
sayısı kadar okuma).

`Station` alanları stored şekille birebir aynı (scanner'ın `StoredStation`
interface'i zaten `src/types/station.ts`'i yansıtıyor) — okumada dönüşüm
yok.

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
  2. Belge var:
       partCount === 0 → data.stations
       partCount > 0   → parts/{0..n-1} paralel oku, birleştir
     → { stations, source: 'cache' }
  3. Belge yok → regionSearch.searchProvince(province) (canlı 3×3 ızgara)
     → { stations, source: 'live' }   // taranınca bu dal ölür
  4. Firestore okuması hata verirse (kural, ağ) → canlı ızgaraya düş.
```

`provinceStationsCache.ts` bu dosyaya taşınır/katılır (tek "önbellek
okuması" yeri). `regionSearch.ts` yalnızca canlı ızgara yardımcısı olarak
kalır; `useProvinceStations` artık repo'yu çağırır.

### 4. İl çözümleme — `src/services/provinceResolver.ts`

Saf, ağ yok. `turkeyProvinces` boundingBox verisini kullanır.

```
provincesForBounds(bounds): string[]
  boundingBox'ı `bounds` ile kesişen tüm illerin adı (sınırda 2–4 olabilir)

provinceForPoint(coords): string | null
  noktayı içeren kutular arasından merkezi en yakın il
  (kutular dikdörtgen, düzensiz şekiller üstünde — kesinlik gerekmiyor,
   sonuç zaten mesafeyle süzülüyor)

provincesForPolyline(points): string[]
  polyline'ın sınır kutusuyla kesişen iller
```

### 5. Ekran bağlantıları

| Ekran | Değişiklik |
| --- | --- |
| `MapScreen` | `useStations(merkez, yarıçap)` → yeni `useAreaStations(çerçeve)`: `provincesForBounds` → `ensureProvince` her biri için → depodan çerçeveye süzülmüş + merkeze uzaklığa göre sıralı + **en fazla N** (ör. 150) istasyon. `onRegionChangeComplete` sonrası yeni il yoksa yalnızca yeniden süzme (anlık). Çok geniş çerçevede (mevcut `tooWide`) yükleme yok, "yakınlaş" ipucu kalıyor. |
| `StationsScreen` | İl seçili → `useProvinceStations` repo'ya bağlanır (zaten önbelleğe bakıyordu, artık parça + canlı yedek de). İl seçili değil ("yakınım") → `provinceForPoint(gps)` → o ili yükle → 25 km'ye istemcide süz. İl/ilçe filtresi ve sıralama bugünkü gibi istemcide. |
| `MapScreen` en yakın çekmecesi | `useLiveLocation` → `provinceForPoint(gps)` ilini yükle → 5 km'ye süz, mesafeye göre sırala. Canlı `searchStations` yerine depo. |
| `RouteScreen` rota koridoru | `useRouteStations` → `provincesForPolyline` → hepsini yükle → koridor mesafesine istemcide süz. 20–30 canlı örnek arama yerine birkaç il okuması. |
| `StationDetailScreen` | Değişiklik yok (Station'ı parametreyle alıyor). Canlı doluluk (`useStationAvailability`) canlı kalıyor. |

### 6. Canlı kalan yollar

- **Doluluk** (`fetchAvailability` / `useStationAvailability`): DB'de
  `availability: 'unknown'`. Detay ekranı bugünkü gibi TomTom'a canlı
  soruyor (`availabilityId` DB'den geliyor).
- **Taranmamış il**: repo canlı 3×3 ızgaraya düşer — 81 il bitene kadar
  kalıcı yedek, script tamamlanınca kendiliğinden devre dışı.

### 7. Firestore kuralları

`provinceStations/{il}` zaten `allow read: if request.auth != null;
allow write: if false`. Eklenecek tek şey alt koleksiyon:

```
match /provinceStations/{il}/parts/{n} {
  allow read: if request.auth != null;
  allow write: if false;
}
```

Kural deploy'u ayrı iş (kararlar.md'de zaten bekleyen madde).

### 8. Tarama operasyonu

Kod tarafı bittiğinde, veriyi doldurmak elle:

1. `scripts/.credentials/firebase-adminsdk.json` (Firebase Console → Servis
   Hesapları) — sende var.
2. `.env` → `EXPO_PUBLIC_TOMTOM_API_KEY` (var), `GOOGLE_PLACES_API_KEY`
   (Cloud Console → "Places API (New)" + faturalandırma — **sen
   oluşturacaksın**).
3. `npm run scan-provinces` — birkaç gün üst üste (TomTom 2500/gün, script
   idempotent, taranan il atlanıyor).
4. Her il TomTom'dan geçtikten sonra `npm run scan-google-stations`.
5. 30 günde bir ikisini de tekrar çalıştır (`--force` ile).

Script'ler bu tasarımda güncellenecek: büyük illerde `parts/{n}` yazma,
kök belgeye `partCount`/`stationCount`/`sources` alanları.

### 9. Testler

- `provinceResolver` — saf, kolay: kutu kesişimi, nokta-içinde, sınır
  ilinde çoklu sonuç, polyline kutusu.
- `stationRepository` — Firestore mock: tek belge, parçalı belge,
  belge yok → canlı yedek, okuma hatası → canlı yedek.
- Depo `getStations` birleşim + tekilleştirme.
- Viewport süzme + N sınırı (saf yardımcı).

### 10. Aşamalı devreye alma

Kod her il taranmadan da güvenli: taranmamış il canlı ızgaraya düşüyor,
"veri yok" demiyor. Böylece kod merge edilebilir, tarama arkada ilerler.

## Kapsam dışı / riskler

- **Belge boyutu.** En büyük 3–5 ilde 1 MiB sınırı; çözüm `parts/{n}`
  parçalama (yukarıda). Gerçek sayılar ilk `scan-provinces`
  çalıştırmasından sonra netleşir — parça eşiği (~900 KB) ona göre
  ayarlanabilir.
- **Pin yoğunluğu.** Bir ilde binlerce istasyon; harita yalnızca çerçeveye
  düşenleri + en fazla N tanesini çiziyor. Kümeleme (clustering) bu
  tasarımda yok — gerekirse ayrı iş (yeni bağımlılık).
- **Firestore okuma ücreti.** İl başına 1 (+ büyük illerde birkaç) okuma,
  oturum boyunca önbellekli. Ücretsiz katman 50k okuma/gün — rahat. Yine de
  gerçek kullanımda ölçülmeli.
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
