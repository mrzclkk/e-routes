import { useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { uyariGoster } from '@/utils/uyari';
import { Button, ListRow, ListSection, SectionHeader, SheetHeader } from '@/components';
import ListInputRow from '@/components/ListInputRow';
import { useAuth } from '@/hooks';
import type { AuthUser } from '@/services';
import type { UserProfile } from '@/types';
import { spacing } from '@/theme';
import { makeStyles, useColors } from '@/theme/useTheme';

/**
 * Hesap Ayarları (V2, A6): ad, şifre değiştirme, hesap silme — Apple gruplu
 * liste diliyle. "Çıkış yap", "Destek" ve "Yasal" buradan ÇIKTI: Hesap
 * sayfasında (Selim, B8) yaşıyor.
 *
 * Yalnız oturum açmış (misafir olmayan) kullanıcılar buraya ulaşıyor —
 * Account misafirde bu satırı gizliyor. `changePassword`/`deleteAccount`
 * servis katmanında bu varsayıma güveniyor (`user.email` dolu olmalı).
 */
export default function SettingsScreen() {
  const styles = useStyles();
  const colors = useColors();
  const navigation = useNavigation();
  const { user, profile, error, clearError } = useAuth();

  // `error` depoda (global): burada yanlış şifreyle alınan bir hata, ayarlar
  // kapandıktan sonra (örn. çıkışla gelen giriş ekranında) hâlâ görünüyordu.
  useEffect(() => () => clearError(), [clearError]);

  // Asenkron veriyle form kurma tuzağı (kararlar.md): `profile` Firestore'dan
  // `user` çözüldükten birkaç yüz ms sonra gelir. Formu profil gelmeden
  // kurarsak `ad` alanı Auth'un (eskimiş olabilecek) adından kalıcı olarak
  // seed'lenir — sonra profil gelse bile bileşen yeniden kurulmadığı için
  // düzelmez. Bu yüzden `AyarlarFormu`'nu profil (ya da bir hata) gelene kadar
  // hiç DOĞURMUYORUZ; ilk kurulduğunda veri zaten elinde oluyor.
  const hazir = profile !== null || error !== null;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* iOS'ta ekran native formSheet: `KeyboardAvoidingView` sayfanın alt
          kenarını ekranın altı sanıp yanlış ölçüyor ve odaklanan alan
          klavyenin altında kalıyordu. iOS'ta bunu ScrollView'ın kendi
          `automaticallyAdjustKeyboardInsets`'i yapıyor (kararlar.md,
          2026-09-30); `KeyboardAvoidingView` yalnız Android'de. */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? undefined : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.icerik}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
        >
          <SheetHeader layout="large" title="Hesap Ayarları" onClose={() => navigation.goBack()} />
          {hazir ? (
            <AyarlarFormu key={user?.uid ?? 'yeni'} user={user} profile={profile} />
          ) : (
            <ActivityIndicator color={colors.inkSoft} style={styles.yukleniyor} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function AyarlarFormu({ user, profile }: { user: AuthUser | null; profile: UserProfile | null }) {
  const styles = useStyles();
  const { busy, error, updateProfile, changePassword, deleteAccount, clearError } = useAuth();
  // `useAuth()`'un `busy`/`error`'u tek işlemlik bir ekran varsayımıyla
  // tasarlandı (bkz. useAuth.ts). Bu ekranda birden fazla bağımsız işlem var
  // (ad kaydet, şifre değiştir, hesap sil) — hangisinin tetiklendiğini burada
  // tutmazsak biri çalışırken diğer buton da dönmeye başlar, hata da her
  // zaman aynı yerde çıkar.
  const [sonIslem, setSonIslem] = useState<'ad' | 'sifre' | 'sil' | null>(null);

  const [ad, setAd] = useState(profile?.displayName ?? user?.displayName ?? '');
  const [adKaydedildi, setAdKaydedildi] = useState(false);

  const [mevcutSifre, setMevcutSifre] = useState('');
  const [yeniSifre, setYeniSifre] = useState('');
  const [yeniSifreTekrar, setYeniSifreTekrar] = useState('');
  const [sifreHatalari, setSifreHatalari] = useState<Record<string, string>>({});
  const [sifreDegistirildi, setSifreDegistirildi] = useState(false);

  const [silSifre, setSilSifre] = useState('');
  const [silHatasi, setSilHatasi] = useState<string | undefined>();

  const adDegisti = ad.trim() !== (profile?.displayName ?? user?.displayName ?? '');

  const adiKaydet = async () => {
    // `busy` iki işlem arasında paylaşılıyor (bkz. yukarıdaki not) — biri
    // sürerken öbürü tetiklenirse `sonIslem` yanlış işleme kayar. Klavyedeki
    // "Git" tuşu (`onSubmitEditing`) `disabled` prop'una bakmadığı için
    // butonun kendi disabled durumu bu yarışı önlemiyor.
    if (busy) return;
    clearError();
    setAdKaydedildi(false);
    if (!ad.trim()) return;
    setSonIslem('ad');
    if (await updateProfile({ displayName: ad.trim() })) setAdKaydedildi(true);
  };

  const sifreyiDogrula = () => {
    const h: Record<string, string> = {};
    if (!mevcutSifre) h.mevcut = 'Mevcut şifreni gir.';
    if (yeniSifre.length < 6) h.yeni = 'Yeni şifre en az 6 karakter olmalı.';
    else if (yeniSifre === mevcutSifre) h.yeni = 'Yeni şifre eskisiyle aynı olamaz.';
    if (yeniSifreTekrar !== yeniSifre) h.tekrar = 'İki şifre birbirini tutmuyor.';
    setSifreHatalari(h);
    return Object.keys(h).length === 0;
  };

  const sifreyiDegistir = async () => {
    if (busy) return;
    clearError();
    setSifreDegistirildi(false);
    if (!sifreyiDogrula()) return;
    setSonIslem('sifre');
    if (await changePassword(mevcutSifre, yeniSifre)) {
      setSifreDegistirildi(true);
      setMevcutSifre('');
      setYeniSifre('');
      setYeniSifreTekrar('');
      setSifreHatalari({});
    }
  };

  const hesabiSil = async () => {
    clearError();
    setSonIslem('sil');
    // Başarılıysa `deleteAccount` içeride Auth kaydını da siliyor; oturum
    // kapanınca `RootNavigator` ekranı kendiliğinden Login'e çeviriyor,
    // burada ekstra bir yönlendirmeye gerek yok. Başarısızsa `error` state'e
    // düşer, aşağıdaki `sonIslem === 'sil'` bloğu gösterir.
    await deleteAccount(silSifre);
  };

  const hesabiSilOnayla = () => {
    if (busy) return;
    clearError();
    if (!silSifre) {
      setSilHatasi('Şifreni gir.');
      return;
    }
    setSilHatasi(undefined);
    uyariGoster(
      'Hesabını sil',
      'Bu işlem geri alınamaz. Hesabın, profilin, araçların, puanların ve yorumların kalıcı olarak silinecek.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Hesabı sil', style: 'destructive', onPress: () => void hesabiSil() },
      ],
    );
  };

  return (
    <View style={styles.form}>
      <SectionHeader title="Hesap" />
      <ListSection
        footer={adKaydedildi ? 'Kaydedildi.' : 'E-posta değiştirilemez; hesabın bu adrese bağlı.'}
      >
        <ListRow title="E-posta" value={user?.email ?? ''} />
        <ListInputRow
          label="Ad"
          value={ad}
          onChangeText={(deger) => {
            setAd(deger);
            setAdKaydedildi(false);
          }}
          placeholder="Adın"
          autoComplete="name"
          textContentType="name"
          returnKeyType="done"
          onSubmitEditing={() => void adiKaydet()}
        />
      </ListSection>
      {sonIslem === 'ad' && error ? <Text style={styles.hata}>{error}</Text> : null}
      <Button
        label="Adı kaydet"
        onPress={() => void adiKaydet()}
        loading={busy && sonIslem === 'ad'}
        disabled={!adDegisti || busy}
        block
      />

      <SectionHeader title="Şifre değiştir" />
      <ListSection footer={sifreDegistirildi ? 'Şifren değiştirildi.' : 'En az 6 karakter.'}>
        <ListInputRow
          label="Mevcut şifre"
          value={mevcutSifre}
          onChangeText={setMevcutSifre}
          placeholder="••••••"
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          error={sifreHatalari.mevcut}
        />
        <ListInputRow
          label="Yeni şifre"
          value={yeniSifre}
          onChangeText={setYeniSifre}
          placeholder="••••••"
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          error={sifreHatalari.yeni}
        />
        <ListInputRow
          label="Yeni şifre (tekrar)"
          value={yeniSifreTekrar}
          onChangeText={setYeniSifreTekrar}
          placeholder="••••••"
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
          error={sifreHatalari.tekrar}
          onSubmitEditing={() => void sifreyiDegistir()}
          returnKeyType="go"
        />
      </ListSection>
      {sonIslem === 'sifre' && error ? <Text style={styles.hata}>{error}</Text> : null}
      <Button
        label="Şifreyi değiştir"
        variant="secondary"
        onPress={() => void sifreyiDegistir()}
        loading={busy && sonIslem === 'sifre'}
        disabled={busy}
        block
      />

      <SectionHeader title="Tehlikeli bölge" />
      <ListSection footer="Bu işlem geri alınamaz. Hesabın, profilin, araçların, puanların ve yorumların kalıcı olarak silinir.">
        <ListInputRow
          label="Şifreni gir"
          value={silSifre}
          onChangeText={(deger) => {
            setSilSifre(deger);
            setSilHatasi(undefined);
          }}
          placeholder="••••••"
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          error={silHatasi}
          // Boşken klavyenin "bitti" tuşu yalnız klavyeyi kapatsın; kırmızı
          // "Şifreni gir." hatası klavyeyi kapatmaya çalışan kullanıcıya
          // yanlış çıkıyordu. Şifre doluysa yine onay penceresi açılır.
          onSubmitEditing={() => {
            if (silSifre) hesabiSilOnayla();
          }}
          returnKeyType="done"
        />
        <ListRow
          title={busy && sonIslem === 'sil' ? 'Hesap siliniyor…' : 'Hesabı sil'}
          destructive
          onPress={hesabiSilOnayla}
        />
      </ListSection>
      {sonIslem === 'sil' && error ? <Text style={styles.hata}>{error}</Text> : null}
    </View>
  );
}

const useStyles = makeStyles((c, t) => ({
  safe: { flex: 1, backgroundColor: c.groupedBackground },
  flex: { flex: 1 },
  icerik: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },
  yukleniyor: { marginTop: spacing.xxl },
  form: { gap: spacing.md },
  hata: { ...t.footnote, color: c.danger, paddingHorizontal: spacing.lg },
}));
