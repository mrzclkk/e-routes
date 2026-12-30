---
name: istasyon-verisi
description: >-
  Refresh the charging-station list in Firestore (provinceStations/{il}) from
  the official EPDK Şarj@TR registry. Writes to production Firestore.
  User-invoked only. Claude should TELL the user when a refresh looks due
  (every few months, or a province looks stale) but must never run it
  automatically.
disable-model-invocation: true
---

# İstasyon listesini yenileme

Elle çalıştırılır. Ayrıntı: `CLAUDE.md` → "İstasyon verisi bakımı".

## Adımlar

1. **Önce rapor** (hiçbir yere yazmaz):

   ```bash
   npm run sync-epdk
   ```

   İstasyon sayısı ve elenen kayıtlar önceki seferle kıyaslanır. Belirgin bir
   düşüş varsa dur ve kullanıcıya sor.

2. **Yaz** (canlı veriyi değiştirir, `scripts/.credentials/firebase-adminsdk.json`
   gerekir). Önce tek ille dene:

   ```bash
   npm run sync-epdk -- --yaz --il=Sakarya
   npm run sync-epdk -- --yaz
   ```

   İl balonlarının sayıları (`meta/provinceStationCounts`) aynı komutta
   güncellenir.

3. **Raporla:** toplam, halka açık sayısı ve belirgin değişen iller.
