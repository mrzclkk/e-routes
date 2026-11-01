import { useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { alanHatasiniKaldir } from '@/utils/formHatalari';
import AuthLayout from '@/screens/auth/AuthLayout';
import {
  Button,
  GIZLILIK_URL,
  KOSULLAR_URL,
  KVKK_URL,
  ListSection,
  PressableScale,
  YasalBaglanti,
} from '@/components';
import ListInputRow from '@/components/ListInputRow';
import { useAuth } from '@/hooks';
import { HIT_SLOP_MIN, spacing } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';
import { validateDisplayName } from '@/types';

/** Firebase'in alt sınırı 6; kullanıcıya da bu söyleniyor. */
const MIN_SIFRE = 6;

export default function RegisterScreen() {
  const styles = useStyles();
  const { colors, type: typeScale } = useTheme();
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

  // `error` depoda (global) duruyor, bu ekrana ait değil: ekrandan çıkarken
  // silmezsek giriş ekranındaki "E-posta veya şifre hatalı." gibi bir mesaj
  // buraya, buradaki de oraya taşınıyor. `blur` yığında üstte başka ekran
  // açılınca, temizleme de ekran kapanınca (geri hareketi dahil) çalışıyor.
  useEffect(() => {
    const ayril = navigation.addListener('blur', clearError);
    return () => {
      ayril();
      clearError();
    };
  }, [navigation, clearError]);

  // Kullanıcı bir alanı düzenlemeye başlayınca o alanın hatası da, formun
  // genel (Firebase) hatası da gitsin; yoksa düzelttiği hâlde "Geçerli bir
  // e-posta yaz." bir sonraki "Hesap oluştur"a kadar kalıyordu.
  const alanDegisti = (alan: string) => {
    setAlanHatalari((h) => alanHatasiniKaldir(h, alan));
    if (hata) clearError();
  };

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
      onBack={() => navigation.goBack()}
      footer={
        <Text style={styles.kvkkNot}>
          Verilerin <YasalBaglanti etiket="KVKK Aydınlatma Metni" url={KVKK_URL} />
          &apos;ne göre işlenir.
        </Text>
      }
    >
      <ListSection>
        <ListInputRow
          label="Ad Soyad"
          value={ad}
          onChangeText={(metin) => {
            setAd(metin);
            alanDegisti('ad');
          }}
          placeholder="Adın ve soyadın"
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          error={alanHatalari.ad}
          editable={!busy}
        />
        <ListInputRow
          label="E-posta"
          value={email}
          onChangeText={(metin) => {
            setEmail(metin);
            alanDegisti('email');
          }}
          placeholder="E-posta adresin"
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
          onChangeText={(metin) => {
            setSifre(metin);
            alanDegisti('sifre');
          }}
          placeholder={`En az ${MIN_SIFRE} karakter`}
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
          içeren koşulları KABUL etmesini istiyor — bu yüzden pasif bildirim
          değil, kullanıcının işaretlemesi zorunlu kutu var; sadeleştirmede
          KALDIRILMADI. Sıfır tolerans maddesi koşullar sayfasında
          (`eroute.tr/kullanim-kosullari`); satırdaki metin kısa, iki isim
          bağlantı. KVKK aydınlatması rızaya bağlanmıyor (aydınlatma ≠ açık
          rıza); alttaki cümle yalnız bilgi. */}
      <View style={styles.kabulBlok}>
        <PressableScale
          feedback="toggle"
          accessibilityRole="checkbox"
          accessibilityState={{ checked: kabul }}
          disabled={busy}
          onPress={() => {
            setKabul((k) => !k);
            alanDegisti('kabul');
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
            <YasalBaglanti etiket="Kullanım Koşulları" url={KOSULLAR_URL} /> ve{' '}
            <YasalBaglanti etiket="Gizlilik Sözleşmesi" url={GIZLILIK_URL} />
            &apos;ni kabul ediyorum.
          </Text>
        </PressableScale>
        {alanHatalari.kabul ? <Text style={styles.hata}>{alanHatalari.kabul}</Text> : null}
      </View>

      {hata ? <Text style={styles.hata}>{hata}</Text> : null}
      <Button label="Hesap oluştur" size="lg" block loading={busy} onPress={gonder} />

      {/* "Giriş yap" eskiden ekranın en altındaydı; düğmenin hemen altında. */}
      <View style={styles.girisSatiri}>
        <Text style={typeScale.subheadline}>Zaten hesabın var mı?</Text>
        <PressableScale
          feedback="icon"
          haptic={false}
          accessibilityRole="button"
          disabled={busy}
          onPress={() => navigation.navigate('Login')}
          style={styles.girisBaglanti}
        >
          <Text style={styles.girisMetni}>Giriş yap</Text>
        </PressableScale>
      </View>
    </AuthLayout>
  );
}

const useStyles = makeStyles((c, t) => ({
  hata: { ...t.footnote, color: c.danger, paddingHorizontal: spacing.lg },
  kabulBlok: { gap: spacing.sm, paddingHorizontal: spacing.xs },
  kabulSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: HIT_SLOP_MIN,
  },
  kabulMetin: { ...t.subheadline, color: c.ink, flex: 1 },
  girisSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  girisBaglanti: { minHeight: HIT_SLOP_MIN, justifyContent: 'center' },
  girisMetni: { ...t.body, color: c.brand, fontWeight: '600' },
  kvkkNot: { ...t.footnote, textAlign: 'center' },
}));
