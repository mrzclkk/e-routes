import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BackButton,
  Button,
  Card,
  Input,
  LegalLinks,
  SUPPORT_EMAIL,
  SupportEmailButton,
} from '@/components';
import { useAuth } from '@/hooks';
import type { AuthUser } from '@/services';
import type { UserProfile } from '@/types';
import { colors, spacing, type as typeScale } from '@/theme';

/**
 * Ayarlar: hesap bilgisi (ad), şifre değiştirme, çıkış ve hesap silme.
 *
 * Yalnız oturum açmış (misafir olmayan) kullanıcılar buraya ulaşıyor —
 * `ProfileScreen`'in kendisi zaten misafire hiç gösterilmiyor
 * (`TabNavigator`), bu ekran de yalnız oradan açılıyor. `changePassword`/
 * `deleteAccount` servis katmanında bu varsayıma güveniyor (`user.email`
 * dolu olmalı).
 *
 * Koyu tema burada YOK — bilinçli (kararlar.md/Liquid Glass planı: "Koyu mod
 * kapsam dışı", tema token'larını ikiye katlar). Kullanıcı isterse ayrı bir
 * tur.
 */
export default function SettingsScreen() {
  const { user, profile, error } = useAuth();

  // Asenkron veriyle form kurma tuzağı (kararlar.md): `profile` Firestore'dan
  // `user` çözüldükten birkaç yüz ms sonra gelir. Formu profil gelmeden
  // kurarsak `ad` alanı Auth'un (eskimiş olabilecek) adından kalıcı olarak
  // seed'lenir — sonra profil gelse bile bileşen yeniden kurulmadığı için
  // düzelmez. Bu yüzden `AyarlarFormu`'nu profil (ya da bir hata) gelene kadar
  // hiç DOĞMUYORUZ; ilk kurulduğunda veri zaten elinde oluyor.
  const hazir = profile !== null || error !== null;

  return (
    <View style={styles.flex}>
      <SafeAreaView edges={['top']} style={styles.hdr}>
        <BackButton />
        <Text style={styles.baslik}>Ayarlar</Text>
      </SafeAreaView>
      {hazir ? (
        <AyarlarFormu key={user?.uid ?? 'yeni'} user={user} profile={profile} />
      ) : (
        <ActivityIndicator color={colors.inkSoft} style={styles.yukleniyor} />
      )}
    </View>
  );
}

function AyarlarFormu({ user, profile }: { user: AuthUser | null; profile: UserProfile | null }) {
  const { busy, error, updateProfile, changePassword, deleteAccount, signOut, clearError } =
    useAuth();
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

  const cikisYap = async () => {
    // Diğer üç işlemle aynı koruma: `busy` sürerken (özellikle `hesabiSil`'in
    // `deleteUserData` başarılı olup `deleteCurrentUser` henüz bitmediği
    // aralıkta) çıkış tetiklenirse oturum burada kapanır, yarım kalan hesap
    // silme çağrısı `auth/no-current-user`'a düşer — repo-conventions-reviewer
    // bulgusu (bkz. kararlar.md → "İstisna — Ayarlar ekranı").
    if (busy) return;
    await signOut();
  };

  const [silSifre, setSilSifre] = useState('');
  const [silHatasi, setSilHatasi] = useState<string | undefined>();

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
    Alert.alert(
      'Hesabını sil',
      'Bu işlem geri alınamaz. Hesabın, profilin, araçların, puanların ve yorumların kalıcı olarak silinecek.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        { text: 'Hesabı sil', style: 'destructive', onPress: () => void hesabiSil() },
      ],
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 96 : 0}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.bolum}>
          <Text style={styles.bolumBaslik}>Hesap</Text>
          <Card style={styles.kart}>
            <Text style={typeScale.small}>E-posta</Text>
            <Text style={styles.epostaMetni}>{user?.email}</Text>

            <Input
              label="Ad"
              value={ad}
              onChangeText={(deger) => {
                setAd(deger);
                setAdKaydedildi(false);
              }}
              autoComplete="name"
              textContentType="name"
            />
            {adKaydedildi ? <Text style={styles.basari}>Kaydedildi.</Text> : null}
            {sonIslem === 'ad' && error ? <Text style={styles.hata}>{error}</Text> : null}
            <Button
              label="Adı kaydet"
              onPress={() => void adiKaydet()}
              loading={busy && sonIslem === 'ad'}
              disabled={!adDegisti || busy}
            />
          </Card>
        </View>

        <View style={styles.bolum}>
          <Text style={styles.bolumBaslik}>Şifre değiştir</Text>
          <Card style={styles.kart}>
            <Input
              label="Mevcut şifre"
              value={mevcutSifre}
              onChangeText={setMevcutSifre}
              placeholder="••••••"
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
              error={sifreHatalari.mevcut}
            />
            <Input
              label="Yeni şifre"
              value={yeniSifre}
              onChangeText={setYeniSifre}
              placeholder="••••••"
              secureTextEntry
              autoComplete="new-password"
              textContentType="newPassword"
              hint="En az 6 karakter."
              error={sifreHatalari.yeni}
            />
            <Input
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
            {sifreDegistirildi ? <Text style={styles.basari}>Şifren değiştirildi.</Text> : null}
            {sonIslem === 'sifre' && error ? <Text style={styles.hata}>{error}</Text> : null}
            <Button
              label="Şifreyi değiştir"
              onPress={() => void sifreyiDegistir()}
              loading={busy && sonIslem === 'sifre'}
              disabled={busy}
            />
          </Card>
        </View>

        <View style={styles.bolum}>
          <Text style={styles.bolumBaslik}>Destek ve topluluk güvenliği</Text>
          <Card style={styles.kart}>
            <Text style={typeScale.small}>
              Uygunsuz yorumları istasyon detayından şikâyet edebilirsin. Bildirimleri hedef olarak
              24 saat içinde inceliyoruz.
            </Text>
            <Text style={styles.epostaMetni}>{SUPPORT_EMAIL}</Text>
            <SupportEmailButton disabled={busy} />
          </Card>
        </View>

        <View style={styles.bolum}>
          <Text style={styles.bolumBaslik}>Yasal</Text>
          <Card>
            <LegalLinks google />
          </Card>
        </View>

        <View style={styles.bolum}>
          <Card style={styles.kart}>
            <Button
              label="Çıkış yap"
              variant="secondary"
              onPress={() => void cikisYap()}
              disabled={busy}
            />
          </Card>
        </View>

        <View style={styles.bolum}>
          <Text style={styles.tehlikeBaslik}>Hesabı sil</Text>
          <Card style={styles.tehlikeKart}>
            <Text style={typeScale.small}>
              Bu işlem geri alınamaz. Hesabın, profilin, araçların, puanların ve yorumların kalıcı
              olarak silinir.
            </Text>
            <Input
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
              onSubmitEditing={hesabiSilOnayla}
              returnKeyType="done"
            />
            {sonIslem === 'sil' && error ? <Text style={styles.hata}>{error}</Text> : null}
            <Button
              label="Hesabı sil"
              variant="secondary"
              onPress={hesabiSilOnayla}
              loading={busy && sonIslem === 'sil'}
              disabled={busy}
              style={styles.tehlikeButon}
            />
          </Card>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.paper },
  hdr: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  baslik: { ...typeScale.title, flexShrink: 1 },
  yukleniyor: { marginTop: spacing.xxl },
  content: { padding: spacing.xl, gap: spacing.xxl, flexGrow: 1 },
  bolum: { gap: spacing.md },
  bolumBaslik: { ...typeScale.small, color: colors.inkSoft, fontWeight: '700' },
  kart: { gap: spacing.lg },
  epostaMetni: { ...typeScale.body, marginTop: 2 },
  basari: { ...typeScale.small, color: colors.brand },
  hata: { ...typeScale.small, color: colors.danger },
  tehlikeBaslik: { ...typeScale.small, color: colors.danger, fontWeight: '700' },
  tehlikeKart: { gap: spacing.lg, borderWidth: 1, borderColor: colors.danger },
  tehlikeButon: { borderColor: colors.danger },
});
