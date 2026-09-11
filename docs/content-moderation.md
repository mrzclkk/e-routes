# İçerik moderasyonu

İstasyon yorumları kullanıcı üretimli içeriktir. Uygulama açıkça sakıncalı
ifadeleri gönderimden önce reddeder; her yabancı yorumda **Şikâyet et** ve
**Kullanıcıyı engelle** eylemleri bulunur. Şikâyet, yorumu yazan hesabı şikâyet
eden kullanıcı için aynı anda engeller ve içerik ekrandan hemen kaldırılır.
Bu iki eylem, yorumları görebilen misafir kullanıcılar için de açıktır.

Şikâyetler Firestore'daki `contentReports` koleksiyonuna `open` durumuyla
yazılır. Yayın sorumlusu bu kuyruğu her gün kontrol eder ve hedef olarak 24 saat
içinde şu işlemlerden birini uygular:

1. `stationId` ve `ratingId` alanlarının gösterdiği
   `stations/{stationId}/ratings/{ratingId}` belgesini incele.
2. Topluluk kurallarını ihlal ediyorsa puan/yorum belgesini sil.
3. Rapor belgesini `resolved` veya `dismissed` durumuna geçirip inceleme
   zamanını ekle. Bu yönetim işlemleri yalnız Firebase Console/Admin SDK ile
   yapılır; mobil istemcinin raporları değiştirme yetkisi yoktur.
4. Ağır veya tekrarlanan ihlalde `reportedUserId` hesabını Firebase
   Authentication üzerinden devre dışı bırak ve hesabın diğer yorumlarını da
   kaldır.

App Store'a gönderilmeden önce App Store Connect'teki **Support URL** alanı
herkese açık, çalışan bir iletişim sayfasına bağlanmalıdır. Aynı destek adresi
inceleme notlarında moderasyon iletişim noktası olarak verilmelidir.
Uygulama içindeki destek adresi: `eroute.dev@gmail.com`.
