# Claude'a devir — kapsamlı denetim ve main entegrasyonu

Bu not, Selim'in tüm projeyi inceleyip hataları ayrı branch'te düzeltme
isteği üzerine Codex'in yaptığı çalışmayı açıklar. Çalışma branch'i
`codex/comprehensive-audit-fixes`, başlangıç commit'i `2e9842b` idi.
Selim daha sonra bu notun yazılmasını, değişikliklerin commit edilmesini ve
çakışma kontrolünden sonra yerel `main`e merge edilmesini istedi. Remote'a
push bu talebin parçası değildir.

## Önce okunacak dosyalar

- [Ayrıntılı denetim](audit-2026-09-07.md): bulgu → davranış → düzeltme
  tablosu, test kapsamı, kalan sınırlamalar ve cihaz kabul senaryoları.
- `tests/`: düzeltmelerin neden gerekli olduğunu çalıştırılabilir örneklerle
  gösteren regresyonlar. Komut: `npm test`.
- `git log --oneline --first-parent main`: birleştirme ve commit geçmişi.

## Uygulamanın artık dayandığı davranışlar

1. **Asenkron sonuçlar kendi isteklerine aittir.** Rota temizleme eski isteği
   geçersiz kılar. `route-0` her hesapta tekrar kullanılabildiğinden rota
   istasyonları yalnızca bu kimlikle eşleştirilmez; rota nesnesi ve koridor
   genişliği birlikte kullanılır. GPS, yer araması ve doluluk cevapları da
   eski seçimlerin üzerine yazmamalıdır. Bu korumaları yalnızca
   `mounted=true/false` ref'ine indirgemek yarış hatalarını geri getirir.
2. **Form veri hazırken kurulur.** `VehicleFormScreen` yükleme ve bulunamadı
   durumunu ayırır; içteki `VehicleEditor` hazır araçla oluşturulur. Araç
   bulunamazsa ekran ekleme moduna düşmez. İl seçim panelindeki iptal edilmiş
   taslak ise kapanışta bırakılır ve yeniden açılışta kayıtlı seçim okunur.
3. **Araç ve varsayılan seçimi tek işlemdir.** `services/vehicles.ts` içinde
   araç ekleme/default atama ve silme/default değiştirme transaction'dır.
   Hook içinde ikinci, bağımsız profil yazısı ekleme: ikinci yazı başarısız
   olduğunda yarım kayıt ve tekrar denemede kopya oluşuyordu. Kısmi araç
   güncellemesi mevcut belgeyle birleştirilip doğrulanır. Transaction yazıları
   çevrimdışı tamamlanmaz; offline kuyruk özelliği uygulanmadı.
4. **Profil yaratma atomiktir.** `ensureUserProfile` transaction içinde
   mevcut belgeyi kontrol eder. Kayıt akışı ile auth dinleyicisinin bağımsız
   `getDoc`/`setDoc` yapması profil tercihlerini ezebiliyordu.
5. **Harita anahtarı platforma göre seçilir.** Üç ekran
   `env.googleMapsConfigured` kullanır. Android için iOS anahtarını kontrol
   etmeye geri dönme. `extra.googleMapsAndroidConfigured` yeni bayraktır.
6. **Ağ/önbellek sınırları bilinçlidir.** `services/http.ts` 15 saniyede ağ ve
   JSON okumasını abort eder. Aynı devam eden istasyon sorguları Promise
   paylaşır. Sonuç önbelleği tam koordinat/yarıçap anahtarı kullanır; eski
   ~1 km yuvarlama küçük arama dairelerini birbirine karıştırıyordu. Sonuçlar
   10 dakika saklanır, kayıt sayısı 200 ile sınırlıdır.
7. **Rota geometrisi doğrulanır.** Bozuk polyline/süreler elenir, alternatifler
   gerçek süreye göre sıralanır. İlk liste elemanı en hızlıdır; kimliğinin
   mutlaka `route-0` olması gerekmez. Seyrek segmentler üzerinde interpolasyon
   yapılır; yol boyunca sıralama köşeye değil segment izdüşümüne dayanır.
8. **Türkçe ve ASCII adlar eşleşir.** `utils/text.ts` içindeki
   `normalizeSearch`, `Istanbul`/`İstanbul` ve `Igdir`/`Iğdır` gibi sağlayıcı
   farklılıklarını normalize eder. İki ayrı eksik normalleştirici üretme.
9. **Güvenlik kuralları yerelde sıkılaştırıldı.** Profil/araç/puan belgelerinde
   izin verilen alanlar, araç soket tipleri ve değişmez `createdAt` kontrolü
   var. Canlıya deploy edilmedi. Eski belgelerde fazladan alan varsa yeni
   kurallar güncellemeyi reddedebilir; deploy öncesi kontrol gerekir.

## Main'deki eşzamanlı çalışmayla ilişki

Merge öncesi fetch sırasında `origin/main = 1aa906e` görüldü. Bu main,
`1d00028` ile eklenmiş il bazlı Firestore önbelleğini içeriyor; ilk denetim
branch'inin tabanında bu özellik yoktu:

- `src/services/provinceStationsCache.ts`
- `scripts/scanProvinceStations.ts`
- `provinceStations/{il}` okuma kuralları
- `firebase-admin`, `tsx`, `scan-provinces` komutu ve ilgili ignore/karar notları

Bu çalışma korunarak birleştirilmelidir. Denetimdeki 35 km / en fazla 3×3
canlı ızgara düzeltmesi, main entegrasyonundan sonra **Firestore önbelleği
bulunmayan illerin yedek arama yoluna** uygulanır. Denetim raporunun ilk
inceleme kapsamını, main'den gelen bakım betiğinin baştan sona denetlendiği
anlamında yorumlama. Tarama betiği canlı Firestore'a yazabilir ve kota
tüketebilir; merge doğrulaması kapsamında çalıştırılmadı.

## Doğrulama

```bash
npm ci
npm test
npm run typecheck
npm run lint
npm run format:check
npx expo-doctor
npx expo export --platform ios --platform android
git diff --check
```

Denetim sonunda 30 test geçti; tip/lint/biçim kontrolleri temizdi, Expo Doctor
21/21 geçti, iki mobil platform için Hermes export üretildi. Bunlar gerçek
cihaz E2E veya Xcode/Gradle native build değildir. Firebase testleri SDK
sınırını taklit eder; gerçek Rules/transaction emülatör testi değildir.
Makinede Java bulunmadığından Firestore emülatörü çalıştırılmadı.

Test renderer, React ile aynı `19.2.3` sürümüne sabitlendi. Expo/RN/React
sürüm matrisi yükseltilmedi/düşürülmedi. `npm audit` denetim branch'inde
18 moderate uyarı verdi; iki kök sorun (`decode-uri-component`, `uuid`)
ayrıntılı raporda açıklanıyor. `npm audit fix --force` ile eski Expo sürümüne
düşürme yapılmadı. Main'deki ek bağımlılıklar sonrası sayı yeniden ölçülmelidir.

## Kalan işler

- Canlıya çıkmadan önce gerçek cihaz akışları ve Firebase Rules emülatörü.
- Üretim API anahtarları/kotaları için backend proxy; mevcut istemci anahtarları
  uygulama paketinden okunabilir.
- İl/rota kısmi kapsama bilgisini arayüzde göstermek, merkezi konum aboneliği,
  fiyat birimlerini normalize etmek ve web uyumluluğu ayrı geliştirmelerdir.
- Yalnızca bu denetim için kullanıcı tüm katmanlarda değişikliğe izin verdi.
  Gelecekteki işlerde mevcut Selim/Mirza sahiplik düzeni geçerlidir.
