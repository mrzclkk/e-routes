/**
 * Google Maps için açık/sade stil — Apple Maps'in soluk zeminine yaklaşır.
 *
 * Ham hex kullanan TEK yer: Google'ın stil şeması tema token'ı kabul etmiyor,
 * `stylers` yalnız string bekliyor. Değerler `@/theme` paletinden türetildi.
 * Zemin bilinçli olarak sessiz — şarj istasyonu pinleri (turuncu DC / mavi AC)
 * kendi renkleriyle öne çıksın diye.
 */
export const acikHaritaStili = [
  // Ticari POI etiketleri kapalı — haritayı istasyon pinleri okusun.
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  // Zemin ve yeşil alan
  { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: '#EDF1F3' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#E4EFE3' }] },
  // Su
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#CDE3EF' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#8DA0AD' }] },
  // Yollar: otoyol biraz daha belirgin, gerisi silik
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#C9D5DD' }] },
  { featureType: 'road.arterial', elementType: 'geometry.fill', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road.arterial', elementType: 'geometry.stroke', stylers: [{ color: '#DDE4E9' }] },
  { featureType: 'road.local', elementType: 'geometry.fill', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#5A7183' }] },
  { featureType: 'road', elementType: 'labels.text.stroke', stylers: [{ color: '#FFFFFF' }] },
  // İdari sınır ve yer adları
  {
    featureType: 'administrative',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#DAE2E7' }],
  },
  {
    featureType: 'administrative.locality',
    elementType: 'labels.text.fill',
    stylers: [{ color: '#0D2233' }],
  },
];
