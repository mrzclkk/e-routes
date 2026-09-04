# E-Route — Selim & Mirza Görev Bölüşümü ve Git Düzeni

Bu dosya, `e-route-roadmap.md` dosyasındaki fazları **Selim (Arayüz/UI)** ve **Mirza (Servis/Entegrasyon)** arasında bölüştürür. Amaç: ikiniz aynı anda çalışırken birbirinizin koduna basmamak (git'te buna **çakışma / merge conflict** deniyor — iki kişi aynı dosyanın aynı satırını farklı şekilde değiştirdiğinde git hangisini alacağını bilemez ve size elle çözmeniz gereken bir "çakışma" gösterir).

Bunu azaltmanın en garanti yolu: **iki kişi mümkün olduğunca farklı dosyalarda çalışsın.** Bu yüzden bölüşüm "katmana göre": Selim hep ekran/görsel tarafında, Mirza hep veri/servis tarafında kalıyor.

---

## Nasıl Başlanır — Hangi MD'yi Claude'a Vereceksiniz

İki dosyanın işi farklı:

- **`e-route-roadmap.md`** (ilk oluşturulan) — projenin **teknik yapım planı**. Claude Code'a gerçek kodu bu dosyadan yazdıracaksınız, faz faz.
- **`e-route-gorev-bolusumu.md`** (bu dosya) — **insan koordinasyonu**. Claude Code'a "kod yaz" diye vereceğiniz bir dosya değil, ikinizin kim ne yapacağını ve git düzenini netleştiren bir referans.

Pratikte ikisi birlikte kullanılır, şöyle:

1. **Ortak repo:** Biriniz (örn. Mirza) `e-route-roadmap.md`'deki Faz 0'ı çalıştırıp projeyi kurar, GitHub'a (veya benzeri) push'lar. Diğeriniz repoyu clone'lar. Her iki dosyayı da repo köküne koyun (örn. `docs/roadmap.md`, `docs/gorev-bolusumu.md`) — böylece ikiniz de her an bakabilir, Claude Code de gerekince okuyabilir.
2. **Her biriniz kendi Claude Code oturumunuzu açarsınız** (kendi bilgisayarınızda, kendi git branch'inizde).
3. **Claude Code'a başlangıç mesajınız şöyle olmalı** (kopyalayıp uyarlayabilirsiniz):

   > "Bu repodaki `docs/roadmap.md` dosyasındaki E-Route projesini birlikte inşa ediyoruz. Ben [Selim/Mirza], `docs/gorev-bolusumu.md`'ye göre [Arayüz/Servis] tarafından sorumluyum. Sadece bana ait fazlardaki/dosyalardaki işleri yap, diğer kişinin dosyalarına dokunma. Roadmap'teki Faz [X]'ten başla, bitirince dur ve onay bekle."

4. Böylece roadmap dosyası **ne** yapılacağını, görev bölüşümü dosyası **kim** yapacağını, Claude Code'a verdiğiniz başlangıç mesajı da bunu birleştirir.

---

## Roller

|                     | Selim — Arayüz (UI)                                  | Mirza — Servis/Entegrasyon                                                            |
| ------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Dokunduğu klasörler | `src/screens/`, `src/components/`, `src/navigation/` | `src/services/`, `src/hooks/`, `src/store/`, Firebase console, API key yönetimi       |
| İşin doğası         | Ekranlar, formlar, listeler, görsel akış             | Firebase, Open Charge Map API, Google Maps/Directions API, veri normalize etme, state |
| `src/types/`        | Sadece **kullanır**, değiştirmez                     | **Tanımlar** (veri şeklini o belirliyor, çünkü veriyi çeken o)                        |

Kural: bir fazda ortak bir dosyaya (özellikle `src/types/`) ikinizin de dokunması gerekiyorsa, önce kim yapacak diye tek cümlelik mesajla anlaşın — sessizce ikiniz de değiştirmeyin.

---

## Faz Faz Görev Dağılımı

| Faz                                      | Selim (UI)                                                                                            | Mirza (Servis)                                                                                                  |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **0 — Kurulum**                          | Birlikte: biri projeyi kurar, diğeri clone'layıp aynı şekilde çalıştığını doğrular                    | —                                                                                                               |
| **1 — Navigasyon iskeleti**              | Tamamı Selim: tab/stack navigasyon, placeholder ekranlar, temel UI bileşenleri                        | —                                                                                                               |
| **2 — Firebase, Auth, Profil**           | Login/Register ekranları, Profil ekranı, Araç profili formu (UI)                                      | Firebase kurulumu, Auth fonksiyonları, Firestore şeması (`users`, `vehicles`), `useAuth`/`useVehicle` hook'ları |
| **3 — Harita + konum izni**              | Harita ekranının UI'ı, "beni bul" butonu                                                              | Konum izni akışı, `useLocation` hook'u                                                                          |
| **4 — Şarj istasyonu verisi**            | —                                                                                                     | Tamamı Mirza: Open Charge Map API entegrasyonu, veri normalize etme (`Station` tipi)                            |
| **5 — İstasyon listesi ekranı**          | Tamamı Selim: liste UI'ı, il/ilçe filtre, sıralama, arama kutusu (Mirza'nın Faz 4 servisini kullanır) | —                                                                                                               |
| **6 — İstasyon detay + puanlama**        | Detay ekranı UI'ı, puan verme arayüzü                                                                 | Firestore `ratings` koleksiyonu, ortalama puan hesaplama                                                        |
| **7 — Rota oluşturma**                   | Rota seçim ekranı, alternatif rota kartları                                                           | Google Directions API entegrasyonu (`routing.ts`)                                                               |
| **8 — Rota üzerinde istasyon listeleme** | Liste + harita gösterimi (Faz 5 bileşenlerini yeniden kullanır)                                       | Rotaya yakın istasyonları filtreleme mantığı (mesafe hesabı)                                                    |
| **9 — Canlı konum takibi**               | "En yakın 5 istasyon" kart listesi UI'ı                                                               | `useLiveLocation` hook'u, debounce/throttle mantığı                                                             |
| **10 — Cilalama/yayın**                  | Kendi ekranlarındaki loading/empty/error durumları, ikon/splash                                       | Kendi servislerindeki hata yönetimi, EAS build adımları — ikisi birlikte son testi yapar                        |

**Denge notu:** İkiniz de yeni öğreniyorsunuz, bu yüzden zorluk kabaca eşit dağıtıldı — Selim 6 faz'da ana sorumlu, Mirza 5 faz'da ana sorumlu, geri kalanlar paylaşımlı.

---

## Git Düzeni (Basitçe)

**Branch nedir (kısa hatırlatma):** Ana koddan (`main`) ayrılan, kendi başına düzenleyebileceğin bir kopya. Sen kendi branch'inde çalışırken diğer kişinin kodu bozulmaz; ikiniz hazır olduğunuzda kodlarınızı `main`de birleştirirsiniz (buna **merge** denir).

1. **Branch isimlendirme:** `selim/faz-2`, `mirza/faz-2` gibi — faz numarası branch adında olsun, hangi işin hangi fazda olduğu belli olsun.
2. **Her fazın başında:** İkiniz de önce `git pull origin main` ile en güncel kodu çekin, sonra kendi branch'inizi ondan türetin. Bu, aranızdaki farkın büyümesini engeller.
3. **Faz bitince:** Pull Request (PR) açın, diğer kişi kısaca gözden geçirsin (review), sonra `main`e merge edin. Bir fazın PR'ı merge olmadan bir sonraki faza geçmeyin — aksi halde farklar birikip büyük bir çakışmaya dönüşür.
4. **Ortak dosyaya dokunma ihtiyacı doğarsa** (örn. `src/types/station.ts`'e yeni bir alan eklemek gerekiyor): mesajlaşıp "bunu ben ekliyorum" deyip küçük, tek amaçlı bir commit'le ekleyin — büyük ortak dosya değişikliklerini fazın ortasına yaymayın.
5. **API key'ler:** `.env` dosyası git'e **eklenmez** (`.gitignore`'da olmalı, Faz 0'da zaten kuruldu). Key'leri birbirinize ayrı bir kanaldan (mesaj/parola yöneticisi) paylaşın.

---

## Günlük Akış (Önerilen)

1. Güne başlarken 2 dakikalık senkron: "bugün hangi fazın hangi parçasındayız".
2. Kendi branch'inde çalış, küçük commit'ler at (bir özellik = bir commit, dev boyutlarda tek commit'e sıkıştırma).
3. Fazın kendi parçan bitince PR aç, diğer kişiye haber ver.
4. Diğer kişinin PR'ı gelince, kısaca bak, sorun yoksa merge et.
5. İkisi de merge olduysa, o fazı "bitti" sayıp bir sonrakine geçin.
