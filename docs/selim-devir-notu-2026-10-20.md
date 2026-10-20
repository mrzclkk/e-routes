# Selim — devir notu (2026-10-20): Play Console, mağaza görselleri, formlar

Mirza bu oturumda Android'in Play tarafını **dahili teste kadar** getirdi, mağaza görsellerini üretti ve
Play formlarının bir kısmını doldurdu. Bundan sonrası **senin görevin**: kalan Play formları, kapalı test ve
üretim başvurusu. (`mirza-devir-notu-2026-10-07.md` Play yayınını Mirza'ya vermişti; bu not onu sana devreder.)
Ayrıntı ve gerekçeler `kararlar.md` → "Android" bölümünde.

## 0. Önce: Play Console erişimin var mı?

Play hesabı Mirza'nın kişisel hesabı. **Mirza seni Kullanıcılar ve izinler → Kullanıcıları davet et** ile
eklemeli (uygulama yönetimi + sürüm izinleri). Erişimin yoksa aşağıdakilerin hiçbiri yapılamaz. Konsol:
`https://play.google.com/console/u/0/developers/8928224570896591828/app/4974018928313322438/app-dashboard`

## 1. Şu an nerede

| Konu | Durum |
|---|---|
| Uygulama | Oluşturuldu: **E-Route**, `com.eroutes.app`, varsayılan dil Türkçe (tr-TR), Uygulama, Ücretsiz |
| `.aab` | `versionCode 2` (1.1.1), upload keystore ile imzalı, SHA-1 `9A:6F:…:AA:AE` doğrulandı |
| Dahili test | Yayında; Mirza telefonda kurdu, **harita çiziliyor** |
| Maps anahtarı | Play imza SHA-1 `1D:27:9B:4E:DE:D3:5D:42:92:DF:9C:89:A5:D4:19:4E:A7:ED:F2:AE` Cloud Console'da `maps-android` anahtarına **eklendi** (`kararlar.md` SHA-1 tablosu, commit `dddd4ec`) |
| Kapalı test | "Alpha" kanalı var, **yayınlanmış sürüm yok**. 12 test kullanıcısı listesi henüz yok |
| Kontrol paneli görevleri | 11 görevin 3'ü tamam: **Finans**, **Sağlık**, **Mağaza girişi** |
| Mağaza görselleri | Üretildi, Play'e girilip girilmediğini panelden kontrol et (aşağıda §2) |

## 2. Hazır görseller — `docs/play-magaza-gorselleri/`

| Dosya | Play alanı |
|---|---|
| `ikon-512.png` | Uygulama simgesi (512×512) |
| `one-cikan-grafik-1024x500.png` | Öne çıkan grafik, motto "Enerjini bul, yoluna devam et." |
| `telefon/01…08-*.png` | Telefon ekran görüntüleri, 1440×2800, **sırayla** yükle |

- App Store setiyle **aynı 8 sahne ve başlık**, iPhone çerçevesi yerine Android (Pixel tarzı) çerçeve.
- Yeniden üretmek için: `python3 -I docs/play-magaza-gorselleri/uret.py` (ikon + öne çıkan grafik) ve
  `python3 -I docs/play-magaza-gorselleri/uret-android.py` (8 ekran). Ham emülatör görüntüleri `ham/` içinde.
- **Oran tuzağı:** Play uzun kenarın kısa kenarın 2 katını geçmesini kabul etmiyor. iOS çıktıları (1179×2556)
  ve Pixel 9 ham görüntüleri (1080×2424) bu yüzden doğrudan kullanılamaz; set 1440×2800.
- Ham görüntüler: Pixel 9 emülatörü, **release** derlemesi (`npx expo run:android --variant release --no-bundler`),
  durum çubuğu demo modunda (09:41, tam pil), konum **Levent** (`adb emu geo fix 29.0113 41.0786`) çünkü
  Serdivan'da yakın istasyon pini yok. Canlı doluluk yalnız bazı istasyonlarda var (`availabilityId`),
  detay sahnesi bu yüzden **Eşarj** ile çekildi (diğerleri "Bilinmiyor" gösteriyor).
- **Yapay zeka beyanı (mağaza girişi, "Yorum" adımı):** ekran görüntüleri ve öne çıkan grafik betikle
  üretildi, üretken yapay zeka yok. **Logonun** yapay zeka aracıyla üretilip üretilmediğini sen/ekip bilir;
  üretildiyse "yapay zekayla oluşturulmuş olarak etiketle" seçilip yalnız ikon işaretlenmeli.
- Öneri: kısa açıklamayı mottoya göre değiştir (79 karakter, sınır 80):
  `Enerjini bul, yoluna devam et. Türkiye'deki şarj istasyonları ve rota planlama.`

## 3. Sana kalan Play görevleri (Kontrol paneli → "Uygulamanızın kurulumunu tamamlayın")

| Görev | Cevap |
|---|---|
| **Gizlilik politikası** | `https://eroute.tr/gizlilik-sozlesmesi` |
| **Oturum açma bilgileri** (uygulama erişimi) | "Bazı bölümler kısıtlı". Talimat: giriş ekranında "Misafir olarak devam et" harita/istasyon/rota için yeter; araç profili ve yorum/puan için ücretsiz hesap gerekir. İnceleyici için **ayrı bir test hesabı** aç ve forma gir (şifreyi repoya/sohbete yazma) |
| **Reklam** | Hayır (reklam SDK'sı yok) |
| **İçerik derecelendirme** | Kategori: "Yardımcı program, üretkenlik, iletişim veya diğer". Şiddet/cinsellik/dil/madde/kumar hep Hayır. Kullanıcı içeriği paylaşımı **Evet** (istasyon yorumları); içeriğin asıl kaynağı kullanıcı **Hayır**; çıplaklık **Hayır**; şiddet **Hayır**; engelleme **Evet**; bildirme **Evet**; sohbet denetleniyor **Evet** (gönderim öncesi filtre + şikâyet kuyruğu, `docs/content-moderation.md`); yalnız davetli arkadaşlarla sınırlama **Hayır**. Online içerik, yaş kısıtlamalı ürün, "Çeşitli": hepsi Hayır |
| **Hedef kitle** | Yalnız **18 ve üzeri**; çocuklara hitap etmiyor |
| **Resmi kurum uygulamaları** | Devlet adına geliştirilmedi |
| **Kategori ve iletişim** | Uygulama, **Harita ve navigasyon**, e-posta `eroute.dev@gmail.com`, web `https://eroute.tr`, telefon boş |
| **Veri güvenliği** | Cevaplar hazır: `docs/play-veri-guvenligi-2026-09-28.md`. **Hesap silme web adresi zorunlu ve henüz yok** (§4) |

Kapalı test kanalında **Ülkeler/bölgeler → Türkiye** seçili olmalı (sürüm ekranı bunu hata olarak verdi).

## 4. Hesap silme sayfası (Veri güvenliği'ni tıkıyor)

`https://eroute.tr/hesap-silme` hâlâ **404**. Hazır sayfa metni ve doğrulanacaklar:
[`hesap-silme-sayfasi-2026-10-20.md`](hesap-silme-sayfasi-2026-10-20.md). Site Cihat'ın deposunda, deploy elle.
Gizlilik Sözleşmesi'ndeki "Profil → Ayarlar → Hesabı sil" yolu da düzeltilmeli (uygulamada "Hesap Ayarları").

## 5. Kapalı test ve üretim

1. Test kullanıcıları: Kapalı test – Alpha → Kanalı yönet → Test kullanıcıları → e-posta listesi
   (`E-Route kapalı test`), **en az 12 (14–15 öner) Android kullanıcısı**, Gmail/Workspace hesabı. Geri bildirim
   e-postası `eroute.dev@gmail.com`. Listenin kutusunu işaretle.
2. Sürüm: Yeni sürüm oluştur → **Kitaplıktan ekle** → `2 (1.1.1)`. Sürüm notu `<tr-TR>…</tr-TR>`.
3. Hataları gider, **Kaydet ve yayınla**; Google incelemesi saatler/günler sürer.
4. **14 gün kesintisiz**, 12 kullanıcı testte kalmalı. Sonra Kontrol paneli'nde "üretim erişimi" başvurusu, onay
   gelince Üretim sürümü (o da incelemeden geçer). Toplam ~3–4 hafta.

## 6. Mirza'da kalanlar (hesap/altyapı sahibi)

- Play hesabı ve seni kullanıcı olarak davet etmek.
- **Firestore kuralları canlıda mı?** `users/{uid}` silme ve `contentReports` kuralları Firebase Console'a **elle**
  yapıştırılır; yoksa uygulamadaki "Hesabı sil" ve moderasyon çalışmaz. Test hesabıyla silmeyi dene.
- E-posta yoluyla hesap silme talebini kimin, nasıl işleyeceğine dair prosedür.
- Cloud Console (Maps anahtarı) ve Firebase.

## 7. Tuzaklar (bu oturumda yaşananlar)

- **Play imza SHA-1 ≠ upload SHA-1.** Play'den kurulan sürümde harita boş çıkar, imza SHA-1 Maps anahtarına
  eklenene kadar. Yükleme anahtarını (`9A:6F…`) kopyalamak işe yaramaz. Eklendi (§1), yeni anahtar ve yeni uygulama
  imzası çıkarsa tekrar gerekir.
- **Yeni Play Console menüsü:** "Uygulama bütünlüğü" artık "Google Play ile korunanlar"a taşınmış;
  "Otomatik koruma → Yönet" bir destek formuna çıkar (oraya girme). Sol çubuk yalnız simge gösteriyor.
- Claude'un kabuğunda `ANDROID_HOME`/`JAVA_HOME` (`~/.zshrc`) yüklü değil; `npm run android:aab` ve
  `expo run:android` için elle ver (Zulu 17, `~/Library/Android/sdk`).
- Derlemeden önce çalışma ağacı **temiz** olmalı (yarım işler pakete girer).
