import { Platform } from 'react-native';

/**
 * Google Maps stili — POI gürültüsü kapalı, zemin Google'ın kendi renklerinde.
 *
 * Kullanıcı kararı: harita zemini Google kalıyor (MapKit'e geçilmedi).
 *
 * ZEMİNİ ELLE RENKLENDİRME. Bu iki kez denendi ve iki kez geri alındı:
 * 2026-09-09'da (arazi/yol/su hepsi yeniden renklendirildi → "her yer beyaz",
 * yollar okunmuyor) ve 2026-09-17'de `311deec` ile (Apple'ın krem paletine
 * yaklaştırma denemesi → kullanıcı "harita tekrardan rengini kaybetmiş"
 * dedi; ölçüm de doğruladı: harita bölgesinin ortalama doygunluğu 0.099'dan
 * 0.058'e düşmüştü). Apple'ın paleti kendi karolarıyla çalışıyor; Google'ın
 * karolarına tek tek hex dayatınca arazi/yol/su arasındaki ton farkı
 * siliniyor ve harita yıkanmış görünüyor.
 *
 * Kalan tek iş GÜRÜLTÜYÜ kısmak: ticari POI etiketleri ve toplu taşıma
 * ikonları kapalı ki şarj istasyonu pinleri (turuncu DC / mavi AC) haritada
 * tek "okunacak" şey olsun. Renk Google'a bırakıldı.
 *
 * Ham hex yok; `stylers` yalnız `visibility` alıyor.
 *
 * TEK İSTİSNA aşağıdaki `karanlikHaritaStili` — gerekçesi orada.
 */
/**
 * Haritanın renk şeması. Uygulama yalnız AÇIK tema: Android'de `MapView` bunu
 * vermezse Google Maps SDK sistemi izliyor ve sistem koyuyken harita koyu
 * (teal zemin) açılıyor, sayfa/çip/kartlar açık kalıyordu. `expo-system-ui` tek
 * başına yetmedi: etkinliği açığa çeviriyor ama harita görünümü etkinliğin değil
 * uygulama bağlamının yapılandırmasını okuyor (kararlar.md → "2026-10-08 — Android
 * sistem koyu temada…"). iOS'ta `undefined` → davranış aynı (uygulama zaten açık).
 */
export const haritaRenkSemasi = Platform.OS === 'android' ? ('light' as const) : undefined;

export const acikHaritaStili = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.medical', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.place_of_worship', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.sports_complex', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
];

/**
 * Gece sürüş haritası — yalnız `NavScreen`, güneş battığında (`@/utils/gunes`).
 *
 * "Renk verme" kuralının bilinçli istisnası, çünkü burada koşullar tersine
 * dönüyor: Google'ın KOYU karosu yok. Açık haritada elle renklendirme
 * Google'ın kendi iyi paletini bozuyordu; gecede bozulacak bir palet yok,
 * renk vermek tek yol. Gece yapılan uzun yolda açık harita göz kamaştırıyor.
 *
 * Asıl tuzak aynı kalıyor: TON AYRIMI. Açık denemedeki hata her şeyi aynı
 * parlaklığa çekmekti. Burada sıralama bilinçli ve korunmalı —
 * su (en koyu) < arazi < yol < otoyol (en açık). Yeni bir renk eklerken bu
 * merdiveni bozma; yollar arazi'den açık olmazsa gece harita okunmaz.
 */
export const karanlikHaritaStili = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.medical', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.place_of_worship', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.sports_complex', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },

  // Ton merdiveni (koyudan açığa): su → arazi → yol → otoyol.
  { elementType: 'geometry', stylers: [{ color: '#16293A' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0B1A26' }] },
  { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: '#16293A' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1C3328' }] },
  { featureType: 'road', elementType: 'geometry.fill', stylers: [{ color: '#2C4256' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#101E2B' }] },
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#3A5570' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#16293A' }] },

  // Etiketler: koyu zeminde okunsun diye açık metin + koyu kontur. Bu
  // olmadan Google'ın açık-harita etiketleri (koyu metin) görünmez olurdu.
  { elementType: 'labels.text.fill', stylers: [{ color: '#A8BCCC' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0B1622' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#C4D4E0' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#8AA0B0' }] },
];
