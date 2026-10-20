# OSRM sunucusu: ana yol önceliği (Cihat'a)

2026-10-16 · Mirza · **Sunucuda denenmedi.** Aşağıdaki Lua taslağı OSRM'in `car.lua` yapısından
yazıldı; bu Mac'te `osrm-extract` yok, çalıştırılıp doğrulanamadı. Sunucuya almadan önce küçük bir
bölge çıkarımında (ör. yalnız Sakarya) denenmeli.

> **DÜZELTME (2026-10-16, aynı gün):** Aşağıdaki "Loca → Oncharge" kabul testi için ağırlık yaması **YETMEZ.**
> O rotanın asıl nedeni OSM verisi: Üniversite Caddesi `vehicle=destination` etiketli, OSRM kısıtlı yoldan geçiş
> trafiğini geçirmiyor. Kanıt ve Türkiye geneli tarama: [`osm-kisitli-ana-yollar.md`](osm-kisitli-ana-yollar.md).
> Ağırlık yaması yalnız "yol açık ama motor sokakları seçiyor" durumları içindir; kısıtlı/yapım hâlinde etiketli
> ana yolları açmaz.

## Sorun

Uygulama rotayı self-host OSRM'den alıyor (`osrm.cihatsengun.com`, varsayılan araba profili).
Profil yalnız **süreye** bakıyor. Yoğun mahallede sokaktan (25 km/s) geçen kısa rota, ana
caddeden (ışıklar, dönüş cezaları) geçenden birkaç saniye hızlı çıkınca "en hızlı" diye seçiliyor.
Kullanıcı bildirdi: yol tarifi ana yolu değil, `182. Sokak` gibi arayolları gösteriyor; önceliğimiz ana yollar.

## Ölçüm (150 rastgele Serdivan–Adapazarı rotası, 1,5–6 km kuş uçuşu)

`python3 docs/osrm-ana-yol/olc.py <osrm-url> 150` — aynı komut sunucu değişince tekrar çalıştırılır.

| En hızlı rotanın arayol payı (≤ 30 km/s) | Çift |
| ---------------------------------------- | ---- |
| %0–10                                    | 61   |
| %10–25                                   | 43   |
| %25–40                                   | 18   |
| **%40–60**                               | 14   |
| **%60–100**                              | 14   |

Arayol payı ≥ %40 olan **28** çiftin **16–17'sinde OSRM hiç alternatif döndürmüyor.** Uygulama
tarafı yalnızca OSRM'in verdiği rotalar arasından seçebiliyor (`src/services/anaYol.ts`); alternatif
yoksa seçecek bir şey yok. Bu yüzden asıl çözüm sunucu tarafında: **motor ana yol rotasını
üretmeli.**

Yol sınıfı hız kümelerinden okunuyor (profil hızları): konut/servis 25, üçüncül 40, ikincil 55,
birincil 65, trunk 85 km/s. Hızları DEĞİŞTİRİRSEN uygulamadaki eşik (`ARAYOL_HIZ_ESIGI_KMH = 30`)
bozulur; bu yüzden aşağıda **hız değil ağırlık** değiştiriliyor.

## Kabul testi: bu somut rota (kullanıcı telefonda gösterdi)

`Loca` (40.7384, 30.3393) → `Oncharge`, Üniversite Cd. 31AC (40.748617, 30.353174):

```bash
curl -s "$OSRM/route/v1/driving/30.3393,40.7384;30.353174,40.748617?alternatives=3&overview=false&steps=true"
```

- **Şimdi:** en hızlı 2,6 km / 6,5 dk, `182. Sokak`, `233. Sokak`, `237. Sokak`… (arayol %95); tek alternatif 5,3 km (Girne Cd.) dolambacı.
- **Olması gereken:** en hızlı rota **Üniversite Caddesi** üzerinden. ~~Yalnız ağırlık yetmeli~~ — YANLIŞ: cadde OSM'de
  `vehicle=destination`; önce OSM etiketi düzeltilip sunucu verisi güncellenmeli. Kısıt kalkınca beklenen ≈ 2,0 km / ≈ 3,8 dk
  (`mini_router.py` ile aynı OSM verisinde ölçüldü). Ayrıntı: [`osm-kisitli-ana-yollar.md`](osm-kisitli-ana-yollar.md).

## Öneri: arayola ağırlık cezası (süre aynı kalır)

OSRM'de rota "ağırlık" (weight) ile seçilir, süre (duration) ayrıdır. Konut/servis yollarının
**ağırlığını** artırırsak (hız ve dolayısıyla süre/ETA aynı kalır) motor ana yolları tercih eder ama
tahmini varış süreleri bozulmaz.

`car.lua` içinde, `penalties` işleyicisinden SONRA, `weights`'ten ÖNCE:

```lua
-- profile tablosuna (diğer ayarların yanına):
profile.arayol_carpanlari = {
  residential   = 0.5,  -- konut sokağı: ağırlık 2 kat
  living_street = 0.4,
  unclassified  = 0.6,
  service       = 0.4,
}

-- process_way'in üstüne, yeni bir işleyici:
local function ana_yol_onceligi(profile, way, result, data)
  local carpan = profile.arayol_carpanlari[data.highway]
  if carpan then
    if result.forward_rate and result.forward_rate > 0 then
      result.forward_rate = result.forward_rate * carpan
    end
    if result.backward_rate and result.backward_rate > 0 then
      result.backward_rate = result.backward_rate * carpan
    end
  end
end

-- handler listesinde:
--   ...
--   WayHandlers.penalties,
--   ana_yol_onceligi,      -- <— BURAYA
--   WayHandlers.classes,
--   ...
--   WayHandlers.weights
```

Kontrol listesi (Lua API sürümüne göre uyarlanır — `data.highway` ve `result.forward_rate`
`weight_name = 'routability'` iken geçerli; profilde `weight_name` başka ise önce onu doğrula):

1. Küçük bölge çıkarımıyla dene: `osrm-extract -p car.lua sakarya.osm.pbf && osrm-partition && osrm-customize`.
2. Çıkan sunucuya `olc.py` ile aynı 150 çifti sor; **arayol payı ≥ %40** olan çift sayısı belirgin
   düşmeli (hedef: 28 → ≤ 10) ve ortalama süre artışı küçük kalmalı (örneklemde alternatiflerin
   medyan bedeli +%9 süre idi).
3. `/route` süreleri değişmemeli: aynı rota için `duration` eskisiyle aynı (yalnız seçilen yol değişir).
   Süreler değişiyorsa `weight_name` süreyle aynı kullanılıyor demektir; o zaman çarpan `speed`'e
   uygulanıyor ve ETA bozuluyor — vazgeç.
4. `/table` (rota üstü istasyon sapması) da aynı ağırlıkla hesaplanır; sapma süreleri biraz
   değişebilir. Birkaç bilinen istasyonla karşılaştır.
5. Geri dönüş: eski `car.lua` ile yeniden çıkarım. Büyük çıkarım (Türkiye) saatler sürer; üretime
   almadan önce staging sunucuda dene.

## Uygulama tarafı (yapıldı)

Sunucu düzelene kadar da fayda sağlayan istemci önceliği: `src/services/anaYol.ts`. Ayrıntı ve
eşikler: `kararlar.md` → "2026-10-16 — Ana yol önceliği".
