# Mirza — devir notu: Android son kontrol + yayın (2026-10-07)

Selim'in kullanım limiti doldu. **Bu tarihten sonra Android'in kalan düzeltmeleri VE yayın (Play) işinin tamamı
Mirza'da.** Bu belge: (1) bu turda ne yapıldı ve ne doğrulandı, (2) önce doğrulanacaklar, (3) henüz düzeltilmeyen
her şey, (4) hiç denenmeyenler, (5) yayın adımları, (6) emülatör test rehberi, (7) Claude'a verilecek hazır prompt.

Eski devir notu: [`mirza-devir-notu-2026-09-27.md`](mirza-devir-notu-2026-09-27.md) (Play hesabı, anahtar, SHA-1,
formlar orada da var; bu belge onu **tamamlar**, yerine geçmez).

## 0. Durum özeti

- **Test:** Android release derlemesi (Pixel 9 emülatörü, API 36, Google Play imajı, debug imzalı release), misafir
  oturumu, Serdivan konumu. Çökme yok. Ayrıntılı bulgu listesi §2–§4'te.
- **Yayına hazır DEĞİL:** §1'deki **sürüş kamerası** düzeltmesi kodlandı ama emülatörde **doğrulanmadı** (Selim'in limiti
  doğrulamadan önce bitti). Doğrulanmadan kapalı teste çıkılmamalı.
- **Dallar** (hepsi `origin`'e itildi, **main'e MERGE EDİLMEDİ**):
  - `selim/android-acilis` → `4e2c62f` (açılış ekranı düzeltmesi; tek commit)
  - `selim/android-son-kontrol` → bunun üstüne 4 düzeltme commit'i + bu belge. **Mirza bu dalı alır.**
- Dört kapı bu dalda yeşil: `typecheck`, `lint`, `format:check`, `test` (442 test).
- iOS: bu dalın iOS davranışını değiştirmemesi hedeflendi (aşağıda "iOS regresyon" maddesi — **iOS simülatöründe kısa
  kontrol yapılmadı**, merge öncesi yapılmalı).

## 1. Bu turda yapılan düzeltmeler

| # | Düzeltme | Dosya(lar) | Commit | Doğrulama durumu |
| - | -------- | ---------- | ------ | ---------------- |
| 1 | **Açılış ekranı:** Android 12+ sistem splash'ı logoyu DAİRE maskesiyle kırpıyordu ("e-route" yanlardan kesik, animasyon yok gibi). Native ekran artık yalnız zemin rengi (saydam simge); logoyu `AcilisAnimasyonu` 260 ms'de yumuşakça gösteriyor, sonra pin dolumu. iOS değişmedi | `app.config.ts` (`expo-splash-screen` → `android.image`), `assets/splash-android-bos.png`, `AcilisAnimasyonu.tsx`, `acilisPlani.ts` | `4e2c62f` | ✅ release'te `screenrecord` karelerinde görüldü (boş zemin ~0,25 sn → logo → pin doluyor → ana ekran, ~3 sn) |
| 2 | **Uygulama dili Türkçe'ye sabit (Android):** cihaz dili Türkçe değilken Android "fi" ligatüründe i'nin noktasını yiyordu ("Misafır", "Yol Tarifı"). `letterSpacing` ile çözülmedi (denendi, geri alındı). `AppCompatDelegate.setApplicationLocales` ile çözüldü; **çağrı `super.onCreate`'ten SONRA olmak zorunda** (önce çağrılırsa sessizce hiçbir şey yapmıyor — denendi) | `plugins/withAndroidTurkishLocale.js` (yeni), `tests/androidTurkceDil.test.ts` (yeni), `app.config.ts` | `f2be460` | ✅ debug derlemede en-US cihazda "Misafir" doğru; `expo prebuild` plugin'i doğru üretti. ⚠️ **Release'te denenmedi** |
| 3 | **Sürüş kamerası Android'de konumu takip etmiyordu** (ENGELLEYİCİ). Manevra yazıları ilerliyor ama harita başlangıçta kalıyor, sürücü ekrandan çıkıyor. Neden: konum için `animateCamera`, yön için ayrı anlık `setCamera` — Android'de ikincisi birincinin sürmekte olan animasyonunu her yön okumasında (birkaç derece oynar) iptal ediyor. Android'de ikisi TEK `animateCamera`'da birleştirildi; iOS eski iki-çağrı yolunda aynen | `src/screens/NavScreen.tsx` | `f7c7c95` | ⚠️ **Düzeltme doğrulanmadı.** Teşhis debug'da log + geçici tek-çağrı denemesiyle doğrulandı (kamera düzgün takip etti); asıl kod hiç çalıştırılmadı. **§2.1** |
| 4 | **Varış kartında "Bitir" yazısı alttan kesik:** `varisKart: { flex: 1 }` yükseklik belirsiz kapta kartı sıkıştırıyordu → `alignSelf: 'stretch'` | `NavScreen.tsx` | `f7c7c95` | ⚠️ doğrulanmadı |
| 5 | Varışta alt çekmece "1 dk · 0 m" yazıyordu → artık "Vardınız", alt satır yok | `NavScreen.tsx` | `f7c7c95` | ⚠️ doğrulanmadı |
| 6 | **Kategori paneli (DC/HPC/AC çipleri) mesafeye göre sıralı değildi** ("2,1 km", "2,0 km"den önce): liste ~1 km'ye yuvarlanmış merkezle seçilip gerçek konumdan mesafe gösteriliyordu → seçilen ≤50 kayıt gerçek konuma göre yeniden sıralanıyor | `CategoryPanel.tsx` | `a83beeb` | ⚠️ doğrulanmadı |
| 7 | İlçe seçici satırları Android'de 38dp → 48dp (iOS 38 aynen) | `ProvincePicker.tsx` | `a83beeb` | ⚠️ doğrulanmadı |
| 8 | Harita modları sayfasında "Harita verileri © Google" jest çubuğuna biniyordu (N17) → Android'de alt güvenli alan boşluğu | `MapModesScreen.tsx` | `a83beeb` | ⚠️ doğrulanmadı |
| 9 | **Rota isteği OSRM'in aralıklı asılı kalmasına dayanıklı:** ilk deneme 6 sn, ağ hatasında tek otomatik yeniden deneme (15 sn). OSRM'in kendi cevabı (NoRoute) tekrarlanmaz. `fetchJson`'a `timeoutMs` parametresi | `src/services/{http,routing}.ts`, `tests/routing.test.ts` | `bbdb56f` | ✅ birim testi; emülatörde asılı kalma üretilemedi |

**Sahiplik istisnası** (Selim işi yaptı, `kararlar.md` → "Sahiplik"e satır eklendi): `NavScreen` ve `src/services/{http,routing}`
Mirza'nın katmanı. Selim bu dalları senin adına açtı; **merge senin kararın**.

## 2. ÖNCE doğrula (sıra önemli)

Hepsi için: Android emülatörü açık, konum Serdivan, `§6`'daki ortam. Debug derlemeyle (Metro) JS değişikliklerini hızlı
denersin; **plugin/native değişikliği (madde 2) ve kamera (madde 3) için sonunda release derlemeyle de bak.**

### 2.1 Sürüş kamerası (EN ÖNEMLİSİ)

1. Ana ekran → "Charge Mahal" (Serdivan, ~1,3 km) → Yol tarifi → (OSRM asılı kalırsa artık kendisi yeniden deniyor; hâlâ
   "İnternete ulaşılamıyor" çıkarsa "Tekrar dene") → Başlat → "Navigasyonu başlat".
2. `docs/android-test-yardimcilari/drive.py` ile konumu rota boyunca yürüt (bkz. §6.3): önce hızlı (`NOVEL=1`, hız/yön
   verisi yok), sonra hızlı+yönlü (varsayılan).
3. **Beklenen:** harita her adımda konumu takip eder, mavi nokta ekranın alt-ortasında kalır, rota çizgisi önde, yön
   gidilecek yöne döner. Eski (hatalı) davranış: harita ilk noktada sabit, mavi nokta ve manevra ilerledikçe ekrandan çıkar.
4. "Konumuma dön" (sağ alt) → kamera konuma gelir ve **takip devam eder** (eskiden bir kez gelip yine kalıyordu).
5. Haritayı parmakla kaydır → takip kapanır ("Konumuma dön" tuşu pasif görünür); tuşa basınca geri döner.
6. **iOS simülatöründe aynı akışı kısaca dene** (iOS kodu değişmedi ama `NavScreen`'e dokunuldu): kamera eskisi gibi akıcı mı?
7. Takılma/titreme/geri sıçrama varsa: 400 ms animasyon süresi ile GPS okuma aralığı (`distanceInterval: 10`) ilişkisi
   (`NavScreen.tsx` yorumları) yeniden ele alınmalı. Kamera efektinin bağımlılığı `guide.heading`'i de içeriyor; yön her
   okumada değiştiği için animasyon her okumada yeniden başlıyor — bu bilinçli (tek çağrı), ama akıcı değilse `heading`'i
   eşikle (örn. >3° değişince) güncellemek düşünülebilir.

### 2.2 Varış

`drive.py <son−30> <son>` (rotanın son ~30 m'si) → üstte "Vardınız" + sağda tam görünen kırmızı "Bitir" kapsülü (alt kısmı
kesik OLMAMALI); alt çekmece "Vardınız" (alt satırda "1 dk · 0 m" OLMAMALI). "Bitir" onaysız çıkar → Yol Tarifi'ne döner.

### 2.3 Dil/ligatür (release'te)

`npm run android:aab` YA DA `npx expo run:android --variant release` ile derle (`android/` yeniden üretilir; plugin devrede).
En-US cihazda: hesap sayfasında "Misafir" (Misafır DEĞİL), "Yol Tarifi"; uyarı düğmeleri "Vazgeç / Giriş yap" (büyük harf
DEĞİL). `adb shell cmd locale get-app-locales com.eroutes.app` → `[tr]`. **İlk açılışta etkinlik bir kez yeniden başlar
(beklenen);** sonraki açılışlarda başlamamalı. Cihaz dili Türkçe iken hiçbir şey yapmamalı. Android 12 ve altında (API ≤32)
dil işlem boyunca geçerli, kalıcı değil — kalıcılık için manifest'e `AppLocalesMetadataHolderService` gerekir (şimdilik gerek
görülmedi, `minSdk` 24 olduğu için eski cihazlarda ilk açılışta yeniden başlama her açılışta olabilir: **bir Android 11/12
emülatöründe dene**; sorunluysa servis ekle ya da koşulu güçlendir).

### 2.4 Kalan JS düzeltmeleri

- DC/HPC/AC çiplerinden birini aç → liste mesafeye göre **artan** sıralı mı.
- İl/İlçe → bir il seç → ilçe satırlarına dokunma yüksekliği rahat mı (48dp).
- Harita modları sayfası (sağdaki katman tuşu) → alttaki "Harita verileri © Google" jest çubuğunun üstünde mi.
- Rota: uçak modu aç, rota iste, 3 sn sonra kapat → ilk istek asılı kalırsa ikincisi kendiliğinden gitmeli (log'da tek
  istek hatası, kullanıcıya hata çıkmaz).

### 2.5 iOS regresyon (merge öncesi)

iOS simülatöründe kısa tur: açılış animasyonu (native ekran **logolu** kalmalı, `splash-icon.png`), sürüş kamerası, kategori
paneli, il/ilçe seçici, harita modları. Hiçbirinde görünür fark olmamalı. Fark varsa `Platform.OS` korumasını kontrol et.

## 3. Henüz DÜZELTİLMEYEN hatalar (öncelik sırasıyla)

| # | Öncelik | Bulgu | Önerilen yol |
| - | ------- | ----- | ------------ |
| H1 | P2 | **Durak eklenince "1" numaralı durak pini, rota süre balonunun ("8 dk En hızlı") üstüne biniyor** (balon `RouteLayer`'da durağa yakın bir konuma konuyor) | `RouteLayer.tsx` süre balonu konumu: balon noktası durağa `DURAK_YAKINLIK_ESIGI_M` (30 m) içindeyse polyline üstünde bir sonraki uygun noktaya kaydır. Ekran görüntüsü: tarif — Charge Mahal rotasına "solarşarj"ı durak olarak ekle. `koridorPinleri.ts`'deki eşik mantığıyla uyumlu tut |
| H2 | P2 | **"Filtrele" çipi aktif filtreyi göstermiyor** (İstasyonlar paneli): HPC + 150 kW seçilince liste 38→5'e iniyor ama çip aynı kalıyor, kullanıcı neden az sonuç gördüğünü anlamıyor | `StationListPanel` çipinde aktif filtre sayısı ("Filtrele · 2") ya da vurgulu durum; "Temizle" yolu ver |
| H3 | P3 | **Fiyat sıralaması hiçbir şey yapmıyor** (fiyat verisi hep "Bilinmiyor"; seçenek sıralamayı değiştirmiyor) | Seçenekleri fiyat verisi olan istasyon yoksa gizle/pasifleştir ya da kaldır. İlgili veri alanı `Station.price` — sağlayıcılar eşlemesini (`src/services/providers/`) kontrol et |
| H4 | P3 | **N6:** `app.json` `userInterfaceStyle: light` Android'de uygulanmıyor (`expo prebuild` uyarısı: "Install expo-system-ui") → sistem koyu temadaysa native öğeler (diyaloglar, izin kutuları dışında) koyu açılabilir | Önce emülatörde karanlık modu aç (`adb shell cmd uimode night yes`) ve uygulamaya bak. Sorun görülürse `npx expo install expo-system-ui` (**`package.json`/lock'a dokunur → ortak dosya, tek amaçlı küçük commit**) |
| H5 | P3 | **N10:** Android `Alert`'leri geri tuşuyla kapanmıyor ("Sürüş güvenliği" dahil), `cancelable: false` | Karar: kapanması mı (Alert seçeneği `{ cancelable: true }`), yoksa bilinçli kalsın mı. Sürüş güvenliği uyarısı için kalması savunulabilir; "Navigasyonu bitir?" ve "Giriş yap" için kapanması doğru |
| H6 | P3 | **Yer seçilince haritada o yerin işareti görülmedi** (arama → "Agora Alışveriş Merkezi": harita yere kayıyor, yer kartı doğru açılıyor; ekran görüntüsünde yer işareti seçilemedi — **önce doğrula**, belki var) | `HomeScreen` seçili yer için bir işaret (`HaritaPini`) çizebilir. Önce iOS'ta da böyle mi bak — tasarım kararı olabilir |
| H7 | P3 | `Yol tarifi` paneli "Sorun bildir" → Gmail kurulumsuzsa Gmail karşılama ekranı açılıyor; oradan geri tuşu ana ekrana düşüyor (N8) | Gmail kurulu bir cihazla tekrar bak; olmazsa `mailto:` yerine `expo-mail-composer` yolu / adresi kopyala yedeği |
| H8 | P3 | Rota süresi balonu bazen durak pini yüzünden okunmuyor (H1 ile aynı kök) | H1 |

**Elenenler (tekrar uğraşma):** "dokunma hedefi küçük" bulgularının çoğu (arama temizle 17dp, durağa ekle "+" 32dp,
sürüş kapat 36dp) — bunlar `hitSlop` ile 44/48dp'ye tamamlanıyor, **`uiautomator` `hitSlop`'u göstermez** (`kararlar.md` →
Paket 3 tuzağı). Gerçekten küçük olan tek yer ilçe satırıydı (düzeltildi).

## 4. Hiç DENENMEYENLER (yayından önce mutlaka)

1. **Gerçek Android telefon, release derleme.** Yol haritası Faz 2a bitiş ölçütü; hâlâ yapılmadı. Performans (harita
   kasması, liste sanallaştırma `kararlar.md` 2026-09-23), iç mekânda konum (N13), 3 tuşlu gezinme + geri tuşu/klavye (N15),
   TalkBack.
2. **Kayıtlı hesapla tüm yazma akışları:** giriş, kayıt, çıkış, şifre, araç ekle/düzenle/sil, **puan ver**, yorum şikâyet/engel,
   **hesap silme**. (Misafirde "Giriş yap" geçici misafir hesabı kalıcı siliyor ve şifre gerektiriyor; Claude şifre
   giremez — **Mirza elle denemeli**.)
3. **Gece sürüşü** (güneş batışından sonra ya da konumu Tokyo'ya taşı) ve **3 tuşlu gezinmede** gece çubuğu (D4,
   `expo-navigation-bar`) — bu turda yeniden denenmedi.
4. Türkçe dilli cihazda büyük yazı (%130) ve küçük ekran (kompakt Android) — %130 yazı en-US'ta ana ekran, yol tarifi,
   hesap için temiz çıktı; gerisi denenmedi.
5. Yasal bağlantılar uygulamada Chrome'u açıyor; emülatörde Chrome ilk kurulum ekranında kaldı (şartları kabul etmek
   gerekir). Bağlantıların kendisi 200 dönüyor (`eroute.tr/{kvkk,gizlilik-sozlesmesi,kullanim-kosullari}`); **gerçek
   telefonda açılıp doğru sayfayı gösterdiği** denenmeli.
6. Android 11/12 (API 30–32) emülatörü: `minSdk` 24 — dil ayarı (§2.3), izinler, harita.

## 5. Yayın — Faz 3–5'in tamamı Mirza'da

Ayrıntılı plan: [`docs/superpowers/specs/2026-09-24-android-yol-haritasi-tasarim.md`](superpowers/specs/2026-09-24-android-yol-haritasi-tasarim.md)
(Faz 3, 4, 5 + riskler) ve eski devir notu. Burada **sıra ve eksikler**:

1. **Önce §2 doğrulamaları ve §3 H1–H3** (kullanıcıya görünen kusurlar). Sonra `selim/android-son-kontrol`'u main'e
   al (iki kişilik ekip kuralı: önce Selim'e haber ver, dosya sahipliği istisnası zaten `kararlar.md`'de).
2. **Play Console geliştirici hesabı** (kişisel, kimlik+telefon doğrulaması günler sürebilir — **14 günlük kapalı test
   sayacı bunu bekliyor, bu yüzden EN GEÇ BUGÜN başlat**). Selim'i kullanıcı olarak davet et.
3. **Upload keystore:** `~/eroute-upload.keystore` Mirza'da (2026-09-29). Selim'in makinesinde **yok**; Play'e gidecek
   `.aab`'yi Mirza'nın makinesinde derle. Önce `~/.gradle/gradle.properties`'te `EROUTE_UPLOAD_*` dört değerin olduğunu doğrula.
4. **`versionCode`:** `app.config.ts` → `android.versionCode: 1`. **Her Play yüklemesinden önce artır.**
5. **`.aab`:** `npm run android:aab` (temiz prebuild; `android/` silinir ve yeniden üretilir — plugin'ler uygulanır, **dil
   plugin'i dahil**). Çıktı `android/app/build/outputs/bundle/release/app-release.aab`. **Yüklemeden önce her zaman**
   `jarsigner -verify -verbose -certs …/app-release.aab` → sahibi "Android Debug" **OLMAMALI** (upload anahtarın olmalı).
6. **Dahili test kanalına yükle** → Mirza + Selim Play'den kurar → **harita zemini görünüyor mu?** Boşsa Play imza
   anahtarı SHA-1'i Maps anahtarına eksik. Play Console → Uygulama bütünlüğü → "Uygulama imzalama" SHA-1 → Google Cloud
   Console → Android Maps anahtarı kısıtına ekle (`com.eroutes.app`). `kararlar.md` SHA-1 tablosunu güncelle. **Harita
   görünene kadar kapalı teste geçme.**
7. **Uygulama içeriği formları:** gizlilik politikası, uygulama erişimi (incelemeciler misafir kullanabilir), reklam yok,
   içerik derecelendirme, hedef kitle, **Veri güvenliği** (cevap taslağı hazır:
   [`play-veri-guvenligi-2026-09-28.md`](play-veri-guvenligi-2026-09-28.md); Google Maps SDK verileri dahil).
8. **Hesap silme web adresi:** `https://eroute.tr/hesap-silme` **hâlâ 404** (2026-10-07'de kontrol edildi). Play uygulama
   içi silmeye EK olarak istiyor. İçerik önerisi `play-veri-guvenligi-2026-09-28.md` §4. Siteyi Cihat yayınlıyor — Cihat'a
   iste. Aynı anda gizlilik sözleşmesindeki eski hesap-silme yolunu düzelttir.
9. **Mağaza sayfası (Selim'in işiydi, ona yazılmadı — şimdi Mirza):** kısa açıklama (≤80 karakter) + uzun açıklama (TR),
   512×512 ikon, **1024×500 tanıtım görseli**, en az 2 (4–8 önerilir) telefon ekran görüntüsü. Ekran görüntüleri için
   emülatörde temiz hesapla, Serdivan konumunda ana ekran / istasyon kartı / yol tarifi / sürüş çek (§6). Not: repoda bu
   görsellerin ve metinlerin izine rastlanmadı.
10. **Kapalı test kanalı:** 15–20 test kullanıcısı bir Google Grubu üzerinden; katılım bağlantısını paylaş. **12'nin altına
    düşerse 14 günlük sayaç riske girer.** Test sırasında yeni sürüm yüklemek sayacı sıfırlamıyor (haftalık güncelleme, her
    seferinde `versionCode` artar).
11. **`docs/android-kapali-test-notlari.md`** aç (üretim başvurusu: test kullanıcıları nasıl bulundu, ne geri bildirim
    geldi, ne değişti — tam bunu soruyor).
12. **iOS App Privacy düzeltmesi** yapıldı (2026-09-29). Bir sonraki iOS gönderiminde Google Maps SDK beyanını tekrar kontrol et.
13. **14 gün sonra üretim erişimi başvurusu** → inceleme (birkaç gün–1 hafta) → **kademeli yayın** %20 → %50 → %100; her
    adımda Android vitals (çökme + ANR oranı).
14. **Kapalı test sırasında cila:** §3 H4–H8, gece sürüşü, predictive back yeniden değerlendirme, Snackbar/diyalog görünümü.

## 6. Android test ortamı rehberi (bu turda öğrenilenler)

### 6.1 Emülatör

```bash
# Emülatör (Google Play imajı şart). DNS: bu ağda 8.8.8.8 (UDP 53) ENGELLİ olabilir → Mac'in kendi DNS'ini ver.
scutil --dns | grep nameserver | sort -u          # örn. 192.168.120.2 / .3
~/Library/Android/sdk/emulator/emulator -avd Pixel_9_API_36 -no-snapshot-load -dns-server <DNS1>,<DNS2>
adb emu geo fix 30.3444 40.7594                   # Serdivan (ÖNCE BOYLAM) — her emülatör açılışında
adb shell ping -c1 firestore.googleapis.com       # "unknown host" ise DNS bozuk → uygulama "İnternet yok" gösterir
```

DNS bozukken uygulama Firestore'a ulaşamaz ve "İnternet yok · Tekrar dene" gösterir; bu **uygulama hatası değil**
(bu turda 40 dakika yanlış alarm olarak gitti).

### 6.2 Metro ve geliştirme derlemesi

- iOS Metro'su 8081'i tutuyorsa Android için `npx expo start --dev-client --port 8082` ayrı başlat; cihaza
  `adb reverse tcp:8081 tcp:8082` (dev client varsayılan 8081'e bağlanır) ve `adb reverse tcp:8082 tcp:8082`.
  `npm run android -- --port 8082`'nin üst süreci öldürülürse Metro da ölür.
- **Geliştirme derlemesinde alt sayfa bazen hiç çizilmiyor** (harita + çipler var, sayfa yok; Metro'ya geç bağlanırsa).
  Uygulamayı kapatıp yeniden aç; **release'te hiç görülmedi**, hata değil.
- Dev derlemede LogBox ("Open debugger to view warnings") alt sayfayı örter → × ile kapat ya da release derle.
- Native/plugin değişikliği sonrası `npx expo prebuild --platform android --no-install` → `cd android && ./gradlew
  :app:installDebug -x lint` (~20 sn–3 dk). `android/` gitignore'da.
- `npx expo run:android --variant release --no-bundler` (~4 dk) → release; ana ekran ~3 sn'de açılır.

### 6.3 Test yardımcıları (repoda: `docs/android-test-yardimcilari/`)

Python 3 + Pillow gerekir (`pip3 install pillow`). Çıktı klasörü: `EMU_CIKTI` (varsayılan `/tmp/eroute-emu`).

```bash
cd docs/android-test-yardimcilari
python3 e.py ui "Başlat"          # ekrandaki öğeleri (metin/erişilebilirlik adı/boyut dp) listeler; filtreli
python3 e.py tap "Yol tarifi"     # metne/erişilebilirlik adına göre dokun (uiautomator ile; koordinat gerekmez)
python3 e.py shot ad              # 540 px ekran görüntüsü (+ -full.png tam boy) → $EMU_CIKTI/ad.png
python3 e.py key 4                # geri tuşu · python3 e.py swipe x1 y1 x2 y2 ms · python3 e.py logs
# Rota boyunca konum yürütme (sürüş testi): önce rotayı indir
curl -s "$EXPO_PUBLIC_OSRM_URL/route/v1/driving/30.3444,40.7594;30.3597138,40.7633239?overview=full&geometries=geojson&steps=true" \
  > $EMU_CIKTI/route.json          # (Charge Mahal ~ 40.7633,30.3597)
python3 drive.py 0 600 11         # başlangıç_m bitiş_m hız_m/sn [yan_sapma_m] — saniyede bir konum
NOVEL=1 python3 drive.py 0 600 11 # hız/yön verisi OLMADAN (simülatör gerçeği)
python3 drive.py 900 900 10 180   # 180 m yana kaydır → "Rotadan çıktın" + yeniden hesaplama testi
```

Sürüş testi hem hızlı+yönlü hem hızsız/yönsüz yapılmalı (§2.1). `adb emu geo fix <boylam> <enlem> [yükseklik] [uydu] [hız
knot]`.

### 6.4 Doğrulama ipuçları

- Ekran görüntüsünü KÜÇÜLTMEDEN okuma: uzun yazılar (ligatür gibi) için `-full.png`'den kırp.
- Video: `adb shell "screenrecord --time-limit 20 /sdcard/x.mp4"` + `ffmpeg -i x.mp4 -vf "fps=1/3,scale=200:-1,tile=8x1"`
  ile kare ızgarası. `screenrecord` yalnız ekran DEĞİŞİNCE kare yazar (değişken kare hızı); `fps=` filtresi seyrek
  görünebilir.
- Büyük yazı: `adb shell settings put system font_scale 1.3` (**geri al:** `1.0`). Uygulama dili: `adb shell cmd locale
  set-app-locales com.eroutes.app --locales tr-TR` (sıfırla: `--locales ""`). Uçak modu: `adb shell cmd connectivity
  airplane-mode enable|disable`. İzin: uygulamanın "Konum iznini ver"/"Ayarları aç" akışıyla; adb `pm revoke` testlerde
  "user-fixed" bayrağı bırakır, temizlemek için `pm clear-permission-flags`.
- OSRM sunucusu (`osrm.cihatsengun.com`, Cloudflare arkasında) **arada bağlantıyı asılı bırakıyor**: aynı adrese 12 istekten
  1–3'ü 15 sn'de zaman aşımına düştü (bağlantı kurulumu 25 sn). Uygulamadaki kısa-deneme+yeniden-deneme (§1 madde 9) bunu
  yumuşatır; **kökü sunucu tarafında** (Cihat / Cloudflare tüneli) — kalıcı çözüm için Cihat'a bildir.

## 7. Mirza'nın Claude'una verilecek prompt

Aşağıdaki bloğu **olduğu gibi** yeni bir Claude Code oturumuna yapıştır (repo kökünde, `git fetch` yaptıktan sonra):

````text
E-Route (React Native + Expo SDK 57) repo kökündesin. Ben Mirza. Selim'in kullanım limiti doldu; Android'in kalan
düzeltmelerini VE Play yayın işini ben sürdürüyorum. Çalışmaya başlamadan önce SIRAYLA şunları oku:

1. CLAUDE.md ve AGENTS.md (proje kuralları; dört kapı: typecheck, lint, format:check, test; Expo sürümlerini elle yükseltme).
2. docs/mirza-devir-notu-2026-10-07.md — BU İŞİN ANA BELGESİ. Baştan sona oku; §2 (önce doğrula), §3 (düzeltilmeyenler),
   §4 (denenmeyenler), §5 (yayın) senin iş listen.
3. kararlar.md → "2026-10-07 — Android son kontrol" bölümü ve "Sahiplik" tablosunun son satırı.
4. docs/mirza-devir-notu-2026-09-27.md ve docs/superpowers/specs/2026-09-24-android-yol-haritasi-tasarim.md (Faz 3–5).

Durum: `selim/android-son-kontrol` dalı origin'de; main'e merge EDİLMEDİ. O dalı al: `git fetch && git switch
selim/android-son-kontrol`, dört kapıyı çalıştır, sonra her yeni iş için ondan `mirza/<konu>` dalı aç (direkt main'de
çalışma). Selim'in Android emülatör test yardımcıları docs/android-test-yardimcilari/ altında (e.py: ekranı oku/dokun;
drive.py: rota boyunca konum yürüt) — kullanımı belgenin §6'sında.

Önce, bu sırayla, devir notunun §2'sindeki doğrulamaları Android emülatöründe yap — özellikle §2.1 SÜRÜŞ KAMERASI
(kodlandı ama hiç doğrulanmadı; Android'de kamera konumu takip etmiyordu, `NavScreen.tsx` içinde iki kamera çağrısı tek
çağrıya birleştirildi). Emülatörde DNS bozuksa (ping firestore.googleapis.com "unknown host") uygulama "İnternet yok"
der — bu uygulama hatası değil, §6.1'deki gibi emülatörü Mac'in DNS'iyle aç. Her doğrulamayı ekran görüntüsüyle kanıtla;
"çalışıyor" deme, gördüğünü anlat. Doğrulama başarısızsa kök nedeni bul (systematic-debugging), tahminle düzeltme yapma.

Sonra §3'teki H1–H8'i öncelik sırasıyla düzelt (her biri ayrı küçük commit; dört kapı yeşil olmadan bitmiş sayma). H1
(durak pini süre balonunun üstüne biniyor) ve H2 (Filtrele çipi aktif filtreyi göstermiyor) önce. Ekranlar dış servisleri
çağırmaz, renk/boşluk theme'den gelir, Android'e özel görünüm farkı mümkünse .android.tsx ya da Platform.OS korumasıyla
yapılır ve iOS davranışı DEĞİŞMEZ (iOS simülatöründe de kısa kontrol et). Selim'in katmanı olan dosyalara (src/screens,
src/components, src/theme) dokunduğunda kararlar.md → Sahiplik'e tek satırlık istisna yaz; kararlar.md'ye ne yaptığını,
neden öyle yaptığını ve tuzakları tarihli kısa bir bölümle işle.

Sonra §4'teki hiç denenmeyenleri bana listele: gerçek telefon, kayıtlı hesapla yazma akışları ve gece sürüşü bende
elle denenecek — onlar için bana adım adım kontrol listesi hazırla; kendin deneyemeyeceklerini (şifre girme, hesap
silme) deneme.

Yayın (§5): Play hesabı, upload keystore doğrulaması, versionCode artırma, `npm run android:aab` + jarsigner doğrulaması,
dahili test, Play imza SHA-1'ini Maps anahtarına ekleme, uygulama içeriği formları, hesap silme sayfası (Cihat'tan
isteyeceğim), mağaza açıklamaları/görselleri, kapalı test, docs/android-kapali-test-notlari.md. Bunlar benim elle
yapacağım dış adımlar; sen her adım için ne yapacağımı, hangi komutu çalıştıracağımı ve neyi doğrulayacağımı hazırla,
mağaza açıklamalarını (kısa ≤80 karakter + uzun, Türkçe) taslak olarak yaz, 1024×500 tanıtım görseli ve ekran görüntüleri
için hangi ekranların çekileceğini söyle. Para harcayan, hesap açan, form gönderen, yayınlayan ya da kimlik/şifre/anahtar
gerektiren hiçbir adımı kendin yapma; onay iste.

Çalışma kuralları: iş parçaları arasında dur, özetle, nasıl test edileceğini söyle, onay bekle. Ortak dosyalarda
(app.config.ts, package.json, .env.example, kararlar.md) değişiklikleri küçük ve tek amaçlı commit'te yap.
````
