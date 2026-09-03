# E-ROUTE Faz 1 — Mimari Tasarım

Tarih: 2026-09-03 · Durum: Onaylandı · Kaynak görev: kullanıcı talebi (CLAUDE.md + kararlar.md
referans alınarak Faz 1 mimari planı çıkarılması) · İlgili: [kararlar.md](../../../kararlar.md)

Bu belge, sohbet içinde sunulup onaylanan Faz 1 planının yazılı kaydıdır. Araştırma sürecinde
kullanılan tam gerekçeler, karşılaştırma tabloları ve reddedilen alternatifler için onaylanan
artifact'a bakılabilir; burada nihai kararlar ve mimari özet var.

## 1. Amaç

Faz 1'de kod yazılmadı — bu belge, Faz 2'den itibaren uygulanacak mimarinin planı. Kapsam:
klasör yapısı, veri modeli, 3. parti API normalizasyon stratejisi, free/premium gate'in yeri,
veri kaynağı stratejisi ve Faz 2–10 uygulama sırası.

## 2. Eski proje analizi (girdi)

`/Users/selimsen/Desktop/e-route` (mobil → web → mobilden vazgeçiş) git geçmişi incelendi. İki
kalıcı ders bu plana girdi:

- **"Mock önce" geliştirme.** Eski proje, tüm uygulamayı (harita, filtre, sıralama, rota) sıfır ağ
  bağımlılığıyla, gerçekçi bir `MockStationProvider` + `MockRouteProvider` arkasında, uçtan uca
  çalışır ve test edilir hâlde teslim etmişti. Gerçek veriye geçiş registry'de tek satırdı. Bu
  desen Faz 2'ye alındı.
- **Şarj@TR'nin yapısal konum sorunu.** EPDK, Şarj@TR'de hiçbir zaman koordinat yayınlamıyor —
  yalnızca adres metni. Eski proje bunu adres→geocode→bina no→OSM POI eşleştirme zinciriyle
  düzeltmeye çalışmış, 16.759 istasyonun yalnızca 41'ini gerçek koordinata kavuşturabilmişti. API
  erişimi gelse bile bu sorun çözülmez — kaynağın şeması konum içermiyor. Bu yüzden Şarj@TR veri
  kaynağı stratejisinden çıkarıldı (bkz. §6).

Ayrıca doğrulandı: eski projede "Apple Maps mock'landı" değil — iOS'ta gerçek, canlı Apple Maps
render ediliyordu (`MapProvider.ts` iOS'ta hiçbir sağlayıcı belirtmiyor, platform varsayılanı
kullanılıyor). Mock olan istasyon verisi ve rota geometrisiydi.

## 3. Klasör yapısı

npm workspaces, tek repo, üç paket: `shared/` (mobile + backend'in ortak tükettiği domain
tipleri), `backend/`, `mobile/`. İki dizin "tek doğru yer" olarak zorlanıyor:

- `backend/src/providers/` — 3. parti dünyanın uygulamaya girdiği **tek kapı**. UI ve iş mantığı
  hiçbir zaman bir sağlayıcıyı doğrudan çağırmaz.
- `backend/src/entitlements/` — free/premium kapının zorlandığı **tek yer**.

```
e-routes/
├── CLAUDE.md
├── kararlar.md
├── .env.example
├── package.json                       # workspaces + lint/test/build/start
├── docs/superpowers/specs/
│
├── shared/
│   └── src/
│       ├── domain/
│       │   ├── station.ts             # Station, StationSocket, ConnectorType…
│       │   ├── route.ts               # RoutePlan, ChargeStop, VehicleProfile
│       │   ├── filter.ts              # StationFilter, SortKey
│       │   └── entitlement.ts         # PremiumFeature, Entitlement
│       ├── dto/                       # API istek/yanıt sözleşmeleri
│       └── index.ts
│
├── backend/
│   ├── supabase/
│   │   ├── migrations/                # SQL: tablolar + RLS politikaları
│   │   └── functions/                 # HTTP uç noktaları (ince kabuk)
│   │       ├── stations-search/
│   │       ├── stations-along-route/
│   │       ├── routes-plan/
│   │       ├── notifications-poll/    # pg_cron tetikler — Faz 9
│   │       └── chat/                  # Faz 10
│   └── src/
│       ├── providers/                 # ← 3. parti dünyanın TEK kapısı
│       │   ├── stations/
│       │   │   ├── StationProvider.ts       # arayüz
│       │   │   ├── mock/                    # Faz 2 — testlerde kalıcı
│       │   │   ├── openChargeMap/
│       │   │   │   ├── client.ts            # ham HTTP, retry, rate limit
│       │   │   │   ├── schema.ts            # zod: ham yanıt doğrulama
│       │   │   │   ├── normalize.ts         # saf: ham → Station
│       │   │   │   └── __fixtures__/        # kayıtlı gerçek yanıtlar
│       │   │   └── registry.ts
│       │   ├── routing/
│       │   │   ├── RoutingProvider.ts
│       │   │   ├── mock/                    # Faz 2 — deterministik koridor motoru
│       │   │   ├── openRouteService/        # Faz 5, ücretsiz
│       │   │   ├── appleMaps/               # Apple Developer üyeliği alınınca
│       │   │   └── googleRoutes/            # Faz 6, Android ile eşleşir
│       │   └── push/PushProvider.ts
│       │
│       ├── domain/                    # ← saf iş mantığı, I/O yok
│       │   ├── merge.ts               # çok kaynaklı birleştirme + dedup
│       │   ├── filter.ts              # filtreleme + sıralama
│       │   ├── corridor.ts            # rota koridorundaki istasyonlar
│       │   └── range.ts               # EV menzil / SoC modeli
│       │
│       ├── entitlements/              # ← ÜCRETLİ KAPI, tek yer
│       │   ├── resolveEntitlement.ts
│       │   └── requireEntitlement.ts
│       │
│       ├── cache/stationCache.ts      # TTL'li — master DB değil
│       └── lib/{env.ts, logger.ts}    # env zod ile doğrulanır
│
└── mobile/
    ├── app.json
    ├── app/                           # expo-router: dosya bazlı ekranlar
    │   ├── (tabs)/{map,route,settings}.tsx
    │   └── station/[id].tsx
    └── src/
        ├── components/                # dosya başına bir component
        ├── features/{map,stations,route,premium}/
        ├── api/                       # backend istemcisi, shared DTO kullanır
        ├── hooks/
        └── theme/
```

## 4. Veri modeli

İki tasarım kararı: statik gerçekler ile canlı gerçekler ayrılır (farklı TTL, farklı
güvenilirlik), ve "bilinmiyor" asla bir değere dönüşmez — fiyat yoksa `null`, `0` değil;
müsaitlik yoksa `null`, `AVAILABLE` değil. Arayüz `null`'ı "bilinmiyor" olarak göstermek
zorundadır.

```ts
// shared/src/domain/station.ts

export type ConnectorType =
  | 'CCS2' | 'CHADEMO' | 'TYPE2_SOCKET' | 'TYPE2_CABLE'
  | 'TESLA' | 'SCHUKO' | 'UNKNOWN';

export type SocketStatus =
  | 'AVAILABLE' | 'OCCUPIED' | 'RESERVED'
  | 'OUT_OF_SERVICE' | 'UNKNOWN';

export interface Money { amount: number; currency: 'TRY'; }

export interface StationSocket {
  id: string;
  connector: ConnectorType;
  powerKw: number;
  status: SocketStatus;
  pricePerKwh: Money | null;        // null = sağlayıcı vermiyor
}

export interface StationSource {
  provider: string;                 // 'ocm' | 'sarjtr' | 'zes'…
  providerStationId: string;
  fetchedAt: string;                // ISO 8601
}

export interface Station {
  id: string;                       // bizim kararlı kimliğimiz
  name: string;
  operator: string | null;          // 'ZES' | 'Trugo' | 'Eşarj'…
  location: { lat: number; lon: number };
  address: { line: string | null; city: string | null; district: string | null };
  sockets: StationSocket[];

  // türetilmiş özetler — istemci sıralama/filtreleme için hesap yapmasın
  maxPowerKw: number;
  minPricePerKwh: Money | null;
  availableSocketCount: number | null;   // null = canlı veri YOK
  totalSocketCount: number;

  liveDataAt: string | null;        // arayüz "3 dk önce" gösterir
  sources: StationSource[];         // hangi sağlayıcılardan birleşti
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
}
```

**Kararlı kimlik ve tekilleştirme.** İki sağlayıcı aynı fiziksel istasyonu farklı kimliklerle
bildirebilir. `Station.id` bizim ürettiğimiz deterministik bir değerdir: yuvarlanmış koordinatın
geohash'i + normalize edilmiş işletmeci adı. `station_alias` tablosu sağlayıcı kimliklerini
bizimkine bağlar.

**Postgres tabloları — cache, master DB değil.** Her cache satırında `expires_at NOT NULL` vardır
ve süresi geçmiş satırları silen gecelik bir iş çalışır; kural şemaya gömülüdür, kod incelemesine
değil.

| Tablo | Rolü | Yaşam süresi |
|---|---|---|
| `station_cache` | Normalize edilmiş `Station` jsonb; statik/canlı alanların son geçerlilik zamanı ayrı | statik ~7 gün · canlı 60–120 sn |
| `station_alias` | (sağlayıcı, sağlayıcı_id) → bizim `station_id` | kalıcı |
| `route_cache` | İstek hash'i → `RoutePlan` | ~1 saat |
| `profiles` | Kullanıcı, araç profili (kWh, kWh/100km) | kalıcı |
| `entitlements` | Aktif premium hak; **sadece webhook yazar** | abonelik süresi |
| `followed_stations` | Takip edilen istasyonlar (Faz 9), RLS korumalı | kalıcı |
| `push_tokens` | Cihaz token'ları | cihaz ömrü |

## 5. 3. parti API normalizasyon stratejisi

Her sağlayıcı dört katmandan geçer — ayırma sebebi test edilebilirlik:

1. **İstemci** (`client.ts`) — ham HTTP, retry, rate limit, timeout. Eşleme mantığı yok.
2. **Şema doğrulama** (`schema.ts`) — ham yanıt zod'dan geçer; alan adı değişirse sessizce
   `undefined` yayılmaz, yüksek sesle patlar, o sağlayıcı devre dışı kalır, istek çökmez.
3. **Normalize** (`normalize.ts`, saf fonksiyon) — ham → `Station`. `__fixtures__/`'daki kayıtlı
   gerçek yanıtlarla test edilir.
4. **Birleştir** (`domain/merge.ts`, saf fonksiyon) — çok sağlayıcılı `Station[]` tek listeye
   çöker; kaynak önceliği: işletmeci-yetkili canlı veri, topluluk katkılı veriyi ezer.

**Bozulma politikası.** Bir sağlayıcı düşerse istek başarısız olmaz; yanıt zarfı
`{ data, partial: true, degradedProviders: [...] }` döner, arayüz "bazı ağların verisi şu an
alınamıyor" der.

**Konum:** dört katmanın tamamı `backend/`'de. İstemci hiçbir zaman ham sağlayıcı yanıtı görmez.

## 6. Veri kaynağı stratejisi

**Birincil kaynak: Open Charge Map.** Gerekçe: konum alanı katkıda bulunan tarafından girilmiş
gerçek enlem/boylam — adresten türetilmiş tahmin değil. Şema zaten dört alanı da karşılıyor:
`AddressInfo.Latitude/Longitude`, `Connections[].PowerKW`, `Connections[].CurrentType` (AC/DC),
`Connections[].Quantity` (soket sayısı). Anonim erişim kapalı (403, doğrulandı) — ücretsiz
self-servis bir API anahtarı gerekiyor, kullanıcı tarafından alınacak.

**Şarj@TR ve operatör OCPI mektupları: değerlendirildi, gönderilmiyor.** Gerekçe: Şarj@TR'nin
şeması hiçbir zaman koordinat içermiyor (§2), API erişimi gelse bile bu değişmez — bu yüzden
zorunlu kaynak değil. Operatör OCPI ortaklığı (konum protokol gereği garanti, en yüksek kalite)
teorik olarak en iyi yol ama iş geliştirme kararı gerektiriyor ve OCM yoluna bağımlı değil. İkisi
de kodsuz, e-posta taslakları hazır ve arşivlenmiş durumda; ürün büyüyüp resmî fiyat/canlı
müsaitlik gerçekten kritikleşirse tek satırlık bir talimatla devreye alınabilir.

**Kalıcı olarak elenenler: TomTom, HERE.** Kullanım şartları "birden çok kullanıcıya
ölçeklemek için önbellekleme"yi ve "türetilmiş veritabanı" oluşturmayı açıkça yasaklıyor — bu,
CLAUDE.md'nin TTL'li `station_cache` mimarisiyle yapısal olarak çelişiyor.

**Faz 3 kapsam kontrolü.** OCM anahtarı alınınca önce Türkiye kapsamı gerçek veriyle ölçülür
(istasyon sayısı, güç/AC-DC/soket-sayısı alanlarının doluluk oranı, koordinatların makul
dağılımı) ve raporlanır — eski projede OSM/Overpass'ta güç alanı yalnızca %8 doluydu, OCM'de
farklı çıkabilir ama garanti değil.

## 7. Free / Premium gate'in yeri

Tek boğaz noktası: `backend/src/entitlements/requireEntitlement.ts`, her premium uç noktasının
ilk satırında çağrılır. Buna bağımsız üç katman daha eklenir — tek katmanlı bir kapı, o katmanı
atlayan ilk hatada tamamen açılır:

| Katman | Nerede | Ne yapar |
|---|---|---|
| 1 · Doğruluk | `requireEntitlement()` | `entitlements` tablosunu okur, hak yoksa 402/403 döner. Premium uç noktaları ayrı route'lardır. |
| 2 · Veri | Postgres RLS | `followed_stations` üzerinde satır seviyesi politika: aktif hak olmadan takip satırı eklenemez. |
| 3 · Kaynak | RevenueCat webhook | `entitlements` tablosuna yalnızca webhook yazar. İstemci kendi hakkını yazamaz. |
| 4 · Sadece UX | `mobile/src/features/premium/` | `/me`'den gelen sunucu üretimi bayrağı okur, yalnızca paywall gösterip göstermemeye karar verir. |

**Yapılmayacaklar:** JWT'ye istemcinin etkileyebileceği `isPremium` claim'i koymak; uygulama
paketiyle gönderilen bir feature flag; ücretsiz uç noktanın yanıtına premium alan ekleyip
istemcide gizlemek.

## 8. Açık kararlara verilen cevaplar (özet — gerekçeler kararlar.md'de)

| Konu | Karar |
|---|---|
| Backend | Supabase — Postgres + Auth + Edge Functions + RLS |
| Harita | Platformun kendi haritası (iOS: Apple, Android: Google — Faz 6) |
| Rota/geocoding | `RoutingProvider` arkasında OSM tabanlı motor (OpenRouteService), Apple/Google adaptörleri eklenebilir |
| EV menzil hesabı | Kendi kodumuz (`domain/range.ts`) — hiçbir sağlayıcı bunu kurumsal anlaşmasız vermiyor |
| Push bildirim | Expo Notifications, `PushProvider` arkasında |
| Abonelik | RevenueCat + App Store/Play IAP; İyzico/Stripe hayır (mağaza kısıtı); kod Faz 8'de, ayrı onayla |
| Chatbot | Sunucu tarafı LLM + tool-calling; araçlar Faz 3–5'in domain fonksiyonları |
| Mobil çatı (yeni karar) | Expo + expo-router |
| Platform sırası | iOS önce (Faz 2–5), Android Faz 6 |
| Veri kaynağı | Open Charge Map (§6) |
| EPDK/operatör mektupları | Arşivlendi, gönderilmiyor (§6) |
| Öğrenme notları | Eklenmiyor |

## 9. Faz 2–10 uygulama sırası

Her ücretsiz faz kendi başına yayınlanabilir bir üründür; ücretli katman ödeme kodundan önce var
olan bir hak katmanının üstüne oturur; chatbot en sonda çünkü araçları önceki fazların domain
fonksiyonlarıdır.

1. **Faz 2 — İskele ve sözleşme.** npm workspaces, `shared/` domain tipleri, tsconfig strict,
   lint, test koşucusu, `.env.example`, Supabase yerel geliştirme, Expo uygulaması (iOS
   öncelikli, Android hedeflenmiyor). `MockStationProvider` + `MockRouteProvider` (eski projeden
   alınan desen) — tüm uygulama sıfır ağ bağımlılığıyla uçtan uca çalışır.
   *Bitti sayılır:* `npm test` geçer · iOS simülatörde harita çizilir, Mock istasyonlar görünür ·
   tipli bir istek mobile → backend → mobile turunu tamamlar.
2. **Faz 3 — İstasyon verisi.** Open Charge Map adaptörünün dört katmanı, fixture testleri,
   `merge.ts`, TTL'li cache, `stations-search` (bbox), kümelenmiş iğneler, istasyon detay
   sayfası, "veri yaşı" göstergesi, kapsam ölçümü ve raporu.
   *Bitti sayılır:* haritada gerçek Türkiye istasyonları, gerçek koordinatlarla · kapsam
   raporlanmış · bilinmeyen fiyat/müsaitlik "bilinmiyor" olarak görünür.
3. **Faz 4 — Filtre, sıralama, canlı konum.** `domain/filter.ts` saf fonksiyonları + testleri,
   filtre arayüzü (müsaitlik, yakınlık, kW, fiyat, konektör), yakınlık sıralaması. Filtreleme
   sunucuda çalışır (Faz 10 chatbot aynı fonksiyonu çağıracak).
   *Bitti sayılır:* beş filtre ölçütü çalışır · sıralama sonuçları birim testlerle sabit.
4. **Faz 5 — Rota, koridor, menzil.** `RoutingProvider` + OpenRouteService adaptörü,
   `corridor.ts`, `range.ts` (SoC modeli), rota ekranı, rota üzerindeki istasyon listesi,
   `route_cache`.
   *Bitti sayılır:* İstanbul–Ankara rotası çizilir, koridordaki istasyonlar listelenir, menzil
   modeli en az bir mola önerir.
   **→ MVP burada yayınlanabilir.**
5. **Faz 6 — Android ve sağlayıcı eşlemesi.** Google Routes adaptörü, platforma göre sağlayıcı
   seçimi (Google rotası yalnızca Google haritasında — kullanım şartları uyumu), Android testleri.
6. **Faz 7 — Kimlik ve hak iskeleti (ödeme kodu yok).** Supabase Auth, `profiles`,
   `entitlements`, `requireEntitlement`, RLS. Ödemeye dair tek satır kod yazılmaz.
7. **Faz 8 — Abonelik (ayrı açık onay gerekir).** RevenueCat + IAP, webhook → `entitlements`,
   paywall. CLAUDE.md gereği sırası geldiğinde ayrıca onay istenecek.
8. **Faz 9 — İstasyon bildirimi (premium).** `followed_stations`, `pg_cron` tarama, durum
   değişikliği tespiti, Expo push.
9. **Faz 10 — Chatbot (premium).** Sunucu tarafı tool-calling; araçlar Faz 3–5'in domain
   fonksiyonları; 3. parti metin güvenilmeyen veri olarak sarılır; rota değişikliği kullanıcı
   onayından sonra deterministik kodla uygulanır.

## 10. Kapsam dışı / henüz kararlaştırılmayan

Ödeme/abonelik kodu (Faz 8, ayrı onay bekliyor), chatbot implementasyonu (Faz 10), Android
implementasyonu (Faz 6). Bu belge yalnızca mimariyi onaylar — her fazın kendi implementasyon
planı, o faza gelindiğinde ayrıca çıkarılacak.
