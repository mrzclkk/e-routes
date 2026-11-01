# Android kapalı test — tester grubu ve paylaşım

Hazırlayan: Mirza oturumu, 2026-11-01. Kaynak durum: `kararlar.md` (Android bölümü, 2026-10-20 ve
2026-10-30 kayıtları) ve `docs/selim-devir-notu-2026-10-20.md` §5.

## Şu anki durum

| Konu                    | Durum (Play Console'dan okundu, 2026-11-01)                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Alpha'da yayında        | `2 (1.1.1)` — 30 Ekim 11:35'te kullanıma sunuldu; 11 Ekim öncesi kod (koyu tema, filtre/km, rota rozeti, sürüşte 3B kapatma YOK)              |
| Alpha'ya gönderilen     | `4 (1.1.2)` — 1 Kasım'da **incelemeye gönderildi** (sonuç bilinmiyor; yönetilen yayınlama kapalı, onaylanınca kendiliğinden yayına çıkar)    |
| Test kullanıcıları      | **2 kayıtlı** (opt-in olmuş); üretim için 12 gerekiyor                                                                                       |
| Repodaki sürüm          | `1.1.2`, `versionCode 4` (`mirza/android-kapali-test`, `main`'e alınmadı)                                                                     |
| Kural (kararlar.md)     | Üretim başvurusundan önce **12 kullanıcı × 14 gün kesintisiz** kapalı test                                                                   |
| Başvuru formu (landing) | `eroute.tr/android-test` → başvurular `eroute.dev@gmail.com`'a düşer                                                                         |

## Neden Google Grubu

Play'de kapalı test kullanıcıları iki yolla eklenir:

- **E-posta listesi:** adresleri tek tek sen yazarsın (12+). `/android-test` başvuruları her geldiğinde elle eklemek gerekir.
- **Google Grubu:** Play'e yalnızca grubun adresini verirsin; kişiler gruba **kendisi katılır**. Ekleme işi ortadan kalkar,
  paylaşılacak tek bağlantı grup + opt-in bağlantısıdır.

Öneri: Google Grubu. Test kullanıcısı olacak herkesin Play Store'da kullandığı **Gmail/Google hesabıyla** katılması şart.

## Sıra (önemli: sürüm olmadan opt-in bağlantısı kullanıcıyı kurulumsuz bırakır)

1. **Sürümü hazırla — YAPILDI (1 Kasım).** Paket `versionCode 4` (1.1.2): önceki notta 3'ün yüklenmediği yazıyordu ama
   aynı numarayı iki ayrı paket taşımasın diye bir sonrakine geçildi. Derleme: `npm run android:aab`, ardından
   `jarsigner -verify -verbose -certs android/app/build/outputs/bundle/release/app-release.aab` →
   sahibi `CN=Mirza Celik, OU=E-Route` olmalı ("Android Debug" ise `~/.gradle/gradle.properties` okunmamış, Play reddeder).
2. **Alpha'ya sürümü koy — YAPILDI, incelemede (1 Kasım).** Play Console → Test et ve yayınla → Kapalı test → Alpha →
   Yeni sürüm oluştur → `.aab`'yi yükle (**dosyayı Finder'dan kutuya elle sürükle**: Claude'un Chrome aracı 10 MB'ın üstünü
   taşıyamıyor) → sürüm adı + tr-TR notu → önizleme → Kaydet → Yayın özeti → "değişikliği incelemeye gönder". Google
   incelemesi genellikle 7 güne kadar sürer; tester'lar **inceleme bitmeden yeni sürümü alamaz**. `2 (1.1.1)` "dahil
   olmayanlar" altında bırakıldı.
3. **Grubu aç.** groups.google.com → Grup oluştur (öneri: "E-Route Android Test", adres `…@googlegroups.com`).
   Katılım ayarı: "Herkes katılabilir" ya da "Herkes katılma isteği gönderebilir" (ayar adları Google arayüzünde değişebiliyor).
4. **Grubu Play'e ver.** Alpha → Test kullanıcıları sekmesi → Google Grupları bölümüne grup adresini ekle → Kaydet.
   (Bölüm sekmede yoksa e-posta listesi yolu: liste adı `E-Route kapalı test`, 14–15 Gmail adresi.)
5. **Bağlantıyı kopyala.** Aynı sekmede "Bağlantıyı kopyala" → opt-in adresi. Biçim:
   `https://play.google.com/apps/testing/com.eroutes.app` (konsoldakiyle aynı olduğunu doğrula).
6. **Paylaş.** Aşağıdaki metin: önce gruba katıl, sonra opt-in bağlantısı, sonra Play'den kur.
   Landing'deki `/android-test` formunun yanına grup bağlantısını koymak istersen bu `e-route-landing` deposunda (Cihat) —
   bu repoda değil.

## 14 günlük sayaç

- Sayılan şey **opt-in olmuş** kullanıcı: gruba katılmak yetmez, kişi opt-in bağlantısına girip "Test kullanıcısı ol" demeli.
- Biri testten çıkarsa sayı düşer → **14–15 kişiyle başla**.
- Sayaç, 12 kişi opt-in olduktan sonra başlar; Play kontrol panelindeki "üretim erişimi" görevi sayıyı gösterir.

## Tester'lara gidecek metin (kopyala-yapıştır)

> **E-Route Android kapalı test — katılır mısın?**
>
> E-Route, elektrikli araç sürücüleri için şarj istasyonu bulma ve rota planlama uygulaması. Android sürümünü kapalı testte
> deniyoruz ve 14 gün boyunca kullanacak kişi arıyoruz.
>
> 1. Play Store'da kullandığın Gmail hesabıyla gruba katıl: **<GRUP BAĞLANTISI>**
> 2. Sonra bu bağlantıdan "Test kullanıcısı ol" de: **<OPT-İN BAĞLANTISI>**
> 3. Açılan sayfadan uygulamayı Play Store'dan kur.
>
> Önemli: testten **14 gün çıkma**; uygulamayı arada açıp kullanman yeterli.
>
> Özellikle bak: ilk açılışta konum izni verdikten sonra **yakındaki istasyon listesi** geliyor mu, ne kadar sürede?
> Sorun, soru ya da öneri: eroute.dev@gmail.com (ekran görüntüsü çok işimize yarar).

## Bilinen açık nokta (tester'a gitmeden önce bil)

"İlk girişte yakındaki istasyon listesi gözükmüyor" bildirimi emülatörde yeniden üretilemedi (release APK dahil: açılışta
harita çiziliyor, liste orta basamakta açık geliyor, izin verince ~2 sn'de doluyor — bkz. `kararlar.md` 2026-11-01). Hangi
durumda olduğu (izin / "Konumun bekleniyor…" / "Bağlantı bekleniyor…" / boş panel) henüz belli değil; denenmeyenler:
sıfırdan yeni hesapla ilk giriş ve son bilinen konumu olmayan gerçek telefon. Yukarıdaki metin tester'lardan bu bilgiyi
toplamak için o soruyu içeriyor.
