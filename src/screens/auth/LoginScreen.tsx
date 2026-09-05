import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import AuthLayout from '@/screens/auth/AuthLayout';
import { Button, Input } from '@/components';
import { useAuth } from '@/hooks';
import { colors, spacing, type as typeScale } from '@/theme';

export default function LoginScreen() {
  const navigation = useNavigation();
  const { signIn, signInAsGuest, error, busy, clearError } = useAuth();

  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  // İki ayrı hata kaynağı var: formun kendi kontrolü (boş alan) ve hook'tan
  // gelen Firebase hatası. Ekranda tek yer gösteriyoruz; yerel olan önce
  // geliyor, çünkü kullanıcı daha isteği göndermeden görmeli.
  const [yerelHata, setYerelHata] = useState<string | null>(null);
  const hata = yerelHata ?? error;

  const gonder = async () => {
    setYerelHata(null);
    clearError();
    if (!email.trim() || !sifre) {
      setYerelHata('E-posta ve şifre gerekli.');
      return;
    }
    // Hook hata fırlatmıyor: başarısızsa `false` dönüyor ve mesajı `error`
    // alanına koyuyor. Başarılıysa yönlendirme de yapmıyoruz — oturum
    // açılınca RootNavigator kendisi uygulama ekranlarına geçiyor.
    await signIn(email, sifre);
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
        editable={!busy}
      />
      <Input
        label="Şifre"
        value={sifre}
        onChangeText={setSifre}
        placeholder="••••••"
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        editable={!busy}
        onSubmitEditing={gonder}
        returnKeyType="go"
      />
      {hata ? <Text style={styles.hata}>{hata}</Text> : null}
      <Button label="Giriş yap" size="lg" block loading={busy} onPress={gonder} />

      {/* Misafir girişi hesapsız kullanım DEĞİL: Firebase'in anonim
          oturumuyla gerçek bir uid alınıyor, çünkü veri katmanının tamamı
          "her isteğin bir uid'si var" varsayımına dayanıyor. Misafire
          yalnızca harita açılıyor. */}
      <Button
        label="Misafir olarak devam et"
        variant="quiet"
        block
        disabled={busy}
        onPress={signInAsGuest}
      />
      <Text style={styles.misafirNot}>
        Misafirken yalnızca haritayı görebilirsin. Araç profili ve kayıtlı tercihler hesap
        gerektiriyor.
      </Text>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  hata: { ...typeScale.small, color: colors.danger },
  misafirNot: { ...typeScale.caption, textAlign: 'center', marginTop: -spacing.sm },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
