import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import { uyariGoster } from '@/utils/uyari';
import AuthLayout from '@/screens/auth/AuthLayout';
import {
  Button,
  destekEpostasiAc,
  GIZLILIK_URL,
  KOSULLAR_URL,
  KVKK_URL,
  ListSection,
  PressableScale,
  yasalMetniAc,
} from '@/components';
import ListInputRow from '@/components/ListInputRow';
import { useAuth } from '@/hooks';
import { colors, HIT_SLOP_MIN, spacing, type as typeScale } from '@/theme';

/** Cümlenin içinde alt çizgili, dokunulabilir yasal metin bağlantısı. */
function YasalBaglanti({ etiket, url }: { etiket: string; url: string }) {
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
      footer={
        // Apple 5.1.1(i): gizlilik politikası uygulama içinden kolay erişilebilir
        // olmalı; bu ekran hem giriş hem misafir girişinin kapısı. KVKK aydınlatması
        // bilgilendirme (rıza değil): "işlenir" deniyor, onay istenmiyor.
        <View style={styles.altBilgi}>
          <Text style={styles.yasalNot}>
            Devam ederek <YasalBaglanti etiket="Kullanım Koşulları" url={KOSULLAR_URL} />
            &apos;nı ve <YasalBaglanti etiket="Gizlilik Sözleşmesi" url={GIZLILIK_URL} />
            &apos;ni kabul etmiş olursun; verilerin{' '}
            <YasalBaglanti etiket="KVKK Aydınlatma Metni" url={KVKK_URL} />
            &apos;ne göre işlenir.
          </Text>
          <Text
            accessibilityRole="link"
            onPress={() => void destekEpostasiAc()}
            style={styles.destekBaglantisi}
          >
            Destekle iletişime geç
          </Text>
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

      <Button
        label="Giriş yap"
        size="lg"
        block
        loading={busy && islem === 'giris'}
        disabled={busy}
        onPress={gonder}
      />

      {/* İki yan eylem tek satırda, düğmenin hemen altında: "Hesap oluştur" eskiden
          ekranın en altındaydı (kullanıcı bildirdi). Bağlantı rengi metin — hap
          değil (Apple giriş formu). */}
      <View style={styles.baglantiSatiri}>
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
        <PressableScale
          feedback="icon"
          haptic={false}
          accessibilityRole="button"
          disabled={busy}
          onPress={() => navigation.navigate('Register')}
          style={styles.baglanti}
        >
          <Text style={[styles.baglantiMetni, styles.baglantiVurgu]}>Hesap oluştur</Text>
        </PressableScale>
      </View>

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
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  hata: { ...typeScale.footnote, color: colors.danger, paddingHorizontal: spacing.lg },
  baglantiSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  baglanti: { minHeight: HIT_SLOP_MIN, justifyContent: 'center' },
  baglantiMetni: { ...typeScale.body, color: colors.brand },
  baglantiVurgu: { fontWeight: '600' },
  altBilgi: { gap: spacing.xs, alignItems: 'center' },
  yasalNot: { ...typeScale.footnote, textAlign: 'center' },
  // Alt çizgi bağlantıyı belli ediyor (marka yeşili küçük metinde yeterli kontrast vermiyor).
  yasalBaglanti: { color: colors.ink, textDecorationLine: 'underline' },
  destekBaglantisi: {
    ...typeScale.caption,
    color: colors.ink,
    textDecorationLine: 'underline',
    paddingVertical: spacing.xs,
  },
});
