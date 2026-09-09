import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackButton } from '@/components';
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
 * `KeyboardAvoidingView`: klavye açılınca form alanları klavyenin altında
 * kalmasın diye içerik yukarı itiliyor. iOS'ta 'padding', Android'de
 * 'height' davranışı doğru sonucu veriyor -- ikisi farklı çünkü klavye
 * ölçüsünü işletim sistemleri farklı raporluyor.
 */
export default function AuthLayout({ title, intro, children, footer, onBack }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.ust}>
            {onBack ? <BackButton onPress={onBack} style={styles.geri} /> : null}
            <View style={styles.brand}>
              <Text style={styles.bolt}>⚡</Text>
              <Text style={styles.wordmark}>E-Route</Text>
            </View>
          </View>
          <View style={styles.heading}>
            <Text style={typeScale.display}>{title}</Text>
            <Text style={styles.intro}>{intro}</Text>
          </View>
          <View style={styles.form}>{children}</View>
          <View style={styles.footer}>{footer}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  ust: { gap: spacing.md },
  geri: { alignSelf: 'flex-start' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  bolt: { fontSize: 22 },
  wordmark: { ...typeScale.subtitle, letterSpacing: 0.2 },
  heading: { gap: spacing.sm },
  intro: { ...typeScale.bodySoft, maxWidth: 340 },
  form: { gap: spacing.lg },
  footer: { marginTop: 'auto', alignItems: 'center' },
});
