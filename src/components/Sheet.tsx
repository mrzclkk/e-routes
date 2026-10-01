import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import PressableScale from '@/components/PressableScale';
import { colors, dokunmaPayi, motion, radius, spacing, type as typeScale } from '@/theme';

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
  /** Kapanış animasyonu bitti — paneli görünmezken söken çağıranlar bunu bekler. */
  onClosed?: () => void;
  children: ReactNode;
};

/**
 * Alttan açılan panel.
 *
 * Sürüklenerek kapanan bir panel için üç native paket (reanimated,
 * gesture-handler, bottom-sheet) gerekiyordu; filtre paneli için bu ağırlık
 * gereksiz. React Native'in kendi `Modal`'ı arkadan kararan zemin ve zemine
 * dokununca kapanma davranışını paketsiz veriyor.
 *
 * Animasyon İKİ parça ve ikisi de burada (2026-10-01, kullanıcı bildirdi):
 * TAM EKRAN karartma olduğu yerde solar, OPAK panel aşağıdan kayar; kapanışta
 * tersi. `Modal`'ın kendi animasyonu KAPALI (`none`):
 *  - `slide` karartmayı da panelle kaydırıyordu — ekranı kaplayan siyah
 *    dikdörtgenin düz üst kenarı yukarı çıkıyordu ("siyah bir çizgi");
 *  - `fade` paneli de solduruyordu (yarı saydam panel arkadaki içerikle üst
 *    üste), karartma da yalnız panelin ÜSTÜNDEKİ boşluğu kapladığı için panelin
 *    oturacağı dikdörtgen baştan parlak görünüyordu.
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
  onClosed,
  children,
}: Props) {
  const insets = useSafeAreaInsets();
  const { height: ekranYuksekligi } = useWindowDimensions();
  const azHareket = useReducedMotion();

  // Modal, kapanış animasyonu BİTENE kadar ekranda kalır: `visible` kapanınca
  // önce animasyon oynar, sonra `monte` düşer. (Render'da koşullu güncelleme:
  // React'in "önceki render'dan bilgi saklama" deseni.)
  const [monte, setMonte] = useState(visible);
  if (visible && !monte) setMonte(true);

  // 0 = kapalı, 1 = açık. Karartmanın opaklığı ve panelin kayması bundan türer.
  const acilis = useSharedValue(0);
  // Panel kendi yüksekliği kadar kayar; ölçülene kadar ekran boyu (ekran dışı).
  const panelYuksekligi = useSharedValue(ekranYuksekligi);

  const onClosedRef = useRef(onClosed);
  useEffect(() => {
    onClosedRef.current = onClosed;
  }, [onClosed]);
  const kapandi = useCallback(() => {
    setMonte(false);
    onClosedRef.current?.();
  }, []);

  useEffect(() => {
    if (!monte) return;
    if (visible) {
      acilis.set(
        withTiming(1, { duration: motion.duration.slow, easing: Easing.out(Easing.cubic) }),
      );
      return;
    }
    acilis.set(
      withTiming(
        0,
        { duration: motion.duration.base, easing: Easing.in(Easing.cubic) },
        (bitti) => {
          if (bitti) scheduleOnRN(kapandi);
        },
      ),
    );
  }, [visible, monte, acilis, kapandi]);

  const zeminStili = useAnimatedStyle(() => ({ opacity: acilis.get() }));
  // "Hareketi azalt" açıksa kayma yok: panel yerinde belirir.
  const panelStili = useAnimatedStyle(() =>
    azHareket
      ? { opacity: acilis.get() }
      : { transform: [{ translateY: (1 - acilis.get()) * panelYuksekligi.get() }] },
  );

  return (
    <Modal visible={monte} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.kap}>
        <Animated.View style={[StyleSheet.absoluteFill, zeminStili]}>
          <PressableScale
            feedback="none"
            haptic={false}
            accessibilityRole="button"
            accessibilityLabel="Paneli kapat"
            style={styles.zemin}
            onPress={onClose}
          />
        </Animated.View>
        <Animated.View
          onLayout={(e) => panelYuksekligi.set(e.nativeEvent.layout.height)}
          style={[styles.panel, { paddingBottom: Math.max(insets.bottom, spacing.lg) }, panelStili]}
        >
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
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  kap: { flex: 1, justifyContent: 'flex-end' },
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
