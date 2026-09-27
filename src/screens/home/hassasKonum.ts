import { Alert, Linking, Platform } from 'react-native';
import type { UseLocationResult } from '@/hooks/useLocation';

/**
 * Yaklaşık konum (Android "Yaklaşık", iOS "Hassas Konum: Kapalı") — Android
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
 * hassas konuma giden yol platforma göre farklı.
 */
function ayarYolu(): string {
  return Platform.OS === 'android'
    ? 'Açılan sayfada İzinler → Konum’a girip hassas konumu aç.'
    : 'Açılan sayfada Konum → Hassas Konum’u aç.';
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
  Alert.alert('Hassas konum kapalı', `E-Route yalnızca yaklaşık konumunu görüyor. ${ayarYolu()}`, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: 'Ayarları aç', onPress: () => void Linking.openSettings() },
  ]);
  return false;
}
