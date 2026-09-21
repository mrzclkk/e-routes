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
 */
export const acikHaritaStili = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.medical', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.place_of_worship', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.sports_complex', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
];
