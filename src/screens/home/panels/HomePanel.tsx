import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { CircleButton, SearchBar } from '@/components';
import { useAuth } from '@/hooks';
import { useSheet } from '@/screens/home/SheetContext';
import { colors, spacing, type as typeScale } from '@/theme';

/** Görünen addan iki baş harf ("Selim Şen" → "SŞ"); yoksa e-postanın ilk harfi. */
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
 * Arama satırı: kutu + profil dairesi (Apple Haritalar küçük kapsülü). Kutu
 * burada yazılamaz; dokununca arama paneli açılır ve büyük basamakta odaklanır.
 */
export function HomeSearchRow() {
  const navigation = useNavigation();
  const { dispatch } = useSheet();
  const { isGuest, user, profile } = useAuth();
  const harfler = isGuest ? '' : basHarfler(profile?.displayName ?? user?.displayName, user?.email);

  return (
    <View style={styles.aramaSatiri}>
      <SearchBar
        readOnly
        value=""
        onChangeText={() => undefined}
        placeholder="İstasyon veya yer ara"
        accessibilityLabel="İstasyon veya yer ara"
        onFocus={() => dispatch({ type: 'push', panel: { kind: 'search', mode: 'explore' } })}
        style={styles.arama}
      />
      <CircleButton
        icon={harfler ? undefined : 'person'}
        accessibilityLabel={isGuest ? 'Misafir hesabı ve ayarlar' : 'Hesap ve ayarlar'}
        onPress={() => navigation.navigate('Account')}
        iconColor={colors.inkSoft}
      >
        {harfler ? (
          <View style={styles.avatar}>
            <Text style={styles.avatarMetni}>{harfler}</Text>
          </View>
        ) : undefined}
      </CircleButton>
    </View>
  );
}

/** `home` paneli. B3: yalnız arama satırı — bölümler B4'te. */
export default function HomePanel() {
  return (
    <View style={styles.kap}>
      <HomeSearchRow />
    </View>
  );
}

const styles = StyleSheet.create({
  kap: {},
  aramaSatiri: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  arama: { flex: 1 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarMetni: { ...typeScale.headline, color: colors.onInk },
});
