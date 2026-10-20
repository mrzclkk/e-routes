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
 * Koyu harita zemini (arazi). `HaritaPerdesi` de bu rengi boyar: karolar gelene
 * kadarki perde ile yüklenen harita aynı tonda olsun, geçişte parlama ya da ton
 * sıçraması görünmesin.
 */
export const karanlikHaritaZemini = '#304054';

/**
 * Koyu harita — koyu tema (`HomeMap`) ve gece sürüşü (`NavScreen`, güneş battığında).
 *
 * "Renk verme" kuralının bilinçli istisnası, çünkü burada koşullar tersine
 * dönüyor: Google'ın KOYU karosu yok. Açık haritada elle renklendirme
 * Google'ın kendi iyi paletini bozuyordu; koyuda bozulacak bir palet yok,
 * renk vermek tek yol.
 *
 * Renkler Apple Haritalar'ın koyu görünümünden ÖLÇÜLDÜ (2026-10-20, iOS 26.5
 * simülatörü, ekran görüntüsünden piksel): arazi `#304054` arduvaz, yol dolgusu
 * `#5C6C80`–`#64748C`, yol kenarı araziden koyu `#28384C`, yol etiketi
 * `#BCCCE8`, su doygun mavi `#1C3478`. Önceki lacivert palet (`#16293A` arazi)
 * kullanıcıya göre ağırdı.
 *
 * Asıl tuzak aynı kalıyor: TON AYRIMI. Açık denemedeki hata her şeyi aynı
 * parlaklığa çekmekti. Burada sıralama bilinçli ve korunmalı —
 * su (en koyu) < arazi < yol < ana yol < otoyol (en açık). Yeni bir renk
 * eklerken bu merdiveni bozma; yollar araziden açık olmazsa harita okunmaz.
 */
export const karanlikHaritaStili = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.medical', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.place_of_worship', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.sports_complex', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },

  // Ton merdiveni (koyudan açığa): su → arazi → yol → ana yol → otoyol.
  { elementType: 'geometry', stylers: [{ color: karanlikHaritaZemini }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#1A2D5C' }] },
  { featureType: 'landscape', elementType: 'geometry', stylers: [{ color: karanlikHaritaZemini }] },
  { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: '#35465A' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#33445A' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#2B4A47' }] },
  { featureType: 'road', elementType: 'geometry.fill', stylers: [{ color: '#5C6C82' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#28384C' }] },
  // İnce sokaklarda Google çoğunlukla KENARI çiziyor: koyu kenar yolu araziden koyu
  // gösteriyordu (Apple'da yollar zeminden açık). Sokakta kenar kapalı, yalnız dolgu.
  { featureType: 'road.local', elementType: 'geometry.stroke', stylers: [{ visibility: 'off' }] },
  { featureType: 'road.arterial', elementType: 'geometry.fill', stylers: [{ color: '#65768E' }] },
  { featureType: 'road.highway', elementType: 'geometry.fill', stylers: [{ color: '#7386A0' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#28384C' }] },

  // Etiketler: koyu zeminde okunsun diye açık metin + koyu kontur. Bu
  // olmadan Google'ın açık-harita etiketleri (koyu metin) görünmez olurdu.
  { elementType: 'labels.text.fill', stylers: [{ color: '#B4C2D6' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1C2838' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#BCCCE8' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ color: '#8E9DB2' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#7CC08E' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#8FA6D6' }] },
];
