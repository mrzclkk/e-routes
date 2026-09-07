@AGENTS.md

# E-Route

Elektrikli araç kullanıcıları için şarj istasyonu bulma ve rota planlama
uygulaması. React Native + Expo (SDK 57, TypeScript).

## Önce bunları oku

**7 Eylül 2026 denetimi sonrası:** Önce
[`docs/claude-handoff-2026-09-07.md`](docs/claude-handoff-2026-09-07.md)
dosyasını oku. Codex'in neleri neden değiştirdiğini, korunması gereken
davranışları, main'deki il önbelleğiyle ilişkisini ve test sınırlarını açıklar.
Ayrıntılı bulgular [`docs/audit-2026-09-07.md`](docs/audit-2026-09-07.md) içindedir.

| Dosya                                                              | İçerik                                                                                                                     |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| [`kararlar.md`](kararlar.md)                                       | **Alınan kararlar ve açık sorular.** Bir şeyin neden böyle olduğunu buradan öğren; yeni bir karar alındığında buraya işle. |
| [`docs/e-route-roadmap.md`](docs/e-route-roadmap.md)               | Faz faz **ne** yapılacak                                                                                                   |
| [`docs/e-route-gorev-bolusumu.md`](docs/e-route-gorev-bolusumu.md) | **Kim** yapacak + git düzeni                                                                                               |

## İki kişilik ekip — dosya sahipliği

Bu repoda iki kişi paralel çalışıyor ve bölüşüm **katmana göre**. Sana ait
olmayan klasörlere dokunma; çakışmayı önleyen tek şey bu.

|              | Selim — Arayüz (UI)                                                | Mirza — Servis/Entegrasyon                                 |
| ------------ | ------------------------------------------------------------------ | ---------------------------------------------------------- |
| Klasörler    | `src/screens/`, `src/components/`, `src/navigation/`, `src/theme/` | `src/services/`, `src/hooks/`, `src/store/`, `src/config/` |
| `src/types/` | Sadece **kullanır**                                                | **Tanımlar**                                               |

Ortak dosyalar (`app.config.ts`, `.env.example`, `kararlar.md`, `package.json`):
değiştirmen gerekiyorsa küçük ve tek amaçlı bir commit at, fazın ortasına yayma.

## Çalışma biçimi

- **Fazlar arasında dur.** Bir fazı bitirince özetle, nasıl test edileceğini
  söyle, onay bekle. Onaysız sonraki faza geçme.
- **Branch:** faz başına bir tane — `selim/faz-2`, `mirza/faz-2`.
- Karmaşık kısımları (state yönetimi, API entegrasyonu, harita mantığı) kod
  dışında kısaca açıkla — ekip yeni öğreniyor.

## Komutlar

```bash
npm install           # bağımlılıklar
cp .env.example .env  # sonra anahtarları doldur

npm run ios           # iOS Simulator'da DERLE ve aç (native build)
npm run android       # Android emülatöründe derle ve aç
npm start             # derlenmiş uygulama için sunucu (Expo Go DEĞİL)

npm run typecheck     # tsc --noEmit
npm run lint          # ESLint
npm run format        # Prettier
npm run format:check  # biçim kontrolü (düzeltmez)
```

Bir fazı bitmiş saymadan önce `typecheck`, `lint` ve `format:check` üçü de
temiz geçmeli.

## Bu projeye özgü tuzaklar

- **Sürümleri elle yükseltme.** RN / React / TypeScript sürümleri Expo SDK 57'nin
  test ettiği matristen geliyor. Sapınca Expo'nun native Swift glue kodu
  derlenmiyor (daha önce 28 Swift hatasıyla yaşandı). Sürüm değişikliği
  gerekiyorsa `npx expo install --fix`, `npm install <paket>@latest` değil.
- **Ortam değişkenleri `process.env.EXPO_PUBLIC_X` biçiminde, birebir
  okunmalı.** Dinamik erişim (`process.env[ad]`) derlemede gömülmez. Tüm
  okumalar [`src/config/env.ts`](src/config/env.ts) içinde toplu; yeni anahtar
  oraya eklenir. Ayrıntı: `kararlar.md` → "API anahtarı yönetimi nasıl çalışıyor".
- **`.env` asla commit'lenmez.** Yeni bir anahtar eklendiğinde `.env.example`
  güncellenir, değer değil.
- **`docs/` Prettier kapsamı dışında** — ortak belgeler, biçim farkı gereksiz
  çakışma üretiyor.
- **`@/` takma adı** `src/`'ye işaret eder: `import X from '@/components/X'`.
- **Ekranlar Firebase'i doğrudan çağırmaz.** Veri `@/hooks` (`useAuth`,
  `useVehicles`) ve tipler `@/types` üzerinden gelir; `firebase/*` import'u
  yalnızca `src/services/` içinde bulunur. Yeni bir koleksiyon eklerken
  `firestore.rules` dosyasına kuralını da ekle ve Firebase Console'a yapıştır.
- **İstasyon verisi TomTom'dan geliyor, Open Charge Map'ten değil.** Roadmap
  OCM diyor ama Türkiye kapsaması %7 çıktı (ölçüm `kararlar.md`'de); TomTom
  birincil, OCM yedek. Yeni bir alan gerekiyorsa **iki** sağlayıcıda da
  eşlenmeli — `src/services/providers/`.
- **Ekranlar dış servisleri doğrudan çağırmaz.** `firebase/*`, `expo-location`
  ve tüm API istekleri yalnızca `src/services/` içinde. Veri `@/hooks`,
  tipler `@/types` üzerinden gelir.
- **Asenkron veriyle form kurarken `useState(veri?.alan ?? '')` yazma.** Bu
  yalnızca ilk render'da çalışır; Firestore/TomTom cevabı sonra geldiği için
  form boş açılır. Bu hata projede **iki kez** yaşandı (araç formu, puan
  formu). Çözüm: formu ayrı bileşene alıp `key={veri?.id ?? 'yeni'}` vermek.
- **Simülatörde GPS yoktur; konum senin verdiğin sahte koordinattır.** Harita
  nerede duruyorsa oradasın demektir — bulunduğun şehirle ilgisi yoktur.
  Ayarlamak için `npm run sim:tr` (Serdivan'a ayarlar) ya da elle
  `xcrun simctl location booted set 40.7594,30.3444`, ya da Simulator
  menüsünde `Features ▸ Location ▸ Custom Location…`. Bu, "canlı konum
  yanlış" gibi görünen bir kod hatası sanılıp birkaç kez vakit kaybettirdi;
  konum şüpheli göründüğünde **önce hangi koordinatın ayarlı olduğuna bak**.
  Ayrıca harita ilk konumda bir kez odaklanır, sonra odaklanmaz (bilinçli) —
  konumu değiştirince haritanın kendiliğinden gitmemesi hata değil, "beni bul"
  butonunun işi.
  **Konum kalıcı DEĞİL:** simülatör tamamen kapanıp yeniden açıldığında
  (Mac yeniden başladığında, Simulator.app kapanıp açıldığında, ya da
  `xcrun simctl erase` sonrası) ayar sıfırlanır ve Apple'ın varsayılanına
  (ABD, San Francisco civarı) döner — kod değişmese bile "harita ABD'de
  açılıyor" diye tekrar tekrar şaşırmamak için: her simülatör açılışından
  sonra `npm run sim:tr` çalıştırılmalı. Uygulamayı yeniden başlatmak
  (`npm run ios`, Fast Refresh) TEK BAŞINA konumu sıfırlamaz — yalnızca
  simülatörün kendisi yeniden başlarsa sıfırlanır.
- **`src/gecici/` görürsen o klasör geçicidir.** Selim, Mirza'nın servisi
  hazır olmadan ekran yazabilmek için oraya sahte bir katman koyuyor. Gerçek
  servis gelince import'lar `@/hooks`'a çevrilip klasör silinir.
- **Ekran dosyalarına doğrudan hex renk yazma.** Renk, boşluk, tipografi
  `src/theme/index.ts` içinden gelir. Turuncu (`colors.dc`) bu uygulamada
  "yüksek gerilim / DC şarj" demektir — dekorasyon olarak kullanma.
