import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AuthLayout from '@/screens/auth/AuthLayout';
import { Button, LegalLinks, ListSection, PressableScale } from '@/components';
import ListInputRow from '@/components/ListInputRow';
import { useAuth } from '@/hooks';
import { colors, HIT_SLOP_MIN, spacing, type as typeScale } from '@/theme';
import { validateDisplayName } from '@/types';

/** Firebase'in alt sınırı 6; kullanıcıya da bu söyleniyor. */
const MIN_SIFRE = 6;

export default function RegisterScreen() {
  const navigation = useNavigation();
  const { signUp, error, busy, clearError } = useAuth();

  const [ad, setAd] = useState('');
  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  const [kabul, setKabul] = useState(false);
  const [alanHatalari, setAlanHatalari] = useState<Record<string, string>>({});
  // Alan bazlı hatalar yukarıda; bu ise formun tamamına ait tek mesaj.
  // Firebase'den geleni hook `error` alanına koyuyor.
  const hata = error;

  const dogrula = () => {
    const h: Record<string, string> = {};
    const adHatasi = validateDisplayName(ad);
    if (adHatasi) h.ad = adHatasi;
    if (!email.trim()) h.email = 'E-posta gerekli.';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) h.email = 'Geçerli bir e-posta yaz.';
    if (sifre.length < MIN_SIFRE) h.sifre = `Şifre en az ${MIN_SIFRE} karakter olmalı.`;
    if (!kabul) h.kabul = 'Hesap oluşturmak için sözleşmeyi kabul etmelisin.';
    setAlanHatalari(h);
    return Object.keys(h).length === 0;
  };

  const gonder = async () => {
    clearError();
    if (!dogrula()) return;
    // Başarılıysa RootNavigator oturumu görüp uygulama ekranlarına geçiyor;
    // başarısızsa mesaj `error` alanına düşüyor.
    await signUp(email, sifre, ad);
  };

  return (
    <AuthLayout
      title="Hesap oluştur"
      intro="Aracını bir kez tanımla; istasyon önerileri ona göre gelsin."
      onBack={() => navigation.goBack()}
      footer={
        <View style={styles.footerRow}>
          <Text style={typeScale.subheadline}>Zaten hesabın var mı?</Text>
          <Button label="Giriş yap" variant="quiet" onPress={() => navigation.navigate('Login')} />
        </View>
      }
    >
      <ListSection footer={`Şifre en az ${MIN_SIFRE} karakter.`}>
        <ListInputRow
          label="Ad"
          value={ad}
          onChangeText={setAd}
          placeholder="Selim"
          autoComplete="name"
          textContentType="name"
          error={alanHatalari.ad}
          editable={!busy}
        />
        <ListInputRow
          label="E-posta"
          value={email}
          onChangeText={setEmail}
          placeholder="ornek@eposta.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          error={alanHatalari.email}
          editable={!busy}
        />
        <ListInputRow
          label="Şifre"
          value={sifre}
          onChangeText={setSifre}
          placeholder="••••••"
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          error={alanHatalari.sifre}
          editable={!busy}
          onSubmitEditing={gonder}
          returnKeyType="go"
        />
      </ListSection>

      {/* Hesaplı kullanıcı yorum yazabiliyor (kullanıcı içeriği). App Review
          UGC uygulamalarında kullanıcının, uygunsuz içeriğe sıfır tolerans
          içeren koşulları KABUL etmesini istiyor — bu yüzden burada pasif
          bildirim değil, işaretlenmesi zorunlu kutu var. KVKK aydınlatması ise
          rızaya bağlanmıyor (KVKK: aydınlatma ≠ açık rıza); yalnız bilgi. */}
      <View style={styles.kabulBlok}>
        <PressableScale
          feedback="toggle"
          accessibilityRole="checkbox"
          accessibilityState={{ checked: kabul }}
          disabled={busy}
          onPress={() => {
            setKabul((k) => !k);
            setAlanHatalari(({ kabul: _eski, ...kalan }) => kalan);
          }}
          style={styles.kabulSatir}
        >
          {/* Onay kutusu glifi `Icon` sözlüğünde yok; MCI doğrudan (ManeuverBanner gibi). */}
          <MaterialCommunityIcons
            name={kabul ? 'checkbox-marked' : 'checkbox-blank-outline'}
            size={24}
            color={kabul ? colors.brand : colors.inkSoft}
          />
          <Text style={styles.kabulMetin}>
            Kullanım Koşulları&apos;nı ve Gizlilik Sözleşmesi&apos;ni okudum, kabul ediyorum.
            Uygunsuz, saldırgan veya yanıltıcı içerik paylaşmayacağımı; bu tür içeriklerin
            kaldırılacağını ve hesabımın kapatılabileceğini biliyorum.
          </Text>
        </PressableScale>
        {alanHatalari.kabul ? <Text style={styles.hata}>{alanHatalari.kabul}</Text> : null}
        <Text style={styles.kvkkNot}>
          Kişisel verilerin KVKK Aydınlatma Metni&apos;nde anlatıldığı şekilde işlenir.
        </Text>
        <LegalLinks compact />
      </View>

      {hata ? <Text style={styles.hata}>{hata}</Text> : null}
      <Button label="Hesap oluştur" size="lg" block loading={busy} onPress={gonder} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  hata: { ...typeScale.footnote, color: colors.danger, paddingHorizontal: spacing.lg },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  kabulBlok: { gap: spacing.sm, paddingHorizontal: spacing.xs },
  kabulSatir: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    minHeight: HIT_SLOP_MIN,
  },
  kabulMetin: { ...typeScale.subheadline, color: colors.ink, flex: 1 },
  kvkkNot: { ...typeScale.footnote },
});
