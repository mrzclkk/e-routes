# App Store Connect — doldurulacak alanlar (kopyala-yapıştır)

**Tarih:** 15 Eylül 2026 · **Uygulama:** E-Route · **Bundle ID:** `com.eroutes.app`

Bu belge App Store Connect'te elle girilecek her alanın hazır metnidir.
Teknik yayın adımları: [`mirza-release-runbook-2026-09-11.md`](./mirza-release-runbook-2026-09-11.md).

## Kararlar (Selim, 15 Eylül 2026)

| Konu | Karar |
|---|---|
| Yayın ülkeleri | **Yalnız Türkiye** |
| DSA (AB Dijital Hizmetler Yasası) | **Trader** — Apple adres, telefon, e-postayı doğrulatır; AB'de dağıtım olmadığı için AB mağazasında gösterilmez, yine de doğru girilmeli |
| Veri sorumlusu | Melik Mirza Çelik ve Selim Şen (adres yok, e-posta `eroute.dev@gmail.com`) |
| Demo hesap | Selim/Mirza açacak (aşağıdaki "Review Information") |
| Fiyat | Ücretsiz, IAP yok |

## URL'ler

| Alan | Değer |
|---|---|
| Privacy Policy URL | `https://eroute.tr/gizlilik-sozlesmesi` |
| Support URL | `https://eroute.tr/destek` |
| Marketing URL (isteğe bağlı) | `https://eroute.tr` |
| Kullanım koşulları (Description sonuna da yazıldı) | `https://eroute.tr/kullanim-kosullari` |

> `/destek` ve `/kullanim-kosullari` landing reposunda (`fix/app-store-yasal` → `main`)
> hazır; **site deploy edilmeden gönderme** — Apple URL'leri açıp bakıyor.

EULA alanı: **Apple Standard EULA** kalsın (kendi koşullarımız ayrıca uygulamada ve sitede).

## App Information

- **Name:** E-Route
- **Subtitle (≤30):** `Şarj istasyonu ve EV rotası`
- **Primary Category:** Navigation · **Secondary:** Travel
- **Content Rights:** "Does your app contain, show, or access third-party content?" → **Yes**; gerekli hakların bulunduğu onaylanır (TomTom, Google Maps, Open Charge Map lisanslı API kullanımı; OpenStreetMap ODbL atfı uygulamada gösteriliyor).
- **Copyright:** `2026 Melik Mirza Çelik, Selim Şen`

## Sürüm 1.0 metadata (Türkçe)

**Promotional Text (≤170):**

```
Türkiye'deki şarj istasyonlarını tek haritada gör, aracına uygun olanları filtrele ve rotan boyunca şarj duraklarını planla.
```

**Description:**

```
E-Route, elektrikli araç sürücüleri için ücretsiz şarj istasyonu bulma ve rota planlama uygulamasıdır.

• Harita: Yakınındaki şarj istasyonlarını gör; DC, AC ve yüksek güçlü (HPC) istasyonları filtrele.
• İstasyonlar: İl ve ilçeye göre ara, mesafe veya güce göre sırala.
• İstasyon detayı: Soket tipleri, güç, operatör, yaklaşık fiyat ve müsaitlik bilgisi; sürücü puanları ve yorumları.
• Rota: Varış noktanı seç, rota boyunca ve rotadan az sapmayla ulaşılabilen istasyonları gör, durak ekle.
• Araç profili: Aracını ekle; soket tipine uygun istasyonları öne çıkar.
• Harita uygulamaları: İstasyona Apple Haritalar veya Google Haritalar ile yol tarifi al.

Harita, istasyonlar ve rota hesap açmadan misafir olarak kullanılabilir. Araç profili ve puan/yorum için ücretsiz hesap gerekir; hesabını uygulama içinden istediğin an silebilirsin.

E-Route bir şarj operatörü değildir, ödeme almaz. İstasyon, fiyat ve müsaitlik bilgileri bilgilendirme amaçlıdır; sürüş sırasında trafik kurallarına uy.

Kullanım Koşulları: https://eroute.tr/kullanim-kosullari
Gizlilik Sözleşmesi: https://eroute.tr/gizlilik-sozlesmesi
```

**Keywords (≤100, virgülle, boşluksuz):**

```
elektrikli araç,şarj,istasyon,ev,rota,togg,tesla,dc,ccs,zes,trugo,eşarj,menzil,harita
```

**What's New:** ilk sürümde boş bırakılır.

## Ekran görüntüleri

6.9" portre (1320×2868), 3–5 adet, gerçek uygulama ekranı: Harita + istasyonlar, filtreli liste,
rota + rota üzerindeki istasyonlar, istasyon detayı. Simülatörde iPhone 17 Pro Max ile
`xcrun simctl io booted screenshot` alınabilir. Kişisel veri görünmesin.

## App Privacy ("Data Collection")

Tracking: **No** (reklam/ATT yok, veri başka şirketlerin verisiyle birleştirilmiyor).

| Veri türü | Toplanıyor mu | Kullanım | Kimliğe bağlı mı | Takip |
|---|---|---|---|---|
| Contact Info → Name | Evet (kayıtta ad) | App Functionality | Evet | Hayır |
| Contact Info → Email Address | Evet | App Functionality | Evet | Hayır |
| Identifiers → User ID | Evet (Firebase uid, misafir dahil) | App Functionality | Evet | Hayır |
| Location → Precise Location | Evet (yakın istasyon/rota, sunucuya istekle gider, saklanmaz) | App Functionality | **Hayır** | Hayır |
| User Content → Other User Content | Evet (puan, yorum, şikâyet, engel) | App Functionality | Evet | Hayır |
| Search History | Evet (yer/istasyon araması TomTom'a gider; hesaba kaydedilmez) | App Functionality | Hayır | Hayır |
| Other Data → araç bilgileri | Evet (marka/model/batarya/soket) | App Functionality | Evet | Hayır |
| Diagnostics / Usage Data / Device ID | **Hayır** (analitik, Crashlytics, reklam SDK'sı yok) | — | — | — |

"Location → Precise" için Apple "sunucuya gönderiliyorsa toplama sayılır" der; bu yüzden Evet.

### Güncelleme 2026-09-29 (Mirza) — canlı durum

Yukarıdaki tablo 2026-09-15'in **planıydı**; canlıda yalnız 5 tür vardı (Name, Email, User ID, Precise Location,
Other User Content) — Search History ve araç bilgileri hiç girilmemişti. Google Maps iOS SDK'sının kendi gizlilik
manifestosu (`ios/Pods/GoogleMaps/…/GoogleMaps.bundle/PrivacyInfo.xcprivacy`, okundu) da eksikti. App Store
Connect'te yayınlandı (build gerekmedi, anında canlı). **Canlıdaki 11 tür:**

| Veri türü | Kullanım | Kimliğe bağlı | Takip | Neden |
|---|---|---|---|---|
| Name, Email Address, User ID, Other User Content | App Functionality | Evet | Hayır | (değişmedi) |
| Precise Location | App Functionality | **Evet** | Hayır | (değişmedi — canlıda Evet'ti; bu belgedeki "Hayır"dan farklı, temkinli taraf) |
| Device ID | Analytics, App Functionality | Evet | Hayır | Google Maps SDK manifestosu |
| Product Interaction | Analytics | Hayır | Hayır | Google Maps SDK manifestosu |
| Crash Data | Analytics | Hayır | Hayır | Google Maps SDK manifestosu |
| Performance Data | Analytics | Hayır | Hayır | Google Maps SDK manifestosu |
| Other Data Types | Analytics, App Functionality | Evet | Hayır | Google Maps SDK (Analytics) + araç bilgileri (App Functionality) |
| Search History | App Functionality | Hayır | Hayır | Arama metni TomTom'a gidiyor; Play Veri güvenliği taslağıyla tutarlı |

## Age Rating (yeni sorular)

- Kullanıcı üretimli içerik (yorumlar): **Evet**
- Kullanıcılar arası mesajlaşma/sohbet: **Hayır**
- Reklam: **Hayır** · Web tarayıcı erişimi (sınırsız): **Hayır** (yalnız yasal sayfalar Safari'de açılıyor)
- Konum paylaşımı diğer kullanıcılarla: **Hayır**
- Satın alma / şans oyunu / alkol / tıbbi / korku / cinsellik / silah: **Hayır / None**
- Ebeveyn kontrolü / yaş doğrulama: **Hayır**

Apple sonucu kendi hesaplar (UGC nedeniyle muhtemelen 9+ veya 13+); çıkan dereceyi kabul et.

## Review Information

- **Sign-in required:** Evet — demo hesap:
  - Kullanıcı adı: `[DEMO E-POSTA]` · Şifre: `[DEMO ŞİFRE]`
  - Hesabı App Review'dan önce uygulamadan **Hesap oluştur** ile aç, bir araç ekle, bir istasyona puan/yorum yaz. Şifreyi değiştirme, hesabı silme.
- **Contact:** ad-soyad, `eroute.dev@gmail.com`, ulaşılabilir telefon.
- **Notes:** [`app-store-readiness-2026-09-11.md`](./app-store-readiness-2026-09-11.md) → "App Review Notes" metni + aşağıdaki ek:

```
Legal: Privacy Policy https://eroute.tr/gizlilik-sozlesmesi, Terms of Use (zero tolerance for objectionable content) https://eroute.tr/kullanim-kosullari, KVKK notice https://eroute.tr/kvkk. In the app they are linked from the login screen, the registration screen (users must accept the Terms before creating an account), Profile → Settings → "Yasal" for registered users, and the "Misafir" (Guest) tab for guests. Guests can delete their temporary anonymous account from the Guest tab ("Giriş yap veya hesap oluştur").
```

## Export Compliance

`ITSAppUsesNonExemptEncryption = false` build'e gömülü; soru çıkmaz. Çıkarsa: yalnız muaf (HTTPS/iOS) şifreleme.

## Agreements, Tax, Banking

Ücretsiz uygulama için yalnız **Free Apps Agreement** aktif olmalı; banka/vergi gerekmez.
