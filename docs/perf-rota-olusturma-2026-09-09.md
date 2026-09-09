# Rota oluştururken uygulama kasıyor — inceleme (2026-09-09)

**Durum:** Yalnız araştırma + belgeleme. Kod değişikliği YAPILMADI (istendiği gibi).
Çözümler aşağıda öncelik sırasıyla; uygulaması ayrı bir iş.

## 1. Belirti

Kullanıcı `RouteScreen`'de bir varış seçip rota oluşturunca (veya haritaya uzun
basınca, ya da `RoutePlanSheet`'te bir alternatif rotaya dokununca) uygulama
**belirgin biçimde donuyor / kare atlıyor**: harita rotaya sığma animasyonu
takılıyor, çekmece geç açılıyor, dokunuşlar birkaç saniye gecikiyor.

Ağ gecikmesi değil — OSRM cevabı geldikten **sonra**, ekran çizilirken oluyor.
Yani JS thread'i bloke eden CPU işi var.

## 2. Kök neden — kanıtla

### 2.1 Ana neden: `findStationsAlongRoute` Aşama-1 dik-mesafe döngüsü

`useRouteStations` (RouteScreen) rota seçilince
[`findStationsAlongRoute`](../src/services/routeStations.ts) çağırıyor. Aşama-1
şu döngü ([`routeStations.ts:104`](../src/services/routeStations.ts)):

```
for (const station of havuz) {
  const { progressMeters, perpendicularMeters } =
    projectOntoPolyline(station.coords, route.points, cumulative); // <-- pahalı
  if (perpendicularMeters <= perpGate) adaylar.push(...);
}
```

[`projectOntoPolyline`](../src/utils/geo.ts:152) rotanın **her segmentini**
geziyor (erken çıkış yok, ön-eleme yok). Maliyet = `havuz.length ×
route.points.length`. İki çarpan da büyük:

- **`route.points`** — [`routing.ts:100`](../src/services/routing.ts) OSRM'den
  `overview=full` istiyor: tam çözünürlüklü geometri, her OSM düğümü. 140 km'lik
  bir rota ~8.000, şehirlerarası uzun rota 20.000–40.000 nokta.
- **`havuz`** — [`getStations(iller)`](../src/store/stationStore.ts:75): rotanın
  geçtiği illerin **tüm** istasyonları, dik-mesafe eşiğinden ÖNCE. İstanbul'a
  dokunan bir rotada binlerce (İstanbul tek başına ~2.700).
- **Bbox ön-filtresi YOK** — rotadan 50 km uzaktaki istasyon bile tüm
  segmentlere karşı tam projekte ediliyor.

`geo.ts:113`'teki maliyet yorumu ("200 istasyon × 1000 segment = 200 bin işlem,
milisaniyeler") **OSRM geçişinden önce** yazılmış; artık geçerli değil.

**Ölçüm** (geo.ts'teki matematiğin birebir kopyası, Node/V8/JIT, M-serisi Mac —
telefonda Hermes'te JIT yok, ~3–8× daha yavaş):

| Senaryo | nokta | istasyon | iterasyon | süre (Mac/Node) | tahmini telefon |
| --- | --- | --- | --- | --- | --- |
| Serdivan→Kadıköy (~140 km) | 8.400 | 1.500 | 12,6 M | 160 ms | ~0,5–1,3 s |
| İstanbul'a dokunan, yoğun havuz | 12.600 | 4.000 | 50 M | 610 ms | ~2–5 s |
| İstanbul→Ankara (~450 km) | 36.000 | 6.000 | 216 M | 2.600 ms | ~8–20 s |

Döngü `async` fonksiyonun içinde ama **`await` ile bölünmüyor**
(`ensureProvince` beklentisi ile `routeMatrixLegs` arasında kesintisiz koşuyor)
→ tüm süre boyunca JS thread'i kilitli, animasyon/dokunuş donuyor.

### 2.2 `provincesForPolyline` koridor değil, bbox kullanıyor

[`provincesForPolyline`](../src/data/turkeyProvinces.ts:1873) rotanın
**dikdörtgen sınır kutusunu** alıp kesişen tüm illeri döndürüyor. Çapraz bir
rotada (İstanbul→Ankara) bu kutu rotanın hiç geçmediği illeri de kapsıyor
(Bursa, Kütahya, Çankırı…) → `havuz` gereksiz şişiyor, 2.1'in çarpanı büyüyor.

### 2.3 Harita: koridor istasyonu marker'larında üst sınır yok

[`RouteScreen.tsx:424`](../src/screens/RouteScreen.tsx) koridordaki **her**
istasyon için `<Marker><StationPin/></Marker>` çiziyor.
[`useAreaStations`](../src/hooks/useAreaStations.ts:17) harita pinlerini
`MAX_PINS = 150` ile sınırlıyor — **koridor listesinde böyle bir sınır yok**.
Serdivan–Kadıköy'de ~328 aday (kararlar.md), sapma filtresinden sonra ~150–250
marker. `react-native-maps` (Google provider) birkaç yüz marker'ı mount/update
ederken tökezliyor.

### 2.4 Her render'da Polyline/Marker dizileri yeniden kuruluyor

`RouteScreen`'de `useMemo`/`React.memo` yok (doğrulandı). Alternatif rota
polyline'ları ([`RouteScreen.tsx:407`](../src/screens/RouteScreen.tsx)) ve
istasyon marker'ları ([`:424`](../src/screens/RouteScreen.tsx)) her render'da
inline `.filter().map()` ile yeniden üretiliyor; `StationPin` de `memo` değil.
Rota oluşturma sırasında ard arda `setState` (`loading→routes→selectedId→
loading` + `fitToCoordinates` + animasyon boyunca `onRegionChangeComplete`→
`setCerceve` + `useRouteStations` çözülünce `setSnapshot`) her biri tam
`RouteScreen` re-render'ı → binlerce noktalı ~4 Polyline + yüzlerce Marker
elemanının reconcile'i.

### 2.5 `fitToCoordinates` tüm noktaları bridge'den geçiriyor

[`RouteScreen.tsx:104`](../src/screens/RouteScreen.tsx) (`useEffect`) ve
[`:382`](../src/screens/RouteScreen.tsx) (`onMapReady`) `selected.points`'in
**tamamını** (8.000–36.000 koordinat) native tarafa gönderiyor — iki kez.
Alternatif `<Polyline coordinates={r.points}>` de aynı büyüklükte veriyi her
render'da native'e taşıyor.

### 2.6 Alternatif rotaya dokununca her şey baştan

[`useRouteStations`](../src/hooks/useRouteStations.ts:41) effect'i `route`,
`connKey` ve `showRestricted` değişince yeniden koşuyor. `RoutePlanSheet`'te
bir alternatife dokunmak `selected`'ı değiştiriyor → 2.1'deki O(N×M) döngü +
yeni bir `/table` tur'u baştan → tekrar donma.

### 2.7 İlk rota: İstanbul il verisinin yüklenmesi + damgalanması

[`ensureProvince('İstanbul')`](../src/store/stationStore.ts:36) →
[`readParts`](../src/services/provinceStationsCache.ts:11): paralel çoklu
Firestore `getDoc` + ~2.700 istasyon nesnesinin parse'ı +
[`stampProvince`](../src/services/stationRepository.ts:17) (her istasyon için bir
spread). Oturumda tek sefer ama ilk rotanın kritik yolunda, ilk donmaya ekleniyor.

### 2.8 Aynı döngü navigasyonda da var (kapsam dışı ama ilgili)

[`useNavGuide`](../src/hooks/useNavGuide.ts:77) `findStationsAlongRoute`'u 30
sn'de bir çağırıyor → NavScreen'de de periyodik takılma riski. Bu belge yalnız
"rota oluşturma"yı kapsıyor; çözümler oraya da yarar.

## 3. Çözümler (öncelik sırasıyla)

> **Durum (2026-09-09):** A + B `main`'de (`7d245fb`), simülatörde ölçüldü —
> İstanbul→Ankara ölçeğinde Aşama 1 ~416 ms, toplam ~1,3 sn (ölçüm:
> `kararlar.md` → "rota-üstü istasyon perf düzeltmesi"). Kök neden kapandı;
> **C, D, H, I ve Selim tarafı E, F, G şimdilik gereksiz / düşük öncelikli** —
> yeniden kasma görülürse buraya dönülür.

### A. Aşama-1'e bbox ön-filtresi — **en yüksek etki / düşük risk**

`projectOntoPolyline`'dan önce istasyonu rotanın sınır kutusuna (+ ~1 km pay)
göre ele; kutu dışındakiler için pahalı hesap hiç çalışmasın. Rota bbox'ı zaten
`provincesForPolyline` içinde hesaplanıyor, dışarı alınabilir. İstasyonların
büyük çoğunluğu koridorun dışında → `projectOntoPolyline` çağrısı 10–50× azalır.
Sonuç birebir aynı (kutu, gerçek eşikten geniş).

### B. Hesap için polyline'ı seyrekleştir (decimate)

Dik-mesafe eşiği 600 m; 10–50 m nokta aralığı gereğinden ince. Hesap için
~200–500 noktalı seyreltilmiş bir kopya yeterli (her N. noktayı al ya da
Douglas–Peucker). Çizim `overview=full` kalabilir, sadece `findStationsAlongRoute`
seyrek diziyi kullanır. `M` çarpanını 20–50× düşürür. (Alternatif: OSRM'den ikinci
bir `overview=simplified` geometrisi istemek — ama tek istekte ikisi alınamıyor.)

> A + B birlikte: 216 M iterasyon → ~1–4 M; telefonda saniyeler → ~30–80 ms.

### C. `provincesForPolyline` yerine koridor bazlı il seçimi

Rota noktalarından örnekleyip [`provinceForPoint`](../src/data/turkeyProvinces.ts:1826)
ile gerçekten dokunulan illeri topla (bbox yerine). `havuz`'u küçültür, 2.2'yi
kapatır.

### D. Ağır döngüyü parçala / ertele — **palyatif**

`InteractionManager.runAfterInteractions` ile animasyon bitene kadar beklet, ya
da döngüyü ~2 k istasyonluk dilimlere bölüp aralara `await new Promise(r =>
setTimeout(r, 0))` koy. Toplam süreyi düşürmez ama kare atlamayı azaltır. A+B
kökü çözerse gerekmeyebilir.

### E. Koridor marker'larına üst sınır

Haritada koridor istasyonlarını en yakın / ilk ~60–80 ile sınırla (liste
görünümü tümünü göstermeye devam edebilir), ya da harita zoom'una göre süz.
`useAreaStations`'taki `MAX_PINS` + `filterToViewport` deseni.

### F. Render maliyetini kes

- `routes.filter().map(<Polyline>)` ve `rotaIstasyonlari.map(<Marker>)` çıktısını
  `useMemo`'la (bağımlılık: `routes`, `selected?.id`, `rotaIstasyonlari`).
- `StationPin`'i `React.memo` yap.
- `RouteScreen`'i alt bileşenlere böl ki `setCerceve` gibi sık state
  değişimleri marker ağacını re-render etmesin.

### G. `fitToCoordinates`'i hafiflet

Seyrekleştirilmiş noktaları ver (B ile aynı dizi). İki çağrıdan
(`useEffect` + `onMapReady`) biri yeterli — `selected` değişiminde bir kez.

### H. Alternatif geçişinde tam yeniden hesabı önle

Aşama-1 adaylarını `routes` geldiğinde bir kez, tüm alternatifler için hesapla
(geometriler benzer); ya da `findStationsAlongRoute` sonucunu rota
`encodedPolyline`'ına göre bir `Map`'te önbelleğe al. En azından `showRestricted`
toggle'ında Aşama-1'i tekrar koşma (yalnız erişim filtresi değişiyor).

### I. İl verisini erken ısıt

Kullanıcı hedefi yazarken / seçer seçmez, arka planda `ensureProvince`'i
başlat (rota daha OSRM'den dönmeden). `stampProvince`'i tembelleştir ya da
`scanProvinceStations` tarafında zaten kanonik `province` yazılıyorsa map'i
tamamen atla.

## 4. Doğrulama planı (uygulama yapılırsa)

1. Hermes'te `findStationsAlongRoute` başına/sonuna `performance.now()` logu;
   Serdivan→Kadıköy ve İstanbul→Ankara için önce/sonra.
2. RN performance monitor / Flipper ile rota oluşturma anındaki JS FPS.
3. `route.points.length`, `havuz.length`, `adaylar.length`, marker sayısı logla —
   varsayımları gerçek veriyle doğrula.
4. A ve B'yi ayrı ayrı ölç (hangisi ne kadar getiriyor).

## 5. Sahiplik notu

- A, B, C, D, H, I → servis/hook katmanı (`src/services/`, `src/hooks/`,
  `src/utils/`) — Mirza + Spec 1 kapsamı.
- E, F, G → `RouteScreen` / `StationPin` / harita çizimi — Selim.
- `overview` parametresi `routing.ts`'te — Mirza.

İlgili tasarım: `docs/superpowers/specs/2026-09-08-akilli-rota-uzeri-istasyon-tasarim.md`.
