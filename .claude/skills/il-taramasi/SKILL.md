---
name: il-taramasi
description: >-
  Re-scan charging-station data for one or more Turkish provinces into
  Firestore (provinceStations/{il}) using the Firebase Admin scripts. This
  writes to production Firestore and can cost money (Google Places API).
  User-invoked only. Claude should TELL the user when a re-scan looks due
  (~monthly --force, or a province looks stale/thin in the app) but must
  never run it automatically.
disable-model-invocation: true
---

# İl istasyon taraması

Elle çalıştırılır, kimlik bilgisi ve para gerektirir. Ayrıntı:
`CLAUDE.md` → "İstasyon verisi tarama — elle, Firebase Admin SDK" ve
`kararlar.md` → "İl-atama ve dedup".

## Ön koşullar (önce doğrula, eksikse dur)

- `scripts/.credentials/firebase-adminsdk.json` mevcut (gitignore'da; Firebase
  Console → Servis Hesapları'ndan indirilir).
- `.env` içinde `GOOGLE_PLACES_API_KEY` var (yalnız Google zenginleştirme
  adımı için gerekir).
- Kullanıcıya sor: hangi il(ler), ve `--force` (tam yeniden tarama) mı yoksa
  artımlı mı?

## Adımlar

1. **TomTom → `provinceStations/{il}`**

   ```bash
   npm run scan-provinces                 # tüm iller, artımlı
   npm run scan-provinces -- --force      # ~30 günde bir tam yenileme
   npm run scan-provinces -- --il=Konya   # tek il
   ```

2. **Google Places tamamlama** (yalnız TomTom'da olmayanlar; ~$32/1000,
   script'in kendi maliyet freni var)

   ```bash
   npm run scan-google-stations
   ```

3. **Yinelenenleri ayıkla**

   ```bash
   npm run dedupe-provinces
   ```

4. Koleksiyon şekli ya da kuralı değiştiyse `firestore.rules`'u güncelle ve
   Firebase Console → Firestore → Rules'a yapıştır (`provinceStations`
   salt-Admin kalır: `allow write: if false`).

5. **Raporla:** dokunulan iller, öncesi/sonrası istasyon sayıları, oluşan
   maliyet.

## Kullanıcıya "sırası geldi" denecek durumlar

- Son `--force` taramasının üstünden ~30 gün geçti (`kararlar.md` tarihli
  notlarına bak).
- Uygulamada bir il eksik/az görünüyor (bilinen istasyonlar yok).
- Bir sağlayıcı eşlemesi değişti; önbellek dokümanlarının yeniden üretilmesi
  gerekiyor.
