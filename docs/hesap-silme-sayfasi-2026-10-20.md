# `eroute.tr/hesap-silme` sayfası — Play Veri güvenliği için (2026-10-20)

Google Play, hesap oluşturmaya izin veren uygulamalardan **herkese açık bir hesap silme web
adresi** ister (Veri güvenliği formu). `https://eroute.tr/hesap-silme` bugün (2026-10-20) 404 dönüyor.
Site Cihat'ın deposunda; deploy elle (`git pull` + `docker compose up -d --build`).

Play'in şartı: sayfa uygulama/geliştirici adını anmalı, silme adımlarını söylemeli, **hangi verinin
silindiğini ve hangisinin saklandığını** (varsa süresiyle) açıkça yazmalı.

## Cihat'a iletilecekler

- Yeni sayfa: `/hesap-silme` (canonical `https://eroute.tr/hesap-silme`), `sitemap.xml`'e eklensin.
- Gizlilik Sözleşmesi'ndeki "Verilerin Saklanması ve Silinmesi" bölümünden bu sayfaya bağlantı verilsin.
- **Gizlilik Sözleşmesi'ndeki yol düzeltilmeli:** "Profil → Ayarlar → Hesabı sil" yazıyor, uygulamada
  satırın adı **Hesap Ayarları** (`AccountScreen.tsx`). Doğrusu: Profil → Hesap Ayarları → Hesabı sil.
- Sayfa giriş yapmadan açılmalı, çerez/kimlik doğrulama duvarı olmamalı (Play bunu tarayıcıyla açıp bakar).

## Sayfa metni (yapıştırılabilir)

---

### E-Route — Hesap ve Veri Silme

E-Route hesabını ve hesabına bağlı verileri dilediğin an silebilirsin. Bu sayfa iki yolu ve silinen
ile saklanan verileri anlatır.

#### 1. Uygulama içinden sil (önerilen)

1. E-Route'u aç, ana ekranda arama çubuğunun yanındaki profil simgesine dokun.
2. **Hesap Ayarları**'nı seç.
3. **Hesabı sil** bölümünde şifreni gir ve **Hesabı sil**'e dokun.
4. Açılan uyarıda **Hesabı sil**'i onayla.

Silme anında tamamlanır, kalıcıdır ve geri alınamaz.

#### 2. Uygulamaya erişemiyorsan e-posta ile sil

Hesabına kayıtlı e-posta adresinden **eroute.dev@gmail.com** adresine "Hesap silme talebi" konulu bir
e-posta gönder. Kimliğini doğrulamak için kayıtlı e-posta adresinden yazman gerekir. Talebini
en geç 30 gün içinde sonuçlandırır ve sana haber veririz.

#### Silinen veriler

- Hesap kaydın (e-posta adresin ve Firebase Authentication kaydı)
- Profilin (görünen adın)
- Kayıtlı araçların
- İstasyonlara verdiğin tüm puanlar ve yorumlar
- Engellediğin kullanıcıların listesi
- Senin gönderdiğin şikâyet kayıtları

#### Saklanabilen veriler

- Başka kullanıcıların senin yorumların hakkında gönderdiği şikâyet kayıtları, moderasyon kaydı olarak
  kalabilir. Bu kayıtlar yalnızca teknik kimlik numaraları, şikâyet nedeni ve tarih içerir; adın,
  e-postan ya da yorum metnin bulunmaz.
- Konum bilgin zaten saklanmaz; yalnızca rota ve yakın istasyon hesabı için kullanılır.

#### Misafir olarak kullanıyorsan

Misafir kullanımda hesap açılmaz. Misafir modunda oluşan engel ve şikâyet kayıtlarını uygulamada
**Profil → Misafir hesabını sil** ile silebilirsin.

#### İletişim

Sorular için: **eroute.dev@gmail.com**

---

## Metni yayınlamadan önce doğrulanacaklar (Mirza)

1. **"En geç 30 gün" ve e-posta yolu:** `docs/content-moderation.md` günlük kuyruk kontrolü diyor ama e-posta
   ile silme talebini kimin, nasıl (Firebase Console → Authentication ve Firestore) sileceğine dair bir
   prosedür yazılı değil. Sözü vermeden önce bu prosedür netleşmeli.
2. **Saklanan şikâyet kayıtları:** `deleteUserData` yalnızca *senin gönderdiğin* şikâyetleri siliyor
   (`reporterId == uid`). Başkalarının sana karşı verdiği şikâyetler (`reportedUserId == uid`) ve diğer
   kullanıcıların engel listelerindeki `blockedUserId` kayıtları kalıyor; kurallar gereği istemci bunları
   silemiyor (`firestore.rules` → `contentReports`). Sayfa bunu dürüstçe söylüyor. İstersen yönetici
   script'iyle bu kayıtları da temizleme kararı ayrıca alınabilir.
3. **Firestore kuralları canlıda mı:** `kararlar.md` "Kullanıcı içeriği ve moderasyon" kaydına göre `users/{uid}`
   silme kuralı ve `contentReports` kuralı Firebase Console'a **elle** yapıştırılmalı. Yayında değilse
   uygulamadaki "Hesabı sil" gerçekte hata verir. Play'e göndermeden önce gerçek bir test hesabıyla
   silmeyi dene.

## Play Veri güvenliği formunda bu adres

"Veri silme" bölümü → **Kullanıcıların hesaplarını uygulama dışında silme talep etmesi için bir yol sun**
→ URL: `https://eroute.tr/hesap-silme`. Sayfa yayına girmeden formu gönderme.
