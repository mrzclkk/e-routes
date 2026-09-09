# Simülatör kabul testleri — Codex yordamı

**Kapsam:** Yalnız **Selim tarafı** (`selim/*` dalları, arayüz katmanı). Karar
2026-09-09: Selim, bir UI değişikliğinin iOS simülatöründe kabul turunu
**Codex'e** yaptırıyor. Claude (Selim oturumu) kodu yazar + dört kapıyı geçer +
**Codex için bir test paketi üretir**; Codex simülatörde koşar, sonucu ekran
görüntüleriyle raporlar; Selim raporu Claude'a geri verir.

**Mirza tarafı değişmedi** — kendi akışına devam (simülatör doğrulamasını
istediği gibi yapar/yaptırır).

---

## Akış

1. **Claude** işi bitirir, `selim/<konu>` dalına commit'ler, dört kapıyı
   (`typecheck` / `lint` / `format:check` / `test`) geçirir.
2. **Claude**, sohbette kopyala-yapıştırlık bir **"Codex sim test paketi"**
   verir (aşağıdaki şablon). İçinde: hangi dal, nasıl açılır, adım adım ne
   yapılacak, her adımın **beklenen sonucu** ve **geçti/kaldı** ölçütü, gerekli
   `xcrun simctl location` koordinatları.
3. **Selim** bu paketi Codex'e verir.
4. **Codex** simülatörde uygular, her adım için ✅/❌ + ekran görüntüsü +
   varsa redbox/konsol hatası toplar, dört kapıyı da koşar.
5. **Selim** Codex raporunu Claude'a iletir. Claude ❌'leri düzeltir → 1'e dön.

Claude **kendisi simülatör açmaz / `simctl` çalıştırmaz** (Selim oturumunda).
Kod okumasıyla + subagent review'larla + dört kapıyla yetinir, gerisini test
paketine yazar.

---

## Codex'in ön koşulları ve komutları

```bash
# 1. Derle + simülatöre kur + aç. CocoaPods boş LANG'de çöküyor:
export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8
npm run ios
#   Yalnız JS değiştiyse (native/pod yok): Metro zaten ayakta olabilir;
#   uygulamayı `xcrun simctl terminate <udid> com.eroute.app` + `launch` ile
#   yeniden başlatmak yeter, tam derleme gerekmez.

# 2. HER simülatör (yeniden) açılışından sonra konumu Serdivan'a ayarla:
npm run sim:tr            # = xcrun simctl location booted set 40.7594,30.3444

# 3. Testte konumu rota üzerinde gezdirmek için:
xcrun simctl location booted set <lat>,<lon>

# 4. İzin senaryoları:
xcrun simctl privacy <udid> revoke location com.eroute.app   # reddet
xcrun simctl privacy <udid> grant  location com.eroute.app   # geri ver
#   Değişikliğin uygulamaya yansıması için uygulamayı arka plana alıp öne getir
#   (HOME + relaunch) — useLocation izni AppState 'active'te yeniden okur.

# 5. Dört kapı (kod değiştiyse):
npm run typecheck && npm run lint && npm run format:check && npm test
```

**Rota üzeri koordinat bulmak** (manevra/off-route testleri için): OSRM'e
doğrudan sor, `geometry.coordinates` `[lon,lat]` dizisinden ara nokta seç:

```bash
curl -s "$EXPO_PUBLIC_OSRM_URL/route/v1/driving/<lon1>,<lat1>;<lon2>,<lat2>?overview=full&geometries=geojson&steps=true" \
  | python3 -c "import json,sys; d=json.load(sys.stdin); c=d['routes'][0]['geometry']['coordinates']; [print(f'{c[int(len(c)*f)][1]:.6f},{c[int(len(c)*f)][0]:.6f}') for f in (0.25,0.5,0.75)]"
```

`$EXPO_PUBLIC_OSRM_URL` `.env`'de (self-host). Manevra adımlarının kesin
konumu için aynı yanıtta `routes[0].legs[*].steps[*].maneuver.location`.

**Simülatör tuzağı:** GPS tamamen sahte — `simctl location` ile ne verirsen o.
Konum kalıcı değil; Mac/Simulator.app yeniden başlarsa `npm run sim:tr` tekrar.
Off-route eşiği 50 m giriş / 30 m çıkış — manevra banner'ını görmek için nokta
rotanın ~30 m'sinde olmalı.

---

## Codex'in geri raporlayacağı şey

- Her adım: **✅ geçti / ❌ kaldı** + kısa gözlem + ekran görüntüsü.
- Redbox / sarı kutu / konsol `error` (varsa tam metin).
- Dört kapının çıktısı (kod değiştiyse).
- Beklenmeyen davranış: donma, boş ekran, yanlış metin/ikon, tema dışı renk.

---

## Claude'un ürettiği test paketi — şablon

> ````
> ## Codex sim test paketi — <konu> (`selim/<dal>`)
>
> **Kur:**
> ```bash
> git checkout selim/<dal> && git pull
> export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8 && npm run ios
> npm run sim:tr
> ```
>
> **Ulaş:** <NavScreen'e / ilgili ekrana nasıl gidilir — sekme, dokunma sırası>
>
> **Adımlar:**
> 1. <eylem> → **beklenen:** <ne görünmeli> — **geçti** = <ölçüt>
> 2. `xcrun simctl location booted set 40.xxxx,30.xxxx` → **beklenen:** …
> …
>
> **Regresyon (bozulmamalı):** <kısa liste>
>
> **Raporla:** her adım ✅/❌ + ekran görüntüsü; redbox/konsol error; dört kapı.
> ````
