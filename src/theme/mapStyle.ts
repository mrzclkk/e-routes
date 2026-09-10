/**
 * Google Maps için hafif sadeleştirme — stok görünüme yakın.
 *
 * İlk denemede (2026-09-09) yollar dahil her şey yeniden renklendirildi ve
 * harita "her yer beyaz" göründü, yollar okunmuyordu (kullanıcı geri
 * bildirimi). Geri çekildi: artık yalnız GÜRÜLTÜ kısılıyor — ticari POI
 * etiketleri ve toplu taşıma ikonları kapalı ki şarj istasyonu pinleri
 * (turuncu DC / mavi AC) haritada tek "okunacak" şey olsun. Yol, zemin ve
 * su Google'ın kendi renklerinde bırakıldı.
 *
 * Ham hex yok; `stylers` yalnız `visibility` alıyor.
 */
export const acikHaritaStili = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.medical', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.place_of_worship', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.sports_complex', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
];
