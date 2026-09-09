# Simülatör kabul testleri — yordam

**Kapsam:** Yalnız **Selim tarafı** (`selim/*` dalları, arayüz katmanı).

**Karar tarihçesi (hepsi 2026-09-09):** sabah "Claude koşsun" → öğlen "Codex
koşsun, Claude test paketi üretsin" → öğleden sonra Selim geri aldı: _"test
için codex kullanmaktan vazgeçtim sen yap"_. **Güncel:** simülatör kabul turunu
**Claude'un kendisi** koşuyor. Bu dosyanın eski adı `codex-sim-testleri.md`;
Codex'e özel test-paketi şablonu kaldırıldı, `simctl` komut kaynağı kaldı.

**Mirza tarafı değişmedi** — kendi akışına devam.

---

## Akış

1. **Claude** işi bitirir, `selim/<konu>` dalına commit'ler, dört kapıyı
   (`typecheck` / `lint` / `format:check` / `test`) geçirir.
2. **Claude** booted simülatörde uygulamayı açar, adımları uygular, her adımı
   `xcrun simctl io booted screenshot` ile doğrular.
3. Sohbette raporlar: her adım ✅/❌ + gözlem + gerekiyorsa ekran görüntüsü;
   redbox / konsol `error`; dört kapı çıktısı.
4. ❌ varsa düzeltir → 1'e dön. **Aynı değişiklik için tekrar tekrar koşturma
   yok** — bir kez yeter, küçük delta için hiç (bkz. `az-test-uste-uste`
   hafızası).

**Metro'ya dokunma.** Selim uygulamayı **aynı anda fiziksel telefonunda debug
modda** çalıştırıyor; telefon `localhost:8081`'deki Metro'ya bağlı. O süreci
`kill`/`pkill` etme, `npm run ios` ile yeni Metro başlatma. Simülatör de aynı
Metro'ya bağlanır (aşağıdaki deep link). JS-only değişiklikte tam derleme
gerekmez — Metro serve eder.

---

## Komutlar

```bash
# Simülatörde uygulamayı ZATEN AYAKTA olan Metro'ya (8081) bağlayarak aç:
xcrun simctl launch booted com.eroute.app
xcrun simctl openurl booted \
  "com.eroute.app://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081"
#   Yeniden yüklemek için: terminate + launch + openurl. Tam derleme
#   (native/pod değiştiyse) yalnızca Selim'in başlatmasıyla.

# HER simülatör (yeniden) açılışından sonra konumu Serdivan'a ayarla:
npm run sim:tr            # = xcrun simctl location booted set 40.7594,30.3444

# Testte konumu rota üzerinde gezdirmek için:
xcrun simctl location booted set <lat>,<lon>

# İzin senaryoları:
xcrun simctl privacy booted revoke location com.eroute.app   # reddet
xcrun simctl privacy booted grant  location com.eroute.app   # geri ver
#   Değişikliğin uygulamaya yansıması için uygulamayı arka plana alıp öne getir
#   (HOME + relaunch) — useLocation izni AppState 'active'te yeniden okur.

# Ekran görüntüsü (MCP screenshot aracı captureFailed veriyordu):
xcrun simctl io booted screenshot /tmp/eroute-<adim>.png

# Dört kapı (kod değiştiyse):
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
