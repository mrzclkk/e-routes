import { Alert, type AlertButton } from 'react-native';

/**
 * Uygulamanın TÜM uyarı/onay kutuları buradan açılır (`Alert.alert` doğrudan
 * çağrılmaz; `tests/uyariKurali.test.ts` korur).
 *
 * Neden: React Native Android'de `cancelable` varsayılanı `false` — geri tuşu ve
 * kutunun dışına dokunuş kutuyu kapatmıyor, kullanıcı düğmeye zorlanıyor (Android
 * son kontrol N10/H5, 2026-10-08). Uygulamadaki 19 kutunun hepsi ya hiçbir şey
 * yapmayan bir "Vazgeç"li onay ya da tek düğmeli bilgi kutusu: kapatmak "Vazgeç"
 * / "Tamam" ile aynı sonucu veriyor, yani geri tuşuyla kapanması güvenli. "Sürüş
 * güvenliği" de öyle: kapatmak navigasyonu BAŞLATMAZ.
 *
 * iOS `cancelable`'ı yok sayar (orada geri tuşu yok); davranış aynı.
 *
 * Kapatınca düğmelerin `onPress`'i ÇAĞRILMAZ (RN yalnız `onDismiss`'i çağırır).
 * Yeni bir kutuda "kapatma = Vazgeç" geçerli değilse (kapanınca bir şey yapılması
 * gerekiyorsa) `onDismiss` ver ya da bu yardımcıyı kullanma, nedenini yaz.
 */
export function uyariGoster(
  baslik: string,
  mesaj?: string,
  dugmeler?: AlertButton[],
  onDismiss?: () => void,
): void {
  Alert.alert(baslik, mesaj, dugmeler, { cancelable: true, onDismiss });
}
