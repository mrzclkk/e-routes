import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Dimensions,
  Keyboard,
  type KeyboardEvent,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import PressableScale from '@/components/PressableScale';
import { dokunmaPayi, motion, radius, spacing } from '@/theme';
import { makeStyles, useTheme } from '@/theme/useTheme';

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

/** Klavye yüksekliğinin bu kadarında "klavye açık" düzenine geçiş tamamlanır. */
const KLAVYE_GECIS_PX = 120;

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
 * KLAVYE (2026-10-10, kullanıcı bildirdi): `Modal` klavyeden habersiz — panel
 * yerinde kalıyor, klavye listeyi ve "Uygula"yı örtüyordu (il seçicide ilçe
 * araması). Panel artık klavyenin üstüne oturuyor: klavye yüksekliği kadar
 * yukarı çıkıyor, üst güvenli alana kadar kısalıyor (gövde `flexShrink` ile
 * kısalır — çağıranın sabit yüksekliği `flexShrink: 1` taşımalı). Klavye
 * açıkken alttaki "İptal" yer açmak için gizleniyor; panel yine zemine
 * dokunarak ya da geri tuşuyla kapanır.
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
  const styles = useStyles();
  const { type: typeScale } = useTheme();
  const insets = useSafeAreaInsets();
  const altBosluk = Math.max(insets.bottom, spacing.lg);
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

  // Klavyenin ekranı örten yüksekliği (dp), klavyeyle aynı sürede animasyonlu.
  // iOS `keyboardWillChangeFrame` göster/gizle/boy değişimini tek olayda verir;
  // Android'de did-show/did-hide var, animasyon süresi yok.
  const klavye = useSharedValue(0);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const hedefle = (px: number, sure?: number) =>
      klavye.set(
        withTiming(px, {
          duration: sure && sure > 0 ? sure : 200,
          easing: Easing.out(Easing.cubic),
        }),
      );
    // Örtülen yükseklik = pencere − klavye üst kenarı. `endCoordinates.height`
    // KULLANILMIYOR: Android'de sistem gezinme çubuğunu (~24 dp) düşüyor, panel
    // klavyenin altına o kadar kaçıyordu (Pixel 9: height 312, gerçek 336).
    const ortulen = (e: KeyboardEvent) =>
      Math.max(0, Dimensions.get('window').height - e.endCoordinates.screenY);
    const aboneler = ios
      ? [Keyboard.addListener('keyboardWillChangeFrame', (e) => hedefle(ortulen(e), e.duration))]
      : [
          Keyboard.addListener('keyboardDidShow', (e) => hedefle(ortulen(e))),
          Keyboard.addListener('keyboardDidHide', () => hedefle(0)),
        ];
    return () => aboneler.forEach((abone) => abone.remove());
  }, [klavye]);

  // Tutamaç + başlık aşağı çekilince: klavye açıksa YALNIZ klavye iner (ilk
  // çekiş), ikinci çekiş paneli kapatır — çekmece alışkanlığı. Panel parmakla
  // canlı kaymıyor; eşik aşılınca tek hamlede kapanıyor. Aşağı yönlü; yatay
  // sürüklemede ve "Temizle" dokunuşunda devreye girmez.
  const asagiCekildi = useCallback(() => {
    if (klavye.get() > 0) Keyboard.dismiss();
    else onClose();
  }, [klavye, onClose]);
  const asagiCek = Gesture.Pan()
    .activeOffsetY(10)
    .failOffsetX([-24, 24])
    .onEnd((e) => {
      if (e.translationY > 30 || e.velocityY > 500) scheduleOnRN(asagiCekildi);
    });

  const zeminStili = useAnimatedStyle(() => ({ opacity: acilis.get() }));
  // Klavye yüksekliğinin ilk ~120 px'inde "klavye açık" düzenine geçilir
  // (alt boşluk daralır, "İptal" kapanır) — iki geçiş de klavyeyle birlikte akar.
  const kapStili = useAnimatedStyle(() => ({ paddingBottom: klavye.get() }));
  const panelStili = useAnimatedStyle(() => {
    const k = klavye.get();
    const klavyeIlerlemesi = Math.min(k / KLAVYE_GECIS_PX, 1);
    return {
      // Klavyenin üstünde kalan alana ve üst güvenli alana sığ; klavyesizken %85.
      maxHeight: Math.min(ekranYuksekligi * 0.85, ekranYuksekligi - k - insets.top - spacing.sm),
      paddingBottom: interpolate(klavyeIlerlemesi, [0, 1], [altBosluk, spacing.md]),
      // "Hareketi azalt" açıksa kayma yok: panel yerinde belirir.
      ...(azHareket
        ? { opacity: acilis.get() }
        : { transform: [{ translateY: (1 - acilis.get()) * panelYuksekligi.get() }] }),
    };
  });
  const kapatAlaniStili = useAnimatedStyle(() => {
    const klavyeIlerlemesi = Math.min(klavye.get() / KLAVYE_GECIS_PX, 1);
    return { maxHeight: (1 - klavyeIlerlemesi) * 80, opacity: 1 - klavyeIlerlemesi };
  });

  return (
    <Modal visible={monte} transparent animationType="none" onRequestClose={onClose}>
      {/* `Modal` ayrı bir pencere: Android'de jestler kendi kökünü ister. */}
      <GestureHandlerRootView style={styles.jestKoku}>
        <Animated.View style={[styles.kap, kapStili]}>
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
            style={[styles.panel, panelStili]}
          >
            <GestureDetector gesture={asagiCek}>
              <View>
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
              </View>
            </GestureDetector>

            {scrollable ? (
              <ScrollView contentContainerStyle={styles.govde} keyboardShouldPersistTaps="handled">
                {children}
              </ScrollView>
            ) : (
              <View style={styles.govdeSabit}>{children}</View>
            )}

            <Animated.View style={[styles.kapatAlani, kapatAlaniStili]}>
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
          </Animated.View>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const useStyles = makeStyles((c, t) => ({
  jestKoku: { flex: 1 },
  kap: { flex: 1, justifyContent: 'flex-end' },
  zemin: { flex: 1, backgroundColor: c.scrim },
  panel: {
    backgroundColor: c.paper,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
  },
  tutamacAlani: { alignItems: 'center', paddingTop: spacing.md, paddingBottom: spacing.sm },
  tutamac: { width: 36, height: 4, borderRadius: radius.pill, backgroundColor: c.line },
  baslikSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.lg,
  },
  baslikSag: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  eylem: { ...t.small, color: c.ink, fontWeight: '600' },
  govde: { gap: spacing.xl, paddingBottom: spacing.lg },
  // `flexShrink`: klavye açılınca panel kısalır, içindeki sabit yükseklikli liste
  // (kendisi de `flexShrink: 1` taşımalı) kalan alana sığar.
  govdeSabit: { paddingBottom: spacing.lg, flexShrink: 1 },
  kapatAlani: { overflow: 'hidden' },
  kapatButonu: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    marginTop: spacing.md,
  },
  kapatMetni: { ...t.subtitle, color: c.brand },
}));
