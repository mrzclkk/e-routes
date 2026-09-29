# Uygulama denetimi — iOS + Android (2026-09-28) ve iş bölümü

Kapalı test hesabı açılana kadar iki platformda her ekran ve akış gezildi (Selim, Claude ile). Sonuç: **13 bulgu**
(1 × P1, 7 × P2, 5 × P3) ve iki kişiye bölünmüş **4 iş paketi**. En önemlisi **D1**: fark listesindeki **N16**'nın
("açılışta istasyonlar 30–50 sn gelmiyor, kaydırınca geliyor") olası kök nedeni bulundu ve kontrollü olarak üretildi.

`main` @ `bd75d13`. İş paketlerini kim yapacak: [§2](#2-iş-bölümü). Bulguların listesi: [§3](#3-bulgular).
Fark listesiyle ilişki: bu belge yeni maddeleri `D1…D13` diye numaralar; N16'nın durumu
[`android-fark-listesi.md`](android-fark-listesi.md)'de güncellendi.

## 1. Kapsam ve sınırlar

**Ortam:** Android emülatörü Pixel 9, API 36, Google Play imajı, dil **en-US**, debug ve release derlemesi ·
iOS simülatörü iPhone 17 Pro, iOS 26.5 · Serdivan konumu · misafir oturumu (Android), kayıtlı hesap (iOS).

**Gezilen:** açılış, ana ekran ve alt sayfa, arama (sonuçlu/sonuçsuz), kategori paneli, il/ilçe seçici, filtreler,
istasyon kartı (tam boy), yol tarifi, gündüz ve gece sürüşü, sürüş bitirme onayı, hesap, araçlar, araç formu, hesap
ayarları, tercihler, harita modları, misafirken "Puan ver", çevrimdışı açılış.

**Ölçülen:** dokunma hedefleri (uiautomator, dp) · büyük yazı (Android %130, iOS "extra-extra-large") · gece
sürüşü (saat 20:00 sonrası) · 3 tuşlu ve hareketli gezinme · uçak modunda açılış ve ağın dönüşü.

**Yapılmadı (bir sonraki tur):**

- Gerçek cihaz yok (yalnız emülatör ve simülatör).
- Küçük ekran (iPhone SE, kompakt Android) ve **TalkBack / VoiceOver** denenmedi.
- Türkçe dilli Android cihaz yok (D7 bu yüzden "cihaz dili İngilizceyse").
- Kayıtlı hesapla **yazma** (puan gönder, araç kaydet, hesap sil) bilerek yapılmadı; formlar açıldı, gönderilmedi.
- iOS'ta misafir modu ve Android'de kayıtlı hesap denenmedi.

## 2. İş bölümü

| Paket | İçerik                                                       | Kim        | Neden bu kişi                                                                                                      |
| ----- | ------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------ |
| **1** | N16 kök neden düzeltmesi + çevrimdışı durumlar (D1, D2)      | **Mirza**  | Veri katmanı: `stationStore`, `useLiveLocation`, `useMapStations` (`src/store`, `src/hooks`)                       |
| **2** | Gece sürüşü (D3, D4, D5)                                     | **Mirza**  | Sürüş ekranı daha önce Mirza'ya geçmişti (Spec 2B Track B, V2 A5 — `kararlar.md` → Sahiplik)                       |
| **3** | Sayfa/düğme tutarlılığı, dokunma hedefleri, büyük yazı (D6–D10) | **Selim**  | Arayüz katmanı: `Sheet`, seçiciler, `theme`, `DirectionsPanel`                                                     |
| **4** | Küçük cila (D11–D13)                                         | **Selim**  | Arayüz katmanı                                                                                                     |

**Sıra:** Paket 1 önce (kullanıcıya en çok dokunan; P1). Diğer üçü paralel gidebilir — dosya çakışması yok:

| Paket | Dokunulan ana dosyalar                                                                                                             |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `src/store/stationStore.ts`, `src/hooks/useLiveLocation.ts`, `src/hooks/useMapStations.ts`, `src/screens/home/HomeScreen.tsx` (durum çipi), `src/screens/home/MapChrome.tsx`, `src/screens/home/panels/HomePanel.tsx` |
| 2     | `src/screens/NavScreen.tsx`, `src/components/BackButton.tsx`, `src/components/MapControlStack.tsx`                                  |
| 3     | `src/components/Sheet.tsx`, `ProvincePicker.tsx`, `VehiclePicker.tsx`, `src/screens/home/QuickFindBar.tsx`, `DirectionsPanel.tsx`, `src/theme/index.ts`, `app.config.ts` (+ plugin) |
| 4     | `src/screens/home/HomeContext.tsx`, `src/screens/StationFiltersScreen.tsx`, küçük ekran dosyaları                                  |

Tek ortak nokta: Paket 2 `MapControlStack`'a varsayılanı değişmeyen bir `koyu` prop'u ekler; Paket 1'in `HomeScreen`
dosyası da bu bileşeni kullanır ama satırlara dokunmaz.

**Sahiplik notu:** Mirza'nın paketleri arayüz dosyalarına da dokunuyor (Paket 1: durum çipi ve alt sayfa satırı; Paket 2:
`BackButton`, `MapControlStack`). İşi yapan, `kararlar.md` → "Sahiplik"e her biri için tek satırlık istisna yazar
(bkz. önceki kayıtlar: `StationPin`, `ListInputRow`).

## 3. Bulgular

Öncelik: **P1** kullanıcıyı durdurur · **P2** belirgin kusur · **P3** cila. Kanıt görüntüleri: [`evidence/denetim-2026-09-28/`](evidence/denetim-2026-09-28/).

| #       | Ö.     | Platform    | Bulgu                                                                                                                                                              | Paket |
| ------- | ------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----- |
| **D1**  | **P1** | İkisi       | İl yüklemesi hata verince **kendiliğinden yeniden deneme yok** — N16'nın olası kök nedeni. Ağ dönse de harita/liste boş kalır, yalnız haritayı kaydırınca düzelir | 1     |
| **D2**  | P2     | İkisi       | Çevrimdışı/hata durumu: hata çipi tek satırda kesiliyor ("Bağlantını kontrol edip…"), "tekrar dene" yok; alt sayfa bomboş                                           | 1     |
| **D3**  | P2     | İkisi       | Gece sürüşü: **iOS'ta geri düğmesinin oku koyu lacivert → koyu cam üstünde görünmüyor**; Android'de geri ve "Konumuma dön" düğmeleri parlak beyaz                   | 2     |
| **D4**  | P2     | Android     | Gece sürüşü + **3 tuşlu gezinme**: sistem gezinme çubuğu açık renkli şerit, koyu haritayla çakışıyor (fark listesi S10)                                            | 2     |
| **D5**  | P3     | İkisi       | Gece sürüşünde "Navigasyonu bitir?" onay kutusu beyaz                                                                                                              | 2     |
| **D6**  | P2     | İkisi       | İl seçici ve araç markası seçicide **iki yeşil ana düğme** ("Uygula" + "İptal") ve ayrıca × — çift kapatma; N14'te yalnız seçim menüsü düzeltilmişti                | 3     |
| **D7**  | P2     | Android     | Native uyarı düğmeleri büyük harfe çevriliyor: cihaz dili İngilizceyse **"NAVIGASYONU BAŞLAT"** (doğrusu NAVİGASYONU)                                              | 3     |
| **D8**  | P2     | Android     | Dokunma hedefleri: hızlı bul çipleri **35dp ve `hitSlop` yok**; yuvarlak düğmeler görünürde 36dp, `hitSlop` ile 44 — Material alt sınırı 48dp                       | 3     |
| **D9**  | ~~P2~~ | iOS         | ~~Büyük yazıda (XXL) yol tarifi kartındaki "Başlat" düğmesi "Başla" diye kesiliyor~~ — **yeniden üretilemedi (2026-09-29):** taze açılışta XXL yazıda "Başlat", "Rota üzerindeki istasyonlar" başlığı ve "Araç: Tesla Model Y RWD" çipi TAM görünüyor. Denetimde yazı boyutunu ekranlar açıkken değiştirmiştim; kesilme ölçüm artefaktıydı (eski ölçülerle kalan düzen) | —     |
| **D10** | P3     | İkisi       | Büyük yazıda başka kesilmeler: "Rota üzerindeki istasy…" başlığı sert kesiliyor; rota süresi balonu ("6 dk") üstten taşıyor; Android'de "Haritalarda aç" → "Haritalarda…" | 3     |
| **D11** | P3     | iOS (kod: ikisi) | Yol tarifinde **varış bayrağı sağdaki harita kontrol kapsülünün altında kalabiliyor** (`HARITA_KENARI.right` 32, kapsül kenardan ~64dp)                       | 4     |
| **D12** | P3     | İkisi       | Filtre adları tutarsız: çipler "Hızlı şarj / Ultra hızlı / AC şarj", filtre sayfası "HPC / DC / AC"                                                                | 4     |
| **D13** | P3     | Karışık     | Küçük cila: "Sonuç yok" çıplak metin · il seçicinin arama kutusu gölgeli beyaz (diğerleri gri dolgulu) · ~~iOS "Araçlarım" başlığı tutamaca yapışık~~ (elendi: üç iOS sayfasında aralık aynı, ~1 pt fark) · araç formunda soket adı alt yazıda tekrar ediyor | 4     |

**Değerlendirilip elenenler** (rapor şişmesin, tekrar denenmesin diye): "XXL yazıda 'Başlat' / başlık / çip kesilmesi" (D9 — taze açılışta yok, bkz. tablo) · "açılış göstergesi çok küçük" (yalnız
geliştirme derlemesinde bir karede görüldü) · aramada "zmit" sonucu (adb ile Türkçe "İ" yazılamadığı için doğrulanamadı)
· harita üstündeki etiketsiz iki küçük düğme (LogBox kapatma × düğmeleri, yalnız geliştirme derlemesi).

## 4. Paket ayrıntıları

### Paket 1 — N16 ve çevrimdışı durumlar (Mirza)

**Nasıl üretilir** (release derlemesi, Android emülatörü; ölçüldü):

```bash
adb shell cmd connectivity airplane-mode enable
adb shell am force-stop com.eroutes.app && adb shell am start -n com.eroutes.app/.MainActivity
# ~25 sn: kırmızı "İnternete ulaşılamıyor" çipi, alt sayfa boş
adb shell cmd connectivity airplane-mode disable
# dokunmadan 45 sn bekle → çip ve boş sayfa AYNI (kanıt: n16-2-ag-dondu-45sn.png)
# haritayı kaydır → çip kalkar, pin gelir (kanıt: n16-3-haritayi-kaydirinca.png)
```

Geliştirme derlemesinde aynı açılışta günlükte `[istasyon] Sakarya: Firestore okunamadı (unavailable), canlı TomTom
yedeğine düşülüyor` çıkar (bu uyarıyı 2026-09-27'de eklemiştik). Emülatörün DNS'i bozulursa aynı durum kendiliğinden
oluşur (`emulator -dns-server 8.8.8.8,1.1.1.1` ile açmak düzeltir).

**Neden (ölçülen ↔ koddan okunan):**

- _Ölçüldü:_ ağ döndükten 45 sn sonra çip ve boş sayfa duruyor; harita kaydırılınca harita düzeliyor.
- _Kodda okundu:_ `stationStore.ensureProvince` hatayı `status: 'error'` olarak yazıp bitiriyor, **kimse yeniden
  başlatmıyor**. `useMapStations`'ın effect'i `iller` (çerçevenin kestiği iller) değişince yeniden çağırıyor — kaydırınca
  düzelmesinin nedeni bu.
- _Kodda okundu, ölçülmedi:_ `useLiveLocation` `ensureProvince`'ın `'error'` döndürdüğünü hata saymıyor (`await` sonrası
  `getStations` boş döner) → boş liste yazıyor ve `sonAramaRef`'i sıfırlamıyor → 300 m hareket ya da 2 dk zamanlayıcısını
  bekliyor.

**Öneri** (karar Mirza'nın):

1. `stationStore`: `error` durumundaki il için artan aralıkla (örn. 3 → 10 → 30 sn) kendiliğinden yeniden dene; tek yerde,
   tüketici hook'lar değişmesin. Uygulama öne gelince (`AppState`) de bir deneme.
2. `useLiveLocation`: `ensureProvince` sonucu `'error'` ise eşiği geri al (mevcut `catch` yolundaki gibi) ve kısa süre sonra
   yeniden ara.
3. D2 (küçük arayüz): çip metni kısa ("İnternet yok · Tekrar dene" — dokununca yeniden dener), alt sayfada durum satırı
   ("Bağlantı bekleniyor…").

**Kabul ölçütü:** Vitest'te sahte zamanlayıcıyla (hata → yeniden deneme → `ready`; `useLiveLocation` hata sonrası yeniden
arıyor) · yukarıdaki emülatör senaryosunda ağ döndükten en geç ~30 sn içinde harita ve liste **dokunmadan** doluyor · dört
kapı yeşil. iOS simülatörü ağı Mac'ten aldığı için yalnız birim testi yeterli (aynı JS).

### Paket 2 — Gece sürüşü (Mirza)

Gece kuralı sabit saat değil, güneşin konumu (`NavScreen` → `geceMi`, `@/utils/gunes`; Eylül sonunda batış ~18:45).
Test için güneş battıktan sonra dene ya da `geceMi`'yi geçici `true` yap.

- **D3:** `BackButton` ve `MapControlStack` gece bilgisini almıyor. `GlassSurface`'in `koyu` prop'u **iki platformda da
  zaten var** (`SheetBackground` kullanıyor); bu iki bileşen geçmiyor. iOS'ta ikon rengi `colors.ink` → koyu zeminde
  `colors.onInk`; Android'de opak yüzey koyulaşmalı. Kanıt: `gece-ios-geri-oku.png`, `gece-android-surus.png`.
- **D5:** "Navigasyonu bitir?" kutusu (`NavScreen`, ~satır 788) gece koyu yüzey.
- **D4:** 3 tuşlu gezinmede sistem çubuğu açık şerit kalıyor (`gece-android-3-tus-onay.png`). Çözüm net değil: edge-to-edge
  altında çubuk ikon/zemin stilini gece için koyu yapmanın yolunu ara (`SystemBars` / `expo-system-ui` — fark listesi N6 ile
  aynı bağımlılık). Küçük bir deneme; olmazsa "kabul" diye `kararlar.md`'ye gerekçeyle yaz.

**Kabul ölçütü:** iki platformda gece sürüşünde geri/konum düğmeleri okunur ve koyu; onay kutusu koyu; iOS'ta gündüz
görünümü aynı (piksel karşılaştırması) · dört kapı.

### Paket 3 — Sayfa/düğme tutarlılığı ve erişilebilirlik (Selim)

**Durum: yapıldı ve emülatörde doğrulandı** (dal `selim/paket-3-sayfa-dugme`, 2026-09-29). Ayrıntı ve tuzaklar:
`kararlar.md` → "2026-09-29 — Paket 3".

- **D6 ✅** `Sheet`'te alttaki düğme her zaman düşük vurgulu metin, sağ üst × kaldırıldı ("Uygula" tek ana düğme).
- **D7 ✅** `plugins/withAndroidAlertDialog.js`: uyarı düğmeleri "Vazgeç / Giriş yap" (önceden "VAZGEÇ / GİRİŞ YAP").
- **D8 ✅** `DOKUNMA_MIN` (Android 48, iOS 44) + `dokunmaPayi`; hızlı bul çipleri, genel `Chip` ve `BackButton` için GERÇEK 48dp kutu.
  **Uyarı:** `hitSlop` üst öğenin sınırını aşamaz — çiplerde etkisizdi, testle yakalandı.
- **D9 ⛔** yeniden üretilemedi (yukarıdaki tabloda).
- **D10 ✅** `ActionTile` iki satır, `SectionHeader` sarar, rota balonu ölçeklenmez, sabit yükseklikli çip ve profil harfi
  için yazı ölçeği sınırı.

**Doğrulama:** iOS `xcrun simctl ui booted content_size extra-extra-large` · Android `adb shell settings put system
font_scale 1.3` — **işten sonra geri al** (`large` / `1.0`). Dokunma hedefi ölçümü: `uiautomator dump` → tıklanabilir
öğelerin `bounds`'u ÷ 2.625 (Pixel 9) ≥ 48.

### Paket 4 — Küçük cila (Selim)

**Durum: yapıldı ve doğrulandı** (dal `selim/paket-4-cila`, 2026-09-29). Ayrıntı: `kararlar.md` → "2026-09-29 — Paket 4".

- **D11 ✅** `HARITA_KENARI.right` = `lg + MAP_CONTROL_WIDTH + sm`; iOS'ta TEDY rotasında varış bayrağı artık kapsülün solunda.
- **D12 ✅** çipler **DC / HPC / AC** (karar: Selim, 2026-09-29); ekran okuyucu adları açıklayıcı ("DC hızlı şarj" …).
- **D13 ✅** boş sonuç yönlendirme cümlesiyle, il seçici arama kutusu düz gri, soket açıklamaları başlığı tekrar etmiyor;
  "Araçlarım başlığı tutamaca yapışık" elendi.

## 5. Sağlam çıkanlar

- **%130 yazı (Android):** ana ekran, istasyon kartı, hesap sayfası dayanıyor.
- Kategori paneli, filtre sayfası, istasyon kartı ayrıntı bölümü, misafirken "Puan ver" uyarısı ("Hesap gerekiyor").
- iOS: hesap, araçlar, araç formu, hesap ayarları düzenli ve tutarlı.
- Gündüz sürüş ekranı, "Rotaya git" aşaması, varış/süre kartı (27 Eylül'de emülatörde doğrulandı; 28'inde yalnız gece gezildi).
- Android'de form sayfası tutamacı ve üst boşluk (2026-09-28'de düzeltilenler) yerinde.

## 6. Kanıtlar

`docs/evidence/denetim-2026-09-28/` (480 px, ~420 KB toplam): `n16-1-cevrimdisi-acilis`, `n16-2-ag-dondu-45sn`,
`n16-3-haritayi-kaydirinca` (D1/D2) · `gece-android-surus`, `gece-android-3-tus-onay`, `gece-ios-geri-oku` (D3–D5) ·
`il-secici-android-cift-dugme` (D6).
