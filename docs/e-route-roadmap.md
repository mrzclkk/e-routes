# E-Route — Adım Adım Geliştirme Yol Haritası

Bu dosya, Claude Code'a verilecek ve projeyi **tek seferde değil, aşama aşama** inşa etmesi için tasarlandı.

## Claude Code için genel talimat

> Bu dosyadaki fazları sırayla uygula. **Her fazı bitirdiğinde dur** — ne yaptığını kısaca özetle, çalıştığını nasıl test edebileceğimi söyle ve onay bekle. Onay almadan bir sonraki faza geçme. Bir fazın içindeki adımlar birbirine bağlıysa hepsini o fazda bitir, ama fazlar arasında mutlaka dur.
>
> Kod yazarken: production-ready, temiz, TypeScript kullan. Karmaşık kısımları (state yönetimi, API entegrasyonu, harita mantığı) kod dışında kısaca açıkla — ben yeni öğreniyorum.

---

## Proje Özeti

**E-Route**: Elektrikli araç kullanıcıları için şarj istasyonu bulma ve rota planlama mobil uygulaması.

**Çekirdek özellikler:**

- Harita üzerinde şarj istasyonları
- İl/ilçe bazlı istasyon filtreleme
- İstasyon detayları: kWh gücü, fiyat, AC/DC tipi, soket sayısı (opsiyonel), canlı konuma uzaklık
- Rota oluşturma → alternatif rotalardan seçim → seçilen rota üzerindeki istasyonları listeleme/arama
- Bağımsız "istasyon listesi" ekranı (rotadan bağımsız), sıralama filtreleriyle (mesafe, fiyat vb.)
- Kullanıcı profili ve araç profili oluşturma
- Canlı konum üzerinden en yakın istasyon takibi
- İstasyon puanlama
- Müsaitlik durumu (ileride eklenecek — bu yol haritasında yer almıyor, mimaride yer açılacak)

## Teknoloji Yığını

| Katman                | Seçim                                                     |
| --------------------- | --------------------------------------------------------- |
| Mobil framework       | React Native + Expo (TypeScript)                          |
| Navigasyon            | React Navigation                                          |
| Backend / veritabanı  | Firebase (Auth + Firestore)                               |
| Harita & rota         | Google Maps Platform (react-native-maps + Directions API) |
| Şarj istasyonu verisi | Open Charge Map API                                       |
| State yönetimi        | Zustand (basit, az boilerplate)                           |

---

## FAZ 0 — Ortam Kurulumu ve Proje İskeleti

**Amaç:** Boş ama çalışan bir Expo projesi.

1. Expo (TypeScript template) ile yeni proje oluştur.
2. Klasör yapısını kur: `src/screens`, `src/components`, `src/navigation`, `src/services`, `src/hooks`, `src/types`, `src/store`.
3. ESLint + Prettier kurulumu.
4. `.env` / `app.config.ts` üzerinden API key yönetimi kur (Google Maps key, Open Charge Map key, Firebase config) — key'ler repoya committen değil, `.env.example` ile göster.
5. README'ye: projeyi local'de çalıştırma adımlarını yaz.

**Kabul kriteri:** `expo start` ile boş bir "Hoş geldin" ekranı simülatörde/telefonda açılıyor.

---

## FAZ 1 — Navigasyon İskeleti

**Amaç:** Uygulamanın tüm ekranları arasında gezinme yapısı (içleri boş olabilir).

1. Alt sekme (tab) navigasyonu kur: **Harita**, **İstasyonlar**, **Rota**, **Profil**.
2. Her sekme için placeholder ekran oluştur.
3. Stack navigator: İstasyon detay ekranı, rota seçim ekranı gibi alt sayfalar için.
4. Basit bir tema/renk paleti ve ortak UI bileşenleri (buton, kart, input) için `src/components` altında temel bileşenler oluştur.

**Kabul kriteri:** Sekmeler arasında geçiş yapılabiliyor, her ekran ayırt edilebilir bir placeholder gösteriyor.

---

## FAZ 2 — Firebase Kurulumu, Kullanıcı Girişi ve Profil

**Amaç:** Kullanıcı hesabı oluşturabilsin, giriş yapabilsin, kendi ve araç profilini kaydedebilsin.

1. Firebase projesini bağla (Auth + Firestore).
2. E-posta/şifre ile kayıt ve giriş ekranları.
3. Firestore'da `users` koleksiyonu: ad, e-posta, tercih edilen sıralama vb.
4. Araç profili formu: marka/model, batarya kapasitesi (kWh), desteklenen soket tipi(leri), maksimum şarj gücü. Firestore'da `vehicles` koleksiyonu (kullanıcıya bağlı, birden fazla araç desteklenebilir şekilde tasarla).
5. Profil ekranında: kullanıcı bilgisi + kayıtlı araç(lar) listesi + araç ekleme/düzenleme.
6. Oturum durumuna göre yönlendirme (giriş yapılmamışsa login ekranına at).

**Kabul kriteri:** Yeni kullanıcı kayıt olabiliyor, giriş yapabiliyor, en az bir araç profili ekleyip Profil ekranında görebiliyor.

---

## FAZ 3 — Harita Ekranı ve Konum İzni

**Amaç:** Kullanıcının canlı konumunu harita üzerinde gösterme.

1. `expo-location` ile konum izni akışı (iyi bir izin reddi/hata mesajı UX'i dahil).
2. `react-native-maps` ile Harita sekmesinde kullanıcının canlı konumunu gösteren harita.
3. Harita üzerinde konumu takip eden bir "beni bul" butonu.

**Kabul kriteri:** Harita açıldığında kullanıcının gerçek konumu merkeze alınıyor ve konum değiştikçe güncelleniyor.

---

## FAZ 4 — Şarj İstasyonu Verisi Entegrasyonu

**Amaç:** Open Charge Map API'den istasyon verisi çekip haritada göstermek.

1. Open Charge Map API için bir servis katmanı (`src/services/chargingStations.ts`): konum/yarıçapa göre istasyon arama.
2. API'den dönen veriyi uygulamanın kendi `Station` tipine normalize et: id, isim, konum (lat/lng), kWh, AC/DC, fiyat (varsa; yoksa "bilinmiyor"), soket sayısı, il/ilçe.
3. Harita ekranında, kullanıcının etrafındaki istasyonları pin/marker olarak göster.
4. Pin'e tıklayınca temel bilgileri gösteren bir alt panel (bottom sheet) veya kart aç.

**Kabul kriteri:** Haritada gerçek istasyon pinleri görünüyor, bir pine tıklayınca temel bilgiler (kWh, AC/DC, fiyat) gözüküyor.

---

## FAZ 5 — Bağımsız İstasyon Listesi Ekranı

**Amaç:** Rotadan bağımsız, filtrelenip sıralanabilen istasyon listesi.

1. "İstasyonlar" sekmesinde: FAZ 4'teki servis üzerinden istasyon listesi (liste görünümü, harita değil).
2. İl/ilçe filtreleme (dropdown veya arama kutusu).
3. Sıralama filtreleri: mesafeye göre, fiyata göre (ve varsa güce göre).
4. Arama kutusu (istasyon adına göre).
5. Listeden bir istasyona tıklayınca detay ekranına gitme.

**Kabul kriteri:** Kullanıcı il/ilçe seçip, mesafe veya fiyata göre sıralayıp, arama yapıp istasyon listesini filtreleyebiliyor.

---

## FAZ 6 — İstasyon Detay Ekranı ve Puanlama

**Amaç:** Bir istasyonun tüm detaylarını gösteren ve kullanıcı puanlaması alınan ekran.

1. Detay ekranı: kWh, fiyat, AC/DC, soket sayısı, adres, haritada küçük önizleme, canlı konuma uzaklık.
2. Firestore'da `ratings` koleksiyonu: istasyon id, kullanıcı id, puan (1-5), opsiyonel yorum.
3. Ortalama puanı hesaplayıp detay ekranında göster.
4. Kullanıcının kendi puanını verebileceği/güncelleyebileceği bir UI.
5. Mimaride "müsaitlik durumu" için bir alan/placeholder bırak (örn. `availability: 'unknown'`) ama bu fazda doldurma — ileride eklenecek.

**Kabul kriteri:** Bir istasyona puan verilebiliyor, ortalama puan güncelleniyor ve detay ekranında görünüyor.

---

## FAZ 7 — Rota Oluşturma

**Amaç:** Başlangıç/varış girip alternatif rotalar arasından seçim yapabilme.

1. Google Directions API ile entegrasyon (servis katmanı: `src/services/routing.ts`).
2. Başlangıç (varsayılan: canlı konum) ve varış noktası seçme ekranı (arama kutusu + haritadan seçim).
3. Birden fazla alternatif rota getirip haritada farklı renklerle göster.
4. Kullanıcının rotalardan birini seçmesi (süre/mesafe bilgisiyle birlikte kart listesi).

**Kabul kriteri:** Kullanıcı bir varış noktası girip en az 2 alternatif rota arasından birini seçebiliyor, seçilen rota haritada vurgulanıyor.

---

## FAZ 8 — Seçilen Rota Üzerinde İstasyon Listeleme

**Amaç:** Seçilen rotaya yakın istasyonları listeleme/arama.

1. Seçilen rotanın koordinat dizisi (polyline) etrafında belirli bir mesafe (buffer) içindeki istasyonları filtreleme mantığı (bunun için basit bir "rotaya en yakın nokta mesafesi" hesabı yaz, dışarıdan kütüphane gerekirse öner).
2. Bu istasyonları hem harita üzerinde (rota + pinler) hem de liste halinde (FAZ 5'teki liste bileşenini yeniden kullanarak) göster.
3. Aynı arama/sıralama filtrelerini burada da uygula.

**Kabul kriteri:** Bir rota seçildiğinde, sadece o rota güzergahına yakın istasyonlar listeleniyor ve haritada işaretleniyor.

---

## FAZ 9 — Canlı Konum Üzerinden En Yakın İstasyon Takibi

**Amaç:** Rota dışında da, kullanıcı hareket ettikçe en yakın istasyonların güncellenmesi.

1. Konum değişimini dinleyen bir hook (`useLiveLocation`) ve belirli aralıklarla/mesafe eşiğinde istasyon listesini yeniden hesaplama.
2. Harita ekranında "en yakın 5 istasyon" gibi hızlı erişim bir bileşen (örn. alt kaydırmalı kart listesi).
3. Performans notu: her konum güncellemesinde API'yi bombardımana tutmamak için debounce/throttle uygula.

**Kabul kriteri:** Kullanıcı konum değiştirdikçe (simülatörde konum simülasyonu ile test edilebilir) en yakın istasyon listesi makul bir gecikmeyle güncelleniyor.

---

## FAZ 10 — Cilalama ve Yayına Hazırlık

**Amaç:** Uygulamayı gerçek kullanım ve mağaza gönderimine hazır hale getirme.

1. Yükleniyor/boş durum/hata durumları için tutarlı UI (tüm ekranlarda).
2. Offline/API hatası senaryoları için kullanıcı dostu mesajlar.
3. Temel analytics (opsiyonel, Firebase Analytics).
4. Uygulama ikonu, splash screen, `app.json` yapılandırması.
5. EAS Build ile iOS/Android build alma adımlarını README'ye ekle.
6. Bilinen sınırlamalar ve "sonraki adımlar" (müsaitlik durumu, ücretli abonelik/chatbot katmanı) için bir `ROADMAP.md` notu bırak.

**Kabul kriteri:** Uygulama EAS ile build alınabiliyor, ana akışların tamamı (kayıt → profil → harita → istasyon listesi → rota → detay/puanlama) hatasız çalışıyor.

---

## Sonraki Fazlar (Bu Dosyanın Kapsamı Dışında, Sadece Not)

- Müsaitlik durumu (gerçek zamanlı doluluk verisi — muhtemelen üçüncü parti bir API veya operatör entegrasyonu gerekecek)
- Ücretli abonelik katmanı: istasyon bildirimleri + en uygun istasyonu öneren chatbot
