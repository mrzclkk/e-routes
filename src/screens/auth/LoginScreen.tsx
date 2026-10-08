import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import { uyariGoster } from '@/utils/uyari';
import AuthLayout from '@/screens/auth/AuthLayout';
import { Button, LegalLinks, ListSection, PressableScale, SupportEmailButton } from '@/components';
import ListInputRow from '@/components/ListInputRow';
import { useAuth } from '@/hooks';
import { colors, HIT_SLOP_MIN, spacing, type as typeScale } from '@/theme';

export default function LoginScreen() {
  const navigation = useNavigation();
  const { signIn, signInAsGuest, sendPasswordReset, error, busy, clearError } = useAuth();

  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  // İki ayrı hata kaynağı var: formun kendi kontrolü (boş alan) ve hook'tan
  // gelen Firebase hatası. Ekranda tek yer gösteriyoruz; yerel olan önce
  // geliyor, çünkü kullanıcı daha isteği göndermeden görmeli.
  const [yerelHata, setYerelHata] = useState<string | null>(null);
  const [islem, setIslem] = useState<'giris' | 'sifre' | 'misafir' | null>(null);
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
    setIslem('giris');
    await signIn(email, sifre);
    setIslem(null);
  };

  const sifremiUnuttum = async () => {
    setYerelHata(null);
    clearError();
    const adres = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(adres)) {
      setYerelHata('Şifreni sıfırlamak için geçerli e-posta adresini yaz.');
      return;
    }
    setIslem('sifre');
    const ok = await sendPasswordReset(adres);
    setIslem(null);
    if (ok) {
      uyariGoster(
        'E-postanı kontrol et',
        'Bu adres kayıtlıysa şifre sıfırlama bağlantısı gönderildi.',
      );
    }
  };

  const misafirGirisi = async () => {
    setIslem('misafir');
    await signInAsGuest();
    setIslem(null);
  };

  return (
    <AuthLayout
      title="Giriş yap"
      intro="Araç profilin ve kayıtlı tercihlerin hesabına bağlı."
      footer={
        <View style={styles.footerRow}>
          <Text style={typeScale.subheadline}>Hesabın yok mu?</Text>
          <Button
            label="Hesap oluştur"
            variant="quiet"
            onPress={() => navigation.navigate('Register')}
          />
        </View>
      }
    >
      <ListSection>
        <ListInputRow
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
        <ListInputRow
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
      </ListSection>
      {hata ? <Text style={styles.hata}>{hata}</Text> : null}

      {/* Bağlantı rengi metin — hap değil (Apple giriş formu). */}
      <PressableScale
        feedback="icon"
        haptic={false}
        accessibilityRole="button"
        disabled={busy}
        onPress={() => void sifremiUnuttum()}
        style={styles.baglanti}
      >
        <Text style={styles.baglantiMetni}>
          {busy && islem === 'sifre' ? 'Gönderiliyor…' : 'Şifremi unuttum'}
        </Text>
      </PressableScale>

      <Button
        label="Giriş yap"
        size="lg"
        block
        loading={busy && islem === 'giris'}
        disabled={busy}
        onPress={gonder}
      />

      {/* Misafir girişi hesapsız kullanım DEĞİL: Firebase'in anonim
          oturumuyla gerçek bir uid alınıyor, çünkü veri katmanının tamamı
          "her isteğin bir uid'si var" varsayımına dayanıyor. Misafire
          çekirdek harita, istasyon ve rota özellikleri açılıyor. */}
      <Button
        label="Misafir olarak devam et"
        variant="quiet"
        block
        disabled={busy}
        loading={busy && islem === 'misafir'}
        onPress={() => void misafirGirisi()}
      />
      <Text style={styles.misafirNot}>
        Harita, istasyonlar ve rota hesabı misafir olarak kullanılabilir. Araç profili, puanlar ve
        kayıtlı tercihler hesap gerektirir.
      </Text>
      <SupportEmailButton block disabled={busy} />

      {/* Apple 5.1.1(i): gizlilik politikası uygulama içinden kolay
          erişilebilir olmalı. Bu ekran hem giriş hem misafir girişinin
          kapısı; bildirim ikisini de kapsıyor. KVKK aydınlatması bir onay
          değil bilgilendirme — bu yüzden "işlenir" deniyor, rıza istenmiyor. */}
      <View style={styles.yasal}>
        <Text style={styles.yasalNot}>
          Devam ederek Kullanım Koşulları&apos;nı ve Gizlilik Sözleşmesi&apos;ni kabul etmiş
          olursun. Kişisel verilerin KVKK Aydınlatma Metni&apos;nde anlatıldığı şekilde işlenir.
        </Text>
        <LegalLinks compact />
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  hata: { ...typeScale.footnote, color: colors.danger, paddingHorizontal: spacing.lg },
  baglanti: { alignSelf: 'center', minHeight: HIT_SLOP_MIN, justifyContent: 'center' },
  baglantiMetni: { ...typeScale.body, color: colors.brand },
  misafirNot: { ...typeScale.footnote, textAlign: 'center', marginTop: -spacing.xs },
  footerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  yasal: { gap: spacing.xs },
  yasalNot: { ...typeScale.footnote, textAlign: 'center' },
});
