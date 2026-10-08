import { Linking, Platform } from 'react-native';
import { uyariGoster } from '@/utils/uyari';
import type { UseLocationResult } from '@/hooks/useLocation';

/**
 * Yaklaşık konum (Android "Tam konumu kullan" / iOS "Tam Konum" kapalı) — Android
 * fark listesi S6. Konum ~1–3 km kayık geliyor: yakındaki istasyon mesafeleri
 * yanlış, sürüşte "rotadan çıktın" sürekli tetikleniyor. Ana sayfa bunu bir
 * satırla belli ediyor, "Başlat" hassas konum olmadan sürüşe geçmiyor.
 *
 * İzin hiç yoksa (`denied`) burası devreye girmez: "Konum izni gerekli"
 * bölümü ve NavScreen'in "Konum gerekli" kartı o durumu zaten anlatıyor.
 */
export function yaklasikKonumMu(location: Pick<UseLocationResult, 'status' | 'precise'>): boolean {
  return location.status === 'granted' && !location.precise;
}

/**
 * `Linking.openSettings()` uygulamanın kendi ayar sayfasını açıyor; oradan
 * giden yol platforma göre farklı. Anahtar adları sistemin Türkçe metniyle
 * BİREBİR (2026-09-27, cihazda okundu): Android izin denetleyicisi "Tam
 * konumu kullan", iOS Ayarlar "Tam Konum" — ikisi de "hassas" demiyor.
 * Uygulamadaki metinler de bu yüzden "tam konum".
 */
function ayarYolu(): string {
  return Platform.OS === 'android'
    ? 'Açılan sayfada İzinler → Konum’a girip “Tam konumu kullan”ı aç.'
    : 'Açılan sayfada Konum → “Tam Konum”u aç.';
}

/**
 * Hassas konumu ister; olmazsa Ayarlar'a yönlendiren uyarıyı açar. Sonunda
 * konum hassas mı döner.
 *
 * Android 12+'da `requestPrecise` sistemin "hassasa yükselt" penceresini
 * açıyor. iOS'ta uygulama içinden yükseltme yok, Android'de de pencere iki
 * ret sonrası bir daha açılmıyor — iki durumda da tek yol Ayarlar.
 * Kullanıcı Ayarlar'dan dönünce `useLocation` izni kendiliğinden yeniden
 * okuyor; `precise` orada güncelleniyor.
 */
export async function hassasKonumIste(
  location: Pick<UseLocationResult, 'requestPrecise'>,
): Promise<boolean> {
  if (await location.requestPrecise()) return true;
  uyariGoster('Tam konum kapalı', `E-Route yalnızca yaklaşık konumunu görüyor. ${ayarYolu()}`, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Ayarları aç', onPress: () => void Linking.openSettings() },
  ]);
  return false;
}
