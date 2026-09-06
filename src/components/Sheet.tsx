import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Sağ üstteki ikincil eylem (ör. "Temizle"). Verilmezse gösterilmiyor. */
  action?: { label: string; onPress: () => void };
  /** Alttaki tam genişlik kapatma butonunun metni. */
  closeLabel: string;
  children: ReactNode;
};

/**
 * Alttan açılan panel.
 *
 * Sürüklenerek kapanan bir panel için üç native paket (reanimated,
 * gesture-handler, bottom-sheet) gerekiyordu; filtre paneli için bu ağırlık
 * gereksiz. React Native'in kendi `Modal`'ı arkadan kararan zemin, aşağıdan
 * kayan içerik ve zemine dokununca kapanma davranışını paketsiz veriyor.
 *
 * Filtreler ANINDA uygulanıyor: panel açıkken liste arkada güncelleniyor,
 * alttaki buton kaç sonuç kaldığını söylüyor. "Uygula"ya basana kadar hiçbir
 * şey olmayan panellerde kullanıcı seçimin işe yarayıp yaramadığını göremiyor.
 */
export default function Sheet({ visible, onClose, title, action, closeLabel, children }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Paneli kapat"
        style={styles.zemin}
        onPress={onClose}
      />
      <View style={[styles.panel, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
        <View style={styles.tutamacAlani}>
          <View style={styles.tutamac} />
        </View>

        <View style={styles.baslikSatiri}>
          <Text style={typeScale.title}>{title}</Text>
          <View style={styles.baslikSag}>
            {action ? (
              <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={8}>
                <Text style={styles.eylem}>{action.label}</Text>
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Kapat"
              onPress={onClose}
              hitSlop={8}
            >
              <MaterialCommunityIcons name="close" size={22} color={colors.inkSoft} />
            </Pressable>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.govde} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>

        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={({ pressed }) => [styles.kapatButonu, pressed && styles.kapatButonuBasili]}
        >
          <Text style={styles.kapatMetni}>{closeLabel}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  zemin: { flex: 1, backgroundColor: 'rgba(13, 34, 51, 0.35)' },
  panel: {
    backgroundColor: colors.paper,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    maxHeight: '85%',
  },
  tutamacAlani: { alignItems: 'center', paddingTop: spacing.md, paddingBottom: spacing.sm },
  tutamac: { width: 36, height: 4, borderRadius: radius.pill, backgroundColor: colors.line },
  baslikSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.lg,
  },
  baslikSag: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  eylem: { ...typeScale.small, color: colors.ink, fontWeight: '600' },
  govde: { gap: spacing.xl, paddingBottom: spacing.lg },
  kapatButonu: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
  kapatButonuBasili: { backgroundColor: colors.inkPressed },
  kapatMetni: { ...typeScale.subtitle, color: colors.onInk },
});
