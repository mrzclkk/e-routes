import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import AuthLayout from '@/screens/auth/AuthLayout';
import { Button, Input } from '@/components';
import { useAuth } from '@/hooks';
import { colors, spacing, type as typeScale } from '@/theme';
import { validateDisplayName } from '@/types';

/** Firebase'in alt sınırı 6; kullanıcıya da bu söyleniyor. */
const MIN_SIFRE = 6;

export default function RegisterScreen() {
  const navigation = useNavigation();
  const { signUp, error, busy, clearError } = useAuth();

  const [ad, setAd] = useState('');
  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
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
          <Text style={typeScale.small}>Zaten hesabın var mı?</Text>
          <Button label="Giriş yap" variant="quiet" onPress={() => navigation.navigate('Login')} />
        </View>
      }
    >
      <Input
        label="Ad"
        value={ad}
        onChangeText={setAd}
        placeholder="Selim"
        autoComplete="name"
        textContentType="name"
        error={alanHatalari.ad}
        editable={!busy}
      />
      <Input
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
      <Input
        label="Şifre"
        value={sifre}
        onChangeText={setSifre}
        placeholder="••••••"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        hint={`En az ${MIN_SIFRE} karakter.`}
        error={alanHatalari.sifre}
        editable={!busy}
        onSubmitEditing={gonder}
        returnKeyType="go"
      />
      {hata ? <Text style={styles.hata}>{hata}</Text> : null}
      <Button label="Hesap oluştur" size="lg" block loading={busy} onPress={gonder} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  hata: { ...typeScale.small, color: colors.danger },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
