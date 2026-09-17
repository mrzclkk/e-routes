# Mirza — V2 görevleri (2026-09-17)

v1 App Store'a gönderildi; **v2 = Apple Haritalar arayüzü.** Sekmeler kalkıyor,
tek harita ekranı + tek alt sayfa + birleşik arama + istasyon kümeleri + her
dokunuşta animasyon/titreşim. Harita zemini **Google kalıyor** (Selim'in kararı).

- Tasarım (neden böyle): [`docs/superpowers/specs/2026-09-17-v2-apple-haritalar-arayuz-tasarim.md`](superpowers/specs/2026-09-17-v2-apple-haritalar-arayuz-tasarim.md)
- Plan (adım adım, kodlu): [`docs/superpowers/plans/2026-09-17-v2-apple-haritalar-arayuz.md`](superpowers/plans/2026-09-17-v2-apple-haritalar-arayuz.md) → **"TRACK A — Mirza"**
- Kararlar: `kararlar.md` → "2026-09-17 — V2: Apple Haritalar arayüzü"

## Claude Code'a başlangıç mesajın (kopyala)

> Ben Mirza. `docs/mirza-v2-gorevleri-2026-09-17.md` dosyasını ve oradan bağlantılı
> v2 spec + plan dosyalarını oku. Planın **TRACK A** görevlerini (A1 → A6) sırayla
> yap; Track B (Selim) ve Phase 0 dosyalarının imzalarına dokunma. Her görev
> bitince dört kapıyı koştur, commit at ve push'la. A4 bitince
> `mirza/v2-kumeleme-arama` dalını `main`'e birleştir. A5'e başlamadan önce
> Selim'in B1'inin (`selim/v2-tasarim-sistemi`) `main`'e girdiğini kontrol et.

## Başlamadan önce (bir kez)

1. `git switch main && git pull` — Phase 0 (`selim/v2-faz0-sozlesme`) `main`'de olmalı.
   Değilse bekle: `git log --oneline main | grep v2-faz0`.
2. `npm install` — Phase 0 yeni **native** paketler ekledi (reanimated, worklets,
   gesture-handler, gorhom bottom-sheet, expo-haptics, expo-symbols,
   expo-glass-effect, supercluster).
3. **Tam native derleme:** eski derleme açılışta çöker.

   ```bash
   export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
   npm run ios
   npm run sim:tr
   ```

   Derleme React.framework hatası verirse (kararlar.md "prebuilt RNCore"):
   `export RCT_USE_PREBUILT_RNCORE=0 RCT_USE_RN_DEP=0 && rm -rf ios && npm run ios -- --no-bundler`.

## Görevlerin — özet ve sıra

| Görev | Dal | Ne | Bağımlılık |
| --- | --- | --- | --- |
| **A1** | `mirza/v2-kumeleme-arama` | `src/services/stationClusters.ts` (supercluster, saf) + `useMapStations` gerçek gövdesi + testler | Phase 0 |
| **A2** | aynı dal | İl özeti: `scripts/writeProvinceStationCounts.ts` + `npm run province-counts`, `meta/provinceStationCounts` Firestore kuralı + deploy + Console kopyası, `loadProvinceStationCounts` servisi, `stationStore.ensureProvinceCounts`, il balonları | A1 |
| **A3** | aynı dal | `src/services/unifiedSearch.ts` (`mergeSearchResults`, saf) + `useUnifiedSearch` gerçek gövdesi + testler | Phase 0 |
| **A4** | aynı dal | `mapPreferences` AsyncStorage kalıcılığı (zustand `persist`) + test → **dalı `main`'e birleştir** | Phase 0 |
| **A5** | `mirza/v2-surus-formlar` | `NavScreen` + `ManeuverBanner` Apple sürüş görünümü (koyu manevra kartı, gorhom cam alt sayfa, kümeli koridor pinleri) | **B1 `main`'de** |
| **A6** | aynı dal | Login/Register/Settings/VehicleForm Apple liste dili + **yeni `VehiclesScreen`** → **dalı `main`'e birleştir** | **B1 `main`'de** |

Selim aynı anda: B1 (tasarım sistemi bileşenleri — erken `main`'e) → B2…B10
(`selim/v2-arayuz`: Home ekranı, alt sayfa, arama, kartlar, yol tarifi, harita
katmanı, hesap/tercih sayfaları, temizlik).

## Kurallar — çakışmasız çalışmanın tek yolu

- **Phase 0 imzaları donduruldu.** `useMapStations`, `useUnifiedSearch`,
  `useStationFilters`, `useMapPreferences`, `MapItem`, `SearchResult` şekillerini
  değiştirme; yalnız gövdeleri. Değiştirmek şartsa önce Selim'e yaz — Selim'in UI
  kodu bunlara bağlı.
- **`src/navigation/RootNavigator.tsx`'e dokunma.** `VehiclesScreen`'i sen yazarsın
  (default export, parametre almaz), rotayı Selim kaydeder (B8).
- **Reanimated'de `.value` yok:** `sv.get()` / `sv.set()` (React Compiler lint'i
  `.value` atamasını işaretliyor).
- **`GlassView` opaklığı asla 0 değil** (cam çizilmez) — solan yüzeyde en az `0.01`.
- **Harita `Marker` içinde `Icon`/`SymbolView` kullanma** (Google bitmap'e çeviriyor);
  B7'nin `StationMarker`/`ClusterMarker`'ını kullan.
- **Dokunulabilen her şey `PressableScale`** (B1). B9'dan sonra ESLint `Pressable`
  import'unu hata sayar.
- **Asenkron form deseni** (ayrı bileşen + `key={veri?.id ?? 'yeni'}`) Settings ve
  VehicleForm'da korunur.
- Dört kapı her görevde; her görev sonunda commit + push.

## Firebase tarafı (senin yetkinde)

- A2 sonunda: `npx firebase-tools deploy --project e-routes --only firestore:rules`
  (proje kimliği `e-routes` — `.env`'deki `EXPO_PUBLIC_FIREBASE_PROJECT_ID` ile doğrula),
  ardından `npm run province-counts` ve Console'da `meta/provinceStationCounts`
  belgesinin 81 il içerdiğini gör.
- Tarihli Console kuralları kopyasını `docs/firebase-console-rules-<tarih>.txt` olarak ekle.

## Bitince Selim'e haber ver

- A4 `main`'e girince: "kümeleme + arama + tercih gövdeleri main'de" → Selim kendi
  dalına `git merge main` yapar, UI değişmeden gerçek veriyi alır.
- A6 `main`'e girince: "VehiclesScreen hazır" → Selim B8'de rotayı bağlar.
- Yayına hazırlık (v2 sürüm numarası `2.0.0`, `buildNumber`, TestFlight, gerçek
  cihazda Release açılışı) Selim'in B10'u bittikten sonra, v1'deki runbook düzeninde.
