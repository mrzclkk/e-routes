# Android kapalı test — tester bulma ve paylaşım

Hazırlayan: Mirza oturumu, 2026-11-01 (akşam durumu). Kaynak: Play Console ve Google Gruplar (Chrome'dan okundu), bağlantı
kontrolleri (`curl`), `kararlar.md` (2026-11-01 kayıtları) ve `docs/selim-devir-notu-2026-10-20.md` §5.

## Şu anki durum

| Konu                   | Durum                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Alpha'da yayında       | `4 (1.1.2)` — 1 Kasım 15:10'da kullanıma sunuldu                                                                                              |
| Alpha'ya gönderilen    | `5 (1.1.2)` — ilk açılış konum düzeltmesi; 1 Kasım'da incelemeye gönderildi (yönetilen yayınlama kapalı: onaylanınca kendiliğinden yayına çıkar) |
| Test kullanıcı kaynağı | **Google Grubu** `eroute-android-test@googlegroups.com` (Play'de "Google Gruplar" seçili)                                                     |
| Grup üyeleri           | 11: sahip (Mirza) + 10 tester. Eski 14 kişilik listeden 3 kişi **bilerek** dışarıda                                                           |
| Eski e-posta listesi   | `E-Route kapalı test` (14 kişi) Play'de duruyor ama **seçili değil**                                                                          |
| Opt-in sayısı          | Bilinmiyor — Play kontrol panelinden bak (kaynak değişmeden önce 2'ydi). Üretim için **12 opt-in × 14 gün** gerekiyor                         |
| Geri bildirim adresi   | `eroute.dev@gmail.com` (Play'de ayarlı)                                                                                                       |
| Başvuru formu          | `eroute.tr/android-test` **çalışmıyor** (bkz. "Bilinen sorunlar")                                                                             |

## Bağlantılar (1 Kasım'da giriş yapmamış biri gibi açılıp kontrol edildi)

- **Test grubu:** https://groups.google.com/g/eroute-android-test — herkese açık, "Gruba katıl" düğmesi
- **Test kullanıcısı ol:** https://play.google.com/apps/testing/com.eroutes.app — önce Google girişine yönlenir; yalnız grup üyesi ve Play'in
  tanıdığı kişiler için çalışır
- **Kurma:** https://play.google.com/store/apps/details?id=com.eroutes.app — herkese açık değil (giriş yapmamış biri 404 görür), test
  kullanıcısının telefonunda çalışır
- **Site:** https://eroute.tr · **Instagram:** https://www.instagram.com/app.eroute/ ·
  **iPhone (App Store):** https://apps.apple.com/tr/app/e-route/id6810215748?l=tr

## Nasıl çalışır

Sosyal medyadan gelen kişi şunları yapar:

1. Play Store'da kullandığı Gmail hesabıyla **gruba katılır** ("herkes katılabilir", elle ekleme gerekmez).
2. Play grup üyeliğini **birkaç saat içinde** tanır; o sürede "uygulama bulunamadı" diyebilir.
3. Test bağlantısından **"Test kullanıcısı ol"**a basar, uygulamayı Play'den kurar.
4. 14 gün yüklü tutar, arada açar.

Sayaç yalnız **opt-in olanları** sayar; biri testten çıkarsa düşer → hedef **14–15 opt-in**.

**Grup ayarları:** katılım "herkes katılabilir"; grup araması "web üzerindeki herkes" (katılma bağlantısı herkes için açılsın diye);
ileti dizilerini üyeler görür; **gönderi atabilenler** ve **üye listesini görenler** yalnız yöneticiler (testerların e-postaları
birbirine görünmez, gruba spam gelmez).

**Play kaynağı kuralı:** Alpha → Test kullanıcıları sekmesinde **"E-posta listeleri" ya da "Google Gruplar"** — ikisi birden olmaz.
Eski listeye dönmek istersen: "E-posta listeleri"ni seç, `E-Route kapalı test`'i işaretle, Kaydet (grup üyeleri erişimi kaybeder).

## Metinler (kopyala-yapıştır)

**Sosyal medya (LinkedIn tarzı, tam):**

> **E-Route'un Android sürümü Google Play kapalı testinde! ⚡🚀**
>
> E-Route, Türkiye'deki şarj istasyonlarını haritada gösteren ve rotanı planlayan bir elektrikli araç uygulaması:
> 📍 Yakındaki istasyonları mesafe ve güçle gör
> 🔌 AC, DC, HPC filtrele
> 🛣️ Rotanın üstündeki istasyonları bul, durak olarak ekle
> 💸 Tahmini şarj fiyatını öğren, canlı doluluğu gör
> 🌙 Koyu tema da var
>
> Elektrikli aracın olmasa da test edebilirsin. Android cihaz kullanıyor ve bize destek olmak istiyorsan, aşağıdaki adımlarla ilk
> kullananlardan biri olabilirsin.
>
> Katılmak için:
>
> 1️⃣ Önce test grubumuza katıl ("Gruba katıl" demen yeterli). Play Store'da kullandığın Gmail hesabıyla:
> https://groups.google.com/g/eroute-android-test
> (Gruba üye olunca Google Play seni yetkili test kullanıcısı olarak tanıyor. Birkaç saat sürebilir, "uygulama bulunamadı" derse sonra
> tekrar dene.)
>
> 2️⃣ Katıldıktan sonra bu bağlantıyı aç, "Test kullanıcısı ol"a bas ve uygulamayı indir:
> https://play.google.com/apps/testing/com.eroutes.app
> **En önemli ricamız:** Google politikaları gereği üretime geçebilmemiz için en az 12 kişinin uygulamayı telefonunda 14 gün yüklü
> tutması ve ara sıra göz atması gerekiyor.
>
> 3️⃣ E-Route hakkında daha fazla bilgi için:
> 🌐 https://eroute.tr
> 📸 https://www.instagram.com/app.eroute/
>
> 4️⃣ Karşılaştığın her öneri veya hatayı uygulamadaki Destek bölümünden ya da doğrudan şu adrese iletebilirsin:
> eroute.dev@gmail.com
>
> 🍎 **iPhone kullanıyorsan E-Route App Store'da zaten yayında:**
> https://apps.apple.com/tr/app/e-route/id6810215748?l=tr
>
> **Enerjini bul, yoluna devam et.** 💚
> #ElektrikliAraç #Şarj

**Kısa sürüm:**

> ⚡ E-Route: şarj istasyonunu bul, rotana ekle, fiyatı ve doluluğu gör. Android sürümü kapalı testte, 12 kişi 14 gün deneyecek.
> Elektrikli aracın olması şart değil 💚
> Gruba gir: https://groups.google.com/g/eroute-android-test
> Test kullanıcısı ol: https://play.google.com/apps/testing/com.eroutes.app
> 🍎 iPhone'da zaten var: https://apps.apple.com/tr/app/e-route/id6810215748?l=tr · 📸 @app.eroute

Dikkat: "Koyu tema da var" satırı **Android 1.1.2** için doğru; iOS `1.1.2 (9)` koyu temadan önceki koddan çıktı (bkz. `kararlar.md`
2026-11-01 "iOS ile fark"). iPhone kullanıcılarına söz verme.

## Bilinen sorunlar

**1. Başvuru formu çalışmıyor (1 Kasım).** `eroute.tr/android-test` formunu Mirza kendi adıyla ve Gmail adresiyle doldurdu,
Cloudflare doğrulaması "Başarılı" gösterdi, gönderince _"Mesajınız iletilemedi. Lütfen tekrar deneyin veya eroute.dev@gmail.com adresine
yazın."_ hatası çıktı. Neden bilinmiyor (sunucu `e-route-landing` deposunda, Cihat'ın; bu repodan erişim yok). Başvurunun
`eroute.dev@gmail.com`'a ulaşıp ulaşmadığı doğrulanmadı. Gruba katılma akışı formdan bağımsız olduğu için sosyal medya paylaşımında
form **kullanılmıyor**; Cihat'a sorulacak: `/api/contact` (`android_test`) neden hata veriyor?

**2. İlk açılışta "Yakındaki İstasyonlar" listesi gelmiyor, çıkıp girince geliyor (Mirza bildirdi).** Emülatörde son bilinen konum
sıfırlanınca (konum servisi kapat-aç) izin sonrası panel ~3. sn'de "Konumun bekleniyor…" gösteriyor, liste 7–9. sn'de geliyor: belirti
bu türden. Tahmini kök neden: son bilinen konum yokken GPS'in soğuk sabiti (iç mekânda dakikalar). `5 (1.1.2)` bunun için GPS'ten
bağımsız kaba/hızlı bir okuma ekliyor; **emülatörde eski ve yeni build aynı süreyi verdi, gerçek telefonda doğrulanmadı.**
Telefonda deneme: güncelleme gelince konumu kapat-aç (ya da telefonu yeniden başlat), uygulamayı kapatıp aç; liste geliyor mu, ne
kadar sürede, gelmezse panelde ne yazıyor (ekran görüntüsü). Sürerse adaylar: il verisi yükleme hatası ("Bağlantı bekleniyor…") ve
panel gövdesinin ilk açılışta görünmemesi (şeffaflık `animatedIndex`'e bağlı).

**3. Play'e `.aab` yükleme.** Claude'un Chrome aracı tek mesajda en fazla 10 MB taşıyor (`.aab` ~67 MB): dosyayı Finder'dan Play
Console'daki yükleme kutusuna **elle sürükle**. Yükleme ayrı bir taslağa düşerse paket "Kitaplıktan ekle"de görünür.

## Sürüm gönderme sırası (özet)

`npm run android:aab` → `jarsigner -verify -verbose -certs android/app/build/outputs/bundle/release/app-release.aab` (sahibi
`CN=Mirza Celik, OU=E-Route`, SHA-1 `9A:6F:…:AA:AE`) → Play Console → Test et ve yayınla → Kapalı test → Alpha → Yeni sürüm oluştur →
`.aab`'yi sürükle → sürüm adı + tr-TR notu → İleri → Kaydet → Yayın özeti → "değişikliği incelemeye gönder". Önceki sürüm "dahil
olmayanlar" altında kalır. Her yüklemede `versionCode` bir öncekinden büyük olmalı.
