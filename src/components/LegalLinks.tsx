import { Linking, StyleSheet, Text, View } from 'react-native';
import { uyariGoster } from '@/utils/uyari';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import PressableScale from '@/components/PressableScale';
import { colors, HIT_SLOP_MIN, spacing, type as typeScale } from '@/theme';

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

type Baglanti = { label: string; url: string };

const TEMEL: Baglanti[] = [
  { label: 'KVKK Aydınlatma Metni', url: KVKK_URL },
  { label: 'Gizlilik Sözleşmesi', url: GIZLILIK_URL },
  { label: 'Kullanım Koşulları', url: KOSULLAR_URL },
];

const GOOGLE: Baglanti[] = [
  { label: 'Google Haritalar Ek Hizmet Şartları', url: GOOGLE_MAPS_SARTLARI_URL },
  { label: 'Google Gizlilik Politikası', url: GOOGLE_GIZLILIK_URL },
];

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

type Props = {
  /**
   * `compact`: giriş/kayıt formunun altındaki yan yana küçük bağlantılar.
   * Varsayılan: Ayarlar/Profil kartındaki tam satırlar.
   */
  compact?: boolean;
  /** Google Maps şartları ve Google gizlilik politikası da listelensin mi. */
  google?: boolean;
};

/** KVKK aydınlatma metni + gizlilik sözleşmesi (ve istenirse Google) bağlantıları. */
export default function LegalLinks({ compact = false, google = false }: Props) {
  const baglantilar = google ? [...TEMEL, ...GOOGLE] : TEMEL;

  if (compact) {
    return (
      <View style={styles.kompakt}>
        {baglantilar.map((b) => (
          <Text
            key={b.url}
            accessibilityRole="link"
            onPress={() => void yasalMetniAc(b.url)}
            suppressHighlighting={false}
            style={styles.kompaktMetin}
          >
            {b.label}
          </Text>
        ))}
      </View>
    );
  }

  return (
    <View>
      {baglantilar.map((b, i) => (
        <PressableScale
          key={b.url}
          feedback="row"
          haptic={false}
          accessibilityRole="link"
          accessibilityHint="Tarayıcıda açılır"
          onPress={() => void yasalMetniAc(b.url)}
          style={[styles.satir, i > 0 && styles.ayracli]}
        >
          <Text style={[typeScale.body, styles.satirMetin]}>{b.label}</Text>
          <MaterialCommunityIcons name="open-in-new" size={18} color={colors.inkSoft} />
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  yasalBaglanti: { color: colors.ink, textDecorationLine: 'underline' },
  kompakt: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: spacing.lg,
    rowGap: spacing.xs,
  },
  // Marka yeşili açık zeminde küçük metin için yeterli kontrast vermiyor;
  // bağlantıyı alt çizgi belli ediyor.
  kompaktMetin: {
    ...typeScale.caption,
    color: colors.ink,
    textDecorationLine: 'underline',
    paddingVertical: spacing.xs,
  },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: HIT_SLOP_MIN,
  },
  ayracli: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.separator },
  satirMetin: { flexShrink: 1 },
});
