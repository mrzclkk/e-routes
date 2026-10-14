import { Linking, Text } from 'react-native';
import { uyariGoster } from '@/utils/uyari';
import { makeStyles } from '@/theme/useTheme';

/**
 * Yasal metinlerin herkese açık adresleri. App Store Connect'teki "Privacy
 * Policy URL" alanına da `GIZLILIK_URL` girilir — ikisi aynı kalmalı.
 */
export const KVKK_URL = 'https://eroute.tr/kvkk';
export const GIZLILIK_URL = 'https://eroute.tr/gizlilik-sozlesmesi';
/** Topluluk kuralları (UGC sıfır tolerans) + Google Maps şartları atfı burada. */
export const KOSULLAR_URL = 'https://eroute.tr/kullanim-kosullari';
/**
 * Google Maps Platform Hizmet Şartları §3.2.2(a): Google Maps kullanan
 * uygulama, kullanıcıya bu iki metne tabi olduğunu bildirmek zorunda.
 */
export const GOOGLE_MAPS_SARTLARI_URL = 'https://maps.google.com/help/terms_maps/';
export const GOOGLE_GIZLILIK_URL = 'https://policies.google.com/privacy';

/**
 * Tarayıcıda açar. `expo-web-browser` (uygulama içi Safari) yerine
 * `Linking`: yeni native modül derleme gerektirirdi; mevcut debug build'ler
 * onsuz çökerdi.
 */
export async function yasalMetniAc(url: string) {
  try {
    await Linking.openURL(url);
  } catch {
    uyariGoster('Bağlantı açılamadı', `Metne tarayıcından ulaşabilirsin: ${url}`);
  }
}

/**
 * Cümlenin içinde alt çizgili, dokunulabilir yasal metin bağlantısı. Renk ve
 * boyutu çevreleyen `Text`'ten alır; alt çizgi bağlantıyı belli ediyor (marka
 * yeşili küçük metinde yeterli kontrast vermiyor). Giriş ve kayıt ekranları kullanıyor.
 */
export function YasalBaglanti({ etiket, url }: { etiket: string; url: string }) {
  const styles = useStyles();
  return (
    <Text
      accessibilityRole="link"
      onPress={() => void yasalMetniAc(url)}
      style={styles.yasalBaglanti}
    >
      {etiket}
    </Text>
  );
}

const useStyles = makeStyles((c) => ({
  yasalBaglanti: { color: c.ink, textDecorationLine: 'underline' },
}));
