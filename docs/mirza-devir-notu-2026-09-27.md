# Mirza — devir notu (2026-09-27)

Android sürecinde (Faz 1–3) **senin katmanında** (`src/services|hooks|store|config`, `firestore.rules`) ya da
**sana ayrılmış** yol haritası maddelerinde Selim'in yaptığı işler ve **sana kalan dış adımlar**. Her madde
`main`'de; ayrıntı ve gerekçe `kararlar.md`'de (bağlantılar aşağıda). Sahiplik değişmedi — bu dosyalar senin,
yalnız bu işler Selim'in yönlendirmesiyle yapıldı (`kararlar.md` → "Sahiplik" istisnaları).

> **GÜNCEL DEVİR (2026-10-07):** Android'in kalan düzeltmeleri ve Play yayını artık tamamen Mirza'da —
> [`mirza-devir-notu-2026-10-07.md`](mirza-devir-notu-2026-10-07.md) (önce onu oku; Claude'a verilecek hazır prompt orada).

**Bu belge canlı:** Selim senin maddelerinden birini daha yaparsa buraya eklenir. Okuyup üstlendiğin maddeyi
"Sana kalan" listesinde işaretle.

## Senin katmanında yapılanlar

### 1. Google "Konum Doğruluğu" penceresi döngüsü (2026-09-25, `selim/android-konum-dogrulugu`)

- `src/services/location.ts`: `watchCoords` artık `mayShowUserSettingsDialog: false`; "beni bul"
  (`getCurrentCoords`) `true`. Android'de "No thanks" sonrası pencere ~200 ms'de yeniden açılıyordu.
- Test: `tests/locationService.test.ts`.
- Bedeli: sürekli dinleme yalnız GPS — iç mekânda ilk sabit gecikebilir (fark listesi **N13**, telefonda
  doğrulanacak).
- Ayrıntı: `kararlar.md` → "2026-09-25 — Android: Google Konum Doğruluğu penceresi döngüsü".

### 2. Yaklaşık konum ve izinler — Faz 2a alt iş D (2026-09-27, `selim/android-konum-izinler`, `main` @ `4460a90`)

- `src/types/location.ts`: `LocationPermission.precise` (yeni alan).
- `src/services/location.ts`: `toPermission` hassasiyeti okuyor (Android `fine`, iOS `full`/`reduced`);
  yeni `servicesOffMessage()` — "konum kapalı" mesajı Android'de Android yolunu anlatıyor.
- `src/hooks/useLocation.ts`: `precise` ve yeni `requestPrecise(): Promise<boolean>`.
- `app.config.ts`: `android.allowBackup: false`; `blockedPermissions` (SYSTEM_ALERT_WINDOW,
  READ/WRITE_EXTERNAL_STORAGE) — release manifest'te doğrulandı.
- `tests/setup.ts`: genel `react-native` taklidi `{ Platform: { OS: 'ios' } }` — `@/services` barrel'ı artık
  `react-native` yüklüyor. Daha zengin taklit gereken test kendi `vi.mock`'unu kurar (ezer).
- **Bilmen gereken tuzak:** Android'de `canAskAgain` **yaklaşık** izne göre hesaplanıyor; kullanıcı "tam
  konuma yükselt" penceresini iki kez reddedince pencere bir daha açılmıyor ama `canAskAgain` `true` kalıyor.
  O yüzden önce istenir, sonuç hâlâ yaklaşıksa Ayarlar'a yönlendirilir.
- S8 (e-posta yedeği): kod değişmedi, e-postasız cihazda doğrulandı.
- Ayrıntı: `kararlar.md` → "2026-09-27 — Android yaklaşık konum ve izinler".

### 3. Faz 3 derleme hazırlığı (2026-09-27, `selim/android-yayin-imzasi`)

Yol haritası Faz 3'te senin "yapılandırma" maddelerin — kod kısmı yapıldı, anahtarın kendisi sende:

- `app.config.ts` → `android.versionCode: 1`. **Her Play yüklemesinden önce artır** (iOS `buildNumber`'dan
  bağımsız).
- `plugins/withAndroidReleaseSigning.js` — release'i upload anahtarıyla imzalar; değerler
  `~/.gradle/gradle.properties`'ten. Tanımlı değilse release eskisi gibi **debug** imzalı. Test:
  `tests/androidImza.test.ts`.
- `npm run android:aab` → `android/app/build/outputs/bundle/release/app-release.aab`.
- Doğrulama sonucu: `kararlar.md` → "2026-09-27 — Android yayın imzası".

### 4. N16 araştırması — açılışta istasyon gecikmesi (2026-09-27, `selim/n16-arastirma`)

- Fark listesi N16 (senin maddelerinden, 2b). **Kod değişmedi.** 17 soğuk açılış (emülatör + iOS
  simülatörü, emülatörün anlık görüntüsüz açılışı ve 2,5 dk bekleme turları dahil), 25 Firestore
  okuması: 30–50 sn'lik gecikme yeniden üretilemedi (log yokken bir kez 26 sn); Firestore 0 hata, canlı TomTom yedeğine hiç
  düşülmedi.
- Senin katmanında dikkat: `stationRepository.loadProvince` Firestore hatasını yutup canlı ızgaraya
  **sessizce** düşüyor — tetiklenirse yavaş ve görünmez. Ayrıntı ve yeniden görülürse yapılacaklar:
  `kararlar.md` → "N16 araştırması".

### 5. Sessiz yedek yol uyarısı (2026-09-27, `selim/konum-bekleniyor`)

- `src/services/stationRepository.ts`: `loadProvince` Firestore hatasını yutup canlı ızgaraya düşerken
  artık `console.warn` veriyor (il adı + Firestore kodu). Belge yoksa uyarı yok. Test:
  `tests/stationRepository.test.ts`. Kodda ilk `console` çağrısı — bilinçli (kararlar.md).
- Aynı dalda Selim'in katmanında: konum beklenirken ana sayfada "Konumun bekleniyor…" satırı.

### 6. Play Veri güvenliği cevap taslağı (2026-09-28, `selim/play-veri-guvenligi`)

- [`play-veri-guvenligi-2026-09-28.md`](play-veri-guvenligi-2026-09-28.md): formun her sorusu için cevap +
  kodda dayanağı. Koddan çıkan veri envanteri, Google'ın Maps SDK ve Firebase beyan rehberleri, Play'in
  resmî tanımları (toplama/paylaşma, hizmet sağlayıcı istisnası, geçici işleme).
- Taslaktan çıkan üç yeni dış iş aşağıdaki listede: hesap silme web sayfası, iOS App Privacy düzeltmesi,
  OSRM günlük sorusu.

### 7. Uygulama denetimi — sana iki iş paketi (2026-09-29)

İki platformda uçtan uca denetim yapıldı; 13 bulgu, 4 paket. **Paket 1 ve 2 sende, 3 ve 4 Selim'de.** Ayrıntı, nasıl
üretileceği, dosyalar ve kabul ölçütleri: [`uygulama-denetimi-2026-09-28.md`](uygulama-denetimi-2026-09-28.md).

- [x] **Paket 1 — N16 kök neden + çevrimdışı durumlar** (2026-09-29, Mirza). `stationStore` artan aralıkla (3→10→30sn)
      kendiliğinden yeniden dener + `AppState` tetiklemesi; `useLiveLocation` `'error'` dönüşünü artık kontrol edip
      eşiği geri alıyor. **Emülatörde uçak modu senaryosuyla doğrulandı** (ağ dönünce dokunmadan ~15 sn'de doluyor) ve
      bu sırada bulunan ikinci hata da düzeltildi: canlı yedekle `ready` olan il eksik veriyle kalıyordu, artık arka
      planda Firestore ile değiştiriliyor. Ayrıntı: `kararlar.md` → "2026-09-29 — Paket 1" ve "Emülatör doğrulaması".
- [x] **Paket 2 — Gece sürüşü** (2026-09-29, Mirza). D3, D4, D5 **Android emülatöründe** (API 36) ve D3, D5 **iOS
      simülatöründe** (iPhone 17 Pro) gözle doğrulandı; gece = konumu Tokyo'ya taşıyarak. Kalan: gündüz iOS
      piksel karşılaştırması (yapılmadı; kodda gündüz yolu aynı), gerçek cihaz. Ayrıntı: `kararlar.md` →
      "2026-09-29 — Paket 2" ve "Paket 2 emülatör doğrulaması".

Arayüz dosyalarına dokunduğun için `kararlar.md` → Sahiplik'e her paket için tek satırlık istisna yaz.

### 8. Denetim Paket 4 — tek dokunuş senin katmanında (2026-09-29, `selim/paket-4-cila`)

- `src/types/vehicle.ts` → `CONNECTOR_INFO` açıklamaları: **yalnız metin** — araç formunda başlığın altında alt yazı olarak
  başlığı tekrar ediyordu ("Type 2" / "Type 2 (Mennekes) — …"). Artık "Mennekes — Avrupa AC standardı", "J1772 — tek fazlı
  AC", "Çoğunlukla Japon üreticiler", "Supercharger ağı". Tip ve anahtarlar aynı. Ayrıntı: `kararlar.md` → "Paket 4".

## Sana kalan (dış hesap / yetki gerektiren)

- [x] **Firestore kuralları üretimde mi?** (2026-09-27, Mirza) `isNow` değişikliği release edildi —
      ayrıntı `kararlar.md` → "2026-09-27 — Firestore kuralları prod'a release edildi". Tarihli kopya:
      `docs/firebase-console-rules-2026-09-27.txt`.
- [ ] **Play Console** kişisel geliştirici hesabı + Selim'i kullanıcı olarak davet (Faz 0).
- [x] **Upload keystore** (2026-09-29, Mirza; `~/eroute-upload.keystore`, `.aab` imzası `jarsigner` ile doğrulandı).
      **Açık kalan:** Selim de `.aab` derleyecekse keystore + şifreleri ona özel kanaldan iletmek. Üretim yordamı:

  ```bash
  keytool -genkeypair -v -keystore ~/eroute-upload.keystore -alias eroute-upload \
    -keyalg RSA -keysize 2048 -validity 10000
  ```

  `~/.gradle/gradle.properties`'e (repoya DEĞİL):

  ```properties
  EROUTE_UPLOAD_STORE_FILE=/Users/<sen>/eroute-upload.keystore
  EROUTE_UPLOAD_STORE_PASSWORD=...
  EROUTE_UPLOAD_KEY_ALIAS=eroute-upload
  EROUTE_UPLOAD_KEY_PASSWORD=...
  ```

  Selim de derleme alabilsin diye keystore + şifreleri özel kanaldan paylaş. Kontrol:
  `jarsigner -verify -verbose -certs android/app/build/outputs/bundle/release/app-release.aab` → sahibi
  "Android Debug" DEĞİL, senin anahtarın.

- [ ] **Maps Android anahtarı kısıtı — 2/3 tamam:** debug + upload SHA-1 eklendi (2026-09-29, Mirza); **Play imza
      anahtarı SHA-1'i** ilk yüklemeden sonra eklenecek. (Google Cloud Console): paket `com.eroutes.app` + SHA-1'ler, API kısıtı
      "Maps SDK for Android". Debug SHA-1 `kararlar.md` → "SHA-1 listesi"nde; upload SHA-1'i keystore'dan,
      **Play imza anahtarı SHA-1'i** ilk dahili test yüklemesinden sonra Play Console → Uygulama bütünlüğü'nden.
      Eklenmezse Play'den kurulan uygulamada harita zemini boş kalır.
- [ ] **İlk `.aab`** → dahili test kanalı → ikiniz kurun → harita görünene kadar kapalı teste geçme. (`.aab`
      derlendi ve imzası doğrulandı 2026-09-29, `versionCode 1`; yükleme Play Console hesap kurulumuna bağlı.)
- [ ] **Uygulama içeriği formları** (gizlilik, erişim, reklam yok, derecelendirme, hedef kitle, **Veri
      güvenliği**, **hesap silme web adresi**). **Veri güvenliği cevap taslağı hazır:**
      [`play-veri-guvenligi-2026-09-28.md`](play-veri-guvenligi-2026-09-28.md) — Google Maps SDK'nın
      topladığı ve Google'la paylaştığı veriler (cihaz kimlikleri, çökme/teşhis, harita etkileşimi) dahil.
- [ ] **Hesap silme web sayfası** — `https://eroute.tr/hesap-silme` yok (404). Play uygulama içi silmeye EK
      olarak istiyor; içerik önerisi taslağın §4'ünde. Aynı anda gizlilik sözleşmesindeki eski yol
      ("Profil → Ayarlar → Hesabı sil" → V2'de "Profil dairesi → Hesap Ayarları → Hesabı sil") düzeltilmeli
      (siteyi Cihat yayınlıyor).
- [x] **iOS App Privacy düzeltmesi** (2026-09-29, Mirza). Build gerekmedi, App Store Connect'te anında yayınlandı.
      Google Maps SDK'nın beş türü + canlıda eksik olan Search History ve araç bilgileri (Other Data Types'a
      App Functionality) eklendi — 11 tür. Ayrıntı: `docs/app-store-connect-2026-09-15.md` → "Güncelleme 2026-09-29".
- [x] **OSRM sunucusu günlükleri** (2026-09-29, Mirza): Cihat da bilmiyor. **Karar:** Veri güvenliği'nde konum
      için "geçici işleniyor" = **Hayır** (taslak §2, not ¹'deki temkinli cevap kalıcı). Fazla beyan ihlal değil,
      eksik beyan ihlal. Sonradan günlük tutulmadığı doğrulanırsa "Evet"e çevrilebilir.
      **Bulgu (`curl -I`, 2026-09-29):** sunucunun önünde **Cloudflare** var (`server: cloudflare`, `cf-ray`) — istek
      URL'si (koordinat dahil) Cloudflare'den de geçiyor, yani günlük iki yerde olabilir: Cloudflare paneli ve
      Cihat'ın kaynak sunucusu (tünel mi doğrudan mı bilinmiyor). Cloudflare kendi sunucumuzun önündeki hizmet
      sağlayıcı ("paylaşma" değil); gizlilik sözleşmesindeki işleyici listesine eklenmesi düşünülebilir (siteyi Cihat
      yayınlıyor).
- [ ] **Cihaz/hesap gerektiren doğrulamalar** (fark listesi): N13 (iç mekânda konum, telefon), S11 (Firestore
      yazma, kayıtlı hesap), N8 (Gmail'den geri, kurulu Gmail).
