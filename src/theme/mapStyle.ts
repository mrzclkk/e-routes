/**
 * Google Maps stili — Apple Haritalar'ın açık paletine yaklaştırılmış (V2).
 *
 * Kullanıcı kararı: harita zemini Google kalıyor (MapKit'e geçilmedi).
 * Renkler simülatörde incelenen Apple Haritalar'a göre seçildi: krem arazi,
 * beyaz yollar + ince gri kenar, açık mavi su, yumuşak yeşil park. POI
 * gürültüsü (işletme etiketleri, toplu taşıma ikonları) hâlâ kapalı ki
 * istasyon pinleri haritada tek "okunacak" şey olsun.
 *
 * Hex burada — `mapStyle.ts` tema dosyası, ekran/bileşen değil; proje kuralı
 * ("ekran dosyalarına hex yazma") burayı kapsamıyor.
 */
export const acikHaritaStili = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.medical', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.place_of_worship', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.sports_complex', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'landscape.natural', stylers: [{ color: '#EFEAE2' }] },
  { featureType: 'landscape.man_made', stylers: [{ color: '#F4F1EB' }] },
  { featureType: 'poi.park', elementType: 'geometry.fill', stylers: [{ color: '#D3E5C6' }] },
  { featureType: 'road', elementType: 'geometry.fill', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#D8D6D0' }] },
  {
    featureType: 'road.highway',
    elementType: 'geometry.fill',
    stylers: [{ color: '#FDF6D8' }],
  },
  { featureType: 'water', elementType: 'geometry.fill', stylers: [{ color: '#AEE0F5' }] },
];
