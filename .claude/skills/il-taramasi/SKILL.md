---
name: il-taramasi
description: >-
  Re-scan charging-station data for one or more Turkish provinces into
  Firestore (provinceStations/{il}) using the Firebase Admin scripts. This
  writes to production Firestore and consumes the TomTom daily quota.
  User-invoked only. Claude should TELL the user when a re-scan looks due
  (~monthly --force, or a province looks stale/thin in the app) but must
  never run it automatically.
disable-model-invocation: true
---

# İl istasyon taraması

Elle çalıştırılır, kimlik bilgisi gerektirir. Ayrıntı: `CLAUDE.md` →
"İstasyon verisi bakımı — elle, Firebase Admin SDK".

## Ön koşullar (önce doğrula, eksikse dur)

- `scripts/.credentials/firebase-adminsdk.json` mevcut (gitignore'da; Firebase
  Console → Servis Hesapları'ndan indirilir).
- `.env` içinde `EXPO_PUBLIC_TOMTOM_API_KEY` var.
- Kullanıcıya sor: hangi il(ler), ve `--force` (tam yeniden tarama) mı yoksa
  artımlı mı?

## Adımlar

1. **TomTom → `provinceStations/{il}`**

   ```bash
   npm run scan-provinces                 # tüm iller, artımlı
   npm run scan-provinces -- --force      # ~30 günde bir tam yenileme
   npm run scan-provinces -- --il=Konya   # tek il
   ```

2. **Yinelenenleri ayıkla**

   ```bash
   npm run dedupe-provinces
   ```

3. Koleksiyon şekli ya da kuralı değiştiyse `firestore.rules`'u güncelle ve
   Firebase Console → Firestore → Rules'a yapıştır (`provinceStations`
   salt-Admin kalır: `allow write: if false`).

4. **Raporla:** dokunulan iller, öncesi/sonrası istasyon sayıları.

## Kullanıcıya "sırası geldi" denecek durumlar

- Son `--force` taramasının üstünden ~30 gün geçti.
- Uygulamada bir il eksik/az görünüyor (bilinen istasyonlar yok).
- Bir sağlayıcı eşlemesi değişti; önbellek dokümanlarının yeniden üretilmesi
  gerekiyor.
