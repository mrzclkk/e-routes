# E-ROUTE — Karar Kaydı

Bu dosya, projenin teknik ve ürünsel kararlarını takip eder. Yeni bir karar
alındığında ilgili satır "Bekliyor"dan "Alındı"ya taşınır ve gerekçesi
eklenir.

Faz 1 mimari planının tam gerekçeleri, karşılaştırma tabloları ve reddedilen
alternatifler için: [docs/superpowers/specs/2026-09-03-faz-1-mimari-design.md](docs/superpowers/specs/2026-09-03-faz-1-mimari-design.md).

## Alınan Kararlar

| Konu | Karar | Gerekçe |
|---|---|---|
| Platform | React Native + TypeScript (Expo) | Tek codebase, geniş ekosistem, olgun harita/konum kütüphaneleri |
| Platform sırası | **iOS önce** (Faz 2–5), Android Faz 6'da | Sıfır deneyimli iki kişilik ekip için tek platforma odaklanmak daha az yüzey; Android terk edilmiyor, sıraya alınıyor |
| Mobil çatı | Expo + expo-router (dev build'lerle) | Xcode/Gradle yapılandırmasıyla boğuşmadan çalışan uygulama, dosya bazlı yönlendirme; push bildirim ve harita kararlarıyla doğrudan uyumlu |
| Geliştirme yaklaşımı | Fazlı plan (plan → onay → implementasyon) | Büyük bir işi tek promptta "hepsini yaz" riskinden kaçınmak; her fazda onay noktası |
| Backend | Supabase — Postgres + Auth + Edge Functions + RLS | Kimlik doğrulama ve yetki kontrolü hazır primitif olarak geliyor; Edge Functions TypeScript, `shared/` ile aynı dil; ücretsiz katman yeterli. Kaçış yolu açık: saf mantık ayrı bir Node servisine taşınabilir |
| Veri kaynağı | **Open Charge Map** (birincil adaptör), 3. parti API / OCPI mimarisi (uzun vadeli) | Kendi şarj istasyonu veritabanımızı tutmuyoruz. OCM'nin konum alanı katkıda bulunan tarafından girilmiş gerçek enlem/boylam — adresten türetilmiş tahmin değil; şema kW/AC-DC/soket-sayısını da native olarak veriyor. Şarj@TR şeması hiçbir zaman koordinat içermediği için (bkz. spec §2, §6) veri kaynağı stratejisinden çıkarıldı — API erişimi gelse bile bu değişmeyecekti |
| Harita çizimi | Platformun kendi haritası: iOS'ta Apple, Android'de Google | İkisi de sınırsız ücretsiz, native his; harita çizimi ile rota/geocoding ayrı katmanlar (aşağıya bkz.) |
| Rota / geocoding | Backend'de `RoutingProvider` arkasında OSM tabanlı motor (OpenRouteService); Apple/Google adaptörleri eklenebilir | Google'ın kullanım şartları Routes API çıktısının Google olmayan haritada gösterimini yasaklıyor — rota sağlayıcısı ile harita sağlayıcısı platforma göre eşleşmek zorunda; OSM türevli rota her iki haritada da gösterilebilir |
| EV menzil hesabı | Kendi kodumuz (`domain/range.ts`) | Google/Apple/Mapbox'ın EV rotalaması kurumsal anlaşmalara kapalı; menzil hesabı projenin gerçek farklılaşma noktası |
| Push bildirim altyapısı | Expo Notifications (arkada APNs + FCM), `PushProvider` arkasında | Sertifika/anahtar cambazlığını gizliyor, ücretsiz; sağlayıcı değişimi tek dosya |
| Abonelik / ödeme altyapısı | RevenueCat + App Store/Play IAP. İyzico/Stripe **hayır** | Apple/Google dijital abonelikte kendi IAP'lerini zorunlu tutuyor — uygulama içi İyzico/Stripe mağaza reddi demek. RevenueCat sunucu tarafı makbuz doğrulama + webhook + entitlement sorgusu veriyor. **Kod, CLAUDE.md gereği Faz 8'de ve ayrı bir onayla yazılacak** |
| Chatbot mimarisi | Sunucu tarafında LLM + tool-calling; araçlar Faz 3–5'in domain fonksiyonları | Chatbot yeni yetenek eklemiyor, var olan `findStationsAlongRoute` vb. fonksiyonlara doğal dil erişimi veriyor. LLM sadece öneri üretir, rotayı kullanıcı onayından sonra deterministik kod değiştirir; 3. parti metin güvenilmeyen veri olarak sarılır |
| Ücretli katman | İstasyon Bildirimi + Chatbot abonelik ile kilitli | Diğer tüm özellikler (konum, müsaitlik, fiyat, sıralama, rota, filtreleme) ücretsiz. Kapı sunucuda `requireEntitlement()` + RLS + yalnızca-webhook-yazar kuralıyla zorlanır — istemci UX katmanı, doğruluk kaynağı değil |
| EPDK Şarj@TR / operatör OCPI erişim talepleri | Değerlendirildi, **gönderilmiyor** (arşivlendi) | İkisi de OCM veri yoluna bağımlı değildi, yalnızca ek katmandı. Ürün büyüyüp resmî fiyat/canlı müsaitlik kritikleşirse taslaklar spec dosyasında hazır bekliyor |
| Öğrenme notları | Eklenmiyor | Kullanıcı tercih etti |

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

Faz 1 mimarisi onaylandı ve yukarı işlendi (2026-09-03). Sıradaki adım: Faz 2
(iskele ve sözleşme) için dosya bazlı bir implementasyon planı çıkarılacak —
detay için spec dosyasının §9 "Faz 2–10 uygulama sırası" bölümüne bakılabilir.
Faz 3 başlamadan önce Open Charge Map'ten ücretsiz bir API anahtarı alınması
gerekiyor (openchargemap.org).
