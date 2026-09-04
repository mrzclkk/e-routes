import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import AuthLayout from '@/screens/auth/AuthLayout';
import { Button, Input } from '@/components';
import { useAuth } from '@/gecici/GeciciAuthProvider';
import { AuthError } from '@/gecici/sozlesme';
import { colors, spacing, type as typeScale } from '@/theme';

export default function LoginScreen() {
  const navigation = useNavigation();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  const [hata, setHata] = useState<string | null>(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const gonder = async () => {
    setHata(null);
    if (!email.trim() || !sifre) {
      setHata('E-posta ve şifre gerekli.');
      return;
    }
    setGonderiliyor(true);
    try {
      await signIn(email, sifre);
      // Başarılıysa yönlendirme yapmıyoruz: oturum açılınca RootNavigator
      // kendisi uygulama ekranlarına geçiyor.
    } catch (e) {
      setHata(
        e instanceof AuthError ? e.mesaj : 'Giriş yapılamadı. İnternet bağlantını kontrol et.',
      );
    } finally {
      setGonderiliyor(false);
    }
  };

  return (
    <AuthLayout
      title="Giriş yap"
      intro="Araç profilin ve kayıtlı tercihlerin hesabına bağlı."
      footer={
        <View style={styles.footerRow}>
          <Text style={typeScale.small}>Hesabın yok mu?</Text>
          <Button
            label="Hesap oluştur"
            variant="quiet"
            onPress={() => navigation.navigate('Register')}
          />
        </View>
      }
    >
      <Input
        label="E-posta"
        value={email}
        onChangeText={setEmail}
        placeholder="ornek@eposta.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        editable={!gonderiliyor}
      />
      <Input
        label="Şifre"
        value={sifre}
        onChangeText={setSifre}
        placeholder="••••••"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        editable={!gonderiliyor}
        onSubmitEditing={gonder}
        returnKeyType="go"
      />
      {hata ? <Text style={styles.hata}>{hata}</Text> : null}
      <Button label="Giriş yap" size="lg" block loading={gonderiliyor} onPress={gonder} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  hata: { ...typeScale.small, color: colors.danger },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
