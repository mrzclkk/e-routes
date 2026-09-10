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
import { BackButton, Card } from '@/components';
import { colors, spacing, type as typeScale } from '@/theme';
import type { ReactNode } from 'react';

type Props = {
  title: string;
  /** Başlığın altındaki tek cümle: kullanıcı burada ne yapacak. */
  intro: string;
  children: ReactNode;
  footer: ReactNode;
  /** Verilirse üstte bir geri tuşu çıkar (Register → Login). Login'de yok. */
  onBack?: () => void;
};

/**
 * Giriş ve kayıt ekranlarının ortak kabuğu.
 *
 * Liquid Glass'ta bu ekranlar tamamen DÜZ: altlarında canlı bir içerik yok,
 * ekranı baştan sona devralıyorlar. Cam yalnız haritanın üstünde yüzen
 * katmanların işi. Düzen Apple'ın giriş ekranlarına yaklaştı: ortalanmış
 * marka satırı ve başlık, alanlar tek bir kart içinde, birincil eylem hap
 * biçiminde.
 *
 * `KeyboardAvoidingView`: klavye açılınca form alanları klavyenin altında
 * kalmasın diye içerik yukarı itiliyor. iOS'ta 'padding', Android'de
 * 'height' davranışı doğru sonucu veriyor -- ikisi farklı çünkü klavye
 * ölçüsünü işletim sistemleri farklı raporluyor.
 */
export default function AuthLayout({ title, intro, children, footer, onBack }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      {/* Geri tuşu kaydırılan içeriğin DIŞINDA duruyor: yeri değişmedi (sol
          üst, yalnız Register'da), ama klavye açılıp içerik yukarı kayarken
          artık sabit kalıyor. */}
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
            {/* Emoji yer tutucu yerine gerçek logo (assets/icon.png) — pin +
                şimşek + harita, sözcük işareti yok. Zemini `colors.paper`
                ile piksel piksel aynı (#F1F4F6), o yüzden kare bir kutu gibi
                değil ekranın parçası gibi duruyor. */}
            <Image source={require('../../../assets/icon.png')} style={styles.logo} />
            <Text style={styles.wordmark}>E-Route</Text>
          </View>
          <View style={styles.heading}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.intro}>{intro}</Text>
          </View>
          <Card style={styles.form}>{children}</Card>
          <View style={styles.footer}>{footer}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  flex: { flex: 1 },
  ustBar: { alignItems: 'flex-start', paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  logo: { width: 28, height: 28 },
  wordmark: { ...typeScale.subtitle, letterSpacing: 0.2 },
  heading: { alignItems: 'center', gap: spacing.sm },
  title: { ...typeScale.display, textAlign: 'center' },
  intro: { ...typeScale.bodySoft, maxWidth: 340, textAlign: 'center' },
  /** Alanlar tek kartta; kartın kendi iç boşluğu `Card`'dan geliyor. */
  form: { gap: spacing.lg },
  footer: { marginTop: 'auto', alignItems: 'center' },
});
