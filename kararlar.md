# E-ROUTE — Karar Kaydı

Bu dosya, projenin teknik ve ürünsel kararlarını takip eder. Yeni bir karar
alındığında ilgili satır "Bekliyor"dan "Alındı"ya taşınır ve gerekçesi
eklenir.

## Alınan Kararlar

| Konu | Karar | Gerekçe |
|---|---|---|
| Platform | React Native + TypeScript | Tek codebase ile iOS + Android, geniş ekosistem, olgun harita/konum kütüphaneleri |
| Veri kaynağı | 3. parti API / OCPI entegrasyonu | Kendi şarj istasyonu veritabanımızı tutmuyoruz; mevcut Türkiye şarj ağlarının (Trugo, Eşarj, ZES, Sharz vb.) verisini normalize ederek kullanıyoruz |
| Geliştirme yaklaşımı | Fazlı plan (plan → onay → implementasyon) | Büyük bir işi tek promptta "hepsini yaz" riskinden kaçınmak; her fazda onay noktası |
| Ücretli katman | İstasyon Bildirimi + Chatbot abonelik ile kilitli | Diğer tüm özellikler (konum, müsaitlik, fiyat, sıralama, rota, filtreleme) ücretsiz |

## Açık Kararlar

Bunlar Faz 1 mimari planında agent tarafından gerekçeli önerilerle
cevaplanacak, kullanıcı onayından sonra "Alındı" tablosuna taşınacak.

| Konu | Değerlendirilecek Seçenekler | Durum |
|---|---|---|
| Backend | Node.js/NestJS vs. Firebase (BaaS) vs. diğer | Bekliyor |
| Harita / rota motoru | Google Maps Directions API vs. Mapbox vs. OSRM (EV menzil hesabı desteği kritik) | Bekliyor |
| Push bildirim altyapısı | Firebase Cloud Messaging vs. alternatifler | Bekliyor |
| Abonelik / ödeme altyapısı | RevenueCat + İyzico/Stripe kombinasyonu, App Store/Play Store IAP uyumu | Bekliyor |
| Chatbot mimarisi | LLM + function-calling (rota/istasyon verisine tool-call ile erişim) vs. alternatif pattern | Bekliyor |

## Özellik Kırılımı

**Ücretsiz:**
- Türkiye'deki şarj istasyonlarının konum üzerinde gösterimi
- İstasyon müsaitlik durumu (3. parti API'den)
- İstasyon ücret bilgisi ve ücrete göre sıralama
- Canlı konuma göre yakınlık sıralaması
- Rota oluşturma + rota üzerindeki istasyonların listelenmesi
- Filtreleme: müsaitlik, yakınlık, güç (kW), fiyat, konektör tipi

**Premium (abonelik):**
- İstasyon bildirimi (takip edilen istasyonun durumu değiştiğinde push)
- Chatbot: rota bağlamını bilen, fiyat/performans açısından en mantıklı
  istasyonu öneren ve öneriyi rotaya uygulayabilen asistan

## Sonraki Adım

Bu dosya ve `CLAUDE.md`, Faz 1 mimari plan görevine referans olarak
verilecek — içerikleri prompt içine tekrar yapıştırılmayacak.
