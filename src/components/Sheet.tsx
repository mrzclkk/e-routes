import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PressableScale from '@/components/PressableScale';
import { colors, dokunmaPayi, radius, spacing, type as typeScale } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Sağ üstteki ikincil eylem (ör. "Temizle"). Verilmezse gösterilmiyor. */
  action?: { label: string; onPress: () => void };
  /**
   * Alttaki vazgeçme düğmesinin metni. Düşük vurgulu metin düğmesi — panelin
   * asıl eylemi (ör. "Uygula") içeriğin içinde kendi `Button`'ıyla durur; iki
   * yeşil ana düğme üst üste kalmasın diye (denetim D6, 2026-09-28). Panelin
   * tek kapatma yolu bu düğme + geri tuşu + zemine dokunma; sağ üstte × YOK
   * (çift kapatma yolu olmasın).
   */
  closeLabel: string;
  /**
   * İçerik kendi kaydırmasını mı yönetiyor?
   *
   * Varsayılan `true`: içerik burada bir `ScrollView` içine sarılıyor.
   * İçerik zaten `SectionList`/`FlatList` gibi kendi VirtualizedList'ini
   * taşıyorsa `false` ver — React Native bir VirtualizedList'in düz bir
   * ScrollView'ın içine sarılmasına izin vermiyor (uyarı + kaydırma/geri
   * dönüşüm doğru çalışmıyor).
   */
  scrollable?: boolean;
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
export default function Sheet({
  visible,
  onClose,
  title,
  action,
  closeLabel,
  scrollable = true,
  children,
}: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <PressableScale
        feedback="none"
        haptic={false}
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
          <Text style={typeScale.sheetTitle}>{title}</Text>
          <View style={styles.baslikSag}>
            {action ? (
              <PressableScale
                feedback="icon"
                haptic={false}
                accessibilityRole="button"
                onPress={action.onPress}
                // Metin ~20 yüksekliğinde; dokunma alanı platform alt sınırına tamamlanır.
                hitSlop={dokunmaPayi(20)}
              >
                <Text style={styles.eylem}>{action.label}</Text>
              </PressableScale>
            ) : null}
          </View>
        </View>

        {scrollable ? (
          <ScrollView contentContainerStyle={styles.govde} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        ) : (
          <View style={styles.govdeSabit}>{children}</View>
        )}

        <PressableScale
          feedback="tile"
          haptic={false}
          accessibilityRole="button"
          onPress={onClose}
          style={styles.kapatButonu}
        >
          <Text style={styles.kapatMetni}>{closeLabel}</Text>
        </PressableScale>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  zemin: { flex: 1, backgroundColor: colors.scrim },
  panel: {
    backgroundColor: colors.paper,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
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
  govdeSabit: { paddingBottom: spacing.lg },
  kapatButonu: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    marginTop: spacing.md,
  },
  kapatMetni: { ...typeScale.subtitle, color: colors.brand },
});
