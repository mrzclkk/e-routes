/**
 * Bu eski komut bilerek devre dışıdır.
 *
 * Google Places politikası sonuçların toplu şekilde önceden çekilip istasyon
 * veritabanına yazılmasına (pre-fetch) izin vermiyor. Yayın veri kaynağı olarak
 * TomTom/Open Charge Map kullanılmalı; Firestore'daki eski Google kayıtları
 * `npm run remove-google-stations -- --apply` ile temizlenmelidir.
 */

throw new Error(
  'Google Places toplu ön-taraması politika nedeniyle devre dışı. TomTom/OCM kullan.',
);
