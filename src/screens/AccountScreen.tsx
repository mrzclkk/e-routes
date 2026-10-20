import { ScrollView, Text, View } from 'react-native';
import { uyariGoster } from '@/utils/uyari';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CircleButton,
  GIZLILIK_URL,
  GOOGLE_GIZLILIK_URL,
  GOOGLE_MAPS_SARTLARI_URL,
  IconCircle,
  KOSULLAR_URL,
  KVKK_URL,
  ListRow,
  ListSection,
  destekEpostasiAc,
  yasalMetniAc,
} from '@/components';
import { useAuth, useVehicles } from '@/hooks';
import { misafirdenCikOnayi } from '@/utils/guestExit';
import { spacing } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';

/** Görünen addan iki baş harf; yoksa e-postanın ilk harfi. */
function basHarfler(ad: string | null | undefined, eposta: string | null | undefined): string {
  const parcalar = (ad ?? '').trim().split(/\s+/).filter(Boolean);
  if (parcalar.length > 0) {
    return parcalar
      .slice(0, 2)
      .map((p) => p.charAt(0).toLocaleUpperCase('tr'))
      .join('');
  }
  return (eposta ?? '').charAt(0).toLocaleUpperCase('tr');
}

/**
 * Hesap sayfası (V2, spec "Modal sayfalar → Account") — avatar/misafir
 * başlığı, Araçlarım/Tercihler/Hesap Ayarları, Destek/Yasal, Çıkış yap /
 * misafir hesabını sil. Apple Haritalar'ın profil dairesinden açılan sayfası.
 */
export default function AccountScreen() {
  const styles = useStyles();
  const { type: typeScale } = useTheme();
  const navigation = useNavigation();
  const { isGuest, user, profile, busy, signOut } = useAuth();
  const { vehicles } = useVehicles();

  const harfler = isGuest ? '' : basHarfler(profile?.displayName ?? user?.displayName, user?.email);
  const ad = isGuest ? 'Misafir' : (profile?.displayName ?? user?.displayName ?? 'Kullanıcı');

  /**
   * `busy` iki işlem arasında paylaşılıyor (`useAuth`). Hesap silme sürerken
   * çıkış yap'a basılırsa `signOut` `auth/no-current-user` ile patlıyordu —
   * Mirza'nın notu (kararlar.md → A6). Ayarlar'daki aynı korumanın buradaki
   * karşılığı.
   */
  const cikisYap = () => {
    if (busy) return;
    uyariGoster('Çıkış yap', 'Hesabından çıkmak istediğine emin misin?', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Çıkış yap', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  const misafirSil = () => {
    if (busy) return;
    misafirdenCikOnayi(signOut);
  };

  return (
    <SafeAreaView style={styles.dolu} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.icerik}>
        <View style={styles.ustBaslik}>
          <CircleButton
            accessibilityLabel="Kapat"
            icon="close"
            onPress={() => navigation.goBack()}
            style={styles.kapatTusu}
          />
          <View style={styles.avatar}>
            {harfler ? (
              <Text style={styles.avatarMetni} maxFontSizeMultiplier={1.2}>
                {harfler}
              </Text>
            ) : (
              <IconCircle icon="personFill" tone="neutral" size={72} />
            )}
          </View>
          <Text style={typeScale.title2}>{ad}</Text>
          {isGuest ? (
            // Başlık içeriği ortalıyor (`alignItems: 'center'`); satırın metni
            // `flex: 1` olduğu için sarmalanmazsa genişliği sıfıra iniyor ve
            // "Giriş yap…" hiç görünmüyordu (fark listesi N9, emülatörde 84 px).
            <View style={styles.misafirGirisi}>
              <ListRow
                title="Giriş yap veya hesap oluştur"
                tint
                chevron
                onPress={misafirSil}
                first
              />
            </View>
          ) : (
            <Text style={typeScale.subheadline}>{user?.email}</Text>
          )}
        </View>

        <ListSection>
          {!isGuest ? (
            <ListRow
              first
              leading={<IconCircle icon="car" tone="brand" />}
              title="Araçlarım"
              value={vehicles.length > 0 ? String(vehicles.length) : undefined}
              chevron
              onPress={() => navigation.navigate('Vehicles')}
            />
          ) : null}
          <ListRow
            first={isGuest}
            leading={<IconCircle icon="slider" tone="neutral" />}
            title="Tercihler"
            chevron
            onPress={() => navigation.navigate('Preferences')}
          />
          {!isGuest ? (
            <ListRow
              leading={<IconCircle icon="gear" tone="neutral" />}
              title="Hesap Ayarları"
              chevron
              onPress={() => navigation.navigate('Settings')}
            />
          ) : null}
        </ListSection>

        <ListSection>
          <ListRow
            first
            leading={<IconCircle icon="envelope" tone="neutral" />}
            title="Destek"
            onPress={() => void destekEpostasiAc()}
          />
          <ListRow
            leading={<IconCircle icon="shield" tone="neutral" />}
            title="KVKK Aydınlatma Metni"
            onPress={() => void yasalMetniAc(KVKK_URL)}
          />
          <ListRow
            leading={<IconCircle icon="doc" tone="neutral" />}
            title="Gizlilik Sözleşmesi"
            onPress={() => void yasalMetniAc(GIZLILIK_URL)}
          />
          <ListRow
            leading={<IconCircle icon="doc" tone="neutral" />}
            title="Kullanım Koşulları"
            onPress={() => void yasalMetniAc(KOSULLAR_URL)}
          />
          <ListRow
            leading={<IconCircle icon="globe" tone="neutral" />}
            title="Google Maps Şartları"
            onPress={() => void yasalMetniAc(GOOGLE_MAPS_SARTLARI_URL)}
          />
          <ListRow
            leading={<IconCircle icon="globe" tone="neutral" />}
            title="Google Gizlilik Politikası"
            onPress={() => void yasalMetniAc(GOOGLE_GIZLILIK_URL)}
          />
        </ListSection>

        <ListSection>
          {isGuest ? (
            <ListRow first title="Misafir hesabını sil" destructive onPress={misafirSil} />
          ) : (
            <ListRow first title="Çıkış yap" destructive onPress={cikisYap} />
          )}
        </ListSection>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((c, t) => ({
  dolu: { flex: 1, backgroundColor: c.groupedBackground },
  icerik: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  ustBaslik: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
  kapatTusu: { alignSelf: 'flex-end', position: 'absolute', top: 0, right: 0 },
  misafirGirisi: { alignSelf: 'stretch' },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: c.brandFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarMetni: { ...t.title2, color: c.onInk },
}));
