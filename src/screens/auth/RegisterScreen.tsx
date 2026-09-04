import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import AuthLayout from '@/screens/auth/AuthLayout';
import { Button, Input } from '@/components';
import { useAuth } from '@/gecici/GeciciAuthProvider';
import { AuthError } from '@/gecici/sozlesme';
import { colors, spacing, type as typeScale } from '@/theme';

/** Firebase'in alt sınırı 6; kullanıcıya da bu söyleniyor. */
const MIN_SIFRE = 6;

export default function RegisterScreen() {
  const navigation = useNavigation();
  const { signUp } = useAuth();

  const [ad, setAd] = useState('');
  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  const [alanHatalari, setAlanHatalari] = useState<Record<string, string>>({});
  const [hata, setHata] = useState<string | null>(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const dogrula = () => {
    const h: Record<string, string> = {};
    if (!ad.trim()) h.ad = 'Adını yaz.';
    if (!email.trim()) h.email = 'E-posta gerekli.';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) h.email = 'Geçerli bir e-posta yaz.';
    if (sifre.length < MIN_SIFRE) h.sifre = `Şifre en az ${MIN_SIFRE} karakter olmalı.`;
    setAlanHatalari(h);
    return Object.keys(h).length === 0;
  };

  const gonder = async () => {
    setHata(null);
    if (!dogrula()) return;
    setGonderiliyor(true);
    try {
      await signUp(email, sifre, ad);
    } catch (e) {
      setHata(e instanceof AuthError ? e.mesaj : 'Hesap oluşturulamadı. Tekrar dene.');
    } finally {
      setGonderiliyor(false);
    }
  };

  return (
    <AuthLayout
      title="Hesap oluştur"
      intro="Aracını bir kez tanımla; istasyon önerileri ona göre gelsin."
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
        editable={!gonderiliyor}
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
        editable={!gonderiliyor}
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
        editable={!gonderiliyor}
        onSubmitEditing={gonder}
        returnKeyType="go"
      />
      {hata ? <Text style={styles.hata}>{hata}</Text> : null}
      <Button label="Hesap oluştur" size="lg" block loading={gonderiliyor} onPress={gonder} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  hata: { ...typeScale.small, color: colors.danger },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
