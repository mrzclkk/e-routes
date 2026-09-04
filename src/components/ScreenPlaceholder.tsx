import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet, Text, View } from 'react-native';
import Badge from '@/components/Badge';
import { colors, spacing, type as typeScale } from '@/theme';
import type { ReactNode } from 'react';

type Props = {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  /** Bu ekran ne işe yarayacak — kullanıcının anlayacağı dilde, tek cümle. */
  description: string;
  /** Roadmap'te hangi fazda geleceği. Geliştirme sürecinde ekipte iz bırakır. */
  phase: string;
  children?: ReactNode;
};

/**
 * Faz 1 iskeletindeki placeholder ekranların ortak gövdesi. Boş ekran bir
 * özür değil, ne geleceğinin habercisi: her ekran adını, işini ve hangi fazda
 * dolacağını söylüyor.
 *
 * İçerik ortalanmıyor, sola hizalı ve yukarıdan başlıyor -- gerçek ekranlar
 * (liste, form, harita paneli) da öyle olacak, iskelet onların yerleşimini
 * şimdiden taklit ediyor.
 */
export default function ScreenPlaceholder({ icon, title, description, phase, children }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.body}>
        <MaterialCommunityIcons name={icon} size={34} color={colors.inkSoft} />
        <View style={styles.heading}>
          <Text style={typeScale.display}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
        </View>
        <Badge label={phase} />
        {children ? <View style={styles.children}>{children}</View> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  body: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xxl, gap: spacing.lg },
  heading: { gap: spacing.sm },
  // Satır uzunluğu 80 karakterin altında kalsın diye genişlik sınırlı.
  description: { ...typeScale.bodySoft, maxWidth: 340 },
  children: { marginTop: spacing.sm, gap: spacing.md },
});
