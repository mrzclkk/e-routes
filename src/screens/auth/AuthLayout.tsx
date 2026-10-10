import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackButton } from '@/components';
import { colors, spacing, type as typeScale } from '@/theme';
import type { ReactNode } from 'react';

type Props = {
  /** Ekranın işi ("Giriş yap", "Hesap oluştur") — marka adının altında. */
  title: string;
  /** Başlığın altındaki tek cümle: kullanıcı burada ne yapacak. Sade ekranlarda (giriş) verilmez. */
  intro?: string;
  children: ReactNode;
  footer: ReactNode;
  /** Verilirse üstte bir geri tuşu çıkar (Register → Login). Login'de yok. */
  onBack?: () => void;
};

/**
 * Giriş ve kayıt ekranlarının ortak kabuğu (V2, A6 — Apple giriş düzeni):
 * ortalı logo, `largeTitle` "E-Route", altında ekranın işi ve tek cümle;
 * alanlar `ListSection` içinde, birincil eylem marka renginde hap.
 *
 * Bu ekranlar tamamen DÜZ: altlarında canlı bir içerik yok, ekranı baştan
 * sona devralıyorlar. Cam yalnız haritanın üstünde yüzen katmanların işi.
 *
 * `KeyboardAvoidingView`: klavye açılınca form alanları klavyenin altında
 * kalmasın diye içerik yukarı itiliyor. iOS'ta 'padding', Android'de
 * 'height' davranışı doğru sonucu veriyor -- ikisi farklı çünkü klavye
 * ölçüsünü işletim sistemleri farklı raporluyor.
 */
export default function AuthLayout({ title, intro, children, footer, onBack }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      {/* Geri tuşu kaydırılan içeriğin DIŞINDA: klavye açılıp içerik yukarı
          kayarken sabit kalıyor. */}
      {onBack ? (
        <View style={styles.ustBar}>
          <BackButton onPress={onBack} />
        </View>
      ) : null}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.brand}>
            {/* Gerçek logo (assets/icon.png) — pin + şimşek + harita. Zemini
                `colors.paper` ile piksel piksel aynı, o yüzden kare bir kutu
                gibi değil ekranın parçası gibi duruyor. */}
            <Image source={require('../../../assets/icon.png')} style={styles.logo} />
            <Text style={styles.wordmark} accessibilityRole="header">
              E-Route
            </Text>
            <Text style={styles.title}>{title}</Text>
            {intro ? <Text style={styles.intro}>{intro}</Text> : null}
          </View>
          <View style={styles.form}>{children}</View>
          <View style={styles.footer}>{footer}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.groupedBackground },
  flex: { flex: 1 },
  ustBar: { alignItems: 'flex-start', paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  brand: { alignItems: 'center', gap: spacing.xs },
  logo: { width: 64, height: 64, marginBottom: spacing.sm },
  wordmark: { ...typeScale.largeTitle, textAlign: 'center' },
  title: { ...typeScale.headline, textAlign: 'center', marginTop: spacing.xs },
  intro: { ...typeScale.subheadline, maxWidth: 320, textAlign: 'center' },
  form: { gap: spacing.md },
  footer: { marginTop: 'auto', alignItems: 'center' },
});
